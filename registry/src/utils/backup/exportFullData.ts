import { migrateLegacyWhiteboxPresets } from '../legacyWhiteboxPresets';
import { exportBeautyPreferences } from '../beautyPreferencesBackup';
import { exportBeautyAuthorBackup } from '../beautyAuthorBackup';
import type { FullBackupData } from '../../types';
import { exportPostOfficeLocal } from '../vrWorld/postOffice';
import { exportSignalLocal } from '../vrWorld/signal';
import { exportLuckinLocal } from '../luckinMcpClient';
import { exportMcdLocal } from '../mcdMcpClient';
import { exportMcpLocal } from '../mcpClient';
import { exportAmsg2GlobalConfig } from '../activeMsgStore';
import { exportWorldHomeLocal } from '../worldHome/localBackup';
import { exportDesktopSkinLocal } from '../desktopSkinBackup';
import { STORE_CHARACTERS, STORE_CHAR_GROUPS, STORE_MESSAGES, STORE_EMOJIS, STORE_EMOJI_CATEGORIES, STORE_THEMES, STORE_ASSETS, STORE_SCHEDULED, STORE_GALLERY, STORE_USER, STORE_DIARIES, STORE_TASKS, STORE_ANNIVERSARIES, STORE_ROOM_TODOS, STORE_ROOM_NOTES, STORE_GROUPS, STORE_JOURNAL_STICKERS, STORE_SOCIAL_POSTS, STORE_COURSES, STORE_GAMES, STORE_WORLDBOOKS, STORE_NOVELS, STORE_BANK_TX, STORE_BANK_DATA, STORE_XHS_STOCK, STORE_XHS_ACTIVITIES, STORE_XHS_OWNED_POSTS, STORE_SONGS, STORE_QUIZZES, STORE_GUIDEBOOK, STORE_LIFE_SIM, STORE_HANDBOOK, STORE_TRACKERS, STORE_TRACKER_ENTRIES, STORE_HOTNEWS, STORE_VR_NOVELS, STORE_VR_ANNOTATIONS, STORE_CC_PARTS, STORE_VR_MUSIC, STORE_VR_GUESTBOOK, STORE_VR_SCRIPTS, STORE_VR_PLAYS, STORE_VR_PRESETS, STORE_VR_LETTERS, STORE_VR_SETTINGS, STORE_WORLDS, STORE_WORLD_EPISODES, STORE_LIFE_RECORDS, STORE_MED_PLANS, STORE_LIFE_SETTINGS, STORE_STORY_THEATERS, STORE_STORY_THEATER_PRESETS, STORE_STORY_THEATER_MASKS } from '../../registry/storeNames';
import { BACKUP_FIELDS } from '../../registry/backupFields';

