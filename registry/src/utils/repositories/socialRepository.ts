import type { SocialPost } from '../../types';
import { STORE_SOCIAL_POSTS } from '../../registry/storeNames';

export function createSocialRepository(openDB: () => Promise<IDBDatabase>) {
    return {
        getSocialPosts: async (): Promise<SocialPost[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_SOCIAL_POSTS)) return [];
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_SOCIAL_POSTS, 'readonly');
                const store = transaction.objectStore(STORE_SOCIAL_POSTS);
                const request = store.getAll();
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            });
        },
        saveSocialPost: async (post: SocialPost): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_SOCIAL_POSTS, 'readwrite');
            transaction.objectStore(STORE_SOCIAL_POSTS).put(post);
        },
        deleteSocialPost: async (id: string): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_SOCIAL_POSTS, 'readwrite');
            transaction.objectStore(STORE_SOCIAL_POSTS).delete(id);
        },
        clearSocialPosts: async (): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_SOCIAL_POSTS, 'readwrite');
            transaction.objectStore(STORE_SOCIAL_POSTS).clear();
        },
    };
}
