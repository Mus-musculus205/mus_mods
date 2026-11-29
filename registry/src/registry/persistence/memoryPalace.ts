import { defineRegistryModule } from '../defineRegistryModule';

export const MEMORY_PALACE_REGISTRY = defineRegistryModule({
    domain: "memory-palace", completeness: "COMPLETE",
    objectStores: [
        { physical: "memory_nodes", keyPath: "id" , indexes: [{ name: "charId", keyPath: "charId" }, { name: "room", keyPath: "room" }, { name: "embedded", keyPath: "embedded" }, { name: "boxId", keyPath: "boxId" }, { name: "eventBoxId", keyPath: "eventBoxId" }] },
        { physical: "memory_vectors", keyPath: "memoryId" , indexes: [{ name: "charId", keyPath: "charId" }] },
        { physical: "memory_links", keyPath: "id" , indexes: [{ name: "sourceId", keyPath: "sourceId" }, { name: "targetId", keyPath: "targetId" }] },
        { physical: "memory_batches", keyPath: "id" , indexes: [{ name: "charId", keyPath: "charId" }] },
        { physical: "topic_boxes", keyPath: "id" , indexes: [{ name: "charId", keyPath: "charId" }, { name: "status", keyPath: "status" }] },
        { physical: "anticipations", keyPath: "id" , indexes: [{ name: "charId", keyPath: "charId" }, { name: "status", keyPath: "status" }] },
        { physical: "event_boxes", keyPath: "id" , indexes: [{ name: "charId", keyPath: "charId" }] },
        { physical: "room_plates", keyPath: "id" , indexes: [{ name: "charId", keyPath: "charId" }] },
        { physical: "digest_reports", keyPath: "id" , indexes: [{ name: "charId", keyPath: "charId" }] },
    ],
    datasets: [
        {
            id: "memory-palace.memory-nodes", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "memory_nodes" }],
            transfer: [{ field: "memoryNodes", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "记忆节点" },
        },
        {
            id: "memory-palace.memory-vectors", role: "derived",
            storage: [{ backend: "indexeddb", physical: "memory_vectors" }],
            transfer: [{ field: "memoryVectors", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "记忆向量" },
        },
        {
            id: "memory-palace.memory-links", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "memory_links" }],
            transfer: [{ field: "memoryLinks", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "记忆关系" },
        },
        {
            id: "memory-palace.memory-batches", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "memory_batches" }],
            transfer: [{ field: "memoryBatches", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "记忆批次" },
        },
        {
            id: "memory-palace.topic-boxes", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "topic_boxes" }],
            transfer: [{ field: "topicBoxes", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "话题盒" },
        },
        {
            id: "memory-palace.anticipations", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "anticipations" }],
            transfer: [{ field: "anticipations", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "期待事项" },
        },
        {
            id: "memory-palace.event-boxes", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "event_boxes" }],
            transfer: [{ field: "eventBoxes", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "事件盒" },
        },
        {
            id: "memory-palace.room-plates", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "room_plates" }],
            transfer: [{ field: "roomPlates", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "房间门牌" },
        },
        {
            id: "memory-palace.digest-reports", role: "user-data",
            storage: [{ backend: "indexeddb", physical: "digest_reports" }],
            transfer: [{ field: "digestReports", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "replace", label: "消化日志" },
        },
        {
            id: "memory-palace.memory-palace-config", role: "config",
            storage: [{ backend: "local-storage", physical: "os_memory_palace_config" }],
            transfer: [{ field: "memoryPalaceConfig", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "memoryPalaceConfig" },
        },
        {
            id: "memory-palace.remote-vector-config", role: "config",
            storage: [{ backend: "local-storage", physical: "os_remote_vector_config" }],
            transfer: [{ field: "remoteVectorConfig", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "remoteVectorConfig" },
        },
        {
            id: "memory-palace.memory-palace-high-water-marks", role: "config",
            storage: [{ backend: "local-storage", physical: "mp_lastMsgId_", selector: { kind: "namespace", value: "mp_lastMsgId_" } }],
            transfer: [{ field: "memoryPalaceHighWaterMarks", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "memoryPalaceHighWaterMarks" },
        },
        {
            id: "memory-palace.memory-palace-flags", role: "config",
            storage: [{ backend: "local-storage", physical: "mp_personality_tried_", selector: { kind: "namespace", value: "mp_personality_tried_" } }, { backend: "local-storage", physical: "mp_first_archive_notice_", selector: { kind: "namespace", value: "mp_first_archive_notice_" } }],
            transfer: [{ field: "memoryPalaceFlags", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "memoryPalaceFlags" },
        },
        {
            id: "memory-palace.bm25-mode", role: "config",
            storage: [{ backend: "local-storage", physical: "bm25_mode" }],
            transfer: [{ field: "bm25Mode", direction: "export-import", compatibility: "current" }],
            backup: { policy: "include", restore: "custom", label: "bm25Mode" },
        },
    ],
});
