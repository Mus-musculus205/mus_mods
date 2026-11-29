import type { HotNewsSnapshot } from '../../types';
import { STORE_HOTNEWS } from '../../registry/storeNames';

export function createHotNewsRepository(openDB: () => Promise<IDBDatabase>) {
    return {
        // ─── 热点快照 (分时段，全角色共享) ───
        getHotNewsSnapshot: async (id: string): Promise<HotNewsSnapshot | null> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                if (!db.objectStoreNames.contains(STORE_HOTNEWS)) { resolve(null); return; }
                const transaction = db.transaction(STORE_HOTNEWS, 'readonly');
                const req = transaction.objectStore(STORE_HOTNEWS).get(id);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => reject(req.error);
            });
        },
        saveHotNewsSnapshot: async (snapshot: HotNewsSnapshot): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_HOTNEWS, 'readwrite');
            transaction.objectStore(STORE_HOTNEWS).put(snapshot);
        },
        // 拿最近一次快照（按 fetchedAt 倒序），失败兜底与 App 展示用
        getLatestHotNewsSnapshot: async (): Promise<HotNewsSnapshot | null> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                if (!db.objectStoreNames.contains(STORE_HOTNEWS)) { resolve(null); return; }
                const transaction = db.transaction(STORE_HOTNEWS, 'readonly');
                const req = transaction.objectStore(STORE_HOTNEWS).getAll();
                req.onsuccess = () => {
                    const all = (req.result || []) as HotNewsSnapshot[];
                    if (all.length === 0) { resolve(null); return; }
                    all.sort((a, b) => b.fetchedAt - a.fetchedAt);
                    resolve(all[0]);
                };
                req.onerror = () => reject(req.error);
            });
        },
        // 清理过期快照（保留最近 N 条），避免无限堆积
        pruneHotNewsSnapshots: async (keep = 12): Promise<void> => {
            const db = await openDB();
            return new Promise((resolve) => {
                if (!db.objectStoreNames.contains(STORE_HOTNEWS)) { resolve(); return; }
                const transaction = db.transaction(STORE_HOTNEWS, 'readwrite');
                const store = transaction.objectStore(STORE_HOTNEWS);
                const req = store.getAll();
                req.onsuccess = () => {
                    const all = (req.result || []) as HotNewsSnapshot[];
                    all.sort((a, b) => b.fetchedAt - a.fetchedAt);
                    all.slice(keep).forEach(s => store.delete(s.id));
                    resolve();
                };
                req.onerror = () => resolve();
            });
        },
    };
}
