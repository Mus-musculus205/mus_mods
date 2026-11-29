import { defineRegistryModule } from '../defineRegistryModule';

export const HANDBOOK_REGISTRY = defineRegistryModule({
    domain: "handbook", completeness: "COMPLETE",
    objectStores: [
        { physical: "handbook", keyPath: "id"  },
        { physical: "trackers", keyPath: "id"  },
        { physical: "tracker_entries", keyPath: "id" , indexes: [{ name: "trackerId", keyPath: "trackerId" }, { name: "date", keyPath: "date" }] },
    ],
    datasets: [
        {
            id: "handbook.handbook", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "handbook" }],
            transfer: [{ field: "handbooks", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "手账" },
        },
        {
            id: "handbook.trackers", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "trackers" }],
            transfer: [{ field: "trackers", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "打卡项目" },
        },
        {
            id: "handbook.tracker-entries", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "tracker_entries" }],
            transfer: [{ field: "trackerEntries", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "打卡记录" },
        },
        {
            id: "handbook.handbook-lifestream-depth", role: "config",
            storage: [{ backend: "local-storage", physical: "handbook_lifestream_depth" }],
            transfer: [{ field: "handbookLifestreamDepth", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "handbookLifestreamDepth" },
        },
    ],
});
