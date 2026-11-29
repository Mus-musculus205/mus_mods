import { orderWorldEpisodes } from '../worldHome/episodeOrder';
import type { Message, WorldProfile, WorldEpisode } from '../../types';
import { STORE_MESSAGES, STORE_WORLDS, STORE_WORLD_EPISODES } from '../../registry/storeNames';

const normalizeWorldRelationships = (world: WorldProfile): WorldProfile => {
    const rels = world.relationships || [];
    if (!rels.some((r: any) => r.aId !== undefined)) return world;
    const out: WorldProfile['relationships'] = [];
    const has = (fromId: string, toId: string) => out.some(r => r.fromId === fromId && r.toId === toId);
    for (const r of rels as any[]) {
        if (r.aId !== undefined && r.bId !== undefined) {
            if (!has(r.aId, r.bId)) out.push({ fromId: r.aId, toId: r.bId, label: r.label, value: r.value ?? 50 });
            if (!has(r.bId, r.aId)) out.push({ fromId: r.bId, toId: r.aId, label: r.label, value: r.value ?? 50 });
        } else if (r.fromId !== undefined && r.toId !== undefined && !has(r.fromId, r.toId)) {
            out.push(r);
        }
    }
    return { ...world, relationships: out };
};

export function createWorldHomeRepository(openDB: () => Promise<IDBDatabase>) {
    return {
        // --- 家园（世界定义 + 演绎历史）---
        getWorlds: async (): Promise<WorldProfile[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_WORLDS)) return [];
            return new Promise((resolve, reject) => {
                const request = db.transaction(STORE_WORLDS, 'readonly').objectStore(STORE_WORLDS).getAll();
                request.onsuccess = () => resolve((request.result || []).map(normalizeWorldRelationships).sort((a: WorldProfile, b: WorldProfile) => b.updatedAt - a.updatedAt));
                request.onerror = () => reject(request.error);
            });
        },
        getWorld: async (id: string): Promise<WorldProfile | null> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_WORLDS)) return null;
            return new Promise((resolve, reject) => {
                const request = db.transaction(STORE_WORLDS, 'readonly').objectStore(STORE_WORLDS).get(id);
                request.onsuccess = () => resolve(request.result ? normalizeWorldRelationships(request.result) : null);
                request.onerror = () => reject(request.error);
            });
        },
        saveWorld: async (world: WorldProfile): Promise<void> => {
            const db = await openDB();
            const tx = db.transaction(STORE_WORLDS, 'readwrite');
            tx.objectStore(STORE_WORLDS).put(world);
            return new Promise((resolve, reject) => {
                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(tx.error);
            });
        },
        /** Apply UI changes against the latest persisted world without rolling back engine progress. */
        updateWorld: async (id: string, patch: Partial<WorldProfile> | ((current: WorldProfile) => Partial<WorldProfile>)): Promise<void> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const tx = db.transaction(STORE_WORLDS, 'readwrite');
                const store = tx.objectStore(STORE_WORLDS);
                const request = store.get(id);
                request.onsuccess = () => {
                    if (!request.result) return;
                    const current = request.result as WorldProfile;
                    store.put({ ...current, ...(typeof patch === 'function' ? patch(current) : patch), id });
                };
                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(tx.error);
                tx.onabort = () => reject(tx.error);
            });
        },
        deleteWorld: async (id: string): Promise<void> => {
            const db = await openDB();
            // 连带删掉该世界的全部演绎历史
            const tx = db.transaction([STORE_WORLDS, STORE_WORLD_EPISODES], 'readwrite');
            tx.objectStore(STORE_WORLDS).delete(id);
            const epStore = tx.objectStore(STORE_WORLD_EPISODES);
            const cursorReq = epStore.index('worldId').openCursor(IDBKeyRange.only(id));
            cursorReq.onsuccess = () => {
                const cursor = cursorReq.result;
                if (cursor) { cursor.delete(); cursor.continue(); }
            };
            return new Promise((resolve, reject) => {
                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(tx.error);
            });
        },
        getWorldEpisodes: async (worldId: string, limit: number = 30): Promise<WorldEpisode[]> => {
            const db = await openDB();
            if (!db.objectStoreNames.contains(STORE_WORLD_EPISODES)) return [];
            return new Promise((resolve, reject) => {
                const index = db.transaction(STORE_WORLD_EPISODES, 'readonly').objectStore(STORE_WORLD_EPISODES).index('worldId');
                const request = index.getAll(IDBKeyRange.only(worldId));
                request.onsuccess = () => {
                    const all = orderWorldEpisodes(request.result || []);
                    resolve(all.slice(0, limit));
                };
                request.onerror = () => reject(request.error);
            });
        },
        /** 重演的正文与副作用同事务提交；请求期间的世界编辑不被旧快照覆盖。 */
        replaceWorldBeat: async (
            world: WorldProfile, episode: WorldEpisode, charId: string,
            card: { content: string; metadata: Message['metadata']; insertIfMissing: boolean },
            expectedWorld: WorldProfile, expectedEpisode: WorldEpisode,
        ): Promise<void> => {
            const db = await openDB();
            return new Promise((resolve, reject) => {
                const tx = db.transaction([STORE_WORLDS, STORE_WORLD_EPISODES, STORE_MESSAGES], 'readwrite');
                const worlds = tx.objectStore(STORE_WORLDS);
                const episodes = tx.objectStore(STORE_WORLD_EPISODES);
                const messages = tx.objectStore(STORE_MESSAGES);
                let failure: Error | undefined;
                const abort = () => { failure = new Error('重演期间家园记录已变化，请重新重演'); tx.abort(); };
                const request = worlds.get(world.id);
                request.onsuccess = () => {
                    const current = request.result as WorldProfile | undefined;
                    const fields = ['storyClock', 'threads', 'seeds', 'relationships', 'feedReactions'] as const;
                    if (!current || fields.some(key => JSON.stringify(current[key]) !== JSON.stringify(expectedWorld[key]))) { abort(); return; }
                    worlds.put({ ...current, threads: world.threads, seeds: world.seeds, relationships: world.relationships, feedReactions: world.feedReactions, updatedAt: Date.now() });
                };
                const epRequest = episodes.get(episode.id);
                epRequest.onsuccess = () => {
                    if (!epRequest.result || JSON.stringify(epRequest.result.beats) !== JSON.stringify(expectedEpisode.beats)) { abort(); return; }
                    const { observationNumber: _display, ...stored } = episode;
                    episodes.put(stored);
                };
                let found = false;
                const cursorRequest = messages.index('charId').openCursor(IDBKeyRange.only(charId));
                cursorRequest.onsuccess = () => {
                    const cursor = cursorRequest.result;
                    if (cursor) {
                        const message = cursor.value as Message;
                        const meta = message.metadata as any;
                        if (message.type === 'world_card' && meta?.worldId === world.id && meta.round === episode.round && meta.storyTime === episode.storyTime) {
                            found = true;
                            cursor.update({ ...message, content: card.content, metadata: card.metadata });
                        }
                        cursor.continue();
                    } else if (!found && card.insertIfMissing) {
                        messages.add({ charId, role: 'assistant', type: 'world_card', content: card.content, metadata: card.metadata, timestamp: Date.now() });
                    }
                };
                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(failure || tx.error);
                tx.onabort = () => reject(failure || tx.error || new Error('重演保存失败'));
            });
        },
        saveWorldEpisode: async (episode: WorldEpisode): Promise<void> => {
            const db = await openDB();
            const tx = db.transaction(STORE_WORLD_EPISODES, 'readwrite');
            const { observationNumber: _displayOnly, ...stored } = episode;
            tx.objectStore(STORE_WORLD_EPISODES).put(stored);
            return new Promise((resolve, reject) => {
                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(tx.error);
            });
        },
    };
}
