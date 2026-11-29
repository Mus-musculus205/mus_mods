import { defineRegistryModule } from '../defineRegistryModule';

export const COLLABORATION_REGISTRY = defineRegistryModule({
    domain: "collaboration", completeness: "COMPLETE",
    datasets: [
        {
            id: "collaboration.collaboration-sessions", role: "config",
            storage: [],
            transfer: [{ field: "collaborationSessions", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "collaborationSessions" },
        },
        {
            id: "collaboration.collaboration-messages", role: "config",
            storage: [],
            transfer: [{ field: "collaborationMessages", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "collaborationMessages" },
        },
        {
            id: "collaboration.collaboration-categories", role: "config",
            storage: [],
            transfer: [{ field: "collaborationCategories", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "collaborationCategories" },
        },
        {
            id: "collaboration.collaboration-settings", role: "config",
            storage: [],
            transfer: [{ field: "collaborationSettings", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "collaborationSettings" },
        },
        {
            id: "collaboration.collaboration-asset-index", role: "config",
            storage: [],
            transfer: [{ field: "collaborationAssetIndex", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "collaborationAssetIndex" },
        },
    ],
});
