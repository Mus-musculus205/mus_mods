import { API_REGISTRY } from './persistence/api';
import { API_CONFIG_REGISTRY } from './persistence/apiConfig';
import { APPEARANCE_REGISTRY } from './persistence/appearance';
import { BACKUP_REGISTRY } from './persistence/backup';
import { BANK_REGISTRY } from './persistence/bank';
import { BROWSER_REGISTRY } from './persistence/browser';
import { CHARACTER_REGISTRY } from './persistence/character';
import { CHAT_REGISTRY } from './persistence/chat';
import { CHECK_PHONE_REGISTRY } from './persistence/checkPhone';
import { COLLABORATION_REGISTRY } from './persistence/collaboration';
import { DATE_REGISTRY } from './persistence/date';
import { DREAM_REGISTRY } from './persistence/dream';
import { EVENTS_REGISTRY } from './persistence/events';
import { GAMES_REGISTRY } from './persistence/games';
import { GROUP_CHAT_REGISTRY } from './persistence/groupChat';
import { GUIDEBOOK_REGISTRY } from './persistence/guidebook';
import { HANDBOOK_REGISTRY } from './persistence/handbook';
import { HOT_NEWS_REGISTRY } from './persistence/hotNews';
import { JOURNAL_REGISTRY } from './persistence/journal';
import { LIFE_RECORDS_REGISTRY } from './persistence/lifeRecords';
import { LIFE_SIM_REGISTRY } from './persistence/lifeSim';
import { MCP_REGISTRY } from './persistence/mcp';
import { MEDIA_LIBRARY_REGISTRY } from './persistence/mediaLibrary';
import { MEMORY_PALACE_REGISTRY } from './persistence/memoryPalace';
import { NOVEL_REGISTRY } from './persistence/novel';
import { PIXEL_HOME_REGISTRY } from './persistence/pixelHome';
import { PROACTIVE_REGISTRY } from './persistence/proactive';
import { PROFILE_REGISTRY } from './persistence/profile';
import { REALTIME_REGISTRY } from './persistence/realtime';
import { ROOM_REGISTRY } from './persistence/room';
import { SCHEDULE_REGISTRY } from './persistence/schedule';
import { SOCIAL_REGISTRY } from './persistence/social';
import { SONGWRITING_REGISTRY } from './persistence/songwriting';
import { STUDY_REGISTRY } from './persistence/study';
import { VR_WORLD_REGISTRY } from './persistence/vrWorld';
import { WORLD_HOME_REGISTRY } from './persistence/worldHome';
import { WORLDBOOK_REGISTRY } from './persistence/worldbook';
import { XHS_REGISTRY } from './persistence/xhs';
import type { ObjectStoreSchema, RegistryModule } from './types';

export function defineRegistryCatalog<const Modules extends readonly RegistryModule[]>(modules: Modules): Modules {
    const domains = new Set<string>();
    const ids = new Set<string>();
    const stores = new Set<string>();
    const fields = new Set<string>();
    const sharedParentFields = new Set<string>();
    for (const registry of modules) {
        if (domains.has(registry.domain)) throw new Error(`Duplicate registry domain: ${registry.domain}`);
        domains.add(registry.domain);
        for (const dataset of registry.datasets) {
            if (ids.has(dataset.id)) throw new Error(`Duplicate registry dataset: ${dataset.id}`);
            ids.add(dataset.id);
            if (registry.completeness !== 'COMPLETE' || dataset.backup?.policy !== 'include') continue;
            for (const storage of dataset.storage.filter(binding => binding.backend === 'indexeddb' && !binding.selector)) {
                if (stores.has(storage.physical)) throw new Error(`Ambiguous backup store: ${storage.physical}`);
                stores.add(storage.physical);
            }
            // Every current wire field has exactly one owner; views carried inside it declare viaParent.
            for (const transfer of dataset.transfer.filter(binding => binding.direction === 'export-import' && binding.compatibility === 'current')) {
                const field = JSON.stringify([transfer.scope ?? 'full-backup', transfer.field]);
                if (transfer.viaParent) {
                    sharedParentFields.add(field);
                    continue;
                }
                if (fields.has(field)) throw new Error(`Ambiguous backup field: ${transfer.field}`);
                fields.add(field);
            }
        }
    }
    for (const field of sharedParentFields) {
        if (!fields.has(field)) throw new Error(`Missing shared backup field owner: ${field}`);
    }
    // Every AetherOS_Data store (bare physical name) has exactly one schema owner.
    const schemaOwners = new Map<string, string>();
    for (const registry of modules) {
        for (const schema of registry.objectStores ?? []) {
            const owner = schemaOwners.get(schema.physical);
            if (owner) throw new Error(`Object store ${schema.physical} declared by ${owner} and ${registry.domain}`);
            schemaOwners.set(schema.physical, registry.domain);
        }
    }
    const boundStores = new Set(modules.flatMap(registry => registry.datasets.flatMap(dataset => dataset.storage))
        .filter(binding => binding.backend === 'indexeddb' && !binding.physical.includes('/'))
        .map(binding => binding.physical));
    for (const store of boundStores) {
        if (!schemaOwners.has(store)) throw new Error(`Object store ${store} has no schema owner`);
    }
    for (const store of schemaOwners.keys()) {
        if (!boundStores.has(store)) throw new Error(`Object store ${store} is declared but no dataset binds it`);
    }
    return modules;
}

export const PERSISTENCE_REGISTRIES = defineRegistryCatalog([
    API_REGISTRY,
    API_CONFIG_REGISTRY,
    APPEARANCE_REGISTRY,
    BACKUP_REGISTRY,
    BANK_REGISTRY,
    BROWSER_REGISTRY,
    CHARACTER_REGISTRY,
    CHAT_REGISTRY,
    CHECK_PHONE_REGISTRY,
    COLLABORATION_REGISTRY,
    DATE_REGISTRY,
    DREAM_REGISTRY,
    EVENTS_REGISTRY,
    GAMES_REGISTRY,
    GROUP_CHAT_REGISTRY,
    GUIDEBOOK_REGISTRY,
    HANDBOOK_REGISTRY,
    HOT_NEWS_REGISTRY,
    JOURNAL_REGISTRY,
    LIFE_RECORDS_REGISTRY,
    LIFE_SIM_REGISTRY,
    MCP_REGISTRY,
    MEDIA_LIBRARY_REGISTRY,
    MEMORY_PALACE_REGISTRY,
    NOVEL_REGISTRY,
    PIXEL_HOME_REGISTRY,
    PROACTIVE_REGISTRY,
    PROFILE_REGISTRY,
    REALTIME_REGISTRY,
    ROOM_REGISTRY,
    SCHEDULE_REGISTRY,
    SOCIAL_REGISTRY,
    SONGWRITING_REGISTRY,
    STUDY_REGISTRY,
    VR_WORLD_REGISTRY,
    WORLD_HOME_REGISTRY,
    WORLDBOOK_REGISTRY,
    XHS_REGISTRY,
] as const);

export const AETHER_OBJECT_STORES: readonly ObjectStoreSchema[] = PERSISTENCE_REGISTRIES.flatMap(
    (registry: RegistryModule) => registry.objectStores ?? [],
);
