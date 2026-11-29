import type { HandbookEntry, Tracker, TrackerEntry } from '../../types';
import { STORE_HANDBOOK, STORE_TRACKERS, STORE_TRACKER_ENTRIES } from '../../registry/storeNames';

export function createHandbookRepository(openDB: () => Promise<IDBDatabase>) {
    const repository = {
        // ─── Handbook (手账) ───
        getHandbook: async (date: string): Promise<HandbookEntry | null> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                if (!db.objectStoreNames.contains(STORE_HANDBOOK)) { resolve(null); return; }
                const transaction = db.transaction(STORE_HANDBOOK, 'readonly');
                const store = transaction.objectStore(STORE_HANDBOOK);
                const req = store.get(date);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => reject(req.error);
            });
        },
        getAllHandbooks: async (): Promise<HandbookEntry[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_HANDBOOK)) return [];
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_HANDBOOK, 'readonly');
                const store = transaction.objectStore(STORE_HANDBOOK);
                const req = store.getAll();
                req.onsuccess = () => resolve(req.result || []);
                req.onerror = () => reject(req.error);
            });
        },
        saveHandbook: async (entry: HandbookEntry): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_HANDBOOK, 'readwrite');
            transaction.objectStore(STORE_HANDBOOK).put(entry);
        },
        deleteHandbook: async (date: string): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_HANDBOOK, 'readwrite');
            transaction.objectStore(STORE_HANDBOOK).delete(date);
        },
        // ─── Trackers (手账打卡引擎) ───
        getAllTrackers: async (): Promise<Tracker[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_TRACKERS)) return [];
            return new Promise((resolve, reject) => {
                const tx = db.transaction(STORE_TRACKERS, 'readonly');
                const req = tx.objectStore(STORE_TRACKERS).getAll();
                req.onsuccess = () => resolve(req.result || []);
                req.onerror = () => reject(req.error);
            });
        },
        saveTracker: async (tracker: Tracker): Promise<void> => {
            const db = await openDB();
            const tx = db.transaction(STORE_TRACKERS, 'readwrite');
            tx.objectStore(STORE_TRACKERS).put(tracker);
        },
        deleteTracker: async (id: string): Promise<void> => {
            const db = await openDB();
            // 同时删掉该 tracker 的所有 entries
            const tx = db.transaction([STORE_TRACKERS, STORE_TRACKER_ENTRIES], 'readwrite');
            tx.objectStore(STORE_TRACKERS).delete(id);
            const teStore = tx.objectStore(STORE_TRACKER_ENTRIES);
            const idx = teStore.index('trackerId');
            const req = idx.openCursor(IDBKeyRange.only(id));
            req.onsuccess = () => {
                const cursor = req.result;
                if (cursor) { cursor.delete(); cursor.continue(); }
            };
        },
        getTrackerEntriesByTracker: async (trackerId: string): Promise<TrackerEntry[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_TRACKER_ENTRIES)) return [];
            return new Promise((resolve, reject) => {
                const tx = db.transaction(STORE_TRACKER_ENTRIES, 'readonly');
                const idx = tx.objectStore(STORE_TRACKER_ENTRIES).index('trackerId');
                const req = idx.getAll(IDBKeyRange.only(trackerId));
                req.onsuccess = () => resolve(req.result || []);
                req.onerror = () => reject(req.error);
            });
        },
        getTrackerEntry: async (trackerId: string, date: string): Promise<TrackerEntry | null> => {
            // 复合查询:用 tracker 索引,客户端再过滤 date(简单且足够快)
            const all = await repository.getTrackerEntriesByTracker(trackerId);
            return all.find(e => e.date === date) || null;
        },
        saveTrackerEntry: async (entry: TrackerEntry): Promise<void> => {
            const db = await openDB();
            const tx = db.transaction(STORE_TRACKER_ENTRIES, 'readwrite');
            tx.objectStore(STORE_TRACKER_ENTRIES).put(entry);
        },
        deleteTrackerEntry: async (id: string): Promise<void> => {
            const db = await openDB();
            const tx = db.transaction(STORE_TRACKER_ENTRIES, 'readwrite');
            tx.objectStore(STORE_TRACKER_ENTRIES).delete(id);
        },
    };
    return repository;
}
