import { defineRegistryModule } from '../defineRegistryModule';

export const LIFE_SIM_REGISTRY = defineRegistryModule({
    domain: "life-sim", completeness: "COMPLETE",
    objectStores: [
        { physical: "life_sim", keyPath: "id"  },
    ],
    datasets: [
        {
            id: "life-sim.life-sim", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "life_sim" }],
            transfer: [{ field: "lifeSimState", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "人生模拟" },
        },
    ],
});
