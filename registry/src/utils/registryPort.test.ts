import { afterEach, describe, expect, it } from 'vitest';
import { AppID, APP_MANIFEST, APP_REGISTRY, APP_RUNTIME_BINDINGS, getDefaultDockAppIds, validateAppRegistry } from '../apps/registry';
import { AETHER_OBJECT_STORES } from '../registry/registryCatalog';
import { BACKUP_FIELDS } from '../registry/backupFields';
import { BACKUP_STORES } from '../registry/backupStores';
import { validateWidgetRegistry } from '../registry/widgets';
import type { FullBackupData, NovelBook } from '../types';
import { DB, openDB } from './db';

const manuscript = {
    id: 'registry-port-manuscript',
    title: 'Registry port',
    chapters: [],
} as unknown as NovelBook;

afterEach(async () => { await DB.deleteDB(); });

describe('public registry port', () => {
    it('registers every public App and preserves the default Dock order', () => {
        expect(validateAppRegistry(APP_MANIFEST, APP_RUNTIME_BINDINGS).errors).toEqual([]);
        expect(APP_REGISTRY.entries.map(entry => entry.definition.id).sort()).toEqual(Object.values(AppID).sort());
        expect(getDefaultDockAppIds(APP_REGISTRY)).toEqual([AppID.Chat, AppID.GroupChat, AppID.Social, AppID.Settings]);
        expect(validateWidgetRegistry().errors).toEqual([]);
    });

    it('creates the declared v71 stores with their original keys and indexes', async () => {
        const db = await openDB();
        const names = AETHER_OBJECT_STORES.map(schema => schema.physical);
        expect(db.version).toBe(71);
        expect([...db.objectStoreNames]).toEqual([...names].sort());
        const transaction = db.transaction(names);
        for (const shape of AETHER_OBJECT_STORES) {
            const store = transaction.objectStore(shape.physical);
            expect(store.keyPath).toEqual(shape.keyPath);
            expect(store.autoIncrement).toBe(shape.autoIncrement ?? false);
            expect([...store.indexNames]).toEqual((shape.indexes ?? []).map(index => index.name).sort());
            for (const index of shape.indexes ?? []) {
                expect(store.index(index.name).keyPath).toEqual(index.keyPath);
            }
        }
    });

    it('upgrades a v70 database and preserves a previously stored manuscript', async () => {
        const legacy = await new Promise<IDBDatabase>((resolve, reject) => {
            const request = indexedDB.open('AetherOS_Data', 70);
            request.onupgradeneeded = () => {
                request.result.createObjectStore('novels', { keyPath: 'id' }).put(manuscript);
                request.result.createObjectStore('messages', { keyPath: 'id', autoIncrement: true });
                request.result.createObjectStore('memory_nodes', { keyPath: 'id' });
                request.result.createObjectStore('memory_vectors', { keyPath: 'memoryId' });
            };
            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve(request.result);
        });
        legacy.close();

        const db = await openDB();
        const transaction = db.transaction(['messages', 'memory_nodes', 'memory_vectors']);
        expect(db.version).toBe(71);
        expect([...transaction.objectStore('messages').indexNames]).toEqual(['charId_type', 'groupId']);
        expect([...transaction.objectStore('memory_nodes').indexNames]).toEqual(['eventBoxId']);
        expect([...transaction.objectStore('memory_vectors').indexNames]).toEqual(['charId']);
        expect(await DB.getAllNovels()).toEqual([manuscript]);
    });

    it('roundtrips the published backup field and preserves omitted data', async () => {
        expect(BACKUP_STORES.novels).toBe('novels');
        expect(BACKUP_FIELDS.novels).toBe('novels');
        await DB.saveNovel(manuscript);
        const backup = await DB.exportFullData();
        expect(backup.novels).toEqual([manuscript]);

        await DB.deleteNovel(manuscript.id);
        await DB.importFullData({ novels: backup.novels } as FullBackupData);
        expect(await DB.getAllNovels()).toEqual([manuscript]);
        await DB.importFullData({} as FullBackupData);
        expect(await DB.getAllNovels()).toEqual([manuscript]);
        await DB.importFullData({ novels: [] } as unknown as FullBackupData);
        expect(await DB.getAllNovels()).toEqual([]);
    });
});
