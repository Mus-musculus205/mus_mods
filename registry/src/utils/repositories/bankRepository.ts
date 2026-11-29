import type { BankTransaction, BankFullState, DollhouseState } from '../../types';
import { STORE_BANK_TX, STORE_BANK_DATA } from '../../registry/storeNames';

export function createBankRepository(openDB: () => Promise<IDBDatabase>) {
    return {
        // --- BANK / PET APP LOGIC ---
        getBankState: async (): Promise<BankFullState | null> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                if (!db.objectStoreNames.contains(STORE_BANK_DATA)) { resolve(null); return; }
                const transaction = db.transaction(STORE_BANK_DATA, 'readonly');
                const store = transaction.objectStore(STORE_BANK_DATA);
                const req = store.get('main_state');
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => reject(req.error);
            });
        },
        saveBankState: async (state: BankFullState): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_BANK_DATA, 'readwrite');
            // Strip dollhouse from the main state save (dollhouse is saved separately)
            const { dollhouse: _dh, ...shopWithoutDollhouse } = (state.shop || {}) as any;
            const cleanState = { ...state, shop: shopWithoutDollhouse };
            transaction.objectStore(STORE_BANK_DATA).put({ ...cleanState, id: 'main_state' });
            return new Promise((resolve, reject) => {
                transaction.oncomplete = () => resolve();
                transaction.onerror = () => reject(transaction.error);
            });
        },
        // Dollhouse state saved separately (same pattern as RoomApp's per-character roomConfig)
        getBankDollhouse: async (): Promise<DollhouseState | null> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                if (!db.objectStoreNames.contains(STORE_BANK_DATA)) { resolve(null); return; }
                const transaction = db.transaction(STORE_BANK_DATA, 'readonly');
                const store = transaction.objectStore(STORE_BANK_DATA);
                const req = store.get('dollhouse_state');
                req.onsuccess = () => resolve(req.result?.data || null);
                req.onerror = () => reject(req.error);
            });
        },
        saveBankDollhouse: async (state: DollhouseState): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_BANK_DATA, 'readwrite');
            transaction.objectStore(STORE_BANK_DATA).put({ id: 'dollhouse_state', data: state });
            return new Promise((resolve, reject) => {
                transaction.oncomplete = () => resolve();
                transaction.onerror = () => reject(transaction.error);
            });
        },
        getAllTransactions: async (): Promise<BankTransaction[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_BANK_TX)) return [];
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_BANK_TX, 'readonly');
                const store = transaction.objectStore(STORE_BANK_TX);
                const request = store.getAll();
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            });
        },
        saveTransaction: async (txData: BankTransaction): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_BANK_TX, 'readwrite');
            transaction.objectStore(STORE_BANK_TX).put(txData);
        },
        deleteTransaction: async (id: string): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_BANK_TX, 'readwrite');
            transaction.objectStore(STORE_BANK_TX).delete(id);
        },
    };
}
