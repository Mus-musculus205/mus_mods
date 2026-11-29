import { defineRegistryModule } from '../defineRegistryModule';

export const VR_WORLD_REGISTRY = defineRegistryModule({
    domain: "vr-world", completeness: "COMPLETE",
    objectStores: [
        { physical: "vr_novels", keyPath: "id"  },
        { physical: "vr_annotations", keyPath: "id" , indexes: [{ name: "novelId", keyPath: "novelId" }] },
        { physical: "vr_music", keyPath: "id"  },
        { physical: "vr_guestbook", keyPath: "id"  },
        { physical: "vr_scripts", keyPath: "id"  },
        { physical: "vr_plays", keyPath: "id"  },
        { physical: "vr_presets", keyPath: "key"  },
        { physical: "vr_letters", keyPath: "id" , indexes: [{ name: "box", keyPath: "box" }] },
        { physical: "vr_settings", keyPath: "id"  },
    ],
    datasets: [
        {
            id: "vr-world.vr-novels", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "vr_novels" }],
            transfer: [{ field: "vrNovels", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "彼方小说库" },
        },
        {
            id: "vr-world.vr-annotations", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "vr_annotations" }],
            transfer: [{ field: "vrAnnotations", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "彼方批注" },
        },
        {
            id: "vr-world.vr-music", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "vr_music" }],
            transfer: [{ field: "vrMusicRoom", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "听歌房" },
        },
        {
            id: "vr-world.vr-guestbook", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "vr_guestbook" }],
            transfer: [{ field: "vrGuestbook", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "留言簿" },
        },
        {
            id: "vr-world.vr-scripts", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "vr_scripts" }],
            transfer: [{ field: "vrScripts", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "merge", label: "剧院剧本" },
        },
        {
            id: "vr-world.vr-plays", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "vr_plays" }],
            transfer: [{ field: "vrStagedPlays", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "merge", label: "历史舞台剧" },
        },
        {
            id: "vr-world.vr-presets", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "vr_presets" }],
            transfer: [{ field: "vrPresets", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "merge", label: "剧院预设" },
        },
        {
            id: "vr-world.vr-letters", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "vr_letters" }],
            transfer: [{ field: "vrLetters", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "邮局信件" },
        },
        {
            id: "vr-world.vr-settings", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "vr_settings" }],
            transfer: [{ field: "vrSettings", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "merge", label: "彼方设置" },
        },
        {
            id: "vr-world.vr-post-office", role: "config",
            storage: [],
            transfer: [{ field: "vrPostOffice", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "邮局身份" },
        },
        {
            id: "vr-world.vr-signal", role: "config",
            storage: [],
            transfer: [{ field: "vrSignal", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "信号坠落处" },
        },
        {
            id: "vr-world.sar-local-state", role: "config",
            storage: [],
            transfer: [{ field: "sarLocalState", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "sarLocalState" },
        },
    ],
});
