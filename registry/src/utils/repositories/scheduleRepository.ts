import type { Task, DailySchedule } from '../../types';
import { STORE_TASKS, STORE_DAILY_SCHEDULE } from '../../registry/storeNames';

export function createScheduleRepository(openDB: () => Promise<IDBDatabase>) {
    return {
        getAllTasks: async (): Promise<Task[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_TASKS)) return [];

            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_TASKS, 'readonly');
                const store = transaction.objectStore(STORE_TASKS);
                const request = store.getAll();
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            });
        },
        saveTask: async (task: Task): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_TASKS, 'readwrite');
            transaction.objectStore(STORE_TASKS).put(task);
        },
        deleteTask: async (id: string): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_TASKS, 'readwrite');
            transaction.objectStore(STORE_TASKS).delete(id);
        },
        // ─── Daily Schedule (角色日程表) ───
        getDailySchedule: async (charId: string, date: string): Promise<DailySchedule | null> => {
            const db = await openDB();
            const id = `${charId}_${date}`;
            return new Promise((resolve, reject) => {
                if (!db.objectStoreNames.contains(STORE_DAILY_SCHEDULE)) { resolve(null); return; }
                const transaction = db.transaction(STORE_DAILY_SCHEDULE, 'readonly');
                const store = transaction.objectStore(STORE_DAILY_SCHEDULE);
                const req = store.get(id);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => reject(req.error);
            });
        },
        saveDailySchedule: async (schedule: DailySchedule): Promise<void> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_DAILY_SCHEDULE, 'readwrite');
                const store = transaction.objectStore(STORE_DAILY_SCHEDULE);
                // Generated schedules (including background results) may omit the local cover.
                // Read and inherit in the same transaction so a concurrent upload is retained.
                if (schedule.coverImage !== undefined) store.put(schedule);
                else {
                    const range = IDBKeyRange.bound(`${schedule.charId}_`, `${schedule.charId}_\uffff`);
                    const request = store.openCursor(range, 'prev');
                    request.onsuccess = () => {
                        const cursor = request.result;
                        if (!cursor) store.put(schedule);
                        else if (cursor.value.charId === schedule.charId && cursor.value.coverImage) {
                            store.put({ ...schedule, coverImage: cursor.value.coverImage });
                        } else cursor.continue();
                    };
                }
                transaction.oncomplete = () => resolve();
                transaction.onerror = () => reject(transaction.error);
                transaction.onabort = () => reject(transaction.error);
            });
        },
        deleteDailySchedule: async (charId: string, date: string): Promise<void> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_DAILY_SCHEDULE)) return;
            const transaction = db.transaction(STORE_DAILY_SCHEDULE, 'readwrite');
            transaction.objectStore(STORE_DAILY_SCHEDULE).delete(`${charId}_${date}`);
        },
        getScheduleCoverImage: async (charId: string): Promise<string | null> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                if (!db.objectStoreNames.contains(STORE_DAILY_SCHEDULE)) { resolve(null); return; }
                const transaction = db.transaction(STORE_DAILY_SCHEDULE, 'readonly');
                const store = transaction.objectStore(STORE_DAILY_SCHEDULE);
                const req = store.openCursor(null, 'prev');
                req.onsuccess = () => {
                    const cursor = req.result;
                    if (cursor) {
                        const val = cursor.value as DailySchedule;
                        if (val.charId === charId && val.coverImage) {
                            resolve(val.coverImage);
                            return;
                        }
                        cursor.continue();
                    } else {
                        resolve(null);
                    }
                };
                req.onerror = () => reject(req.error);
            });
        },
    };
}
