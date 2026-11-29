import type { ScheduledMessage } from '../scheduledMessage';
import { STORE_SCHEDULED } from '../../registry/storeNames';

export function createProactiveRepository(openDB: () => Promise<IDBDatabase>) {
    return {
        saveScheduledMessage: async (msg: ScheduledMessage): Promise<void> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_SCHEDULED, 'readwrite');
                transaction.objectStore(STORE_SCHEDULED).put(msg);
                transaction.oncomplete = () => resolve();
                transaction.onerror = () => reject(transaction.error || new Error('定时消息未能保存'));
                transaction.onabort = () => reject(transaction.error || new Error('定时消息未能保存'));
            });
        },
        getDueScheduledMessages: async (charId: string): Promise<ScheduledMessage[]> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_SCHEDULED, 'readonly');
                const store = transaction.objectStore(STORE_SCHEDULED);
                const index = store.index('charId');
                const request = index.getAll(IDBKeyRange.only(charId));
                request.onsuccess = () => {
                    const all = request.result as ScheduledMessage[];
                    const now = Date.now();
                    const due = all.filter(m => m.dueAt <= now);
                    resolve(due);
                };
                request.onerror = () => reject(request.error);
            });
        },
        deleteScheduledMessage: async (id: string): Promise<void> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_SCHEDULED, 'readwrite');
                transaction.objectStore(STORE_SCHEDULED).delete(id);
                transaction.oncomplete = () => resolve();
                transaction.onerror = () => reject(transaction.error || new Error('定时消息未能删除'));
                transaction.onabort = () => reject(transaction.error || new Error('定时消息未能删除'));
            });
        },
    };
}
