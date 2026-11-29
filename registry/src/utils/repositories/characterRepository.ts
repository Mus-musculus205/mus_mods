import type { CharacterProfile, CharacterGroup, CustomCreatorPart } from '../../types';
import { STORE_CHARACTERS, STORE_CHAR_GROUPS, STORE_CC_PARTS } from '../../registry/storeNames';

export function createCharacterRepository(openDB: () => Promise<IDBDatabase>) {
    return {
        getCharacter: async (id: string): Promise<CharacterProfile | undefined> => {
          const db = await openDB();
          return new Promise((resolve, reject) => {
            const request = db.transaction(STORE_CHARACTERS, 'readonly').objectStore(STORE_CHARACTERS).get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          });
        },
        getAllCharacters: async (): Promise<CharacterProfile[]> => {
          const db = await openDB();
          return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_CHARACTERS, 'readonly');
            const store = transaction.objectStore(STORE_CHARACTERS);
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result || []);
            request.onerror = () => reject(request.error);
          });
        },
        saveCharacter: async (character: CharacterProfile): Promise<void> => {
          const db = await openDB();
          // 等事务真正提交再 resolve —— 否则调用方 await 后立刻重读 DB 会拿到旧值 (情绪 buff 落库竞态根因).
          return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_CHARACTERS, 'readwrite');
            transaction.objectStore(STORE_CHARACTERS).put(character);
            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error);
            transaction.onabort = () => reject(transaction.error || new Error('saveCharacter aborted'));
          });
        },
        deleteCharacter: async (id: string): Promise<void> => {
          const db = await openDB();
          const transaction = db.transaction(STORE_CHARACTERS, 'readwrite');
          transaction.objectStore(STORE_CHARACTERS).delete(id);
        },
        // ---- 角色分组（神经链接"文件夹"，与群聊 groups 无关）----

        getCharacterGroups: async (): Promise<CharacterGroup[]> => {
          const db = await openDB();
          return new Promise((resolve, reject) => {
            if (!db.objectStoreNames.contains(STORE_CHAR_GROUPS)) {
              resolve([]);
              return;
            }
            const transaction = db.transaction(STORE_CHAR_GROUPS, 'readonly');
            const request = transaction.objectStore(STORE_CHAR_GROUPS).getAll();
            request.onsuccess = () => resolve(request.result || []);
            request.onerror = () => reject(request.error);
          });
        },
        saveCharacterGroup: async (group: CharacterGroup): Promise<void> => {
          const db = await openDB();
          return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_CHAR_GROUPS, 'readwrite');
            transaction.objectStore(STORE_CHAR_GROUPS).put(group);
            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error);
            transaction.onabort = () => reject(transaction.error || new Error('saveCharacterGroup aborted'));
          });
        },
        // 只删分组定义。组内角色的 groupId 回落由 OSContext.deleteCharacterGroup 负责
        // （角色 state 在 context 里，这里改了 DB 不改 state 会出现"删组后角色还挂在幽灵组里"）。
        deleteCharacterGroup: async (id: string): Promise<void> => {
          const db = await openDB();
          return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_CHAR_GROUPS, 'readwrite');
            transaction.objectStore(STORE_CHAR_GROUPS).delete(id);
            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error);
          });
        },
        // --- 捏脸系统自定义部件 ---
        getCustomCreatorParts: async (): Promise<CustomCreatorPart[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_CC_PARTS)) return [];
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_CC_PARTS, 'readonly');
                const request = transaction.objectStore(STORE_CC_PARTS).getAll();
                request.onsuccess = () => resolve((request.result || []).sort((a: CustomCreatorPart, b: CustomCreatorPart) => a.createdAt - b.createdAt));
                request.onerror = () => reject(request.error);
            });
        },
        saveCustomCreatorPart: async (part: CustomCreatorPart): Promise<void> => {
            const db = await openDB();
            // 同 saveAsset：等事务落盘并把失败抛出去，配额不足时不再静默丢部件。
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_CC_PARTS, 'readwrite');
                transaction.objectStore(STORE_CC_PARTS).put(part);
                transaction.oncomplete = () => resolve();
                transaction.onerror = () => reject(transaction.error);
                transaction.onabort = () => reject(transaction.error || new Error('saveCustomCreatorPart transaction aborted'));
            });
        },
        deleteCustomCreatorPart: async (id: string): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_CC_PARTS, 'readwrite');
            transaction.objectStore(STORE_CC_PARTS).delete(id);
        },
    };
}
