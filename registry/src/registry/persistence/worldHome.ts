import { defineRegistryModule } from '../defineRegistryModule';

export const WORLD_HOME_REGISTRY = defineRegistryModule({
    domain: "world-home", completeness: "COMPLETE",
    objectStores: [
        { physical: "worlds", keyPath: "id"  },
        { physical: "world_episodes", keyPath: "id" , indexes: [{ name: "worldId", keyPath: "worldId" }] },
    ],
    datasets: [
        {
            id: "world-home.worlds", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "worlds" }],
            transfer: [{ field: "worlds", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "家园世界" },
        },
        {
            id: "world-home.world-episodes", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "world_episodes" }],
            transfer: [{ field: "worldEpisodes", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "家园演绎历史" },
        },
        {
            id: "world-home.world-home-local", role: "config",
            storage: [],
            transfer: [{ field: "worldHomeLocal", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "家园本机配置" },
        },
    ],
});
