import { defineRegistryModule } from '../defineRegistryModule';

export const GUIDEBOOK_REGISTRY = defineRegistryModule({
    domain: "guidebook", completeness: "COMPLETE",
    objectStores: [
        { physical: "guidebook", keyPath: "id"  },
    ],
    datasets: [
        {
            id: "guidebook.guidebook", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "guidebook" }],
            transfer: [{ field: "guidebookSessions", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "攻略本" },
        },
    ],
});
