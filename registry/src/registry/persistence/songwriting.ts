import { defineRegistryModule } from '../defineRegistryModule';

export const SONGWRITING_REGISTRY = defineRegistryModule({
    domain: "songwriting", completeness: "COMPLETE",
    objectStores: [
        { physical: "songs", keyPath: "id"  },
    ],
    datasets: [
        {
            id: "songwriting.songs", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "songs" }],
            transfer: [{ field: "songs", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "歌曲" },
        },
    ],
});
