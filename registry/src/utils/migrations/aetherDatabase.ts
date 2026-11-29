import { AETHER_OBJECT_STORES } from '../../registry/registryCatalog';
import type { IndexedDbKeyPath } from '../../registry/types';

export const AETHER_DB_NAME = 'AetherOS_Data';
export const AETHER_DB_VERSION = 71;

function keyPath(value: IndexedDbKeyPath): string | string[] {
    return typeof value === "string" ? value : [...value];
}

export function upgradeAetherDatabase(db: IDBDatabase, transaction: IDBTransaction, previousVersion: number): void {
    for (const schema of AETHER_OBJECT_STORES) {
        if (db.objectStoreNames.contains(schema.physical)) continue;
        const store = db.createObjectStore(schema.physical, {
            keyPath: keyPath(schema.keyPath),
            autoIncrement: schema.autoIncrement ?? false,
        });
        for (const index of schema.indexes ?? []) {
            store.createIndex(index.name, keyPath(index.keyPath), { unique: false });
        }
    }

    // These indexes were also repaired on existing stores during the public v71 upgrade.
    const messages = transaction.objectStore("messages");
    if (!messages.indexNames.contains("messages") && !messages.indexNames.contains("groupId")) {
        messages.createIndex("groupId", "groupId", { unique: false });
    }
    if (!messages.indexNames.contains("charId_type")) {
        messages.createIndex("charId_type", ["charId", "type"], { unique: false });
    }
    const memoryNodes = transaction.objectStore("memory_nodes");
    if (!memoryNodes.indexNames.contains("eventBoxId")) {
        memoryNodes.createIndex("eventBoxId", "eventBoxId", { unique: false });
    }
    const memoryVectors = transaction.objectStore("memory_vectors");
    if (!memoryVectors.indexNames.contains("charId")) {
        memoryVectors.createIndex("charId", "charId", { unique: false });
    }

    // ─── v48 一次性强制清空记忆宫殿（EventBox 体系，旧 boxId 数据不兼容） ───
    //     oldVersion === 0 = 全新安装，没东西可清
    //     oldVersion >= 48 = 已经清过，跳过
    //     0 < oldVersion < 48 = 现有用户升级 → 清一次
    const oldVersion = previousVersion;
    if (oldVersion > 0 && oldVersion < 48) {
        const upgradeTx = transaction;
        const MP_STORES_TO_CLEAR = [
            'memory_nodes', 'memory_vectors', 'memory_links',
            'memory_batches', 'topic_boxes', 'anticipations', 'event_boxes',
        ];
        let cleared = 0;
        for (const name of MP_STORES_TO_CLEAR) {
            if (db.objectStoreNames.contains(name) && upgradeTx) {
                try {
                    upgradeTx.objectStore(name).clear();
                    cleared++;
                } catch (e) {
                    console.warn(`[DB v48 wipe] skip ${name}:`, e);
                }
            }
        }
        // 同步清理 localStorage 里的高水位标记
        let hwmCleared = 0;
        try {
            const toRemove: string[] = [];
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && key.startsWith('mp_lastMsgId_')) toRemove.push(key);
            }
            for (const key of toRemove) { localStorage.removeItem(key); hwmCleared++; }
        } catch { /* ignore */ }
        console.log(`🗑️ [DB v48] 一次性清空完成：${cleared} 个 store，${hwmCleared} 个高水位（oldVersion=${oldVersion}）`);
    }
}
