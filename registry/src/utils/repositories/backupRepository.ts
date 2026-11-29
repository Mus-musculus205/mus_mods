import { STORE_ASSETS, STORE_BLOB_ASSETS } from '../../registry/storeNames';

export function createBackupRepository(openDB: () => Promise<IDBDatabase>) {
    return {
        getAllAssets: async (): Promise<{id: string, data: string}[]> => {
          const db = await openDB();
          return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_ASSETS, 'readonly');
            const store = transaction.objectStore(STORE_ASSETS);
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result || []);
            request.onerror = () => reject(request.error);
          });
        },
        getAsset: async (id: string): Promise<string | null> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_ASSETS, 'readonly');
                const store = transaction.objectStore(STORE_ASSETS);
                const request = store.get(id);
                request.onsuccess = () => resolve(request.result?.data || null);
                request.onerror = () => reject(request.error);
            });
        },
        saveAsset: async (id: string, data: string): Promise<void> => {
          const db = await openDB();
          // 等事务真正落盘并把失败抛出去：旧实现发完 put 就返回，配额不足（iOS Safari 常见）
          // 时写入静默丢失，调用方还以为保存成功了。
          return new Promise((resolve, reject) => {
              const transaction = db.transaction(STORE_ASSETS, 'readwrite');
              transaction.objectStore(STORE_ASSETS).put({ id, data });
              transaction.oncomplete = () => resolve();
              transaction.onerror = () => reject(transaction.error);
              transaction.onabort = () => reject(transaction.error || new Error('IndexedDB transaction aborted'));
          });
        },
        // Commit a preset together with its provenance so a failed save cannot advance its version.
        saveAssetBatch: async (entries: Array<{id:string;data:string}>): Promise<void> => {
          const db=await openDB();
          return new Promise((resolve,reject)=>{
            const transaction=db.transaction(STORE_ASSETS,'readwrite');
            const store=transaction.objectStore(STORE_ASSETS);
            for(const entry of entries)store.put(entry);
            transaction.oncomplete=()=>resolve();
            transaction.onerror=()=>reject(transaction.error);
            transaction.onabort=()=>reject(transaction.error||new Error('Asset batch aborted'));
          });
        },
        getAssetRaw: async (id: string): Promise<any | null> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_ASSETS, 'readonly');
                const store = transaction.objectStore(STORE_ASSETS);
                const request = store.get(id);
                request.onsuccess = () => resolve(request.result?.data ?? null);
                request.onerror = () => reject(request.error);
            });
        },
        saveAssetRaw: async (id: string, data: any): Promise<void> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_ASSETS, 'readwrite');
                transaction.objectStore(STORE_ASSETS).put({ id, data });
                transaction.oncomplete = () => resolve();
                transaction.onerror = () => reject(transaction.error);
                transaction.onabort = () => reject(transaction.error || new Error('saveAssetRaw transaction aborted'));
            });
        },
        deleteAsset: async (id: string): Promise<void> => {
          const db = await openDB();
          return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_ASSETS, 'readwrite');
            transaction.objectStore(STORE_ASSETS).delete(id);
            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error);
            transaction.onabort = () => reject(transaction.error || new Error('deleteAsset aborted'));
          });
        },
        // ─── Blob 资源（图片二进制，见 utils/blobRef.ts）───────────────
        // IndexedDB 原生支持存 Blob（结构化克隆），比 base64 省 ~33% 空间、不占 JS 堆，
        // 读出后用 URL.createObjectURL 渲染即可。旧库（<v65）可能还没有此 store，读操作做空兜底。
        getBlobAsset: async (id: string): Promise<Blob | null> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_BLOB_ASSETS)) return null;
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_BLOB_ASSETS, 'readonly');
                const store = transaction.objectStore(STORE_BLOB_ASSETS);
                const request = store.get(id);
                request.onsuccess = () => resolve((request.result?.blob as Blob) ?? null);
                request.onerror = () => reject(request.error);
            });
        },
        putBlobAsset: async (id: string, blob: Blob): Promise<void> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_BLOB_ASSETS, 'readwrite');
                transaction.objectStore(STORE_BLOB_ASSETS).put({ id, blob });
                transaction.oncomplete = () => resolve();
                transaction.onerror = () => reject(transaction.error);
                transaction.onabort = () => reject(transaction.error || new Error('putBlobAsset aborted'));
            });
        },
        deleteBlobAsset: async (id: string): Promise<void> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_BLOB_ASSETS)) return;
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_BLOB_ASSETS, 'readwrite');
                transaction.objectStore(STORE_BLOB_ASSETS).delete(id);
                transaction.oncomplete = () => resolve();
                transaction.onerror = () => reject(transaction.error);
                transaction.onabort = () => reject(transaction.error || new Error('deleteBlobAsset aborted'));
            });
        },
        // 只列 blobRef 命名空间的 id（img_ 存量 / b_ SDK 新生成）。blob_assets 是混用表，
        // GC 的世界观必须限制在自己的前缀内；今后往这张表加新 id 族时不得使用这两个前缀。
        listBlobAssetIds: async (): Promise<string[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_BLOB_ASSETS)) return [];
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_BLOB_ASSETS, 'readonly');
                const store = transaction.objectStore(STORE_BLOB_ASSETS);
                const request = store.getAllKeys();
                request.onsuccess = () => {
                    const keys = request.result || [];
                    resolve(keys.filter((k): k is string =>
                        typeof k === 'string' && (k.startsWith('img_') || k.startsWith('b_'))
                    ));
                };
                request.onerror = () => reject(request.error);
            });
        },
    };
}
