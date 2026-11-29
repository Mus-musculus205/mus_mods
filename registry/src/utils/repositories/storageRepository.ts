
export function createStorageRepository(openDB: () => Promise<IDBDatabase>) {
    return {
        // 按主键升序分页读一个 store 的行（afterKey 传 null 从头开始）。给 GC 的引用面
        // 枚举用（utils/blobGc.ts）：async generator 每次 yield 都会挂起、IDB 事务撑不过
        // 挂起，游标没法跨 yield 拿着用，只能每批开一个新的 readonly 事务。
        // 注意：枚举失败必须把错误抛出去——GC 的安全阀靠它整轮放弃，吞错静默返回空
        // 等于「这张表没有引用」，会把活图当孤儿删掉。
        getStoreRowsPage: async (
            storeName: string,
            afterKey: IDBValidKey | null,
            limit: number,
        ): Promise<{ rows: unknown[]; lastKey: IDBValidKey | null }> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(storeName)) return { rows: [], lastKey: null };
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(storeName, 'readonly');
                const store = transaction.objectStore(storeName);
                const range = afterKey === null ? undefined : IDBKeyRange.lowerBound(afterKey, true);
                // 同一事务里 getAll + getAllKeys：行给引用扫描，键尾巴当下一页的起点。
                const rowsRequest = store.getAll(range, limit);
                const keysRequest = store.getAllKeys(range, limit);
                let rows: unknown[] | null = null;
                let keys: IDBValidKey[] | null = null;
                const maybeResolve = () => {
                    if (rows !== null && keys !== null) {
                        resolve({ rows, lastKey: keys.at(-1) ?? null });
                    }
                };
                rowsRequest.onsuccess = () => { rows = rowsRequest.result || []; maybeResolve(); };
                keysRequest.onsuccess = () => { keys = keysRequest.result || []; maybeResolve(); };
                rowsRequest.onerror = () => reject(rowsRequest.error);
                keysRequest.onerror = () => reject(keysRequest.error);
                transaction.onabort = () => reject(transaction.error || new Error('getStoreRowsPage aborted'));
            });
        },
        // 数一张表有多少行，不读行里的内容。给「优化资源存储」算进度条总数用
        // （utils/storageOptimize.ts）：那几张表加起来能有几十 MB，只为算个总数就整表读进内存太亏，
        // count() 只回行数，代价跟表里存了多大的图基本无关。
        // 表不存在时返回 0，跟 getStoreRowsPage 的空页兜底一个口径：没有这张表 = 没有行。
        countStoreRows: async (storeName: string): Promise<number> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(storeName)) return 0;
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(storeName, 'readonly');
                const request = transaction.objectStore(storeName).count();
                request.onsuccess = () => resolve(request.result || 0);
                request.onerror = () => reject(request.error);
                transaction.onabort = () => reject(transaction.error || new Error('countStoreRows aborted'));
            });
        },
        /**
         * 通用整行写回（引用改写用，见 utils/blobDedupe.ts）。传进来的必须是从同一张表读出、
         * 原地改过的行——引用面那 7 张表都是 inline keyPath，put(row) 自带主键，不会另起新行。
         * 一页一个事务：中途失败时先前提交的页不回滚，但引用改写是幂等的（同一份 mapping
         * 再跑一遍结果相同），重跑即可补齐。
         */
        putStoreRows: async (storeName: string, rows: unknown[]): Promise<void> => {
            if (rows.length === 0) return;
            const db = await openDB();
            if (!db.objectStoreNames.contains(storeName)) return;
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(storeName, 'readwrite');
                const store = transaction.objectStore(storeName);
                for (const row of rows) store.put(row as any);
                transaction.oncomplete = () => resolve();
                transaction.onerror = () => reject(transaction.error);
                transaction.onabort = () => reject(transaction.error || new Error(`putStoreRows(${storeName}) aborted`));
            });
        },
        getRawStoreData: async (storeName: string): Promise<any[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(storeName)) return [];
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(storeName, 'readonly');
                const store = transaction.objectStore(storeName);
                const request = store.getAll();
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            });
        },
        /**
         * 在单个 readonly 事务里用游标逐条同步消费整表。onItem 不能返回 Promise；每次 cursor
         * success 都只持有当前记录，适合边剥图边写备份分片，同时保留 getAll 的单事务快照语义。
         */
        streamRawStoreData: async (
            storeName: string,
            onItem: (item: any) => void,
        ): Promise<void> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(storeName)) return;
            return new Promise((resolve, reject) => {
                const tx = db.transaction(storeName, 'readonly');
                const req = tx.objectStore(storeName).openCursor();
                let callbackError: unknown;

                req.onsuccess = () => {
                    const cursor = req.result;
                    if (!cursor || callbackError) return;
                    try {
                        onItem(cursor.value);
                        cursor.continue();
                    } catch (error) {
                        callbackError = error;
                        try { tx.abort(); } catch { /* transaction may already be closing */ }
                    }
                };
                req.onerror = () => reject(req.error || tx.error || new Error('streamRawStoreData cursor failed'));
                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(callbackError || tx.error || new Error('streamRawStoreData tx failed'));
                tx.onabort = () => reject(callbackError || tx.error || new Error('streamRawStoreData tx aborted'));
            });
        },
        /**
         * 游标分批读整表：每攒够 batchSize 条回调一次 onBatch(batch)，回调内消费完即释放，
         * 绝不像 getRawStoreData 那样把整表一次性 getAll 进内存。导出大 store 时用它，把读取
         * 峰值从「整个 store」降到「一个 batch」。
         *
         * 实现要点——每批一个独立 readonly 事务，按主键升序续读（顺序与 getAll 完全一致）：
         * IDB 事务在控制权回到事件循环、且没有挂起请求时会自动提交关闭。onBatch 可能是 async
         * （要 await 写分片 / 让出主线程），await 必然跨过这个提交点把事务关掉，之后再 cursor
         * .continue() 就会抛 TransactionInactiveError。所以这里先在一个事务内用游标攒满一批、
         * 让事务自然关闭，await onBatch 消费完，再用 lowerBound(lastKey, true) 开下一个事务从
         * 断点续读。这是 memoryPalace/db.ts 的 scanAndMigrateLegacy 同款分批事务做法。
         *
         * ⚠ 一致性语义（接进导出前必读）：分批跨多个事务 ≠ getAll 的单事务快照。store 静止时
         * 两者结果一致；但若批次之间有并发写入，key 大于断点的新记录会被带进来、已扫过 key 上的
         * 增删改会漏掉或读到陈旧值——拼出来的可能是内部不一致的 store。getRawStoreData 的单次
         * getAll 至少是「每个 store 自带一致快照」。所以把本函数接进备份导出时，必须先保证导出
         * 期间 store 静止（暂停写入 / 加导出锁），否则要接受「活动中导出 = 尽力而为快照」并补一条
         * 批间改动的回归测试。当前备份导出仍走 getRawStoreData，未用本函数，此约束留给后续接入时兑现。
         */
        getStoreDataChunked: async (
            storeName: string,
            onBatch: (batch: any[]) => void | Promise<void>,
            batchSize = 200,
        ): Promise<void> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(storeName)) return;

            let lastKey: IDBValidKey | null = null;
            for (;;) {
                const { batch, newLastKey, done } = await new Promise<{
                    batch: any[]; newLastKey: IDBValidKey | null; done: boolean;
                }>((resolve, reject) => {
                    const tx = db.transaction(storeName, 'readonly');
                    const store = tx.objectStore(storeName);
                    const range = lastKey !== null ? IDBKeyRange.lowerBound(lastKey, true) : undefined;
                    const req = store.openCursor(range);
                    const collected: any[] = [];
                    let bLast: IDBValidKey | null = lastKey;
                    let bDone = false;
                    req.onsuccess = () => {
                        const cursor = req.result;
                        if (!cursor) { bDone = true; return; } // 走到末尾
                        if (collected.length >= batchSize) return; // 攒够这批，停 continue 等事务关闭
                        collected.push(cursor.value);
                        bLast = cursor.primaryKey;
                        cursor.continue();
                    };
                    req.onerror = () => reject(req.error);
                    tx.oncomplete = () => resolve({ batch: collected, newLastKey: bLast, done: bDone });
                    tx.onerror = () => reject(tx.error || new Error('getStoreDataChunked tx failed'));
                    tx.onabort = () => reject(tx.error || new Error('getStoreDataChunked tx aborted'));
                });

                if (batch.length > 0) await onBatch(batch);
                lastKey = newLastKey;
                if (done) break;
            }
        },
    };
}
