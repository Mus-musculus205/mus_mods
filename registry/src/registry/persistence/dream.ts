import { defineRegistryModule } from '../defineRegistryModule';

export const DREAM_REGISTRY = defineRegistryModule({
    domain: "dream", completeness: "COMPLETE",
    datasets: [
        {
            id: "dream.dream-collection", role: "config",
            storage: [{ backend: "local-storage", physical: "os_dream_collection" }],
            transfer: [{ field: "dreamCollection", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "dreamCollection" },
        },
    ],
});
