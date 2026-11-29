import type { LifeSimState } from '../../types';
import { STORE_LIFE_SIM } from '../../registry/storeNames';

export function createLifeSimRepository(openDB: () => Promise<IDBDatabase>) {
    return {
        // ── LifeSim (模拟人生) ────────────────────────────────────
        getLifeSimState: async (): Promise<LifeSimState | null> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_LIFE_SIM)) return null;
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_LIFE_SIM, 'readonly');
                const request = transaction.objectStore(STORE_LIFE_SIM).get('main');
                request.onsuccess = () => resolve(request.result || null);
                request.onerror = () => reject(request.error);
            });
        },
        saveLifeSimState: async (state: LifeSimState): Promise<void> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_LIFE_SIM, 'readwrite');
                transaction.objectStore(STORE_LIFE_SIM).put({ ...state, id: 'main' });
                transaction.oncomplete = () => resolve();
                transaction.onerror = () => reject(transaction.error);
            });
        },
        clearLifeSimState: async (): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_LIFE_SIM, 'readwrite');
            transaction.objectStore(STORE_LIFE_SIM).clear();
        },
    };
}
