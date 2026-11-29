import { defineRegistryModule } from '../defineRegistryModule';

export const BROWSER_REGISTRY = defineRegistryModule({
    domain: "browser", completeness: "COMPLETE",
    datasets: [
        {
            id: "browser.browser-config", role: "config",
            storage: [{ backend: "local-storage", physical: "browser_brave_key" }, { backend: "local-storage", physical: "browser_use_real_search" }],
            transfer: [{ field: "browserConfig", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "browserConfig" },
        },
    ],
});
