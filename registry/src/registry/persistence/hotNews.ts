import { defineRegistryModule } from '../defineRegistryModule';

export const HOT_NEWS_REGISTRY = defineRegistryModule({
    domain: "hot-news", completeness: "COMPLETE",
    objectStores: [
        { physical: "hotnews_snapshots", keyPath: "id"  },
    ],
    datasets: [
        {
            id: "hot-news.hotnews-snapshots", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "hotnews_snapshots" }],
            transfer: [{ field: "hotNewsSnapshots", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "热点快照" },
        },
    ],
});
