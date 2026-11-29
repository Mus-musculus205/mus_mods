import { defineRegistryModule } from '../defineRegistryModule';

export const GAMES_REGISTRY = defineRegistryModule({
    domain: "games", completeness: "COMPLETE",
    objectStores: [
        { physical: "games", keyPath: "id"  },
    ],
    datasets: [
        {
            id: "games.games", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "games" }],
            transfer: [{ field: "games", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "游戏记录" },
        },
    ],
});
