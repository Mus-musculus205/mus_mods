import { defineRegistryModule } from '../defineRegistryModule';

export const JOURNAL_REGISTRY = defineRegistryModule({
    domain: "journal", completeness: "COMPLETE",
    objectStores: [
        { physical: "diaries", keyPath: "id" , indexes: [{ name: "charId", keyPath: "charId" }] },
        { physical: "journal_stickers", keyPath: "name"  },
    ],
    datasets: [
        {
            id: "journal.diaries", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "diaries" }],
            transfer: [{ field: "diaries", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "日记" },
        },
        {
            id: "journal.journal-stickers", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "journal_stickers" }],
            transfer: [{ field: "savedJournalStickers", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "日记贴纸" },
        },
    ],
});
