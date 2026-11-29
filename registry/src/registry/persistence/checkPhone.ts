import { defineRegistryModule } from '../defineRegistryModule';

export const CHECK_PHONE_REGISTRY = defineRegistryModule({
    domain: "check-phone", completeness: "COMPLETE",
    datasets: [
        {
            id: "check-phone.check-phone-api", role: "config",
            storage: [],
            transfer: [{ field: "checkPhoneApi", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "checkPhoneApi" },
        },
    ],
});
