import type { NovelBook } from '../../types';
import { STORE_NOVELS } from '../../registry/storeNames';

export function createNovelRepository(openDB: () => Promise<IDBDatabase>) {
    return {
        getAllNovels: async (): Promise<NovelBook[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_NOVELS)) return [];
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_NOVELS, 'readonly');
                const store = transaction.objectStore(STORE_NOVELS);
                const request = store.getAll();
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            });
        },
        saveNovel: async (novel: NovelBook): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_NOVELS, 'readwrite');
            transaction.objectStore(STORE_NOVELS).put(novel);
        },
        deleteNovel: async (id: string): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_NOVELS, 'readwrite');
            transaction.objectStore(STORE_NOVELS).delete(id);
        },
    };
}
