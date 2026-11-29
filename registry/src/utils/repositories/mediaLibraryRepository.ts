import type { GalleryImage, Emoji, EmojiCategory } from '../../types';
import { STORE_EMOJIS, STORE_EMOJI_CATEGORIES, STORE_GALLERY } from '../../registry/storeNames';

const SULLY_CATEGORY_ID = 'cat_sully_exclusive';

const SULLY_PRESET_EMOJIS = [
    { name: 'Sully晚安', url: 'https://cdn.jsdelivr.net/gh/qegj567-cloud/SullyOS-assets@main/bgm/SULLY/night.png', categoryId: SULLY_CATEGORY_ID },
    { name: 'Sully无语', url: 'https://cdn.jsdelivr.net/gh/qegj567-cloud/SullyOS-assets@main/bgm/SULLY/w.png', categoryId: SULLY_CATEGORY_ID },
    { name: 'Sully偷看', url: 'https://cdn.jsdelivr.net/gh/qegj567-cloud/SullyOS-assets@main/bgm/SULLY/see.png', categoryId: SULLY_CATEGORY_ID },
    { name: 'Sully打气', url: 'https://cdn.jsdelivr.net/gh/qegj567-cloud/SullyOS-assets@main/bgm/SULLY/fight.png', categoryId: SULLY_CATEGORY_ID },
    { name: 'Sully生气', url: 'https://cdn.jsdelivr.net/gh/qegj567-cloud/SullyOS-assets@main/bgm/SULLY/an.png', categoryId: SULLY_CATEGORY_ID },
    { name: 'Sully疑惑', url: 'https://cdn.jsdelivr.net/gh/qegj567-cloud/SullyOS-assets@main/bgm/SULLY/sDN.png', categoryId: SULLY_CATEGORY_ID },
    { name: 'Sully道歉', url: 'https://cdn.jsdelivr.net/gh/qegj567-cloud/SullyOS-assets@main/bgm/SULLY/sorry.png', categoryId: SULLY_CATEGORY_ID },
    { name: 'Sully等你消息', url: 'https://cdn.jsdelivr.net/gh/qegj567-cloud/SullyOS-assets@main/bgm/SULLY/wait.png', categoryId: SULLY_CATEGORY_ID },
];

