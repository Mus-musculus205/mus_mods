import type { Message } from '../../types';
import { STORE_MESSAGES, STORE_ASSETS } from '../../registry/storeNames';

function clearStaleMemoryMirror(transaction: IDBTransaction, charId: string, newId: number): void {
    const assets = transaction.objectStore(STORE_ASSETS);
    const key = `mp_hwm_v1_${charId}`;
    const request = assets.get(key);
    request.onsuccess = () => {
        const mirror = request.result?.data;
        const hwm = typeof mirror === 'number' ? mirror : Number(mirror?.msgId);
        if (Number.isFinite(hwm) && hwm >= newId) assets.delete(key);
    };
}

export function createChatRepository(openDB: () => Promise<IDBDatabase>) {
    return {
        /**
         * 获取角色的私聊消息。
         * @param includeProcessed 是否包含已被记忆宫殿处理的消息（默认 false，即自动过滤）。
         *                         记忆归档、批量总结等需要完整历史的场景应传 true。
         */
        getMessagesByCharId: async (charId: string, includeProcessed: boolean = false): Promise<Message[]> => {
          const db = await openDB();
          return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_MESSAGES, 'readonly');
            const store = transaction.objectStore(STORE_MESSAGES);
            const index = store.index('charId');
            const request = index.getAll(IDBKeyRange.only(charId));
            request.onsuccess = () => {
                let results = (request.result || []).filter((m: Message) => !m.groupId);
                // 记忆宫殿：过滤已处理的消息（高水位标记之前的），用向量记忆替代
                if (!includeProcessed) {
                    try {
                        const hwm = parseInt(localStorage.getItem(`mp_lastMsgId_${charId}`) || '0', 10);
                        if (hwm > 0) {
                            results = results.filter((m: Message) => m.id > hwm);
                        }
                    } catch {}
                }
                resolve(results);
            };
            request.onerror = () => reject(request.error);
          });
        },
        /**
         * 某个角色的聊天条数。走 charId 索引的 count()，**一条消息都不会被读出来**，
         * IndexedDB 只回一个数字。使用统计的规模档位用它，别拿 getMessagesByCharId
         * 去 length ——那会把整段聊天记录读进内存。
         */
        countMessagesByCharId: async (charId: string): Promise<number> => {
          const db = await openDB();
          return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_MESSAGES, 'readonly');
            const request = transaction.objectStore(STORE_MESSAGES).index('charId').count(IDBKeyRange.only(charId));
            request.onsuccess = () => resolve(request.result || 0);
            request.onerror = () => reject(request.error);
          });
        },
        // Performance: Load only the most recent N messages for a character
        getRecentMessagesByCharId: async (charId: string, limit: number, includeProcessed: boolean = false): Promise<Message[]> => {
          const db = await openDB();
          const hwm = includeProcessed ? 0 : (() => {
              try { return parseInt(localStorage.getItem(`mp_lastMsgId_${charId}`) || '0', 10) || 0; } catch { return 0; }
          })();
          return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_MESSAGES, 'readonly');
            const store = transaction.objectStore(STORE_MESSAGES);
            const index = store.index('charId');
            const collected: Message[] = [];
            const cursorReq = index.openCursor(IDBKeyRange.only(charId), 'prev');
            cursorReq.onsuccess = () => {
                const cursor = cursorReq.result;
                if (cursor && collected.length < limit) {
                    const m = cursor.value as Message;
                    if (!m.groupId && (includeProcessed || m.id > hwm)) collected.push(m);
                    cursor.continue();
                } else {
                    resolve(collected.reverse());
                }
            };
            cursorReq.onerror = () => reject(cursorReq.error);
          });
        },
        // DateApp 等按来源展示的轻量历史读取：用 charId 索引倒序扫，只收集目标 source 的最近 N 条。
        // 这样不会为了渲染见面阅读模式，把该角色全量聊天（含图片/base64消息）一次性 getAll 进内存。
        getRecentMessagesByCharIdAndSource: async (charId: string, source: string, limit: number, beforeId?: number): Promise<Message[]> => {
          const db = await openDB();
          return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_MESSAGES, 'readonly');
            const store = transaction.objectStore(STORE_MESSAGES);
            const index = store.index('charId');
            const collected: Message[] = [];
            const cursorReq = index.openCursor(IDBKeyRange.only(charId), 'prev');
            cursorReq.onsuccess = () => {
                const cursor = cursorReq.result;
                if (cursor && collected.length < limit) {
                    // Index duplicates are ordered by message primary key. Seek straight to
                    // the page boundary instead of deserializing every newer message again.
                    if (beforeId !== undefined && Number(cursor.primaryKey) >= beforeId) {
                        if (Number(cursor.primaryKey) > beforeId) cursor.continuePrimaryKey(charId, beforeId);
                        else cursor.continue();
                        return;
                    }
                    const m = cursor.value as Message;
                    if (!m.groupId && m.metadata?.source === source) collected.push(m);
                    cursor.continue();
                } else {
                    resolve(collected.reverse());
                }
            };
            cursorReq.onerror = () => reject(cursorReq.error);
          });
        },
        // 彼方动态专用：捞某角色全部 vr_card，不受"最近 N 条窗口"、记忆宫殿高水位
        // （mp_lastMsgId）、归档隐藏起点（char.hideBeforeMessageId）影响。
        // 这些机制只管「LLM 上下文能否看到」；彼方动态是用户自己的浏览界面，
        // 只要消息还在 IndexedDB 里就应当永远可见——哪怕它早被新聊天挤出聊天取数窗口、
        // 或被归档标记为「对 AI 隐藏」。（清空聊天会真删消息，删掉就没了——那是预期行为。）
        //
        // 性能：走 [charId, type] 复合索引直取 vr_card，成本只跟该角色 vr_card 条数相关，
        // 跟总消息量无关——上万条聊天的用户也不会把整段历史读进内存。
        getVRCardsByCharId: async (charId: string, limit?: number, accept: (message: Message) => boolean = () => true): Promise<Message[]> => {
          const db = await openDB();
          return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_MESSAGES, 'readonly');
            const store = transaction.objectStore(STORE_MESSAGES);
            if (store.indexNames.contains('charId_type') && limit === undefined) {
                const idx = store.index('charId_type');
                const req = idx.getAll(IDBKeyRange.only([charId, 'vr_card']));
                req.onsuccess = () => {
                    const results = (req.result || []).filter((m: Message) => !m.groupId && (m as any).metadata?.vrCard && accept(m));
                    resolve(results);
                };
                req.onerror = () => reject(req.error);
                return;
            }
            // 首页限量读取走倒序游标；旧库缺复合索引时回退 charId，默认最多 80 条。
            const indexed = store.indexNames.contains('charId_type');
            const index = store.index(indexed ? 'charId_type' : 'charId');
            const collected: Message[] = [];
            const cursorReq = index.openCursor(IDBKeyRange.only(indexed ? [charId, 'vr_card'] : charId), 'prev');
            cursorReq.onsuccess = () => {
                const cursor = cursorReq.result;
                if (cursor && collected.length < (limit ?? 80)) {
                    const m = cursor.value as Message;
                    if (!m.groupId && m.type === 'vr_card' && (m as any).metadata?.vrCard && accept(m)) collected.push(m);
                    cursor.continue();
                } else {
                    resolve(collected);
                }
            };
            cursorReq.onerror = () => reject(cursorReq.error);
          });
        },
        // UI 的可见性判断只需要 ID；游标逐条丢弃正文，避免把图片和全量聊天留在内存。
        getPrivateMessageRefs: async (charId: string, limit: number, afterId = 0): Promise<Pick<Message, 'id' | 'groupId'>[]> => {
          const db = await openDB();
          return new Promise((resolve, reject) => {
            const tx = db.transaction(STORE_MESSAGES, 'readonly');
            const refs: Pick<Message, 'id' | 'groupId'>[] = [];
            const req = tx.objectStore(STORE_MESSAGES).index('charId').openCursor(IDBKeyRange.only(charId), 'prev');
            req.onsuccess = () => {
              const cursor = req.result;
              if (!cursor || Number(cursor.primaryKey) <= afterId || refs.length >= limit) {
                resolve(refs.reverse());
                return;
              }
              const message = cursor.value as Message;
              if (!message.groupId) refs.push({ id: message.id });
              cursor.continue();
            };
            req.onerror = () => reject(req.error);
            tx.onabort = () => reject(tx.error || new Error('消息读取中断'));
          });
        },
        // UI 读取不受记忆水位影响。先按展示范围筛选，再凑满 N 条，避免见面/通话占满窗口。
        // totalCount 仍是廉价的索引计数上限；游标已取尽时，调用方用实际展示条数替代它。
        getRecentMessagesWithCount: async (charId: string, limit: number, accept?: (message: Message) => boolean): Promise<{ messages: Message[], totalCount: number }> => {
          const db = await openDB();
          return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_MESSAGES, 'readonly');
            const store = transaction.objectStore(STORE_MESSAGES);
            const index = store.index('charId');
            const countReq = index.count(IDBKeyRange.only(charId));
            countReq.onsuccess = () => {
                const totalCount = countReq.result;
                // Use reverse cursor to only collect the last N messages
                const collected: Message[] = [];
                const cursorReq = index.openCursor(IDBKeyRange.only(charId), 'prev');
                cursorReq.onsuccess = () => {
                    const cursor = cursorReq.result;
                    if (cursor && collected.length < limit) {
                        const m = cursor.value as Message;
                        if (!m.groupId && (!accept || accept(m))) collected.push(m);
                        cursor.continue();
                    } else {
                        resolve({ messages: collected.reverse(), totalCount });
                    }
                };
                cursorReq.onerror = () => reject(cursorReq.error);
            };
            countReq.onerror = () => reject(countReq.error);
          });
        },
        // Get all messages for a character from a given message ID onward (for hideBeforeMessageId)
        getMessagesFromId: async (charId: string, fromId: number): Promise<{ messages: Message[], totalCount: number }> => {
          const db = await openDB();
          return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_MESSAGES, 'readonly');
            const store = transaction.objectStore(STORE_MESSAGES);
            const index = store.index('charId');
            const collected: Message[] = [];
            const cursorReq = index.openCursor(IDBKeyRange.only(charId), 'prev');
            cursorReq.onsuccess = () => {
                const cursor = cursorReq.result;
                if (cursor && Number(cursor.primaryKey) >= fromId) {
                    const m = cursor.value as Message;
                    if (!m.groupId && m.id >= fromId) {
                        collected.push(m);
                    }
                    cursor.continue();
                } else {
                    resolve({ messages: collected.reverse(), totalCount: collected.length });
                }
            };
            cursorReq.onerror = () => reject(cursorReq.error);
          });
        },
        saveMessage: async (msg: Omit<Message, 'id' | 'timestamp'> & { timestamp?: number }): Promise<number> => {
          const db = await openDB();
          return new Promise((resolve, reject) => {
              const transaction = db.transaction([STORE_MESSAGES, STORE_ASSETS], 'readwrite');
              const store = transaction.objectStore(STORE_MESSAGES);
              const timestamp = typeof msg.timestamp === 'number' ? msg.timestamp : Date.now();
              const { timestamp: _ignored, ...payload } = msg;
              const request = store.add({ ...payload, timestamp });
              request.onsuccess = () => clearStaleMemoryMirror(transaction, msg.charId, request.result as number);
              // request 成功后事务仍可能回滚。主动消息通知和定时任务销账都必须等提交。
              transaction.oncomplete = () => {
                  const newId = request.result as number;
                  // 水位线自愈：新消息的自增 id 必然大于既有一切消息 id，也就必然大于水位线
                  // （水位线本身是某条旧消息的 id）。出现 newId ≤ 水位线，说明水位与消息
                  // ID 序列不一致（例如清库/恢复后的残留）。镜像已在同事务内清理，提交后
                  // 再清本地值，避免新消息从 AI 上下文消失（请求只剩 system → 上游 400）。
                  try {
                      const staleKeys = [`mp_lastMsgId_${msg.charId}`];
                      if (msg.groupId) staleKeys.push(`mp_lastMsgId_group_${msg.groupId}`);
                      for (const key of staleKeys) {
                          const hwm = parseInt(localStorage.getItem(key) || '0', 10) || 0;
                          if (hwm >= newId) localStorage.removeItem(key);
                      }
                  } catch { /* localStorage 不可用时静默跳过 */ }
                  resolve(newId);
              };
              request.onerror = () => reject(request.error);
              transaction.onerror = () => reject(transaction.error || new Error('消息未能保存'));
              transaction.onabort = () => reject(transaction.error || new Error('消息未能保存'));
          });
        },
        /** One persisted message per logical delivery, including retries after a tab closes. */
        saveMessageOnce: async (deliveryId: string, msg: Omit<Message, 'id' | 'timestamp'> & { timestamp?: number }): Promise<number> => {
          const db = await openDB();
          return new Promise((resolve, reject) => {
            const tx = db.transaction([STORE_MESSAGES, STORE_ASSETS], 'readwrite');
            const store = tx.objectStore(STORE_MESSAGES);
            let savedId = 0;
            let inserted = false;
            const cursorRequest = store.index('charId').openCursor(IDBKeyRange.only(msg.charId), 'prev');
            cursorRequest.onsuccess = () => {
              const cursor = cursorRequest.result;
              if (cursor) {
                if (cursor.value.metadata?.deliveryId === deliveryId) { savedId = cursor.value.id; return; }
                cursor.continue(); return;
              }
              const request = store.add({ ...msg, timestamp: msg.timestamp ?? Date.now(), metadata: { ...msg.metadata, deliveryId } });
              request.onsuccess = () => {
                savedId = request.result as number;
                inserted = true;
                clearStaleMemoryMirror(tx, msg.charId, savedId);
              };
            };
            tx.oncomplete = () => {
              if (inserted) {
                try {
                  for (const key of [`mp_lastMsgId_${msg.charId}`, ...(msg.groupId ? [`mp_lastMsgId_group_${msg.groupId}`] : [])]) {
                    if (parseInt(localStorage.getItem(key) || '0', 10) >= savedId) localStorage.removeItem(key);
                  }
                } catch { /* message was committed even if browser preferences are unavailable */ }
              }
              resolve(savedId);
            };
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error || new Error('消息未能保存'));
          });
        },
        updateMessage: async (id: number, content: string): Promise<void> => {
          const db = await openDB();
          const transaction = db.transaction(STORE_MESSAGES, 'readwrite');
          const store = transaction.objectStore(STORE_MESSAGES);

          // 同 saveAsset：等事务落盘再 resolve。put 发完就 resolve 的话，配额不足
          // （iOS Safari 常见）时改写静默丢失，界面上还是新内容、库里却是旧的。
          return new Promise((resolve, reject) => {
              const req = store.get(id);
              req.onsuccess = () => {
                  const data = req.result as Message;
                  if (data) {
                      data.content = content;
                      store.put(data);
                  } else {
                      reject(new Error('Message not found'));
                  }
              };
              req.onerror = () => reject(req.error);
              transaction.oncomplete = () => resolve();
              transaction.onerror = () => reject(transaction.error);
              transaction.onabort = () => reject(transaction.error || new Error('updateMessage transaction aborted'));
          });
        },
        getMessageById: async (id: number): Promise<Message | null> => {
          const db = await openDB();
          return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_MESSAGES, 'readonly');
            const request = transaction.objectStore(STORE_MESSAGES).get(id);
            request.onsuccess = () => resolve((request.result as Message | undefined) || null);
            request.onerror = () => reject(request.error);
          });
        },
        findImageMessageByUrl: async (charId: string, url: string): Promise<Message | null> => {
          const db = await openDB();
          return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_MESSAGES, 'readonly');
            const request = transaction.objectStore(STORE_MESSAGES).index('charId').openCursor(IDBKeyRange.only(charId));
            request.onsuccess = () => {
              const cursor = request.result;
              if (!cursor) {
                resolve(null);
                return;
              }
              const message = cursor.value as Message;
              if (!message.groupId && message.type === 'image' && message.content === url) {
                resolve(message);
                return;
              }
              cursor.continue();
            };
            request.onerror = () => reject(request.error);
          });
        },
        updateMessageMetadata: async (id: number, updater: (prev: any) => any): Promise<void> => {
          const db = await openDB();
          const transaction = db.transaction(STORE_MESSAGES, 'readwrite');
          const store = transaction.objectStore(STORE_MESSAGES);

          return new Promise((resolve, reject) => {
              const req = store.get(id);
              req.onsuccess = () => {
                  const data = req.result as Message | undefined;
                  if (data) {
                      (data as any).metadata = updater((data as any).metadata);
                      store.put(data);
                      resolve();
                  } else {
                      reject(new Error('Message not found'));
                  }
              };
              req.onerror = () => reject(req.error);
          });
        },
        deleteMessage: async (id: number): Promise<void> => {
          const { preserveContentFavoritesBeforeMessageDeletion } = await import('../contentFavorites');
          await preserveContentFavoritesBeforeMessageDeletion({ ids: [id] });
          const db = await openDB();
          return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_MESSAGES, 'readwrite');
            transaction.objectStore(STORE_MESSAGES).delete(id);
            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error);
            transaction.onabort = () => reject(transaction.error || new Error('deleteMessage aborted'));
          });
        },
        deleteMessages: async (ids: number[]): Promise<void> => {
            if (!ids.length) return;
            const { preserveContentFavoritesBeforeMessageDeletion } = await import('../contentFavorites');
            await preserveContentFavoritesBeforeMessageDeletion({ ids });
            const db = await openDB();
            const transaction = db.transaction(STORE_MESSAGES, 'readwrite');
            const store = transaction.objectStore(STORE_MESSAGES);
            ids.forEach(id => store.delete(id));
            return new Promise((resolve) => {
                transaction.oncomplete = () => resolve();
            });
        },
        clearMessages: async (charId: string): Promise<void> => {
          const { preserveContentFavoritesBeforeMessageDeletion } = await import('../contentFavorites');
          await preserveContentFavoritesBeforeMessageDeletion({ charId });
          const db = await openDB();
          return new Promise((resolve, reject) => {
            const transaction = db.transaction(STORE_MESSAGES, 'readwrite');
            const store = transaction.objectStore(STORE_MESSAGES);
            const index = store.index('charId');
            const request = index.openCursor(IDBKeyRange.only(charId));

            request.onsuccess = () => {
              const cursor = request.result;
              if (cursor) {
                  const m = cursor.value as Message;
                  if (!m.groupId) {
                      store.delete(cursor.primaryKey);
                  }
                  cursor.continue();
              }
            };
            request.onerror = () => reject(request.error);
            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error);
            transaction.onabort = () => reject(transaction.error || new Error('clearMessages aborted'));
          });
        },
    };
}
