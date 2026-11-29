import type { Anniversary, RoomTodo, RoomNote } from '../../types';
import { STORE_ANNIVERSARIES, STORE_ROOM_TODOS, STORE_ROOM_NOTES } from '../../registry/storeNames';

export function createRoomRepository(openDB: () => Promise<IDBDatabase>) {
    return {
        getAllAnniversaries: async (): Promise<Anniversary[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_ANNIVERSARIES)) return [];

            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_ANNIVERSARIES, 'readonly');
                const store = transaction.objectStore(STORE_ANNIVERSARIES);
                const request = store.getAll();
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            });
        },
        saveAnniversary: async (anniversary: Anniversary): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_ANNIVERSARIES, 'readwrite');
            transaction.objectStore(STORE_ANNIVERSARIES).put(anniversary);
        },
        deleteAnniversary: async (id: string): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_ANNIVERSARIES, 'readwrite');
            transaction.objectStore(STORE_ANNIVERSARIES).delete(id);
        },
        getRoomTodo: async (charId: string, date: string): Promise<RoomTodo | null> => {
            const db = await openDB();
            const id = `${charId}_${date}`;
            return new Promise((resolve, reject) => {
                if (!db.objectStoreNames.contains(STORE_ROOM_TODOS)) { resolve(null); return; }
                const transaction = db.transaction(STORE_ROOM_TODOS, 'readonly');
                const store = transaction.objectStore(STORE_ROOM_TODOS);
                const req = store.get(id);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => reject(req.error);
            });
        },
        saveRoomTodo: async (todo: RoomTodo): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_ROOM_TODOS, 'readwrite');
            transaction.objectStore(STORE_ROOM_TODOS).put(todo);
        },
        getRoomNotes: async (charId: string): Promise<RoomNote[]> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                if (!db.objectStoreNames.contains(STORE_ROOM_NOTES)) { resolve([]); return; }
                const transaction = db.transaction(STORE_ROOM_NOTES, 'readonly');
                const store = transaction.objectStore(STORE_ROOM_NOTES);
                const index = store.index('charId');
                const request = index.getAll(IDBKeyRange.only(charId));
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            });
        },
        saveRoomNote: async (note: RoomNote): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_ROOM_NOTES, 'readwrite');
            transaction.objectStore(STORE_ROOM_NOTES).put(note);
        },
        deleteRoomNote: async (id: string): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_ROOM_NOTES, 'readwrite');
            transaction.objectStore(STORE_ROOM_NOTES).delete(id);
        },
    };
}
