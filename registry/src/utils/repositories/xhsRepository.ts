import type { XhsStockImage, XhsActivityRecord, XhsOwnedPost } from '../../types';
import { STORE_XHS_STOCK, STORE_XHS_ACTIVITIES, STORE_XHS_OWNED_POSTS } from '../../registry/storeNames';

export function createXhsRepository(openDB: () => Promise<IDBDatabase>) {
    const repository = {
        // --- XHS Stock Images ---
        getXhsStockImages: async (): Promise<XhsStockImage[]> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_XHS_STOCK, 'readonly');
                const request = transaction.objectStore(STORE_XHS_STOCK).getAll();
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            });
        },
        saveXhsStockImage: async (img: XhsStockImage): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_XHS_STOCK, 'readwrite');
            transaction.objectStore(STORE_XHS_STOCK).put(img);
        },
        deleteXhsStockImage: async (id: string): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_XHS_STOCK, 'readwrite');
            transaction.objectStore(STORE_XHS_STOCK).delete(id);
        },
        updateXhsStockImageUsage: async (id: string): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_XHS_STOCK, 'readwrite');
            const store = transaction.objectStore(STORE_XHS_STOCK);
            return new Promise((resolve, reject) => {
                const req = store.get(id);
                req.onsuccess = () => {
                    const data = req.result as XhsStockImage;
                    if (data) {
                        data.usedCount = (data.usedCount || 0) + 1;
                        data.lastUsedAt = Date.now();
                        store.put(data);
                        resolve();
                    } else reject(new Error('Stock image not found'));
                };
                req.onerror = () => reject(req.error);
            });
        },
        // --- XHS Activities (Free Roam) ---
        saveXhsActivity: async (activity: XhsActivityRecord): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_XHS_ACTIVITIES, 'readwrite');
            transaction.objectStore(STORE_XHS_ACTIVITIES).put(activity);
        },
        getXhsActivities: async (characterId: string, limit?: number): Promise<XhsActivityRecord[]> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_XHS_ACTIVITIES, 'readonly');
                const store = transaction.objectStore(STORE_XHS_ACTIVITIES);
                const index = store.index('characterId');
                const request = index.getAll(IDBKeyRange.only(characterId));
                request.onsuccess = () => {
                    let results = (request.result || []) as XhsActivityRecord[];
                    results.sort((a, b) => b.timestamp - a.timestamp);
                    if (limit) results = results.slice(0, limit);
                    resolve(results);
                };
                request.onerror = () => reject(request.error);
            });
        },
        getAllXhsActivities: async (): Promise<XhsActivityRecord[]> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_XHS_ACTIVITIES, 'readonly');
                const request = transaction.objectStore(STORE_XHS_ACTIVITIES).getAll();
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            });
        },
        deleteXhsActivity: async (id: string): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_XHS_ACTIVITIES, 'readwrite');
            transaction.objectStore(STORE_XHS_ACTIVITIES).delete(id);
        },
        clearXhsActivities: async (characterId: string): Promise<void> => {
            const activities = await repository.getXhsActivities(characterId);
            const db = await openDB();
            const transaction = db.transaction(STORE_XHS_ACTIVITIES, 'readwrite');
            const store = transaction.objectStore(STORE_XHS_ACTIVITIES);
            for (const a of activities) {
                store.delete(a.id);
            }
        },
        // --- XHS Character Profiles (durable ownership, independent from activity history) ---
        saveXhsOwnedPost: async (post: XhsOwnedPost): Promise<void> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_XHS_OWNED_POSTS)) return;
            return new Promise((resolve, reject) => {
                const tx = db.transaction(STORE_XHS_OWNED_POSTS, 'readwrite');
                tx.objectStore(STORE_XHS_OWNED_POSTS).put(post);
                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(tx.error || new Error('保存角色小红书帖子失败'));
                tx.onabort = () => reject(tx.error || new Error('保存角色小红书帖子被中止'));
            });
        },
        getXhsOwnedPosts: async (characterId: string): Promise<XhsOwnedPost[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_XHS_OWNED_POSTS)) return [];
            return new Promise((resolve, reject) => {
                const tx = db.transaction(STORE_XHS_OWNED_POSTS, 'readonly');
                const request = tx.objectStore(STORE_XHS_OWNED_POSTS).index('characterId').getAll(IDBKeyRange.only(characterId));
                request.onsuccess = () => {
                    const posts = (request.result || []) as XhsOwnedPost[];
                    posts.sort((a, b) => b.publishedAt - a.publishedAt);
                    resolve(posts);
                };
                request.onerror = () => reject(request.error || tx.error);
            });
        },
        getAllXhsOwnedPosts: async (): Promise<XhsOwnedPost[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_XHS_OWNED_POSTS)) return [];
            return new Promise((resolve, reject) => {
                const tx = db.transaction(STORE_XHS_OWNED_POSTS, 'readonly');
                const request = tx.objectStore(STORE_XHS_OWNED_POSTS).getAll();
                request.onsuccess = () => resolve((request.result || []) as XhsOwnedPost[]);
                request.onerror = () => reject(request.error || tx.error);
            });
        },
    };
    return repository;
}
