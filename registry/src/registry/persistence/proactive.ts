import { defineRegistryModule } from '../defineRegistryModule';

export const PROACTIVE_REGISTRY = defineRegistryModule({
    domain: "proactive", completeness: "COMPLETE",
    objectStores: [
        { physical: "scheduled_messages", keyPath: "id" , indexes: [{ name: "charId", keyPath: "charId" }] },
    ],
    datasets: [
        {
            id: "proactive.scheduled-messages", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "scheduled_messages" }],
            transfer: [{ field: "scheduledMessages", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "定时消息" },
        },
        {
            id: "proactive.amsg2-global-config", role: "config",
            storage: [],
            transfer: [{ field: "amsg2GlobalConfig", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "主动消息配置" },
        },
        {
            id: "proactive.push-vapid", role: "config",
            storage: [{ backend: "local-storage", physical: "push_vapid_v1" }],
            transfer: [{ field: "pushVapid", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "pushVapid" },
        },
    ],
});
