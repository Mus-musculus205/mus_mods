import { defineRegistryModule } from '../defineRegistryModule';

export const STUDY_REGISTRY = defineRegistryModule({
    domain: "study", completeness: "COMPLETE",
    objectStores: [
        { physical: "courses", keyPath: "id"  },
        { physical: "quizzes", keyPath: "id"  },
    ],
    datasets: [
        {
            id: "study.courses", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "courses" }],
            transfer: [{ field: "courses", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "学习课程" },
        },
        {
            id: "study.quizzes", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "quizzes" }],
            transfer: [{ field: "quizSessions", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "练习本" },
        },
        {
            id: "study.study-api-config", role: "config",
            storage: [{ backend: "local-storage", physical: "study_api_config" }],
            transfer: [{ field: "studyApiConfig", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "studyApiConfig" },
        },
        {
            id: "study.study-tutor-presets", role: "config",
            storage: [{ backend: "local-storage", physical: "study_tutor_presets" }],
            transfer: [{ field: "studyTutorPresets", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "studyTutorPresets" },
        },
    ],
});
