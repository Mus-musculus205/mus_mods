import { defineRegistryModule } from '../defineRegistryModule';

export const DATE_REGISTRY = defineRegistryModule({
    domain: "date", completeness: "COMPLETE",
    objectStores: [
        { physical: "story_theaters", keyPath: "id"  },
        { physical: "story_theater_presets", keyPath: "id"  },
        { physical: "story_theater_masks", keyPath: "id"  },
    ],
    datasets: [
        {
            id: "date.story-theaters", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "story_theaters" }],
            transfer: [{ field: "storyTheaters", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "剧情剧场" },
        },
        {
            id: "date.story-theater-presets", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "story_theater_presets" }],
            transfer: [{ field: "storyTheaterPresets", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "剧情预设" },
        },
        {
            id: "date.story-theater-masks", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "story_theater_masks" }],
            transfer: [{ field: "storyTheaterMasks", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "剧场面具箱" },
        },
        {
            id: "date.story-theater-appearance", role: "config",
            storage: [],
            transfer: [{ field: "storyTheaterAppearance", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "storyTheaterAppearance" },
        },
    ],
});
