import { defineRegistryModule } from '../defineRegistryModule';

export const BACKUP_REGISTRY = defineRegistryModule({
    domain: "backup", completeness: "COMPLETE",
    objectStores: [
        { physical: "assets", keyPath: "id"  },
        { physical: "blob_assets", keyPath: "id"  },
    ],
    datasets: [
        {
            id: "backup.assets", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "assets" }],
            transfer: [{ field: "assets", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "系统资源" },
        },
        {
            id: "backup.blob-assets", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "blob_assets" }],
            transfer: [],
            backup: { policy: "exclude", restore: "none" },
        },
        {
            id: "backup.cloud-backup-config", role: "config",
            storage: [{ backend: "local-storage", physical: "os_cloud_backup_config" }],
            transfer: [{ field: "cloudBackupConfig", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "cloudBackupConfig" },
        },
    ],
});
