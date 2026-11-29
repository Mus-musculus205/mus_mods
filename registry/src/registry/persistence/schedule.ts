import { defineRegistryModule } from '../defineRegistryModule';

export const SCHEDULE_REGISTRY = defineRegistryModule({
    domain: "schedule", completeness: "COMPLETE",
    objectStores: [
        { physical: "tasks", keyPath: "id"  },
        { physical: "daily_schedule", keyPath: "id"  },
    ],
    datasets: [
        {
            id: "schedule.tasks", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "tasks" }],
            transfer: [{ field: "tasks", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "任务" },
        },
        {
            id: "schedule.daily-schedule", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "daily_schedule" }],
            transfer: [{ field: "dailySchedules", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "每日程" },
        },
        {
            id: "schedule.schedule-app-theme", role: "config",
            storage: [{ backend: "local-storage", physical: "schedule_app_theme" }],
            transfer: [{ field: "scheduleAppTheme", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "scheduleAppTheme" },
        },
    ],
});
