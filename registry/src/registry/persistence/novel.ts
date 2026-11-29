import { defineRegistryModule } from '../defineRegistryModule';

export const NOVEL_REGISTRY = defineRegistryModule({
    domain: "novel", completeness: "COMPLETE",
    objectStores: [
        { physical: "novels", keyPath: "id"  },
    ],
    datasets: [
        {
            id: "novel.novels", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "novels" }],
            transfer: [{ field: "novels", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "小说" },
        },
    ],
});
