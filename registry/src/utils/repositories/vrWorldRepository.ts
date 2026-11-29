import type { VRWorldNovel, VRLibraryCategory, VRNovelAnnotation, VRMusicRoomState, VRGuestbookState, VRScript, VRStagedPlay, VRLetter } from '../../types';
import { editLibrary, VR_LIBRARY_RECORD, type LibraryEdit } from '../vrWorld/library';
import { STORE_VR_NOVELS, STORE_VR_ANNOTATIONS, STORE_VR_MUSIC, STORE_VR_GUESTBOOK, STORE_VR_SCRIPTS, STORE_VR_PLAYS, STORE_VR_PRESETS, STORE_VR_LETTERS, STORE_VR_SETTINGS } from '../../registry/storeNames';

export function createVrWorldRepository(openDB: () => Promise<IDBDatabase>) {
    return {
        // --- VR World 「彼方」 全局小说库 ---
        getVRLibraryCategories: async (): Promise<VRLibraryCategory[]> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const req = db.transaction(STORE_VR_SETTINGS, 'readonly').objectStore(STORE_VR_SETTINGS).get(VR_LIBRARY_RECORD);
                req.onsuccess = () => resolve(req.result?.categories || []);
                req.onerror = () => reject(req.error);
            });
        },
        editVRLibrary: async (edit: LibraryEdit): Promise<void> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const tx = db.transaction([STORE_VR_SETTINGS, STORE_VR_NOVELS], 'readwrite');
                const settings = tx.objectStore(STORE_VR_SETTINGS), books = tx.objectStore(STORE_VR_NOVELS);
                const categoryRequest = settings.get(VR_LIBRARY_RECORD), novelRequest = books.getAll();
                let ready = 0;
                let failure: unknown;
                const apply = () => {
                    if (++ready !== 2) return;
                    try {
                        const result = editLibrary(categoryRequest.result?.categories || [], novelRequest.result || [], edit);
                        settings.put({ id: VR_LIBRARY_RECORD, categories: result.categories });
                        for (const novel of result.changed) books.put(novel);
                    } catch (error) { failure = error; tx.abort(); }
                };
                categoryRequest.onsuccess = apply;
                novelRequest.onsuccess = apply;
                tx.oncomplete = () => resolve();
                tx.onerror = tx.onabort = () => reject(failure || tx.error || new Error('书库分类保存失败'));
            });
        },
        getVRNovelSummaries: async (): Promise<import('../../types').VRWorldNovelSummary[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_VR_NOVELS)) return [];
            return new Promise((resolve, reject) => {
                const tx = db.transaction(STORE_VR_NOVELS, 'readonly');
                const summaries: import('../../types').VRWorldNovelSummary[] = [];
                const request = tx.objectStore(STORE_VR_NOVELS).openCursor();
                request.onsuccess = () => {
                    const cursor = request.result;
                    if (!cursor) { resolve(summaries); return; }
                    const { segments, ...metadata } = cursor.value as VRWorldNovel;
                    summaries.push({ ...metadata, segmentCount: segments.length });
                    cursor.continue();
                };
                request.onerror = () => reject(request.error);
                tx.onabort = () => reject(tx.error || new Error('书目读取中断'));
            });
        },
        getVRNovel: async (id: string): Promise<VRWorldNovel | undefined> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const tx = db.transaction(STORE_VR_NOVELS, 'readonly');
                const request = tx.objectStore(STORE_VR_NOVELS).get(id);
                request.onsuccess = () => resolve(request.result);
                request.onerror = () => reject(request.error);
                tx.onabort = () => reject(tx.error || new Error('书籍读取中断'));
            });
        },
        getVRNovels: async (): Promise<VRWorldNovel[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_VR_NOVELS)) return [];
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_VR_NOVELS, 'readonly');
                const request = transaction.objectStore(STORE_VR_NOVELS).getAll();
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            });
        },
        saveVRNovel: async (novel: VRWorldNovel): Promise<void> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_VR_NOVELS, 'readwrite');
                transaction.objectStore(STORE_VR_NOVELS).put(novel);
                transaction.oncomplete = () => resolve();
                transaction.onerror = transaction.onabort = () => reject(transaction.error || new Error('书籍保存失败'));
            });
        },
        deleteVRNovel: async (id: string): Promise<void> => {
            const db = await openDB();
            // 删书时连带删掉这本书的全部批注
            const annIds: string[] = await new Promise((resolve) => {
                if (!db.objectStoreNames.contains(STORE_VR_ANNOTATIONS)) return resolve([]);
                const tx = db.transaction(STORE_VR_ANNOTATIONS, 'readonly');
                const idx = tx.objectStore(STORE_VR_ANNOTATIONS).index('novelId');
                const req = idx.getAll(id);
                req.onsuccess = () => resolve((req.result || []).map((a: VRNovelAnnotation) => a.id));
                req.onerror = () => resolve([]);
            });
            const tx = db.transaction([STORE_VR_NOVELS, STORE_VR_ANNOTATIONS], 'readwrite');
            tx.objectStore(STORE_VR_NOVELS).delete(id);
            const annStore = tx.objectStore(STORE_VR_ANNOTATIONS);
            for (const aid of annIds) annStore.delete(aid);
        },
        // --- VR World 小说批注 ---
        getVRAnnotations: async (novelId?: string): Promise<VRNovelAnnotation[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_VR_ANNOTATIONS)) return [];
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_VR_ANNOTATIONS, 'readonly');
                const store = transaction.objectStore(STORE_VR_ANNOTATIONS);
                const request = novelId ? store.index('novelId').getAll(novelId) : store.getAll();
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => reject(request.error);
            });
        },
        saveVRAnnotation: async (annotation: VRNovelAnnotation): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_VR_ANNOTATIONS, 'readwrite');
            transaction.objectStore(STORE_VR_ANNOTATIONS).put(annotation);
        },
        deleteVRAnnotation: async (id: string): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_VR_ANNOTATIONS, 'readwrite');
            transaction.objectStore(STORE_VR_ANNOTATIONS).delete(id);
        },
        // --- 听歌房共享状态（单例 id='state'） ---
        getVRMusicRoom: async (): Promise<VRMusicRoomState | null> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_VR_MUSIC)) return null;
            return new Promise((resolve) => {
                const transaction = db.transaction(STORE_VR_MUSIC, 'readonly');
                const request = transaction.objectStore(STORE_VR_MUSIC).get('state');
                request.onsuccess = () => resolve(request.result || null);
                request.onerror = () => resolve(null);
            });
        },
        saveVRMusicRoom: async (state: VRMusicRoomState): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_VR_MUSIC, 'readwrite');
            transaction.objectStore(STORE_VR_MUSIC).put({ ...state, id: 'state' });
        },
        // --- 留言簿共享状态（单例 id='board'） ---
        getVRGuestbook: async (): Promise<VRGuestbookState | null> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_VR_GUESTBOOK)) return null;
            return new Promise((resolve) => {
                const transaction = db.transaction(STORE_VR_GUESTBOOK, 'readonly');
                const request = transaction.objectStore(STORE_VR_GUESTBOOK).get('board');
                request.onsuccess = () => resolve(request.result || null);
                request.onerror = () => resolve(null);
            });
        },
        saveVRGuestbook: async (state: VRGuestbookState): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_VR_GUESTBOOK, 'readwrite');
            // 不限存储条数：留言墙已支持每 50 条翻页，旧留言全部保留可翻看
            const messages = state.messages || [];
            transaction.objectStore(STORE_VR_GUESTBOOK).put({ ...state, id: 'board', messages });
        },
        /** Atomic append: concurrent visitors and system announcements cannot replace each other. */
        appendVRGuestbookMessages: async (messages: VRGuestbookState['messages']): Promise<void> => {
          const db = await openDB();
          return new Promise((resolve, reject) => {
            const tx = db.transaction(STORE_VR_GUESTBOOK, 'readwrite');
            const store = tx.objectStore(STORE_VR_GUESTBOOK);
            const request = store.get('board');
            request.onsuccess = () => {
              const board: VRGuestbookState = request.result || { id: 'board', messages: [], updatedAt: 0 };
              const ids = new Set(board.messages.map(m => m.id));
              const fresh = messages.filter(m => { if (ids.has(m.id)) return false; ids.add(m.id); return true; });
              if (fresh.length) store.put({ ...board, messages: [...board.messages, ...fresh], updatedAt: Date.now() });
            };
            tx.oncomplete = () => { if (typeof window !== 'undefined') window.dispatchEvent(new Event('vr-guestbook-updated')); resolve(); };
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error || new Error('留言未能保存'));
          });
        },
        clearVRGuestbook: async (): Promise<void> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_VR_GUESTBOOK)) return;
            const transaction = db.transaction(STORE_VR_GUESTBOOK, 'readwrite');
            transaction.objectStore(STORE_VR_GUESTBOOK).put({ id: 'board', messages: [], updatedAt: Date.now() });
        },
        /** Edit/delete against the latest board, without replacing concurrent posts. */
        editVRGuestbookMessage: async (id: string, content: string | null): Promise<void> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const tx = db.transaction(STORE_VR_GUESTBOOK, 'readwrite');
                const store = tx.objectStore(STORE_VR_GUESTBOOK);
                const request = store.get('board');
                request.onsuccess = () => {
                    const board = request.result as VRGuestbookState | undefined;
                    if (!board) return;
                    const messages = content === null
                        ? board.messages.filter(m => m.id !== id)
                        : board.messages.map(m => m.id === id ? { ...m, content } : m);
                    store.put({ ...board, messages, updatedAt: Date.now() });
                };
                tx.oncomplete = () => {
                    if (typeof window !== 'undefined') window.dispatchEvent(new Event('vr-guestbook-updated'));
                    resolve();
                };
                tx.onerror = () => reject(tx.error);
                tx.onabort = () => reject(tx.error);
            });
        },
        // --- 剧院·投稿剧本库 ---
        getVRScripts: async (): Promise<VRScript[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_VR_SCRIPTS)) return [];
            return new Promise((resolve) => {
                const request = db.transaction(STORE_VR_SCRIPTS, 'readonly').objectStore(STORE_VR_SCRIPTS).getAll();
                request.onsuccess = () => resolve((request.result || []).sort((a: VRScript, b: VRScript) => b.createdAt - a.createdAt));
                request.onerror = () => resolve([]);
            });
        },
        saveVRScript: async (script: VRScript): Promise<void> => {
            const db = await openDB();
            db.transaction(STORE_VR_SCRIPTS, 'readwrite').objectStore(STORE_VR_SCRIPTS).put(script);
        },
        deleteVRScript: async (id: string): Promise<void> => {
            const db = await openDB();
            db.transaction(STORE_VR_SCRIPTS, 'readwrite').objectStore(STORE_VR_SCRIPTS).delete(id);
        },
        // --- 剧院·历史舞台剧 ---
        getVRStagedPlays: async (): Promise<VRStagedPlay[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_VR_PLAYS)) return [];
            return new Promise((resolve) => {
                const request = db.transaction(STORE_VR_PLAYS, 'readonly').objectStore(STORE_VR_PLAYS).getAll();
                request.onsuccess = () => resolve((request.result || []).sort((a: VRStagedPlay, b: VRStagedPlay) => b.createdAt - a.createdAt));
                request.onerror = () => resolve([]);
            });
        },
        saveVRStagedPlay: async (play: VRStagedPlay): Promise<void> => {
            const db = await openDB();
            db.transaction(STORE_VR_PLAYS, 'readwrite').objectStore(STORE_VR_PLAYS).put(play);
        },
        deleteVRStagedPlay: async (id: string): Promise<void> => {
            const db = await openDB();
            db.transaction(STORE_VR_PLAYS, 'readwrite').objectStore(STORE_VR_PLAYS).delete(id);
        },
        // --- 剧院·用户自定义写作风格预设 ---
        getVRPresets: async (): Promise<any[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_VR_PRESETS)) return [];
            return new Promise((resolve) => {
                const request = db.transaction(STORE_VR_PRESETS, 'readonly').objectStore(STORE_VR_PRESETS).getAll();
                request.onsuccess = () => resolve(request.result || []);
                request.onerror = () => resolve([]);
            });
        },
        saveVRPreset: async (preset: { key: string; name: string; prompt: string; blurb?: string }): Promise<void> => {
            const db = await openDB();
            db.transaction(STORE_VR_PRESETS, 'readwrite').objectStore(STORE_VR_PRESETS).put(preset);
        },
        deleteVRPreset: async (key: string): Promise<void> => {
            const db = await openDB();
            db.transaction(STORE_VR_PRESETS, 'readwrite').objectStore(STORE_VR_PRESETS).delete(key);
        },
        // --- 邮局信件 ---
        getVRLetters: async (): Promise<VRLetter[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_VR_LETTERS)) return [];
            return new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE_VR_LETTERS, 'readonly');
                const request = transaction.objectStore(STORE_VR_LETTERS).getAll();
                request.onsuccess = () => resolve((request.result || []).sort((a: VRLetter, b: VRLetter) => b.createdAt - a.createdAt));
                request.onerror = () => reject(request.error);
            });
        },
        saveVRLetter: async (letter: VRLetter): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_VR_LETTERS, 'readwrite');
            transaction.objectStore(STORE_VR_LETTERS).put(letter);
        },
        saveVRLetters: async (letters: VRLetter[]): Promise<void> => {
            if (letters.length === 0) return;
            const db = await openDB();
            const transaction = db.transaction(STORE_VR_LETTERS, 'readwrite');
            const store = transaction.objectStore(STORE_VR_LETTERS);
            for (const l of letters) store.put(l);
            return new Promise((resolve, reject) => {
                transaction.oncomplete = () => resolve();
                transaction.onerror = () => reject(transaction.error);
            });
        },
        deleteVRLetter: async (id: string): Promise<void> => {
            const db = await openDB();
            const transaction = db.transaction(STORE_VR_LETTERS, 'readwrite');
            transaction.objectStore(STORE_VR_LETTERS).delete(id);
        },
        // --- 彼方独立 API + 调用记录（vr_settings 单例 store）---
        getVRApiConfig: async (): Promise<any | null> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_VR_SETTINGS)) return null;
            return new Promise((resolve) => {
                const tx = db.transaction(STORE_VR_SETTINGS, 'readonly');
                const req = tx.objectStore(STORE_VR_SETTINGS).get('api');
                req.onsuccess = () => resolve(req.result?.config ?? null);
                req.onerror = () => resolve(null);
            });
        },
        saveVRApiConfig: async (config: any | null): Promise<void> => {
            const db = await openDB();
            const tx = db.transaction(STORE_VR_SETTINGS, 'readwrite');
            tx.objectStore(STORE_VR_SETTINGS).put({ id: 'api', config: config ?? null });
        },
        getVRApiLog: async (): Promise<any[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_VR_SETTINGS)) return [];
            return new Promise((resolve) => {
                const tx = db.transaction(STORE_VR_SETTINGS, 'readonly');
                const req = tx.objectStore(STORE_VR_SETTINGS).get('apilog');
                req.onsuccess = () => resolve(req.result?.entries ?? []);
                req.onerror = () => resolve([]);
            });
        },
        setVRApiLog: async (entries: any[]): Promise<void> => {
            const db = await openDB();
            const tx = db.transaction(STORE_VR_SETTINGS, 'readwrite');
            tx.objectStore(STORE_VR_SETTINGS).put({ id: 'apilog', entries: (entries || []).slice(0, 120) });
        },
        appendVRApiLog: async (entry: any): Promise<void> => {
            const db = await openDB();
            const read = (): Promise<any[]> => new Promise((resolve) => {
                const tx = db.transaction(STORE_VR_SETTINGS, 'readonly');
                const req = tx.objectStore(STORE_VR_SETTINGS).get('apilog');
                req.onsuccess = () => resolve(req.result?.entries ?? []);
                req.onerror = () => resolve([]);
            });
            const cur = await read();
            cur.unshift(entry);
            const tx = db.transaction(STORE_VR_SETTINGS, 'readwrite');
            tx.objectStore(STORE_VR_SETTINGS).put({ id: 'apilog', entries: cur.slice(0, 120) });
        },
        clearVRApiLog: async (): Promise<void> => {
            const db = await openDB();
            const tx = db.transaction(STORE_VR_SETTINGS, 'readwrite');
            tx.objectStore(STORE_VR_SETTINGS).put({ id: 'apilog', entries: [] });
        },
        // 导入备份用：直接写回一条 vr_settings 原始记录（{id, ...}）。
        saveVRSettingRecord: async (record: any): Promise<void> => {
            if (!record || !record.id) return;
            const db = await openDB();
            const tx = db.transaction(STORE_VR_SETTINGS, 'readwrite');
            tx.objectStore(STORE_VR_SETTINGS).put(record);
        },
    };
}
