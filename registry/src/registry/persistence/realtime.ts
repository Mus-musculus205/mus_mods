import { defineRegistryModule } from '../defineRegistryModule';

export const REALTIME_REGISTRY = defineRegistryModule({
    domain: "realtime", completeness: "COMPLETE",
    datasets: [
        {
            id: "realtime.realtime-config", role: "config",
            storage: [{ backend: "local-storage", physical: "os_realtime_config" }],
            transfer: [{ field: "realtimeConfig", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "realtimeConfig" },
        },
    ],
});