export function createExportFullData(
    openDB: () => Promise<IDBDatabase>,
    getDatabase: () => Parameters<typeof migrateLegacyWhiteboxPresets>[0],
) {
    return async function exportFullData(
      options: { includeBackendConnection?: boolean } = {},
  ): Promise<Partial<FullBackupData>> {
      await migrateLegacyWhiteboxPresets(getDatabase());
      const db = await openDB();

      const getAllFromStore = (storeName: string): Promise<any[]> => {
          if (!db.objectStoreNames.contains(storeName)) {
              return Promise.resolve([]);
          }
          return new Promise((resolve) => {
              const tx = db.transaction(storeName, 'readonly');
              const store = tx.objectStore(storeName);
              const req = store.getAll();
              req.onsuccess = () => resolve(req.result || []);
              req.onerror = () => resolve([]);
          });
      };

      const [characters, characterGroups, messages, themes, emojis, emojiCategories, assets, galleryImages, userProfiles, diaries, tasks, anniversaries, roomTodos, roomNotes, groups, journalStickers, socialPosts, courses, games, worldbooks, storyTheaters, storyTheaterPresets, storyTheaterMasks, novels, bankTx, bankData, xhsActivities, xhsOwnedPosts, xhsStockImages, songs, quizzes, guidebookSessions, scheduledMessages, lifeSimStates, handbooks, trackers, trackerEntries, hotNewsSnapshots, vrNovels, vrAnnotations, customCreatorParts, vrMusic, vrGuestbook, vrScripts, vrStagedPlays, vrPresets, vrLetters, vrSettings, worlds, worldEpisodes, lifeRecords, medPlans, lifeRecordSettings] = await Promise.all([
          getAllFromStore(STORE_CHARACTERS),
          getAllFromStore(STORE_CHAR_GROUPS),
          getAllFromStore(STORE_MESSAGES),
          getAllFromStore(STORE_THEMES),
          getAllFromStore(STORE_EMOJIS),
          getAllFromStore(STORE_EMOJI_CATEGORIES),
          getAllFromStore(STORE_ASSETS),
          getAllFromStore(STORE_GALLERY),
          getAllFromStore(STORE_USER),
          getAllFromStore(STORE_DIARIES),
          getAllFromStore(STORE_TASKS),
          getAllFromStore(STORE_ANNIVERSARIES),
          getAllFromStore(STORE_ROOM_TODOS),
          getAllFromStore(STORE_ROOM_NOTES),
          getAllFromStore(STORE_GROUPS),
          getAllFromStore(STORE_JOURNAL_STICKERS),
          getAllFromStore(STORE_SOCIAL_POSTS),
          getAllFromStore(STORE_COURSES),
          getAllFromStore(STORE_GAMES),
          getAllFromStore(STORE_WORLDBOOKS),
          getAllFromStore(STORE_STORY_THEATERS),
          getAllFromStore(STORE_STORY_THEATER_PRESETS),
          getAllFromStore(STORE_STORY_THEATER_MASKS),
          getAllFromStore(STORE_NOVELS),
          getAllFromStore(STORE_BANK_TX),
          getAllFromStore(STORE_BANK_DATA),
          getAllFromStore(STORE_XHS_ACTIVITIES),
          getAllFromStore(STORE_XHS_OWNED_POSTS),
          getAllFromStore(STORE_XHS_STOCK),
          getAllFromStore(STORE_SONGS),
          getAllFromStore(STORE_QUIZZES),
          getAllFromStore(STORE_GUIDEBOOK),
          getAllFromStore(STORE_SCHEDULED),
          getAllFromStore(STORE_LIFE_SIM),
          getAllFromStore(STORE_HANDBOOK),
          getAllFromStore(STORE_TRACKERS),
          getAllFromStore(STORE_TRACKER_ENTRIES),
          getAllFromStore(STORE_HOTNEWS),
          getAllFromStore(STORE_VR_NOVELS),
          getAllFromStore(STORE_VR_ANNOTATIONS),
          getAllFromStore(STORE_CC_PARTS),
          getAllFromStore(STORE_VR_MUSIC),
          getAllFromStore(STORE_VR_GUESTBOOK),
          getAllFromStore(STORE_VR_SCRIPTS),
          getAllFromStore(STORE_VR_PLAYS),
          getAllFromStore(STORE_VR_PRESETS),
          getAllFromStore(STORE_VR_LETTERS),
          getAllFromStore(STORE_VR_SETTINGS),
          getAllFromStore(STORE_WORLDS),
          getAllFromStore(STORE_WORLD_EPISODES),
          getAllFromStore(STORE_LIFE_RECORDS),
          getAllFromStore(STORE_MED_PLANS),
          getAllFromStore(STORE_LIFE_SETTINGS),
      ]);

      const userProfile = userProfiles.length > 0 ? {
          name: userProfiles[0].name,
          avatar: userProfiles[0].avatar,
          bio: userProfiles[0].bio
      } : undefined;

      const mainState = bankData.find((d: any) => d.id === 'main_state');
      const dollhouseRecord = bankData.find((d: any) => d.id === 'dollhouse_state');

      return {
          [BACKUP_FIELDS.characters]: characters, [BACKUP_FIELDS.characterGroups]: characterGroups, [BACKUP_FIELDS.messages]: messages, [BACKUP_FIELDS.customThemes]: themes, [BACKUP_FIELDS.savedEmojis]: emojis, [BACKUP_FIELDS.emojiCategories]: emojiCategories, [BACKUP_FIELDS.assets]: assets, [BACKUP_FIELDS.galleryImages]: galleryImages, [BACKUP_FIELDS.userProfile]: userProfile, [BACKUP_FIELDS.diaries]: diaries, [BACKUP_FIELDS.tasks]: tasks, [BACKUP_FIELDS.anniversaries]: anniversaries, [BACKUP_FIELDS.roomTodos]: roomTodos, [BACKUP_FIELDS.roomNotes]: roomNotes, [BACKUP_FIELDS.groups]: groups, [BACKUP_FIELDS.savedJournalStickers]: journalStickers, [BACKUP_FIELDS.socialPosts]: socialPosts, [BACKUP_FIELDS.courses]: courses, [BACKUP_FIELDS.games]: games, [BACKUP_FIELDS.worldbooks]: worldbooks, [BACKUP_FIELDS.storyTheaters]: storyTheaters, [BACKUP_FIELDS.storyTheaterPresets]: storyTheaterPresets, [BACKUP_FIELDS.storyTheaterMasks]: storyTheaterMasks, [BACKUP_FIELDS.novels]: novels,
          [BACKUP_FIELDS.bankState]: mainState ? { ...mainState, id: undefined } : undefined,
          [BACKUP_FIELDS.bankDollhouse]: dollhouseRecord?.data || undefined,
          [BACKUP_FIELDS.bankTransactions]: bankTx,
          [BACKUP_FIELDS.xhsActivities]: xhsActivities,
          [BACKUP_FIELDS.xhsOwnedPosts]: xhsOwnedPosts,
          [BACKUP_FIELDS.xhsStockImages]: xhsStockImages,
          [BACKUP_FIELDS.songs]: songs,
          [BACKUP_FIELDS.quizSessions]: quizzes,
          [BACKUP_FIELDS.guidebookSessions]: guidebookSessions,
          [BACKUP_FIELDS.scheduledMessages]: scheduledMessages,
          [BACKUP_FIELDS.lifeSimState]: lifeSimStates[0] || null,
          [BACKUP_FIELDS.handbooks]: handbooks,
          [BACKUP_FIELDS.trackers]: trackers,
          [BACKUP_FIELDS.trackerEntries]: trackerEntries,
          [BACKUP_FIELDS.lifeRecords]: lifeRecords,
          [BACKUP_FIELDS.medPlans]: medPlans,
          [BACKUP_FIELDS.lifeRecordSettings]: lifeRecordSettings,
          [BACKUP_FIELDS.hotNewsSnapshots]: hotNewsSnapshots,
          [BACKUP_FIELDS.vrNovels]: vrNovels,
          [BACKUP_FIELDS.vrAnnotations]: vrAnnotations,
          [BACKUP_FIELDS.customCreatorParts]: customCreatorParts,
          [BACKUP_FIELDS.vrMusicRoom]: vrMusic && vrMusic.length ? vrMusic[0] : undefined,
          [BACKUP_FIELDS.vrGuestbook]: vrGuestbook && vrGuestbook.length ? vrGuestbook[0] : undefined,
          [BACKUP_FIELDS.vrScripts]: vrScripts,
          [BACKUP_FIELDS.vrStagedPlays]: vrStagedPlays,
          [BACKUP_FIELDS.vrPresets]: vrPresets,
          [BACKUP_FIELDS.vrLetters]: vrLetters,
          [BACKUP_FIELDS.vrSettings]: vrSettings,
          [BACKUP_FIELDS.vrPostOffice]: exportPostOfficeLocal(), // 邮局本机配置（身份/后端地址，存 localStorage）
          [BACKUP_FIELDS.vrSignal]: exportSignalLocal(),         // 信号坠落处本机记录（句子归属「你·角色」+ 反复用清单，存 localStorage）
          [BACKUP_FIELDS.worlds]: worlds,
          [BACKUP_FIELDS.worldEpisodes]: worldEpisodes,
          [BACKUP_FIELDS.worldHomeLocal]: exportWorldHomeLocal(), // 家园本机配置：全局 API + 文风收藏（存 localStorage）
          [BACKUP_FIELDS.luckinLocal]: exportLuckinLocal(),       // 瑞幸 token + 启用状态（存 localStorage）
          [BACKUP_FIELDS.mcdLocal]: exportMcdLocal(),             // 麦当劳 token + 启用状态（存 localStorage）
          [BACKUP_FIELDS.mcpLocal]: exportMcpLocal(),             // 通用 MCP 服务器配置（存 localStorage）
          [BACKUP_FIELDS.amsg2GlobalConfig]: await exportAmsg2GlobalConfig(options), // 主动消息 2.0 全局配置（存独立的 ActiveMsg 库；后端连接默认不带走）
          [BACKUP_FIELDS.beautyAuthorLocal]: exportBeautyAuthorBackup(),
          [BACKUP_FIELDS.beautyPreferences]: exportBeautyPreferences(),
          [BACKUP_FIELDS.desktopSkinLocal]: await exportDesktopSkinLocal(), // 桌面皮肤：界面配色 + 看板 banner（看板图令牌解析为 data URL）
      };
  };
}
