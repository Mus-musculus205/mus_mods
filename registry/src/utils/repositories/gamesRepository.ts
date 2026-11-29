import type { GameSession } from '../../types';
import { STORE_GAMES } from '../../registry/storeNames';

export function createGamesRepository(openDB: () => Promise<IDBDatabase>) {
    return {
        getAllGames: async (): Promise<GameSession[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_GAMES)) return [];
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_GAMES, 'readonly');
                const store = transaction.objectStore(STORE_GAMES);
                const request = store.getAll();
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            });
        },
        saveGame: async (game: GameSession): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_GAMES, 'readwrite');
            transaction.objectStore(STORE_GAMES).put(game);
        },
        deleteGame: async (id: string): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_GAMES, 'readwrite');
            transaction.objectStore(STORE_GAMES).delete(id);
        },
    };
}
