import { defineRegistryModule } from '../defineRegistryModule';

export const EVENTS_REGISTRY = defineRegistryModule({
    domain: "events", completeness: "COMPLETE",
    datasets: [
        {
            id: "events.event-notif-flags", role: "config",
            storage: [{ backend: "local-storage", physical: "sullyos_", selector: { kind: "namespace", value: "sullyos_" } }],
            transfer: [{ field: "eventNotifFlags", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "eventNotifFlags" },
        },
    ],
});
