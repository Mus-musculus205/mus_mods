import { defineRegistryModule } from '../defineRegistryModule';

export const XHS_REGISTRY = defineRegistryModule({
    domain: "xhs", completeness: "COMPLETE",
    objectStores: [
        { physical: "xhs_stock", keyPath: "id"  },
        { physical: "xhs_activities", keyPath: "id" , indexes: [{ name: "characterId", keyPath: "characterId" }] },
        { physical: "xhs_owned_posts", keyPath: "id" , indexes: [{ name: "characterId", keyPath: "characterId" }, { name: "noteId", keyPath: "noteId" }] },
    ],
    datasets: [
        {
            id: "xhs.xhs-stock", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "xhs_stock" }],
            transfer: [{ field: "xhsStockImages", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "小红书图库" },
        },
        {
            id: "xhs.xhs-activities", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "xhs_activities" }],
            transfer: [{ field: "xhsActivities", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "小红书活动" },
        },
        {
            id: "xhs.xhs-owned-posts", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "xhs_owned_posts" }],
            transfer: [{ field: "xhsOwnedPosts", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "角色小红书主页" },
        },
    ],
});
