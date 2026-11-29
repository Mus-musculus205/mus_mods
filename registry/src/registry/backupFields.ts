import { API_CONFIG_REGISTRY } from './persistence/apiConfig';
import { APPEARANCE_REGISTRY } from './persistence/appearance';
import { BACKUP_REGISTRY } from './persistence/backup';
import { BANK_REGISTRY } from './persistence/bank';
import { BROWSER_REGISTRY } from './persistence/browser';
import { CHARACTER_REGISTRY } from './persistence/character';
import { CHAT_REGISTRY } from './persistence/chat';
import { CHECK_PHONE_REGISTRY } from './persistence/checkPhone';
import { COLLABORATION_REGISTRY } from './persistence/collaboration';
import { DATE_REGISTRY } from './persistence/date';
import { DREAM_REGISTRY } from './persistence/dream';
import { EVENTS_REGISTRY } from './persistence/events';
import { GAMES_REGISTRY } from './persistence/games';
import { GROUP_CHAT_REGISTRY } from './persistence/groupChat';
import { GUIDEBOOK_REGISTRY } from './persistence/guidebook';
import { HANDBOOK_REGISTRY } from './persistence/handbook';
import { HOT_NEWS_REGISTRY } from './persistence/hotNews';
import { JOURNAL_REGISTRY } from './persistence/journal';
import { LIFE_RECORDS_REGISTRY } from './persistence/lifeRecords';
import { LIFE_SIM_REGISTRY } from './persistence/lifeSim';
import { MCP_REGISTRY } from './persistence/mcp';
import { MEDIA_LIBRARY_REGISTRY } from './persistence/mediaLibrary';
import { MEMORY_PALACE_REGISTRY } from './persistence/memoryPalace';
import { NOVEL_REGISTRY } from './persistence/novel';
import { PIXEL_HOME_REGISTRY } from './persistence/pixelHome';
import { PROACTIVE_REGISTRY } from './persistence/proactive';
import { PROFILE_REGISTRY } from './persistence/profile';
import { REALTIME_REGISTRY } from './persistence/realtime';
import { ROOM_REGISTRY } from './persistence/room';
import { SCHEDULE_REGISTRY } from './persistence/schedule';
import { SOCIAL_REGISTRY } from './persistence/social';
import { SONGWRITING_REGISTRY } from './persistence/songwriting';
import { STUDY_REGISTRY } from './persistence/study';
import { VR_WORLD_REGISTRY } from './persistence/vrWorld';
import { WORLD_HOME_REGISTRY } from './persistence/worldHome';
import { WORLDBOOK_REGISTRY } from './persistence/worldbook';
import { XHS_REGISTRY } from './persistence/xhs';
import { getTransferField } from './transferBindings';