export function createMediaLibraryRepository(openDB: () => Promise<IDBDatabase>) {
    const repository = {
        getEmojis: async (): Promise<Emoji[]> => {
          const db = await openDB();
          return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_EMOJIS, 'readonly');
            const store = transaction.objectStore(STORE_EMOJIS);
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result || []);
            request.onerror = () => reject(request.error);
          });
        },
        saveEmoji: async (name: string, url: string, categoryId?: string): Promise<void> => {
          const db = await openDB();
          // 同 saveAsset：等事务真正落盘并把失败抛出去。发完 put 就返回的话，配额不足
          // （iOS Safari 常见）时写入静默丢失，「一键优化」还会照报「已转 N 张」。
          return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_EMOJIS, 'readwrite');
            transaction.objectStore(STORE_EMOJIS).put({ name, url, categoryId });
            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error);
            transaction.onabort = () => reject(transaction.error || new Error('saveEmoji transaction aborted'));
          });
        },
        deleteEmoji: async (name: string): Promise<void> => {
          const db = await openDB();
          const transaction = db.transaction(STORE_EMOJIS, 'readwrite');
          transaction.objectStore(STORE_EMOJIS).delete(name);
        },
        // 表情包重命名: name 是主键, 改名 = 删旧键 + 写新键 (保留 url / categoryId)。
        // 新名为空、与旧名相同、或已被占用都会抛错, 让调用方提示用户。
        renameEmoji: async (oldName: string, newName: string): Promise<void> => {
          const trimmed = newName.trim();
          if (!trimmed) throw new Error('表情包名称不能为空');
          if (trimmed === oldName) return;
          const db = await openDB();
          return new Promise((resolve, reject) => {
            const tx = db.transaction(STORE_EMOJIS, 'readwrite');
            const store = tx.objectStore(STORE_EMOJIS);
            const getReq = store.get(oldName);
            getReq.onsuccess = () => {
              const record = getReq.result as Emoji | undefined;
              if (!record) { reject(new Error('未找到要重命名的表情包')); return; }
              const dupReq = store.get(trimmed);
              dupReq.onsuccess = () => {
                if (dupReq.result) { reject(new Error('已存在同名表情包')); return; }
                store.delete(oldName);
                store.put({ ...record, name: trimmed });
              };
              dupReq.onerror = () => reject(dupReq.error);
            };
            getReq.onerror = () => reject(getReq.error);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error);
          });
        },
        getEmojiCategories: async (): Promise<EmojiCategory[]> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                if (!db.objectStoreNames.contains(STORE_EMOJI_CATEGORIES)) {
                    resolve([]);
                    return;
                }
                const transaction = db.transaction(STORE_EMOJI_CATEGORIES, 'readonly');
                const store = transaction.objectStore(STORE_EMOJI_CATEGORIES);
                const request = store.getAll();
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            });
        },
        saveEmojiCategory: async (category: EmojiCategory): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_EMOJI_CATEGORIES, 'readwrite');
            transaction.objectStore(STORE_EMOJI_CATEGORIES).put(category);
        },
        deleteEmojiCategory: async (id: string): Promise<void> => {
            const db = await openDB();
            const tx = db.transaction([STORE_EMOJI_CATEGORIES, STORE_EMOJIS], 'readwrite');
            tx.objectStore(STORE_EMOJI_CATEGORIES).delete(id);
            const emojiStore = tx.objectStore(STORE_EMOJIS);
            const request = emojiStore.getAll();
            request.onsuccess = () => {
                const allEmojis = request.result as Emoji[];
                allEmojis.forEach(e => {
                    if (e.categoryId === id) {
                        emojiStore.delete(e.name);
                    }
                });
            };
            return new Promise((resolve, reject) => {
                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(tx.error);
            });
        },
        // 「幽灵表情包」清理：删角色不会级联清理表情分类，导致只对已删角色可见的
        // 专属分类在单聊面板里被过滤掉（看不到也删不掉），却仍会出现在群聊表情面板
        // 和 AI 提示词里。按「现存角色 id 白名单」做三件事：
        //   1. 分类绑定里指向已删角色的 id → 剔除（部分失效只修绑定，不动表情）
        //   2. 剔除后一个角色都不剩的非系统分类 → 整个删除，连同分类下所有表情
        //   3. categoryId 指向已不存在分类的表情 → 删除（无主表情）
        // dryRun=true 只扫描统计、不落库，供 UI 做「先扫描再确认」。
        cleanupEmojiResidue: async (
            validCharacterIds: string[],
            options: { dryRun?: boolean } = {}
        ): Promise<{
            removedCategories: { id: string; name: string }[];
            fixedCategories: { id: string; name: string }[];
            removedEmojiCount: number;
        }> => {
            const validIds = new Set(validCharacterIds);
            const [categories, emojis] = await Promise.all([repository.getEmojiCategories(), repository.getEmojis()]);

            const removedCategories: { id: string; name: string }[] = [];
            const fixedCategories: EmojiCategory[] = [];
            for (const cat of categories) {
                if (!cat.allowedCharacterIds || cat.allowedCharacterIds.length === 0) continue; // 全员可见，不动
                const alive = cat.allowedCharacterIds.filter(cid => validIds.has(cid));
                if (alive.length === cat.allowedCharacterIds.length) continue; // 绑定全部有效
                if (alive.length === 0 && !cat.isSystem) {
                    removedCategories.push({ id: cat.id, name: cat.name });
                } else {
                    // 系统分类绑定全失效时也走这里：清空绑定回落「全员可见」，绝不删系统分类
                    fixedCategories.push({ ...cat, allowedCharacterIds: alive });
                }
            }

            const removedCatIds = new Set(removedCategories.map(c => c.id));
            const remainingCatIds = new Set(categories.map(c => c.id).filter(id => !removedCatIds.has(id)));
            const emojisToDelete = emojis.filter(e => e.categoryId && !remainingCatIds.has(e.categoryId));

            if (!options.dryRun && (removedCategories.length || fixedCategories.length || emojisToDelete.length)) {
                const db = await openDB();
                const tx = db.transaction([STORE_EMOJI_CATEGORIES, STORE_EMOJIS], 'readwrite');
                const catStore = tx.objectStore(STORE_EMOJI_CATEGORIES);
                const emojiStore = tx.objectStore(STORE_EMOJIS);
                removedCategories.forEach(c => catStore.delete(c.id));
                fixedCategories.forEach(c => catStore.put(c));
                emojisToDelete.forEach(e => emojiStore.delete(e.name));
                await new Promise<void>((resolve, reject) => {
                    tx.oncomplete = () => resolve();
                    tx.onerror = () => reject(tx.error);
                    tx.onabort = () => reject(tx.error);
                });
            }

            return {
                removedCategories,
                fixedCategories: fixedCategories.map(c => ({ id: c.id, name: c.name })),
                removedEmojiCount: emojisToDelete.length,
            };
        },
        initializeEmojiData: async (): Promise<void> => {
            const cats = await repository.getEmojiCategories();
            // 巧妙利用 UI 强制保留 default 分类的特性：
            // 只要初始化过一次，cats.length 至少为 1（必然包含 default）。
            // 只有全量清空的首次安装，cats.length 才为 0。这样无需 localStorage 即可避免内置分类无限复活。
            if (cats.length === 0) {
                await repository.saveEmojiCategory({ id: 'default', name: '默认', isSystem: true });
                // 去掉 isSystem 标记，允许用户在 UI 里直接删除此分类
                await repository.saveEmojiCategory({ id: SULLY_CATEGORY_ID, name: 'Sully 专属', isSystem: false });
                const db = await openDB();
                const tx = db.transaction(STORE_EMOJIS, 'readwrite');
                const store = tx.objectStore(STORE_EMOJIS);
                SULLY_PRESET_EMOJIS.forEach(emoji => store.put(emoji));
                await new Promise(resolve => { tx.oncomplete = resolve; });
            }
        },
        saveGalleryImage: async (img: GalleryImage): Promise<void> => {
            const db = await openDB();
            // 同 saveAsset：等事务落盘并把失败抛出去，配额不足时不再静默丢图。
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_GALLERY, 'readwrite');
                transaction.objectStore(STORE_GALLERY).put(img);
                transaction.oncomplete = () => resolve();
                transaction.onerror = () => reject(transaction.error);
                transaction.onabort = () => reject(transaction.error || new Error('saveGalleryImage transaction aborted'));
            });
        },
        getGalleryImages: async (charId?: string): Promise<GalleryImage[]> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_GALLERY, 'readonly');
                const store = transaction.objectStore(STORE_GALLERY);
                let request;
                if (charId) {
                    const index = store.index('charId');
                    request = index.getAll(IDBKeyRange.only(charId));
                } else {
                    request = store.getAll();
                }
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            });
        },
        getGalleryImageById: async (id: string): Promise<GalleryImage | null> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_GALLERY, 'readonly');
                const request = transaction.objectStore(STORE_GALLERY).get(id);
                request.onsuccess = () => resolve((request.result as GalleryImage | undefined) || null);
                request.onerror = () => reject(request.error);
            });
        },
        findGalleryImageBySourceMessageId: async (charId: string, messageId: number): Promise<GalleryImage | null> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_GALLERY, 'readonly');
                const request = transaction.objectStore(STORE_GALLERY).index('charId').openCursor(IDBKeyRange.only(charId));
                request.onsuccess = () => {
                    const cursor = request.result;
                    if (!cursor) {
                        resolve(null);
                        return;
                    }
                    const image = cursor.value as GalleryImage;
                    if (image.sourceMessageId === messageId) {
                        resolve(image);
                        return;
                    }
                    cursor.continue();
                };
                request.onerror = () => reject(request.error);
            });
        },
        findGalleryImageByUrl: async (charId: string, url: string): Promise<GalleryImage | null> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_GALLERY, 'readonly');
                const request = transaction.objectStore(STORE_GALLERY).index('charId').openCursor(IDBKeyRange.only(charId));
                request.onsuccess = () => {
                    const cursor = request.result;
                    if (!cursor) {
                        resolve(null);
                        return;
                    }
                    const image = cursor.value as GalleryImage;
                    if (image.url === url) {
                        resolve(image);
                        return;
                    }
                    cursor.continue();
                };
                request.onerror = () => reject(request.error);
            });
        },
        updateGalleryImageReview: async (id: string, review: string): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_GALLERY, 'readwrite');
            const store = transaction.objectStore(STORE_GALLERY);
            return new Promise((resolve, reject) => {
                const req = store.get(id);
                req.onsuccess = () => {
                    const data = req.result as GalleryImage;
                    if (data) {
                        data.review = review;
                        data.reviewTimestamp = Date.now();
                        store.put(data);
                        resolve();
                    } else reject(new Error('Image not found'));
                };
                req.onerror = () => reject(req.error);
            });
        },
        deleteGalleryImage: async (id: string): Promise<void> => {
            const { preserveContentFavoritesBeforeGalleryDeletion } = await import('../contentFavorites');
            await preserveContentFavoritesBeforeGalleryDeletion({ ids: [id] });
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_GALLERY, 'readwrite');
                transaction.objectStore(STORE_GALLERY).delete(id);
                transaction.oncomplete = () => resolve();
                transaction.onerror = () => reject(transaction.error);
                transaction.onabort = () => reject(transaction.error || new Error('deleteGalleryImage aborted'));
            });
        },
    };
    return repository;
}
