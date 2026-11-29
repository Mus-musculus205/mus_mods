import { defineRegistryModule } from '../defineRegistryModule';

export const GROUP_CHAT_REGISTRY = defineRegistryModule({
    domain: "group-chat", completeness: "COMPLETE",
    objectStores: [
        { physical: "groups", keyPath: "id"  },
    ],
    datasets: [
        {
            id: "group-chat.groups", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "groups" }],
            transfer: [{ field: "groups", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "群聊资料" },
        },
        {
            id: "group-chat.groupchat-context-limit", role: "config",
            storage: [{ backend: "local-storage", physical: "groupchat_context_limit" }],
            transfer: [{ field: "groupchatContextLimit", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "groupchatContextLimit" },
        },
    ],
});
