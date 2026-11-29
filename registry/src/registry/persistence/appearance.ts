import { defineRegistryModule } from '../defineRegistryModule';

export const APPEARANCE_REGISTRY = defineRegistryModule({
    domain: "appearance", completeness: "COMPLETE",
    objectStores: [
        { physical: "themes", keyPath: "id"  },
    ],
    datasets: [
        {
            id: "appearance.themes", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "themes" }],
            transfer: [{ field: "customThemes", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "聊天主题" },
        },
        {
            id: "appearance.beauty-author-local", role: "config",
            storage: [],
            transfer: [{ field: "beautyAuthorLocal", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "美化作者身份" },
        },
        {
            id: "appearance.beauty-preferences", role: "config",
            storage: [],
            transfer: [{ field: "beautyPreferences", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "美化偏好" },
        },
        {
            id: "appearance.desktop-skin-local", role: "config",
            storage: [],
            transfer: [{ field: "desktopSkinLocal", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "桌面皮肤偏好" },
        },
        {
            id: "appearance.theme", role: "config",
            storage: [{ backend: "local-storage", physical: "os_theme" }],
            transfer: [{ field: "theme", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "theme" },
        },
        {
            id: "appearance.custom-icons", role: "config",
            storage: [],
            transfer: [{ field: "customIcons", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "customIcons" },
        },
        {
            id: "appearance.appearance-presets", role: "config",
            storage: [],
            transfer: [{ field: "appearancePresets", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "appearancePresets" },
        },
        {
            id: "appearance.gotchi-accent-hue", role: "config",
            storage: [{ backend: "local-storage", physical: "tama_accent_hue" }],
            transfer: [{ field: "gotchiAccentHue", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "gotchiAccentHue" },
        },
    ],
});
