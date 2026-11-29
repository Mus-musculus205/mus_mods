import type { Message, GroupProfile } from '../../types';
import { STORE_MESSAGES, STORE_GROUPS } from '../../registry/storeNames';

export function createGroupChatRepository(openDB: () => Promise<IDBDatabase>) {
    return {
        getGroups: async (): Promise<GroupProfile[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_GROUPS)) return [];
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_GROUPS, 'readonly');
                const store = transaction.objectStore(STORE_GROUPS);
                const request = store.getAll();
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            });
        },
        saveGroup: async (group: GroupProfile): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_GROUPS, 'readwrite');
            transaction.objectStore(STORE_GROUPS).put(group);
        },
        deleteGroup: async (id: string): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_GROUPS, 'readwrite');
            transaction.objectStore(STORE_GROUPS).delete(id);
        },
        getGroupMessages: async (groupId: string): Promise<Message[]> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_MESSAGES, 'readonly');
                const store = transaction.objectStore(STORE_MESSAGES);
                const index = store.index('groupId');
                const request = index.getAll(IDBKeyRange.only(groupId));
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            });
        },
        getRecentGroupMessagesWithCount: async (groupId: string, limit: number): Promise<{ messages: Message[], totalCount: number }> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_MESSAGES, 'readonly');
                const store = transaction.objectStore(STORE_MESSAGES);
                const index = store.index('groupId');
                const countReq = index.count(IDBKeyRange.only(groupId));
                countReq.onsuccess = () => {
                    const totalCount = countReq.result;
                    const collected: Message[] = [];
                    const cursorReq = index.openCursor(IDBKeyRange.only(groupId), 'prev');
                    cursorReq.onsuccess = () => {
                        const cursor = cursorReq.result;
                        if (cursor && collected.length < limit) {
                            collected.push(cursor.value as Message);
                            cursor.continue();
                        } else {
                            resolve({ messages: collected.reverse(), totalCount });
                        }
                    };
                    cursorReq.onerror = () => reject(cursorReq.error);
                };
                countReq.onerror = () => reject(countReq.error);
            });
        },
    };
}
