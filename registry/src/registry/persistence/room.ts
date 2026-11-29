import { defineRegistryModule } from '../defineRegistryModule';

export const ROOM_REGISTRY = defineRegistryModule({
    domain: "room", completeness: "COMPLETE",
    objectStores: [
        { physical: "anniversaries", keyPath: "id"  },
        { physical: "room_todos", keyPath: "id"  },
        { physical: "room_notes", keyPath: "id" , indexes: [{ name: "charId", keyPath: "charId" }] },
    ],
    datasets: [
        {
            id: "room.anniversaries", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "anniversaries" }],
            transfer: [{ field: "anniversaries", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "纪念日" },
        },
        {
            id: "room.room-todos", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "room_todos" }],
            transfer: [{ field: "roomTodos", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "房间待办" },
        },
        {
            id: "room.room-notes", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "room_notes" }],
            transfer: [{ field: "roomNotes", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "房间便签" },
        },
        {
            id: "room.room-custom-assets", role: "config",
            storage: [],
            transfer: [{ field: "roomCustomAssets", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "roomCustomAssets" },
        },
    ],
});
