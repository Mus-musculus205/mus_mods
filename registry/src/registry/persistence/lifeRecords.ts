import { defineRegistryModule } from '../defineRegistryModule';

export const LIFE_RECORDS_REGISTRY = defineRegistryModule({
    domain: "life-records", completeness: "COMPLETE",
    objectStores: [
        { physical: "life_records", keyPath: "id" , indexes: [{ name: "date", keyPath: "date" }, { name: "module", keyPath: "module" }] },
        { physical: "med_plans", keyPath: "id"  },
        { physical: "life_record_settings", keyPath: "id"  },
    ],
    datasets: [
        {
            id: "life-records.life-records", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "life_records" }],
            transfer: [{ field: "lifeRecords", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "生活记录" },
        },
        {
            id: "life-records.med-plans", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "med_plans" }],
            transfer: [{ field: "medPlans", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "药盒计划" },
        },
        {
            id: "life-records.life-record-settings", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "life_record_settings" }],
            transfer: [{ field: "lifeRecordSettings", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "生活记录设置" },
        },
    ],
});
