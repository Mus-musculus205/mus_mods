import { defineRegistryModule } from '../defineRegistryModule';

export const API_REGISTRY = defineRegistryModule({
    domain: "api", completeness: "COMPLETE",
    objectStores: [
        { physical: "api_call_log", keyPath: "id"  },
    ],
    datasets: [
        {
            id: "api.api-call-log", role: "journal",
            storage: [{ backend: "indexeddb", physical: "api_call_log" }],
            transfer: [],
            backup: { policy: "exclude", restore: "none" },
        },
    ],
});
