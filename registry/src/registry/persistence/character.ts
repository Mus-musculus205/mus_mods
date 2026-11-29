import { defineRegistryModule } from '../defineRegistryModule';

export const CHARACTER_REGISTRY = defineRegistryModule({
    domain: "character", completeness: "COMPLETE",
    objectStores: [
        { physical: "characters", keyPath: "id"  },
        { physical: "character_groups", keyPath: "id"  },
        { physical: "cc_custom_parts", keyPath: "id" , indexes: [{ name: "categoryKey", keyPath: "categoryKey" }] },
    ],
    datasets: [
        {
            id: "character.characters", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "characters" }],
            transfer: [{ field: "characters", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "角色资料" },
        },
        {
            id: "character.character-groups", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "character_groups" }],
            transfer: [{ field: "characterGroups", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "角色分组" },
        },
        {
            id: "character.cc-custom-parts", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "cc_custom_parts" }],
            transfer: [{ field: "customCreatorParts", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "捏脸自定义部件" },
        },
        {
            id: "character.media-assets", role: "user-data",
            storage: [],
            transfer: [{ field: "mediaAssets", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "mediaAssets" },
        },
        {
            id: "character.character-refine-prompts", role: "config",
            storage: [{ backend: "local-storage", physical: "character_refine_prompts" }],
            transfer: [{ field: "characterRefinePrompts", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "characterRefinePrompts" },
        },
        {
            id: "character.character-active-refine-prompt-id", role: "config",
            storage: [{ backend: "local-storage", physical: "character_active_refine_prompt_id" }],
            transfer: [{ field: "characterActiveRefinePromptId", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "characterActiveRefinePromptId" },
        },
        {
            id: "character.last-active-char-id", role: "config",
            storage: [{ backend: "local-storage", physical: "os_last_active_char_id" }],
            transfer: [{ field: "lastActiveCharId", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "lastActiveCharId" },
        },
    ],
});
