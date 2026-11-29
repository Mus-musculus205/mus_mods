import { APPEARANCE_REGISTRY } from './persistence/appearance';
import { BACKUP_REGISTRY } from './persistence/backup';
import { BANK_REGISTRY } from './persistence/bank';
import { CHARACTER_REGISTRY } from './persistence/character';
import { CHAT_REGISTRY } from './persistence/chat';
import { DATE_REGISTRY } from './persistence/date';
import { GAMES_REGISTRY } from './persistence/games';
import { GROUP_CHAT_REGISTRY } from './persistence/groupChat';
import { GUIDEBOOK_REGISTRY } from './persistence/guidebook';
import { HANDBOOK_REGISTRY } from './persistence/handbook';
import { HOT_NEWS_REGISTRY } from './persistence/hotNews';
import { JOURNAL_REGISTRY } from './persistence/journal';
import { LIFE_RECORDS_REGISTRY } from './persistence/lifeRecords';
import { LIFE_SIM_REGISTRY } from './persistence/lifeSim';
import { MEDIA_LIBRARY_REGISTRY } from './persistence/mediaLibrary';
import { MEMORY_PALACE_REGISTRY } from './persistence/memoryPalace';
import { NOVEL_REGISTRY } from './persistence/novel';
import { PIXEL_HOME_REGISTRY } from './persistence/pixelHome';
import { PROACTIVE_REGISTRY } from './persistence/proactive';
import { PROFILE_REGISTRY } from './persistence/profile';
import { ROOM_REGISTRY } from './persistence/room';
import { SCHEDULE_REGISTRY } from './persistence/schedule';
import { SOCIAL_REGISTRY } from './persistence/social';
import { SONGWRITING_REGISTRY } from './persistence/songwriting';
import { STUDY_REGISTRY } from './persistence/study';
import { VR_WORLD_REGISTRY } from './persistence/vrWorld';
import { WORLD_HOME_REGISTRY } from './persistence/worldHome';
import { WORLDBOOK_REGISTRY } from './persistence/worldbook';
import { XHS_REGISTRY } from './persistence/xhs';
import { getStoragePhysical } from './storageBindings';

