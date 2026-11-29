import { defineRegistryModule } from '../defineRegistryModule';

export const API_CONFIG_REGISTRY = defineRegistryModule({
    domain: "api-config", completeness: "COMPLETE",
    datasets: [
        {
            id: "api-config.api-config", role: "config",
            storage: [{ backend: "local-storage", physical: "os_api_config" }],
            transfer: [{ field: "apiConfig", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "apiConfig" },
        },
        {
            id: "api-config.api-presets", role: "config",
            storage: [{ backend: "local-storage", physical: "os_api_presets" }],
            transfer: [{ field: "apiPresets", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "apiPresets" },
        },
        {
            id: "api-config.available-models", role: "config",
            storage: [{ backend: "local-storage", physical: "os_available_models" }],
            transfer: [{ field: "availableModels", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "availableModels" },
        },
    ],
});
