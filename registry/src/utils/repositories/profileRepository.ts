import type { UserProfile } from '../../types';
import { STORE_USER } from '../../registry/storeNames';

export function createProfileRepository(openDB: () => Promise<IDBDatabase>) {
    return {
        saveUserProfile: async (profile: UserProfile): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_USER, 'readwrite');
            transaction.objectStore(STORE_USER).put({ ...profile, id: 'me' });
        },
        getUserProfile: async (): Promise<UserProfile | null> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_USER, 'readonly');
                const store = transaction.objectStore(STORE_USER);
                const request = store.get('me');
                request.onsuccess = () => {
                    if (request.result) {
                        const { id, ...profile } = request.result;
                        resolve(profile as UserProfile);
                    } else {
                        resolve(null);
                    }
                };
                request.onerror = () => reject(request.error);
            });
        },
    };
}
