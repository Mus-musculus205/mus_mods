import { STORE_API_CALL_LOG } from '../../registry/storeNames';

const API_CALL_LOG_MAX_AGE_MS = 5 * 24 * 60 * 60 * 1000;

const API_CALL_LOG_MAX_ENTRIES = 2000;

export function createApiRepository(openDB: () => Promise<IDBDatabase>) {
    return {
        // --- 全局 API 调用记录（api_call_log 单例 store，id='log'）---
        // 只保留近 5 天的记录，超期在写入时丢弃。读出时再过滤一次兜底。
        getApiCallLog: async (): Promise<any[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_API_CALL_LOG)) return [];
            return new Promise((resolve) => {
                const tx = db.transaction(STORE_API_CALL_LOG, 'readonly');
                const req = tx.objectStore(STORE_API_CALL_LOG).get('log');
                req.onsuccess = () => {
                    const entries: any[] = req.result?.entries ?? [];
                    const cutoff = Date.now() - API_CALL_LOG_MAX_AGE_MS;
                    resolve(entries.filter((e) => (e?.timestamp ?? 0) > cutoff));
                };
                req.onerror = () => resolve([]);
            });
        },
        appendApiCallLog: async (entry: any): Promise<void> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_API_CALL_LOG)) return;
            // 必须在同一个 readwrite 事务里完成“读 → 合并/去重 → 写”。
            // 旧实现先 readonly、再另开 readwrite；两条 API 同时返回时会读到同一旧数组，
            // 后写入者把前一条整笔覆盖，表现为供应商有调用而本地日志随机缺行。
            return new Promise((resolve, reject) => {
                const tx = db.transaction(STORE_API_CALL_LOG, 'readwrite');
                const store = tx.objectStore(STORE_API_CALL_LOG);
                const req = store.get('log');
                req.onsuccess = () => {
                    const cur: any[] = req.result?.entries ?? [];
                    const duplicateIndex = cur.findIndex((e) => e?.id && e.id === entry?.id);
                    if (duplicateIndex >= 0) {
                        // 显式 safeFetch 记录和全局 clone 兜底可能先后抵达；合并非空字段，
                        // 既不重复计费，也能让后到的 usage/backendModel 补齐早到的简版记录。
                        const existing = cur[duplicateIndex];
                        const defined = Object.fromEntries(
                            Object.entries(entry || {}).filter(([, value]) => value !== undefined),
                        );
                        cur[duplicateIndex] = { ...existing, ...defined, id: existing.id };
                    } else {
                        cur.unshift(entry);
                    }
                    const cutoff = Date.now() - API_CALL_LOG_MAX_AGE_MS;
                    const pruned = cur
                        .filter((e) => (e?.timestamp ?? 0) > cutoff)
                        .sort((a, b) => (b?.timestamp ?? 0) - (a?.timestamp ?? 0))
                        .slice(0, API_CALL_LOG_MAX_ENTRIES);
                    store.put({ id: 'log', entries: pruned });
                };
                req.onerror = () => tx.abort();
                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(tx.error || new Error('appendApiCallLog transaction failed'));
                tx.onabort = () => reject(tx.error || new Error('appendApiCallLog transaction aborted'));
            });
        },
        clearApiCallLog: async (): Promise<void> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_API_CALL_LOG)) return;
            return new Promise((resolve, reject) => {
                const tx = db.transaction(STORE_API_CALL_LOG, 'readwrite');
                tx.objectStore(STORE_API_CALL_LOG).put({ id: 'log', entries: [] });
                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(tx.error || new Error('clearApiCallLog transaction failed'));
                tx.onabort = () => reject(tx.error || new Error('clearApiCallLog transaction aborted'));
            });
        },
        // --- 下一次 LLM 请求完整抓包（同 store 独立单例，永远只保留一份）---
        getApiRequestCapture: async (): Promise<any | null> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_API_CALL_LOG)) return null;
            return new Promise((resolve) => {
                const tx = db.transaction(STORE_API_CALL_LOG, 'readonly');
                const req = tx.objectStore(STORE_API_CALL_LOG).get('one-shot-capture');
                req.onsuccess = () => resolve(req.result?.capture ?? null);
                req.onerror = () => resolve(null);
            });
        },
        saveApiRequestCapture: async (capture: any): Promise<void> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_API_CALL_LOG)) return;
            return new Promise((resolve, reject) => {
                const tx = db.transaction(STORE_API_CALL_LOG, 'readwrite');
                tx.objectStore(STORE_API_CALL_LOG).put({ id: 'one-shot-capture', capture });
                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(tx.error || new Error('saveApiRequestCapture transaction failed'));
                tx.onabort = () => reject(tx.error || new Error('saveApiRequestCapture transaction aborted'));
            });
        },
        patchApiRequestCapture: async (captureId: string, patch: Record<string, unknown>): Promise<boolean> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_API_CALL_LOG)) return false;
            return new Promise((resolve, reject) => {
                const tx = db.transaction(STORE_API_CALL_LOG, 'readwrite');
                const store = tx.objectStore(STORE_API_CALL_LOG);
                const req = store.get('one-shot-capture');
                let updated = false;
                req.onsuccess = () => {
                    const current = req.result?.capture;
                    if (!current || current.id !== captureId) return;
                    store.put({ id: 'one-shot-capture', capture: { ...current, ...patch } });
                    updated = true;
                };
                req.onerror = () => reject(req.error || new Error('patchApiRequestCapture read failed'));
                tx.oncomplete = () => resolve(updated);
                tx.onerror = () => reject(tx.error || new Error('patchApiRequestCapture transaction failed'));
                tx.onabort = () => reject(tx.error || new Error('patchApiRequestCapture transaction aborted'));
            });
        },
        clearApiRequestCapture: async (): Promise<void> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_API_CALL_LOG)) return;
            return new Promise((resolve, reject) => {
                const tx = db.transaction(STORE_API_CALL_LOG, 'readwrite');
                tx.objectStore(STORE_API_CALL_LOG).delete('one-shot-capture');
                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(tx.error || new Error('clearApiRequestCapture transaction failed'));
                tx.onabort = () => reject(tx.error || new Error('clearApiRequestCapture transaction aborted'));
            });
        },
    };
}
