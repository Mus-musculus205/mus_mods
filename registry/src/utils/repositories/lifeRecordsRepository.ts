import type { LifeRecord, MedPlan, LifeRecordSettings } from '../../types';
import { STORE_LIFE_RECORDS, STORE_MED_PLANS, STORE_LIFE_SETTINGS } from '../../registry/storeNames';

export function createLifeRecordsRepository(openDB: () => Promise<IDBDatabase>) {
    return {
        // ─── 生活记录（档案 App：生理期 / 药盒 / 锻炼；记账走 bank_transactions） ───
        getAllLifeRecords: async (): Promise<LifeRecord[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_LIFE_RECORDS)) return [];
            return new Promise((resolve, reject) => {
                const tx = db.transaction(STORE_LIFE_RECORDS, 'readonly');
                const req = tx.objectStore(STORE_LIFE_RECORDS).getAll();
                req.onsuccess = () => resolve(req.result || []);
                req.onerror = () => reject(req.error);
            });
        },
        getLifeRecordById: async (id: string): Promise<LifeRecord | null> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_LIFE_RECORDS)) return null;
            return new Promise((resolve, reject) => {
                const tx = db.transaction(STORE_LIFE_RECORDS, 'readonly');
                const req = tx.objectStore(STORE_LIFE_RECORDS).get(id);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => reject(req.error);
            });
        },
        saveLifeRecord: async (record: LifeRecord): Promise<void> => {
            const db = await openDB();
            const tx = db.transaction(STORE_LIFE_RECORDS, 'readwrite');
            tx.objectStore(STORE_LIFE_RECORDS).put(record);
        },
        deleteLifeRecord: async (id: string): Promise<void> => {
            const db = await openDB();
            const tx = db.transaction(STORE_LIFE_RECORDS, 'readwrite');
            tx.objectStore(STORE_LIFE_RECORDS).delete(id);
        },
        getAllMedPlans: async (): Promise<MedPlan[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_MED_PLANS)) return [];
            return new Promise((resolve, reject) => {
                const tx = db.transaction(STORE_MED_PLANS, 'readonly');
                const req = tx.objectStore(STORE_MED_PLANS).getAll();
                req.onsuccess = () => resolve(req.result || []);
                req.onerror = () => reject(req.error);
            });
        },
        saveMedPlan: async (plan: MedPlan): Promise<void> => {
            const db = await openDB();
            const tx = db.transaction(STORE_MED_PLANS, 'readwrite');
            tx.objectStore(STORE_MED_PLANS).put(plan);
        },
        deleteMedPlan: async (id: string): Promise<void> => {
            const db = await openDB();
            const tx = db.transaction(STORE_MED_PLANS, 'readwrite');
            tx.objectStore(STORE_MED_PLANS).delete(id);
        },
        getLifeRecordSettings: async (): Promise<LifeRecordSettings | null> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_LIFE_SETTINGS)) return null;
            return new Promise((resolve, reject) => {
                const tx = db.transaction(STORE_LIFE_SETTINGS, 'readonly');
                const req = tx.objectStore(STORE_LIFE_SETTINGS).get('main');
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => reject(req.error);
            });
        },
        saveLifeRecordSettings: async (settings: LifeRecordSettings): Promise<void> => {
            const db = await openDB();
            const tx = db.transaction(STORE_LIFE_SETTINGS, 'readwrite');
            tx.objectStore(STORE_LIFE_SETTINGS).put({ ...settings, id: 'main' });
        },
    };
}
