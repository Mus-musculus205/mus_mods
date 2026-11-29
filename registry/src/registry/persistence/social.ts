import { defineRegistryModule } from '../defineRegistryModule';

export const SOCIAL_REGISTRY = defineRegistryModule({
    domain: "social", completeness: "COMPLETE",
    objectStores: [
        { physical: "social_posts", keyPath: "id"  },
    ],
    datasets: [
        {
            id: "social.social-posts", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "social_posts" }],
            transfer: [{ field: "socialPosts", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "动态帖子" },
        },
        {
            id: "social.social-app-data", role: "config",
            storage: [{ backend: "local-storage", physical: "spark_char_handles" }, { backend: "local-storage", physical: "spark_user_id" }],
            transfer: [{ field: "socialAppData", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "socialAppData" },
        },
    ],
});
