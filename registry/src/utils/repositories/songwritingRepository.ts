import type { SongSheet } from '../../types';
import { STORE_SONGS } from '../../registry/storeNames';

export function createSongwritingRepository(openDB: () => Promise<IDBDatabase>) {
    return {
        // --- Songs (Songwriting App) ---
        getAllSongs: async (): Promise<SongSheet[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_SONGS)) return [];
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_SONGS, 'readonly');
                const store = transaction.objectStore(STORE_SONGS);
                const request = store.getAll();
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            });
        },
        saveSong: async (song: SongSheet): Promise<void> => {
            const db = await openDB();
            // 同 saveAsset：等事务落盘并把失败抛出去，配额不足时不再静默丢歌。
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_SONGS, 'readwrite');
                transaction.objectStore(STORE_SONGS).put(song);
                transaction.oncomplete = () => resolve();
                transaction.onerror = () => reject(transaction.error);
                transaction.onabort = () => reject(transaction.error || new Error('saveSong transaction aborted'));
            });
        },
        deleteSong: async (id: string): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_SONGS, 'readwrite');
            transaction.objectStore(STORE_SONGS).delete(id);
        },
    };
}
