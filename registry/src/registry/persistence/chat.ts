import { defineRegistryModule } from '../defineRegistryModule';

export const CHAT_REGISTRY = defineRegistryModule({
    domain: "chat", completeness: "COMPLETE",
    objectStores: [
        { physical: "messages", keyPath: "id", autoIncrement: true , indexes: [{ name: "charId", keyPath: "charId" }, { name: "groupId", keyPath: "groupId" }, { name: "charId_type", keyPath: ["charId", "type"] }] },
    ],
    datasets: [
        {
            id: "chat.messages", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "messages" }],
            transfer: [{ field: "messages", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "聊天记录" },
        },
        {
            id: "chat.chat-input-preferences", role: "config",
            storage: [],
            transfer: [{ field: "chatInputPreferences", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "chatInputPreferences" },
        },
        {
            id: "chat.chat-translate-source-lang", role: "config",
            storage: [{ backend: "local-storage", physical: "chat_translate_source_lang" }],
            transfer: [{ field: "chatTranslateSourceLang", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "chatTranslateSourceLang" },
        },
        {
            id: "chat.chat-translate-target-lang", role: "config",
            storage: [{ backend: "local-storage", physical: "chat_translate_lang" }],
            transfer: [{ field: "chatTranslateTargetLang", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "chatTranslateTargetLang" },
        },
        {
            id: "chat.chat-translate-enabled-by-char", role: "config",
            storage: [{ backend: "local-storage", physical: "chat_translate_enabled_", selector: { kind: "namespace", value: "chat_translate_enabled_" } }],
            transfer: [{ field: "chatTranslateEnabledByChar", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "chatTranslateEnabledByChar" },
        },
        {
            id: "chat.chat-translate-expanded-by-char", role: "config",
            storage: [{ backend: "local-storage", physical: "chat_translate_expanded_", selector: { kind: "namespace", value: "chat_translate_expanded_" } }],
            transfer: [{ field: "chatTranslateExpandedByChar", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "chatTranslateExpandedByChar" },
        },
        {
            id: "chat.chat-translate-source-lang-by-char", role: "config",
            storage: [{ backend: "local-storage", physical: "chat_translate_source_lang_", selector: { kind: "namespace", value: "chat_translate_source_lang_" } }],
            transfer: [{ field: "chatTranslateSourceLangByChar", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "chatTranslateSourceLangByChar" },
        },
        {
            id: "chat.chat-translate-target-lang-by-char", role: "config",
            storage: [{ backend: "local-storage", physical: "chat_translate_lang_", selector: { kind: "namespace", value: "chat_translate_lang_" } }],
            transfer: [{ field: "chatTranslateTargetLangByChar", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "chatTranslateTargetLangByChar" },
        },
        {
            id: "chat.chat-archive-prompts", role: "config",
            storage: [{ backend: "local-storage", physical: "chat_archive_prompts" }],
            transfer: [{ field: "chatArchivePrompts", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "chatArchivePrompts" },
        },
        {
            id: "chat.chat-active-archive-prompt-id", role: "config",
            storage: [{ backend: "local-storage", physical: "chat_active_archive_prompt_id" }],
            transfer: [{ field: "chatActiveArchivePromptId", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "chatActiveArchivePromptId" },
        },
    ],
});
