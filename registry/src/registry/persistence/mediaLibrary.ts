import { defineRegistryModule } from '../defineRegistryModule';

export const MEDIA_LIBRARY_REGISTRY = defineRegistryModule({
    domain: "media-library", completeness: "COMPLETE",
    objectStores: [
        { physical: "emojis", keyPath: "name"  },
        { physical: "emoji_categories", keyPath: "id"  },
        { physical: "gallery", keyPath: "id" , indexes: [{ name: "charId", keyPath: "charId" }] },
    ],
    datasets: [
        {
            id: "media-library.emojis", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "emojis" }],
            transfer: [{ field: "savedEmojis", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "merge", label: "表情包" },
        },
        {
            id: "media-library.emoji-categories", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "emoji_categories" }],
            transfer: [{ field: "emojiCategories", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "merge", label: "表情分类" },
        },
        {
            id: "media-library.gallery", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "gallery" }],
            transfer: [{ field: "galleryImages", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "相册图片" },
        },
    ],
});