export const BACKUP_STORES = {
    anniversaries: getStoragePhysical(ROOM_REGISTRY, "room.anniversaries", "indexeddb"),
    anticipations: getStoragePhysical(MEMORY_PALACE_REGISTRY, "memory-palace.anticipations", "indexeddb"),
    assets: getStoragePhysical(BACKUP_REGISTRY, "backup.assets", "indexeddb"),
    bankState: getStoragePhysical(BANK_REGISTRY, "bank.bank-data", "indexeddb"),
    bankTransactions: getStoragePhysical(BANK_REGISTRY, "bank.bank-transactions", "indexeddb"),
    characterGroups: getStoragePhysical(CHARACTER_REGISTRY, "character.character-groups", "indexeddb"),
    characters: getStoragePhysical(CHARACTER_REGISTRY, "character.characters", "indexeddb"),
    courses: getStoragePhysical(STUDY_REGISTRY, "study.courses", "indexeddb"),
    customCreatorParts: getStoragePhysical(CHARACTER_REGISTRY, "character.cc-custom-parts", "indexeddb"),
    customThemes: getStoragePhysical(APPEARANCE_REGISTRY, "appearance.themes", "indexeddb"),
    dailySchedules: getStoragePhysical(SCHEDULE_REGISTRY, "schedule.daily-schedule", "indexeddb"),
    diaries: getStoragePhysical(JOURNAL_REGISTRY, "journal.diaries", "indexeddb"),
    digestReports: getStoragePhysical(MEMORY_PALACE_REGISTRY, "memory-palace.digest-reports", "indexeddb"),
    emojiCategories: getStoragePhysical(MEDIA_LIBRARY_REGISTRY, "media-library.emoji-categories", "indexeddb"),
    eventBoxes: getStoragePhysical(MEMORY_PALACE_REGISTRY, "memory-palace.event-boxes", "indexeddb"),
    galleryImages: getStoragePhysical(MEDIA_LIBRARY_REGISTRY, "media-library.gallery", "indexeddb"),
    games: getStoragePhysical(GAMES_REGISTRY, "games.games", "indexeddb"),
    groups: getStoragePhysical(GROUP_CHAT_REGISTRY, "group-chat.groups", "indexeddb"),
    guidebookSessions: getStoragePhysical(GUIDEBOOK_REGISTRY, "guidebook.guidebook", "indexeddb"),
    handbooks: getStoragePhysical(HANDBOOK_REGISTRY, "handbook.handbook", "indexeddb"),
    hotNewsSnapshots: getStoragePhysical(HOT_NEWS_REGISTRY, "hot-news.hotnews-snapshots", "indexeddb"),
    lifeRecords: getStoragePhysical(LIFE_RECORDS_REGISTRY, "life-records.life-records", "indexeddb"),
    lifeRecordSettings: getStoragePhysical(LIFE_RECORDS_REGISTRY, "life-records.life-record-settings", "indexeddb"),
    lifeSimState: getStoragePhysical(LIFE_SIM_REGISTRY, "life-sim.life-sim", "indexeddb"),
    medPlans: getStoragePhysical(LIFE_RECORDS_REGISTRY, "life-records.med-plans", "indexeddb"),
    memoryBatches: getStoragePhysical(MEMORY_PALACE_REGISTRY, "memory-palace.memory-batches", "indexeddb"),
    memoryLinks: getStoragePhysical(MEMORY_PALACE_REGISTRY, "memory-palace.memory-links", "indexeddb"),
    memoryNodes: getStoragePhysical(MEMORY_PALACE_REGISTRY, "memory-palace.memory-nodes", "indexeddb"),
    memoryVectors: getStoragePhysical(MEMORY_PALACE_REGISTRY, "memory-palace.memory-vectors", "indexeddb"),
    messages: getStoragePhysical(CHAT_REGISTRY, "chat.messages", "indexeddb"),
    novels: getStoragePhysical(NOVEL_REGISTRY, "novel.novels", "indexeddb"),
    pixelHomeAssets: getStoragePhysical(PIXEL_HOME_REGISTRY, "pixel-home.pixel-home-assets", "indexeddb"),
    pixelHomeLayouts: getStoragePhysical(PIXEL_HOME_REGISTRY, "pixel-home.pixel-home-layouts", "indexeddb"),
    quizSessions: getStoragePhysical(STUDY_REGISTRY, "study.quizzes", "indexeddb"),
    roomNotes: getStoragePhysical(ROOM_REGISTRY, "room.room-notes", "indexeddb"),
    roomPlates: getStoragePhysical(MEMORY_PALACE_REGISTRY, "memory-palace.room-plates", "indexeddb"),
    roomTodos: getStoragePhysical(ROOM_REGISTRY, "room.room-todos", "indexeddb"),
    savedEmojis: getStoragePhysical(MEDIA_LIBRARY_REGISTRY, "media-library.emojis", "indexeddb"),
    savedJournalStickers: getStoragePhysical(JOURNAL_REGISTRY, "journal.journal-stickers", "indexeddb"),
    scheduledMessages: getStoragePhysical(PROACTIVE_REGISTRY, "proactive.scheduled-messages", "indexeddb"),
    socialPosts: getStoragePhysical(SOCIAL_REGISTRY, "social.social-posts", "indexeddb"),
    songs: getStoragePhysical(SONGWRITING_REGISTRY, "songwriting.songs", "indexeddb"),
    storyTheaterMasks: getStoragePhysical(DATE_REGISTRY, "date.story-theater-masks", "indexeddb"),
    storyTheaterPresets: getStoragePhysical(DATE_REGISTRY, "date.story-theater-presets", "indexeddb"),
    storyTheaters: getStoragePhysical(DATE_REGISTRY, "date.story-theaters", "indexeddb"),
    tasks: getStoragePhysical(SCHEDULE_REGISTRY, "schedule.tasks", "indexeddb"),
    topicBoxes: getStoragePhysical(MEMORY_PALACE_REGISTRY, "memory-palace.topic-boxes", "indexeddb"),
    trackerEntries: getStoragePhysical(HANDBOOK_REGISTRY, "handbook.tracker-entries", "indexeddb"),
    trackers: getStoragePhysical(HANDBOOK_REGISTRY, "handbook.trackers", "indexeddb"),
    userProfile: getStoragePhysical(PROFILE_REGISTRY, "profile.user-profile", "indexeddb"),
    vrAnnotations: getStoragePhysical(VR_WORLD_REGISTRY, "vr-world.vr-annotations", "indexeddb"),
    vrGuestbook: getStoragePhysical(VR_WORLD_REGISTRY, "vr-world.vr-guestbook", "indexeddb"),
    vrLetters: getStoragePhysical(VR_WORLD_REGISTRY, "vr-world.vr-letters", "indexeddb"),
    vrMusicRoom: getStoragePhysical(VR_WORLD_REGISTRY, "vr-world.vr-music", "indexeddb"),
    vrNovels: getStoragePhysical(VR_WORLD_REGISTRY, "vr-world.vr-novels", "indexeddb"),
    vrPresets: getStoragePhysical(VR_WORLD_REGISTRY, "vr-world.vr-presets", "indexeddb"),
    vrScripts: getStoragePhysical(VR_WORLD_REGISTRY, "vr-world.vr-scripts", "indexeddb"),
    vrSettings: getStoragePhysical(VR_WORLD_REGISTRY, "vr-world.vr-settings", "indexeddb"),
    vrStagedPlays: getStoragePhysical(VR_WORLD_REGISTRY, "vr-world.vr-plays", "indexeddb"),
    worldbooks: getStoragePhysical(WORLDBOOK_REGISTRY, "worldbook.worldbooks", "indexeddb"),
    worldEpisodes: getStoragePhysical(WORLD_HOME_REGISTRY, "world-home.world-episodes", "indexeddb"),
    worlds: getStoragePhysical(WORLD_HOME_REGISTRY, "world-home.worlds", "indexeddb"),
    xhsActivities: getStoragePhysical(XHS_REGISTRY, "xhs.xhs-activities", "indexeddb"),
    xhsOwnedPosts: getStoragePhysical(XHS_REGISTRY, "xhs.xhs-owned-posts", "indexeddb"),
    xhsStockImages: getStoragePhysical(XHS_REGISTRY, "xhs.xhs-stock", "indexeddb"),
} as const;
