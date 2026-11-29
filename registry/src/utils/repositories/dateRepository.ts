import type { StoryTheaterEntry, StoryTheaterPreset, StoryTheaterMask } from '../../types';
import { STORE_STORY_THEATERS, STORE_STORY_THEATER_PRESETS, STORE_STORY_THEATER_MASKS } from '../../registry/storeNames';

export function createDateRepository(openDB: () => Promise<IDBDatabase>) {
    return {
        // --- 见面 · 剧情剧场 ---
        getStoryTheaters: async (): Promise<StoryTheaterEntry[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_STORY_THEATERS)) return [];
            return new Promise((resolve, reject) => {
                const request = db.transaction(STORE_STORY_THEATERS, 'readonly').objectStore(STORE_STORY_THEATERS).getAll();
                request.onsuccess = () => resolve((request.result || []).sort((a: StoryTheaterEntry, b: StoryTheaterEntry) => b.updatedAt - a.updatedAt));
                request.onerror = () => reject(request.error);
            });
        },
        saveStoryTheater: async (entry: StoryTheaterEntry): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_STORY_THEATERS, 'readwrite');
            transaction.objectStore(STORE_STORY_THEATERS).put(entry);
            return new Promise((resolve, reject) => {
                transaction.oncomplete = () => resolve();
                transaction.onerror = () => reject(transaction.error);
                transaction.onabort = () => reject(transaction.error || new Error('saveStoryTheater aborted'));
            });
        },
        deleteStoryTheater: async (id: string): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_STORY_THEATERS, 'readwrite');
            transaction.objectStore(STORE_STORY_THEATERS).delete(id);
            return new Promise((resolve, reject) => {
                transaction.oncomplete = () => resolve();
                transaction.onerror = () => reject(transaction.error);
                transaction.onabort = () => reject(transaction.error || new Error('deleteStoryTheater aborted'));
            });
        },
        getStoryTheaterPresets: async (): Promise<StoryTheaterPreset[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_STORY_THEATER_PRESETS)) return [];
            return new Promise((resolve, reject) => {
                const request = db.transaction(STORE_STORY_THEATER_PRESETS, 'readonly').objectStore(STORE_STORY_THEATER_PRESETS).getAll();
                request.onsuccess = () => resolve((request.result || []).sort((a: StoryTheaterPreset, b: StoryTheaterPreset) => b.updatedAt - a.updatedAt));
                request.onerror = () => reject(request.error);
            });
        },
        saveStoryTheaterPreset: async (preset: StoryTheaterPreset): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_STORY_THEATER_PRESETS, 'readwrite');
            transaction.objectStore(STORE_STORY_THEATER_PRESETS).put(preset);
            return new Promise((resolve, reject) => {
                transaction.oncomplete = () => resolve();
                transaction.onerror = () => reject(transaction.error);
                transaction.onabort = () => reject(transaction.error || new Error('saveStoryTheaterPreset aborted'));
            });
        },
        deleteStoryTheaterPreset: async (id: string): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_STORY_THEATER_PRESETS, 'readwrite');
            transaction.objectStore(STORE_STORY_THEATER_PRESETS).delete(id);
        },
        getStoryTheaterMasks: async (): Promise<StoryTheaterMask[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_STORY_THEATER_MASKS)) return [];
            return new Promise((resolve, reject) => {
                const request = db.transaction(STORE_STORY_THEATER_MASKS, 'readonly').objectStore(STORE_STORY_THEATER_MASKS).getAll();
                request.onsuccess = () => resolve((request.result || []).sort((a: StoryTheaterMask, b: StoryTheaterMask) => b.updatedAt - a.updatedAt));
                request.onerror = () => reject(request.error);
            });
        },
        saveStoryTheaterMask: async (mask: StoryTheaterMask): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_STORY_THEATER_MASKS, 'readwrite');
            transaction.objectStore(STORE_STORY_THEATER_MASKS).put(mask);
            return new Promise((resolve, reject) => {
                transaction.oncomplete = () => resolve();
                transaction.onerror = () => reject(transaction.error);
                transaction.onabort = () => reject(transaction.error || new Error('saveStoryTheaterMask aborted'));
            });
        },
        deleteStoryTheaterMask: async (id: string): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_STORY_THEATER_MASKS, 'readwrite');
            transaction.objectStore(STORE_STORY_THEATER_MASKS).delete(id);
        },
    };
}
