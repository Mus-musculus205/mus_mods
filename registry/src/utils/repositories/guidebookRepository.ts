import type { GuidebookSession } from '../../types';
import { STORE_GUIDEBOOK } from '../../registry/storeNames';

export function createGuidebookRepository(openDB: () => Promise<IDBDatabase>) {
    return {
        // --- Guidebook (攻略本) ---
        getAllGuidebookSessions: async (): Promise<GuidebookSession[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_GUIDEBOOK)) return [];
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_GUIDEBOOK, 'readonly');
                const store = transaction.objectStore(STORE_GUIDEBOOK);
                const request = store.getAll();
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            });
        },
        saveGuidebookSession: async (session: GuidebookSession): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_GUIDEBOOK, 'readwrite');
            transaction.objectStore(STORE_GUIDEBOOK).put(session);
        },
        deleteGuidebookSession: async (id: string): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_GUIDEBOOK, 'readwrite');
            transaction.objectStore(STORE_GUIDEBOOK).delete(id);
        },
    };
}
