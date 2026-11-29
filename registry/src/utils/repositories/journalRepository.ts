import type { DiaryEntry } from '../../types';
import { STORE_DIARIES, STORE_JOURNAL_STICKERS } from '../../registry/storeNames';

export function createJournalRepository(openDB: () => Promise<IDBDatabase>) {
    return {
        getJournalStickers: async (): Promise<{name: string, url: string}[]> => {
          const db = await openDB();
          if (!db.objectStoreNames.contains(STORE_JOURNAL_STICKERS)) return [];
          return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_JOURNAL_STICKERS, 'readonly');
            const store = transaction.objectStore(STORE_JOURNAL_STICKERS);
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result || []);
            request.onerror = () => reject(request.error);
          });
        },
        saveJournalSticker: async (name: string, url: string): Promise<void> => {
          const db = await openDB();
          const transaction = db.transaction(STORE_JOURNAL_STICKERS, 'readwrite');
          transaction.objectStore(STORE_JOURNAL_STICKERS).put({ name, url });
        },
        deleteJournalSticker: async (name: string): Promise<void> => {
          const db = await openDB();
          const transaction = db.transaction(STORE_JOURNAL_STICKERS, 'readwrite');
          transaction.objectStore(STORE_JOURNAL_STICKERS).delete(name);
        },
        getDiariesByCharId: async (charId: string): Promise<DiaryEntry[]> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_DIARIES, 'readonly');
                const store = transaction.objectStore(STORE_DIARIES);
                const index = store.index('charId');
                const request = index.getAll(IDBKeyRange.only(charId));
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            });
        },
        saveDiary: async (diary: DiaryEntry): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_DIARIES, 'readwrite');
            transaction.objectStore(STORE_DIARIES).put(diary);
        },
        deleteDiary: async (id: string): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_DIARIES, 'readwrite');
            transaction.objectStore(STORE_DIARIES).delete(id);
        },
    };
}
