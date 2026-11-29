import type { ChatTheme } from '../../types';
import { STORE_THEMES } from '../../registry/storeNames';

export function createAppearanceRepository(openDB: () => Promise<IDBDatabase>) {
    return {
        getThemes: async (): Promise<ChatTheme[]> => {
          const db = await openDB();
          return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_THEMES, 'readonly');
            const store = transaction.objectStore(STORE_THEMES);
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result || []);
            request.onerror = () => reject(request.error);
          });
        },
        saveTheme: async (theme: ChatTheme): Promise<void> => {
          const db = await openDB();
          // 同 saveAsset：等事务落盘，配额不足时把错误抛给调用方，别让主题「保存成功」是假的。
          return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_THEMES, 'readwrite');
            transaction.objectStore(STORE_THEMES).put(theme);
            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error);
            transaction.onabort = () => reject(transaction.error || new Error('saveTheme transaction aborted'));
          });
        },
        deleteTheme: async (id: string): Promise<void> => {
          const db = await openDB();
          const transaction = db.transaction(STORE_THEMES, 'readwrite');
          transaction.objectStore(STORE_THEMES).delete(id);
        },
    };
}
