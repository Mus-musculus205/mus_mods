import { defineRegistryModule } from '../defineRegistryModule';

export const PROFILE_REGISTRY = defineRegistryModule({
    domain: "profile", completeness: "COMPLETE",
    objectStores: [
        { physical: "user_profile", keyPath: "id"  },
    ],
    datasets: [
        {
            id: "profile.user-profile", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "user_profile" }],
            transfer: [{ field: "userProfile", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "用户资料" },
        },
    ],
});
