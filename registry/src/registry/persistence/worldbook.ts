import { defineRegistryModule } from '../defineRegistryModule';

export const WORLDBOOK_REGISTRY = defineRegistryModule({
    domain: "worldbook", completeness: "COMPLETE",
    objectStores: [
        { physical: "worldbooks", keyPath: "id"  },
    ],
    datasets: [
        {
            id: "worldbook.worldbooks", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "worldbooks" }],
            transfer: [{ field: "worldbooks", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "世界书" },
        },
    ],
});