export const BACKUP_FIELDS = {
    amsg2GlobalConfig: getTransferField(PROACTIVE_REGISTRY, "proactive.amsg2-global-config"),
    anniversaries: getTransferField(ROOM_REGISTRY, "room.anniversaries"),
    anticipations: getTransferField(MEMORY_PALACE_REGISTRY, "memory-palace.anticipations"),
    apiConfig: getTransferField(API_CONFIG_REGISTRY, "api-config.api-config"),
    apiPresets: getTransferField(API_CONFIG_REGISTRY, "api-config.api-presets"),
    appearancePresets: getTransferField(APPEARANCE_REGISTRY, "appearance.appearance-presets"),
    assets: getTransferField(BACKUP_REGISTRY, "backup.assets"),
    availableModels: getTransferField(API_CONFIG_REGISTRY, "api-config.available-models"),
    bankDollhouse: getTransferField(BANK_REGISTRY, "bank.dollhouse"),
    bankState: getTransferField(BANK_REGISTRY, "bank.bank-data"),
    bankTransactions: getTransferField(BANK_REGISTRY, "bank.bank-transactions"),
    beautyAuthorLocal: getTransferField(APPEARANCE_REGISTRY, "appearance.beauty-author-local"),
    beautyPreferences: getTransferField(APPEARANCE_REGISTRY, "appearance.beauty-preferences"),
    bm25Mode: getTransferField(MEMORY_PALACE_REGISTRY, "memory-palace.bm25-mode"),
    browserConfig: getTransferField(BROWSER_REGISTRY, "browser.browser-config"),
    characterActiveRefinePromptId: getTransferField(CHARACTER_REGISTRY, "character.character-active-refine-prompt-id"),
    characterGroups: getTransferField(CHARACTER_REGISTRY, "character.character-groups"),
    characterRefinePrompts: getTransferField(CHARACTER_REGISTRY, "character.character-refine-prompts"),
    characters: getTransferField(CHARACTER_REGISTRY, "character.characters"),
    chatActiveArchivePromptId: getTransferField(CHAT_REGISTRY, "chat.chat-active-archive-prompt-id"),
    chatArchivePrompts: getTransferField(CHAT_REGISTRY, "chat.chat-archive-prompts"),
    chatInputPreferences: getTransferField(CHAT_REGISTRY, "chat.chat-input-preferences"),
    chatTranslateEnabledByChar: getTransferField(CHAT_REGISTRY, "chat.chat-translate-enabled-by-char"),
    chatTranslateExpandedByChar: getTransferField(CHAT_REGISTRY, "chat.chat-translate-expanded-by-char"),
    chatTranslateSourceLang: getTransferField(CHAT_REGISTRY, "chat.chat-translate-source-lang"),
    chatTranslateSourceLangByChar: getTransferField(CHAT_REGISTRY, "chat.chat-translate-source-lang-by-char"),
    chatTranslateTargetLang: getTransferField(CHAT_REGISTRY, "chat.chat-translate-target-lang"),
    chatTranslateTargetLangByChar: getTransferField(CHAT_REGISTRY, "chat.chat-translate-target-lang-by-char"),
    checkPhoneApi: getTransferField(CHECK_PHONE_REGISTRY, "check-phone.check-phone-api"),
    cloudBackupConfig: getTransferField(BACKUP_REGISTRY, "backup.cloud-backup-config"),
    collaborationAssetIndex: getTransferField(COLLABORATION_REGISTRY, "collaboration.collaboration-asset-index"),
    collaborationCategories: getTransferField(COLLABORATION_REGISTRY, "collaboration.collaboration-categories"),
    collaborationMessages: getTransferField(COLLABORATION_REGISTRY, "collaboration.collaboration-messages"),
    collaborationSessions: getTransferField(COLLABORATION_REGISTRY, "collaboration.collaboration-sessions"),
    collaborationSettings: getTransferField(COLLABORATION_REGISTRY, "collaboration.collaboration-settings"),
    courses: getTransferField(STUDY_REGISTRY, "study.courses"),
    customCreatorParts: getTransferField(CHARACTER_REGISTRY, "character.cc-custom-parts"),
    customIcons: getTransferField(APPEARANCE_REGISTRY, "appearance.custom-icons"),
    customThemes: getTransferField(APPEARANCE_REGISTRY, "appearance.themes"),
    dailySchedules: getTransferField(SCHEDULE_REGISTRY, "schedule.daily-schedule"),
    desktopSkinLocal: getTransferField(APPEARANCE_REGISTRY, "appearance.desktop-skin-local"),
    diaries: getTransferField(JOURNAL_REGISTRY, "journal.diaries"),
    digestReports: getTransferField(MEMORY_PALACE_REGISTRY, "memory-palace.digest-reports"),
    dreamCollection: getTransferField(DREAM_REGISTRY, "dream.dream-collection"),
    emojiCategories: getTransferField(MEDIA_LIBRARY_REGISTRY, "media-library.emoji-categories"),
    eventBoxes: getTransferField(MEMORY_PALACE_REGISTRY, "memory-palace.event-boxes"),
    eventNotifFlags: getTransferField(EVENTS_REGISTRY, "events.event-notif-flags"),
    galleryImages: getTransferField(MEDIA_LIBRARY_REGISTRY, "media-library.gallery"),
    games: getTransferField(GAMES_REGISTRY, "games.games"),
    gotchiAccentHue: getTransferField(APPEARANCE_REGISTRY, "appearance.gotchi-accent-hue"),
    groupchatContextLimit: getTransferField(GROUP_CHAT_REGISTRY, "group-chat.groupchat-context-limit"),
    groups: getTransferField(GROUP_CHAT_REGISTRY, "group-chat.groups"),
    guidebookSessions: getTransferField(GUIDEBOOK_REGISTRY, "guidebook.guidebook"),
    handbookLifestreamDepth: getTransferField(HANDBOOK_REGISTRY, "handbook.handbook-lifestream-depth"),
    handbooks: getTransferField(HANDBOOK_REGISTRY, "handbook.handbook"),
    hotNewsSnapshots: getTransferField(HOT_NEWS_REGISTRY, "hot-news.hotnews-snapshots"),
    lastActiveCharId: getTransferField(CHARACTER_REGISTRY, "character.last-active-char-id"),
    lifeRecords: getTransferField(LIFE_RECORDS_REGISTRY, "life-records.life-records"),
    lifeRecordSettings: getTransferField(LIFE_RECORDS_REGISTRY, "life-records.life-record-settings"),
    lifeSimState: getTransferField(LIFE_SIM_REGISTRY, "life-sim.life-sim"),
    luckinLocal: getTransferField(MCP_REGISTRY, "mcp.luckin-local"),
    mcdLocal: getTransferField(MCP_REGISTRY, "mcp.mcd-local"),
    mcpLocal: getTransferField(MCP_REGISTRY, "mcp.mcp-local"),
    mediaAssets: getTransferField(CHARACTER_REGISTRY, "character.media-assets"),
    medPlans: getTransferField(LIFE_RECORDS_REGISTRY, "life-records.med-plans"),
    memoryBatches: getTransferField(MEMORY_PALACE_REGISTRY, "memory-palace.memory-batches"),
    memoryLinks: getTransferField(MEMORY_PALACE_REGISTRY, "memory-palace.memory-links"),
    memoryNodes: getTransferField(MEMORY_PALACE_REGISTRY, "memory-palace.memory-nodes"),
    memoryPalaceConfig: getTransferField(MEMORY_PALACE_REGISTRY, "memory-palace.memory-palace-config"),
    memoryPalaceFlags: getTransferField(MEMORY_PALACE_REGISTRY, "memory-palace.memory-palace-flags"),
    memoryPalaceHighWaterMarks: getTransferField(MEMORY_PALACE_REGISTRY, "memory-palace.memory-palace-high-water-marks"),
    memoryVectors: getTransferField(MEMORY_PALACE_REGISTRY, "memory-palace.memory-vectors"),
    messages: getTransferField(CHAT_REGISTRY, "chat.messages"),
    novels: getTransferField(NOVEL_REGISTRY, "novel.novels"),
    pixelHomeAssets: getTransferField(PIXEL_HOME_REGISTRY, "pixel-home.pixel-home-assets"),
    pixelHomeLayouts: getTransferField(PIXEL_HOME_REGISTRY, "pixel-home.pixel-home-layouts"),
    pushVapid: getTransferField(PROACTIVE_REGISTRY, "proactive.push-vapid"),
    quizSessions: getTransferField(STUDY_REGISTRY, "study.quizzes"),
    realtimeConfig: getTransferField(REALTIME_REGISTRY, "realtime.realtime-config"),
    remoteVectorConfig: getTransferField(MEMORY_PALACE_REGISTRY, "memory-palace.remote-vector-config"),
    roomCustomAssets: getTransferField(ROOM_REGISTRY, "room.room-custom-assets"),
    roomNotes: getTransferField(ROOM_REGISTRY, "room.room-notes"),
    roomPlates: getTransferField(MEMORY_PALACE_REGISTRY, "memory-palace.room-plates"),
    roomTodos: getTransferField(ROOM_REGISTRY, "room.room-todos"),
    sarLocalState: getTransferField(VR_WORLD_REGISTRY, "vr-world.sar-local-state"),
    savedEmojis: getTransferField(MEDIA_LIBRARY_REGISTRY, "media-library.emojis"),
    savedJournalStickers: getTransferField(JOURNAL_REGISTRY, "journal.journal-stickers"),
    scheduleAppTheme: getTransferField(SCHEDULE_REGISTRY, "schedule.schedule-app-theme"),
    scheduledMessages: getTransferField(PROACTIVE_REGISTRY, "proactive.scheduled-messages"),
    socialAppData: getTransferField(SOCIAL_REGISTRY, "social.social-app-data"),
    socialPosts: getTransferField(SOCIAL_REGISTRY, "social.social-posts"),
    songs: getTransferField(SONGWRITING_REGISTRY, "songwriting.songs"),
    storyTheaterAppearance: getTransferField(DATE_REGISTRY, "date.story-theater-appearance"),
    storyTheaterMasks: getTransferField(DATE_REGISTRY, "date.story-theater-masks"),
    storyTheaterPresets: getTransferField(DATE_REGISTRY, "date.story-theater-presets"),
    storyTheaters: getTransferField(DATE_REGISTRY, "date.story-theaters"),
    studyApiConfig: getTransferField(STUDY_REGISTRY, "study.study-api-config"),
    studyTutorPresets: getTransferField(STUDY_REGISTRY, "study.study-tutor-presets"),
    tasks: getTransferField(SCHEDULE_REGISTRY, "schedule.tasks"),
    theme: getTransferField(APPEARANCE_REGISTRY, "appearance.theme"),
    topicBoxes: getTransferField(MEMORY_PALACE_REGISTRY, "memory-palace.topic-boxes"),
    trackerEntries: getTransferField(HANDBOOK_REGISTRY, "handbook.tracker-entries"),
    trackers: getTransferField(HANDBOOK_REGISTRY, "handbook.trackers"),
    userProfile: getTransferField(PROFILE_REGISTRY, "profile.user-profile"),
    vrAnnotations: getTransferField(VR_WORLD_REGISTRY, "vr-world.vr-annotations"),
    vrGuestbook: getTransferField(VR_WORLD_REGISTRY, "vr-world.vr-guestbook"),
    vrLetters: getTransferField(VR_WORLD_REGISTRY, "vr-world.vr-letters"),
    vrMusicRoom: getTransferField(VR_WORLD_REGISTRY, "vr-world.vr-music"),
    vrNovels: getTransferField(VR_WORLD_REGISTRY, "vr-world.vr-novels"),
    vrPostOffice: getTransferField(VR_WORLD_REGISTRY, "vr-world.vr-post-office"),
    vrPresets: getTransferField(VR_WORLD_REGISTRY, "vr-world.vr-presets"),
    vrScripts: getTransferField(VR_WORLD_REGISTRY, "vr-world.vr-scripts"),
    vrSettings: getTransferField(VR_WORLD_REGISTRY, "vr-world.vr-settings"),
    vrSignal: getTransferField(VR_WORLD_REGISTRY, "vr-world.vr-signal"),
    vrStagedPlays: getTransferField(VR_WORLD_REGISTRY, "vr-world.vr-plays"),
    worldbooks: getTransferField(WORLDBOOK_REGISTRY, "worldbook.worldbooks"),
    worldEpisodes: getTransferField(WORLD_HOME_REGISTRY, "world-home.world-episodes"),
    worldHomeLocal: getTransferField(WORLD_HOME_REGISTRY, "world-home.world-home-local"),
    worlds: getTransferField(WORLD_HOME_REGISTRY, "world-home.worlds"),
    xhsActivities: getTransferField(XHS_REGISTRY, "xhs.xhs-activities"),
    xhsOwnedPosts: getTransferField(XHS_REGISTRY, "xhs.xhs-owned-posts"),
    xhsStockImages: getTransferField(XHS_REGISTRY, "xhs.xhs-stock"),
} as const;
