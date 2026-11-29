import { restoreDecorationMedia } from '../decorationMediaBackup';
import { importBeautyPreferences } from '../beautyPreferencesBackup';
import { importBeautyAuthorBackup } from '../beautyAuthorBackup';
import type { CharacterProfile, FullBackupData } from '../../types';
import { importPostOfficeLocal } from '../vrWorld/postOffice';
import { importSignalLocal } from '../vrWorld/signal';
import { importLuckinLocal } from '../luckinMcpClient';
import { importMcdLocal } from '../mcdMcpClient';
import { importMcpLocal } from '../mcpClient';
import { importAmsg2GlobalConfig } from '../activeMsgStore';
import { importWorldHomeLocal } from '../worldHome/localBackup';
import { importDesktopSkinLocal } from '../desktopSkinBackup';
import { STORE_CHARACTERS, STORE_CHAR_GROUPS, STORE_MESSAGES, STORE_EMOJIS, STORE_EMOJI_CATEGORIES, STORE_THEMES, STORE_ASSETS, STORE_SCHEDULED, STORE_GALLERY, STORE_USER, STORE_DIARIES, STORE_TASKS, STORE_ANNIVERSARIES, STORE_ROOM_TODOS, STORE_ROOM_NOTES, STORE_GROUPS, STORE_JOURNAL_STICKERS, STORE_SOCIAL_POSTS, STORE_COURSES, STORE_GAMES, STORE_WORLDBOOKS, STORE_NOVELS, STORE_BANK_TX, STORE_BANK_DATA, STORE_XHS_STOCK, STORE_XHS_ACTIVITIES, STORE_XHS_OWNED_POSTS, STORE_SONGS, STORE_QUIZZES, STORE_GUIDEBOOK, STORE_LIFE_SIM, STORE_DAILY_SCHEDULE, STORE_HANDBOOK, STORE_TRACKERS, STORE_TRACKER_ENTRIES, STORE_HOTNEWS, STORE_VR_NOVELS, STORE_VR_ANNOTATIONS, STORE_CC_PARTS, STORE_VR_MUSIC, STORE_VR_GUESTBOOK, STORE_VR_SCRIPTS, STORE_VR_PLAYS, STORE_VR_PRESETS, STORE_VR_LETTERS, STORE_VR_SETTINGS, STORE_WORLDS, STORE_WORLD_EPISODES, STORE_LIFE_RECORDS, STORE_MED_PLANS, STORE_LIFE_SETTINGS, STORE_STORY_THEATERS, STORE_STORY_THEATER_PRESETS, STORE_STORY_THEATER_MASKS } from '../../registry/storeNames';
import { BACKUP_FIELDS } from '../../registry/backupFields';
import type { createVrWorldRepository } from '../repositories/vrWorldRepository';


const {
    amsg2GlobalConfig: amsg2GlobalConfigField,
    anniversaries: anniversariesField,
    anticipations: anticipationsField,
    assets: assetsField,
    bankDollhouse: bankDollhouseField,
    bankState: bankStateField,
    bankTransactions: bankTransactionsField,
    beautyAuthorLocal: beautyAuthorLocalField,
    beautyPreferences: beautyPreferencesField,
    characterGroups: characterGroupsField,
    characters: charactersField,
    courses: coursesField,
    customCreatorParts: customCreatorPartsField,
    customThemes: customThemesField,
    dailySchedules: dailySchedulesField,
    desktopSkinLocal: desktopSkinLocalField,
    diaries: diariesField,
    digestReports: digestReportsField,
    emojiCategories: emojiCategoriesField,
    eventBoxes: eventBoxesField,
    galleryImages: galleryImagesField,
    games: gamesField,
    groups: groupsField,
    guidebookSessions: guidebookSessionsField,
    handbooks: handbooksField,
    hotNewsSnapshots: hotNewsSnapshotsField,
    lifeRecordSettings: lifeRecordSettingsField,
    lifeRecords: lifeRecordsField,
    lifeSimState: lifeSimStateField,
    luckinLocal: luckinLocalField,
    mcdLocal: mcdLocalField,
    mcpLocal: mcpLocalField,
    medPlans: medPlansField,
    mediaAssets: mediaAssetsField,
    memoryBatches: memoryBatchesField,
    memoryLinks: memoryLinksField,
    memoryNodes: memoryNodesField,
    memoryVectors: memoryVectorsField,
    messages: messagesField,
    novels: novelsField,
    pixelHomeAssets: pixelHomeAssetsField,
    pixelHomeLayouts: pixelHomeLayoutsField,
    quizSessions: quizSessionsField,
    roomNotes: roomNotesField,
    roomPlates: roomPlatesField,
    roomTodos: roomTodosField,
    savedEmojis: savedEmojisField,
    savedJournalStickers: savedJournalStickersField,
    scheduledMessages: scheduledMessagesField,
    socialPosts: socialPostsField,
    songs: songsField,
    storyTheaterMasks: storyTheaterMasksField,
    storyTheaterPresets: storyTheaterPresetsField,
    storyTheaters: storyTheatersField,
    tasks: tasksField,
    topicBoxes: topicBoxesField,
    trackerEntries: trackerEntriesField,
    trackers: trackersField,
    userProfile: userProfileField,
    vrAnnotations: vrAnnotationsField,
    vrGuestbook: vrGuestbookField,
    vrLetters: vrLettersField,
    vrMusicRoom: vrMusicRoomField,
    vrNovels: vrNovelsField,
    vrPostOffice: vrPostOfficeField,
    vrPresets: vrPresetsField,
    vrScripts: vrScriptsField,
    vrSettings: vrSettingsField,
    vrSignal: vrSignalField,
    vrStagedPlays: vrStagedPlaysField,
    worldEpisodes: worldEpisodesField,
    worldHomeLocal: worldHomeLocalField,
    worldbooks: worldbooksField,
    worlds: worldsField,
    xhsActivities: xhsActivitiesField,
    xhsOwnedPosts: xhsOwnedPostsField,
    xhsStockImages: xhsStockImagesField,
} = BACKUP_FIELDS;
export function createImportFullData(
    openDB: () => Promise<IDBDatabase>,
    getDatabase: () => Pick<ReturnType<typeof createVrWorldRepository>, "saveVRMusicRoom" | "saveVRGuestbook" | "saveVRScript" | "saveVRStagedPlay" | "saveVRPreset" | "saveVRSettingRecord">,
) {
    return async function importFullData(
      data: FullBackupData,
      options: {
          beforeWrite?: (root: any, label: string) => Promise<void>;
          onProgress?: (progress: {
              label: string;
              stage: 'start' | 'items' | 'done';
              sectionDone: number;
              sectionTotal: number;
              itemDone?: number;
              itemTotal?: number;
          }) => void;
          /**
           * 让备份里带的 Worker 地址 / 密钥 / 用户 id 落地。默认不落：导入者未必知道
           * 这份文件是谁的，静默连上去的话，ta 的 API 凭据和聊天上下文会写进别人那台 D1。
           */
          allowBackendConnection?: boolean;
      } = {}
  ): Promise<void> {
      const db = await openDB();

      const availableStores = [
          STORE_CHARACTERS, STORE_CHAR_GROUPS, STORE_MESSAGES, STORE_THEMES, STORE_EMOJIS, STORE_EMOJI_CATEGORIES,
          STORE_ASSETS, STORE_GALLERY, STORE_USER, STORE_DIARIES,
          STORE_TASKS, STORE_ANNIVERSARIES, STORE_ROOM_TODOS, STORE_ROOM_NOTES,
          STORE_GROUPS, STORE_JOURNAL_STICKERS, STORE_SOCIAL_POSTS, STORE_COURSES, STORE_GAMES, STORE_WORLDBOOKS, STORE_STORY_THEATERS, STORE_STORY_THEATER_PRESETS, STORE_STORY_THEATER_MASKS, STORE_NOVELS, STORE_SONGS,
          STORE_BANK_TX, STORE_BANK_DATA,
          STORE_XHS_ACTIVITIES, STORE_XHS_OWNED_POSTS, STORE_XHS_STOCK,
          STORE_QUIZZES,
          STORE_GUIDEBOOK,
          STORE_SCHEDULED,
          STORE_LIFE_SIM,
          STORE_DAILY_SCHEDULE,
          STORE_HANDBOOK,
          STORE_TRACKERS,
          STORE_TRACKER_ENTRIES,
          STORE_LIFE_RECORDS,
          STORE_MED_PLANS,
          STORE_LIFE_SETTINGS,
          STORE_HOTNEWS,
          STORE_VR_NOVELS, STORE_VR_ANNOTATIONS, STORE_CC_PARTS, STORE_VR_MUSIC, STORE_VR_GUESTBOOK, STORE_VR_SCRIPTS, STORE_VR_PLAYS, STORE_VR_PRESETS, STORE_VR_LETTERS, STORE_VR_SETTINGS,
          STORE_WORLDS, STORE_WORLD_EPISODES,
          'memory_nodes', 'memory_vectors', 'memory_links', 'topic_boxes', 'anticipations', 'event_boxes',
          'room_plates', 'digest_reports',
          'memory_batches', 'pixel_home_assets', 'pixel_home_layouts'
      ].filter(name => db.objectStoreNames.contains(name));

      const hasStore = (storeName: string) => availableStores.includes(storeName);

      const waitForTransaction = (tx: IDBTransaction) => new Promise<void>((resolve, reject) => {
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction failed'));
          tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
      });

      const withStore = async (storeName: string, writer: (store: IDBObjectStore) => void): Promise<void> => {
          if (!hasStore(storeName)) return;
          const tx = db.transaction(storeName, 'readwrite');
          try {
              writer(tx.objectStore(storeName));
          } catch (err) {
              try { tx.abort(); } catch { /* ignore */ }
              throw err;
          }
          await waitForTransaction(tx);
      };

      const getAllFromStore = async <T,>(storeName: string): Promise<T[]> => {
          if (!hasStore(storeName)) return [];
          return new Promise((resolve, reject) => {
              const tx = db.transaction(storeName, 'readonly');
              const request = tx.objectStore(storeName).getAll();
              request.onsuccess = () => resolve(request.result as T[]);
              request.onerror = () => reject(request.error || tx.error);
              tx.onerror = () => reject(tx.error || new Error('IndexedDB read failed'));
              tx.onabort = () => reject(tx.error || new Error('IndexedDB read aborted'));
          });
      };

      const plannedSections = [
          data[charactersField] !== undefined || data[mediaAssetsField] !== undefined,
          data[characterGroupsField] !== undefined,
          data[messagesField] !== undefined,
          data[customThemesField] !== undefined,
          data[savedEmojisField] !== undefined,
          data[emojiCategoriesField] !== undefined,
          data[assetsField] !== undefined,
          data[savedJournalStickersField] !== undefined,
          data[galleryImagesField] !== undefined,
          data[diariesField] !== undefined,
          data[tasksField] !== undefined,
          data[anniversariesField] !== undefined,
          data[roomTodosField] !== undefined,
          data[roomNotesField] !== undefined,
          data[groupsField] !== undefined,
          data[socialPostsField] !== undefined,
          data[coursesField] !== undefined,
          data[gamesField] !== undefined,
          data[worldbooksField] !== undefined,
          data[storyTheatersField] !== undefined,
          data[storyTheaterPresetsField] !== undefined,
          data[storyTheaterMasksField] !== undefined,
          data[novelsField] !== undefined,
          data[songsField] !== undefined,
          data[quizSessionsField] !== undefined,
          data[guidebookSessionsField] !== undefined,
          data[scheduledMessagesField] !== undefined,
          data[lifeSimStateField] !== undefined,
          data[bankTransactionsField] !== undefined,
          data[xhsActivitiesField] !== undefined,
          data[xhsStockImagesField] !== undefined,
          data[memoryNodesField] !== undefined,
          data[memoryVectorsField] !== undefined,
          data[memoryLinksField] !== undefined,
          data[topicBoxesField] !== undefined,
          data[anticipationsField] !== undefined,
          data[eventBoxesField] !== undefined,
          data[roomPlatesField] !== undefined,
          data[digestReportsField] !== undefined,
          data[memoryBatchesField] !== undefined,
          data[dailySchedulesField] !== undefined,
          data[handbooksField] !== undefined,
          data[trackersField] !== undefined,
          data[trackerEntriesField] !== undefined,
          data[lifeRecordsField] !== undefined,
          data[medPlansField] !== undefined,
          data[lifeRecordSettingsField] !== undefined,
          data[hotNewsSnapshotsField] !== undefined,
          data[vrNovelsField] !== undefined,
          data[vrAnnotationsField] !== undefined,
          data[customCreatorPartsField] !== undefined,
          data[vrMusicRoomField] !== undefined,
          data[vrGuestbookField] !== undefined,
          data[vrScriptsField] !== undefined,
          data[vrStagedPlaysField] !== undefined,
          data[vrPresetsField] !== undefined,
          data[vrLettersField] !== undefined,
          (data as any)[vrPostOfficeField] !== undefined,
          data[worldsField] !== undefined,
          data[worldEpisodesField] !== undefined,
          (data as any)[worldHomeLocalField] !== undefined,
          (data as any)[luckinLocalField] !== undefined,
          (data as any)[mcdLocalField] !== undefined,
          data[pixelHomeAssetsField] !== undefined,
          data[pixelHomeLayoutsField] !== undefined,
          data[userProfileField] !== undefined,
          data[bankStateField] !== undefined || data[bankDollhouseField] !== undefined,
      ];
      const sectionTotal = Math.max(1, plannedSections.filter(Boolean).length);
      let sectionDone = 0;

      const report = (
          label: string,
          stage: 'start' | 'items' | 'done',
          itemDone?: number,
          itemTotal?: number
      ) => {
          options.onProgress?.({
              label,
              stage,
              sectionDone,
              sectionTotal,
              itemDone,
              itemTotal,
          });
      };

      const runSection = async (
          label: string,
          present: boolean,
          work: () => Promise<void>,
          itemTotal?: number
      ) => {
          if (!present) return;
          report(label, 'start', 0, itemTotal);
          await work();
          sectionDone += 1;
          report(label, 'done', itemTotal, itemTotal);
      };

      const beforeWrite = async (root: any, label: string, restoreAssets: boolean) => {
          if (!restoreAssets || root === undefined || root === null) return;
          if (!options.beforeWrite) return;
          await options.beforeWrite(root, label);
      };

      const clearStore = async (storeName: string) => {
          await withStore(storeName, store => {
              store.clear();
          });
      };

      const putItems = async (
          storeName: string,
          items: any[] | undefined | null,
          label: string,
          restoreAssets = true
      ) => {
          if (!hasStore(storeName) || !items || items.length === 0) return;

          const CHUNK_SIZE = 50;
          const total = items.length;
          for (let i = 0; i < total; i += CHUNK_SIZE) {
              const end = Math.min(i + CHUNK_SIZE, total);
              const chunk = items.slice(i, end).filter(Boolean);
              if (chunk.length === 0) {
                  report(label, 'items', end, total);
                  continue;
              }
              await beforeWrite(chunk, label, restoreAssets);
              await withStore(storeName, store => {
                  chunk.forEach(item => store.put(item));
              });
              for (let j = i; j < end; j++) {
                  (items as any[])[j] = undefined;
              }
              report(label, 'items', end, total);
          }
      };

      const clearAndAdd = async (
          storeName: string,
          items: any[] | undefined | null,
          label: string,
          restoreAssets = true
      ) => {
          if (!hasStore(storeName) || items === undefined || items === null) return;
          await clearStore(storeName);
          await putItems(storeName, items, label, restoreAssets);
      };

      const mergeStore = async (
          storeName: string,
          items: any[] | undefined | null,
          label: string,
          restoreAssets = true
      ) => {
          if (!hasStore(storeName) || !items || items.length === 0) return;
          await putItems(storeName, items, label, restoreAssets);
      };

      const applyMediaToChar = (c: CharacterProfile, media: NonNullable<FullBackupData['mediaAssets']>[number]): CharacterProfile => {
          return {
              ...c,
              avatar: media.avatar || c.avatar,
              companionAvatar: media.companionAvatar || c.companionAvatar,
              companionTouchSettings: media.companionTouchSettings || c.companionTouchSettings,
              sprites: media.sprites || c.sprites,
              dateSkinSets: media.dateSkinSets || c.dateSkinSets,
              activeSkinSetId: media.activeSkinSetId || c.activeSkinSetId,
              customDateSprites: media.customDateSprites || c.customDateSprites,
              spriteConfig: media.spriteConfig || c.spriteConfig,
              chatBackground: media.backgrounds?.chat || c.chatBackground,
              dateBackground: media.backgrounds?.date || c.dateBackground,
              roomConfig: c.roomConfig ? {
                  ...c.roomConfig,
                  wallImage: media.backgrounds?.roomWall || c.roomConfig.wallImage,
                  floorImage: media.backgrounds?.roomFloor || c.roomConfig.floorImage,
                  items: c.roomConfig.items.map(item => {
                      const img = media.roomItems?.[item.id];
                      return img ? { ...item, image: img } : item;
                  })
              } : c.roomConfig,
              ...restoreDecorationMedia(media.decoration),
          } as CharacterProfile;
      };

      const hasCharacterBackup = Array.isArray(data[charactersField]);

      await runSection('角色资料', data[charactersField] !== undefined || data[mediaAssetsField] !== undefined, async () => {
          if (data[charactersField]) {
              if (data[mediaAssetsField]) {
                  await beforeWrite(data[mediaAssetsField], '角色媒体', true);
                  const mediaAssets = data[mediaAssetsField];
                  data[charactersField] = data[charactersField].map(c => {
                      const media = mediaAssets.find(m => m.charId === c.id);
                      return media ? applyMediaToChar(c, media) : c;
                  });
              }
              await clearAndAdd(STORE_CHARACTERS, data[charactersField], '角色资料', true);
          } else if (data[mediaAssetsField] && hasStore(STORE_CHARACTERS)) {
              await beforeWrite(data[mediaAssetsField], '角色媒体', true);
              const mediaAssets = data[mediaAssetsField];
              const existingChars = await getAllFromStore<CharacterProfile>(STORE_CHARACTERS);
              if (existingChars.length > 0) {
                  const updatedChars = existingChars.map(c => {
                      const media = mediaAssets.find(m => m.charId === c.id);
                      return media ? applyMediaToChar(c, media) : c;
                  });
                  await putItems(STORE_CHARACTERS, updatedChars, '角色资料', false);
              }
          }
          data[charactersField] = undefined as any;
          data[mediaAssetsField] = undefined as any;
      }, data[charactersField]?.length || data[mediaAssetsField]?.length || 0);

      await runSection('角色分组', data[characterGroupsField] !== undefined, async () => {
          await mergeStore(STORE_CHAR_GROUPS, data[characterGroupsField], '角色分组', false);
          data[characterGroupsField] = undefined as any;
      }, data[characterGroupsField]?.length || 0);

      await runSection('聊天记录', data[messagesField] !== undefined, async () => {
          if (!hasStore(STORE_MESSAGES)) return;
          const isPatchMode = !hasCharacterBackup;
          if (!isPatchMode) {
              await clearStore(STORE_MESSAGES);
          }
          await putItems(STORE_MESSAGES, data[messagesField] || [], '聊天记录', true);
          data[messagesField] = undefined as any;
      }, data[messagesField]?.length || 0);

      await runSection('聊天主题', data[customThemesField] !== undefined, async () => {
          await mergeStore(STORE_THEMES, data[customThemesField], '聊天主题', true);
          data[customThemesField] = undefined as any;
      }, data[customThemesField]?.length || 0);
      await runSection('表情包', data[savedEmojisField] !== undefined, async () => {
          await mergeStore(STORE_EMOJIS, data[savedEmojisField], '表情包', true);
          data[savedEmojisField] = undefined as any;
      }, data[savedEmojisField]?.length || 0);
      await runSection('表情分类', data[emojiCategoriesField] !== undefined, async () => {
          await mergeStore(STORE_EMOJI_CATEGORIES, data[emojiCategoriesField], '表情分类', false);
          data[emojiCategoriesField] = undefined as any;
      }, data[emojiCategoriesField]?.length || 0);
      await runSection('系统资源', data[assetsField] !== undefined, async () => {
          await clearAndAdd(STORE_ASSETS, data[assetsField] || [], '系统资源', true);
          data[assetsField] = undefined as any;
      }, data[assetsField]?.length || 0);
      await runSection('日记贴纸', data[savedJournalStickersField] !== undefined, async () => {
          await mergeStore(STORE_JOURNAL_STICKERS, data[savedJournalStickersField], '日记贴纸', true);
          data[savedJournalStickersField] = undefined as any;
      }, data[savedJournalStickersField]?.length || 0);

      await runSection('相册图片', data[galleryImagesField] !== undefined, async () => {
          await clearAndAdd(STORE_GALLERY, data[galleryImagesField], '相册图片', true);
          data[galleryImagesField] = undefined as any;
      }, data[galleryImagesField]?.length || 0);
      await runSection('日记', data[diariesField] !== undefined, async () => {
          await clearAndAdd(STORE_DIARIES, data[diariesField], '日记', true);
          data[diariesField] = undefined as any;
      }, data[diariesField]?.length || 0);
      await runSection('任务', data[tasksField] !== undefined, async () => {
          await clearAndAdd(STORE_TASKS, data[tasksField], '任务', false);
          data[tasksField] = undefined as any;
      }, data[tasksField]?.length || 0);
      await runSection('纪念日', data[anniversariesField] !== undefined, async () => {
          await clearAndAdd(STORE_ANNIVERSARIES, data[anniversariesField], '纪念日', false);
          data[anniversariesField] = undefined as any;
      }, data[anniversariesField]?.length || 0);
      await runSection('房间待办', data[roomTodosField] !== undefined, async () => {
          await clearAndAdd(STORE_ROOM_TODOS, data[roomTodosField], '房间待办', false);
          data[roomTodosField] = undefined as any;
      }, data[roomTodosField]?.length || 0);
      await runSection('房间便签', data[roomNotesField] !== undefined, async () => {
          await clearAndAdd(STORE_ROOM_NOTES, data[roomNotesField], '房间便签', false);
          data[roomNotesField] = undefined as any;
      }, data[roomNotesField]?.length || 0);
      await runSection('群聊资料', data[groupsField] !== undefined, async () => {
          await clearAndAdd(STORE_GROUPS, data[groupsField], '群聊资料', true);
          data[groupsField] = undefined as any;
      }, data[groupsField]?.length || 0);
      await runSection('动态帖子', data[socialPostsField] !== undefined, async () => {
          await clearAndAdd(STORE_SOCIAL_POSTS, data[socialPostsField], '动态帖子', true);
          data[socialPostsField] = undefined as any;
      }, data[socialPostsField]?.length || 0);
      await runSection('学习课程', data[coursesField] !== undefined, async () => {
          await clearAndAdd(STORE_COURSES, data[coursesField], '学习课程', false);
          data[coursesField] = undefined as any;
      }, data[coursesField]?.length || 0);
      await runSection('游戏记录', data[gamesField] !== undefined, async () => {
          await clearAndAdd(STORE_GAMES, data[gamesField], '游戏记录', false);
          data[gamesField] = undefined as any;
      }, data[gamesField]?.length || 0);
      await runSection('世界书', data[worldbooksField] !== undefined, async () => {
          await clearAndAdd(STORE_WORLDBOOKS, data[worldbooksField], '世界书', false);
          data[worldbooksField] = undefined as any;
      }, data[worldbooksField]?.length || 0);
      await runSection('剧情剧场', data[storyTheatersField] !== undefined, async () => {
          await clearAndAdd(STORE_STORY_THEATERS, data[storyTheatersField], '剧情剧场', false);
          data[storyTheatersField] = undefined as any;
      }, data[storyTheatersField]?.length || 0);
      await runSection('剧情预设', data[storyTheaterPresetsField] !== undefined, async () => {
          await clearAndAdd(STORE_STORY_THEATER_PRESETS, data[storyTheaterPresetsField], '剧情预设', false);
          data[storyTheaterPresetsField] = undefined as any;
      }, data[storyTheaterPresetsField]?.length || 0);
      await runSection('剧场面具箱', data[storyTheaterMasksField] !== undefined, async () => {
          await clearAndAdd(STORE_STORY_THEATER_MASKS, data[storyTheaterMasksField], '剧场面具箱', true);
          data[storyTheaterMasksField] = undefined as any;
      }, data[storyTheaterMasksField]?.length || 0);
      await runSection('小说', data[novelsField] !== undefined, async () => {
          await clearAndAdd(STORE_NOVELS, data[novelsField], '小说', false);
          data[novelsField] = undefined as any;
      }, data[novelsField]?.length || 0);
      await runSection('彼方小说库', data[vrNovelsField] !== undefined, async () => {
          await clearAndAdd(STORE_VR_NOVELS, data[vrNovelsField], '彼方小说库', false);
          data[vrNovelsField] = undefined as any;
      }, data[vrNovelsField]?.length || 0);
      await runSection('彼方批注', data[vrAnnotationsField] !== undefined, async () => {
          await clearAndAdd(STORE_VR_ANNOTATIONS, data[vrAnnotationsField], '彼方批注', false);
          data[vrAnnotationsField] = undefined as any;
      }, data[vrAnnotationsField]?.length || 0);
      await runSection('捏脸自定义部件', data[customCreatorPartsField] !== undefined, async () => {
          // restoreAssets=true：部件 src/shadowSrc 是 data:image，media/full 导出时被抽进 zip，
          // 导入必须经 beforeWrite 把 assets/*.png 路径还原回 base64，否则部件图裂成死链。
          await clearAndAdd(STORE_CC_PARTS, data[customCreatorPartsField], '捏脸自定义部件', true);
          data[customCreatorPartsField] = undefined as any;
      }, data[customCreatorPartsField]?.length || 0);
      await runSection('听歌房', data[vrMusicRoomField] !== undefined, async () => {
          if (hasStore(STORE_VR_MUSIC) && data[vrMusicRoomField]) await getDatabase().saveVRMusicRoom(data[vrMusicRoomField]);
          data[vrMusicRoomField] = undefined as any;
      }, 1);
      await runSection('留言簿', data[vrGuestbookField] !== undefined, async () => {
          if (hasStore(STORE_VR_GUESTBOOK) && data[vrGuestbookField]) await getDatabase().saveVRGuestbook(data[vrGuestbookField]);
          data[vrGuestbookField] = undefined as any;
      }, 1);
      await runSection('剧院剧本', data[vrScriptsField] !== undefined, async () => {
          if (hasStore(STORE_VR_SCRIPTS) && Array.isArray(data[vrScriptsField])) for (const s of data[vrScriptsField]) await getDatabase().saveVRScript(s);
          data[vrScriptsField] = undefined as any;
      }, data[vrScriptsField]?.length || 0);
      await runSection('历史舞台剧', data[vrStagedPlaysField] !== undefined, async () => {
          if (hasStore(STORE_VR_PLAYS) && Array.isArray(data[vrStagedPlaysField])) for (const p of data[vrStagedPlaysField]) await getDatabase().saveVRStagedPlay(p);
          data[vrStagedPlaysField] = undefined as any;
      }, data[vrStagedPlaysField]?.length || 0);
      await runSection('剧院预设', (data as any)[vrPresetsField] !== undefined, async () => {
          if (hasStore(STORE_VR_PRESETS) && Array.isArray((data as any)[vrPresetsField])) for (const p of (data as any)[vrPresetsField]) await getDatabase().saveVRPreset(p);
          (data as any)[vrPresetsField] = undefined as any;
      }, (data as any)[vrPresetsField]?.length || 0);
      await runSection('邮局信件', data[vrLettersField] !== undefined, async () => {
          await clearAndAdd(STORE_VR_LETTERS, data[vrLettersField], '邮局信件', false);
          data[vrLettersField] = undefined as any;
      }, data[vrLettersField]?.length || 0);
      await runSection('彼方设置', data[vrSettingsField] !== undefined, async () => {
          if (hasStore(STORE_VR_SETTINGS) && Array.isArray(data[vrSettingsField])) {
              for (const rec of data[vrSettingsField]) await getDatabase().saveVRSettingRecord(rec);
          }
          data[vrSettingsField] = undefined as any;
      }, data[vrSettingsField]?.length || 0);
      await runSection('邮局身份', (data as any)[vrPostOfficeField] !== undefined, async () => {
          importPostOfficeLocal((data as any)[vrPostOfficeField]);
          (data as any)[vrPostOfficeField] = undefined;
      }, 1);
      await runSection('信号坠落处', (data as any)[vrSignalField] !== undefined, async () => {
          importSignalLocal((data as any)[vrSignalField]);
          (data as any)[vrSignalField] = undefined;
      }, 1);
      await runSection('家园世界', data[worldsField] !== undefined, async () => {
          await clearAndAdd(STORE_WORLDS, data[worldsField], '家园世界', false);
          data[worldsField] = undefined as any;
      }, data[worldsField]?.length || 0);
      await runSection('家园演绎历史', data[worldEpisodesField] !== undefined, async () => {
          await clearAndAdd(STORE_WORLD_EPISODES, data[worldEpisodesField], '家园演绎历史', false);
          data[worldEpisodesField] = undefined as any;
      }, data[worldEpisodesField]?.length || 0);
      await runSection('家园本机配置', (data as any)[worldHomeLocalField] !== undefined, async () => {
          importWorldHomeLocal((data as any)[worldHomeLocalField]); // 全局 API + 文风收藏
          (data as any)[worldHomeLocalField] = undefined;
      }, 1);
      await runSection('瑞幸配置', (data as any)[luckinLocalField] !== undefined, async () => {
          importLuckinLocal((data as any)[luckinLocalField]); // token + 启用状态
          (data as any)[luckinLocalField] = undefined;
      }, 1);
      await runSection('麦当劳配置', (data as any)[mcdLocalField] !== undefined, async () => {
          importMcdLocal((data as any)[mcdLocalField]); // token + 启用状态
          (data as any)[mcdLocalField] = undefined;
      }, 1);
      await runSection('MCP 服务器配置', (data as any)[mcpLocalField] !== undefined, async () => {
          importMcpLocal((data as any)[mcpLocalField]); // 用户自配的 MCP 服务器列表
          (data as any)[mcpLocalField] = undefined;
      }, 1);
      await runSection('主动消息配置', (data as any)[amsg2GlobalConfigField] !== undefined, async () => {
          // 必须在 OSContext 那段「导入后跟云端对一次账」之前落地：那段的第一道门是
          // 「本机有没有 Worker 地址」，地址还没写回去的话它会整段跳过，旧档角色留在
          // 云端的无主任务就没人取消，等用户手填回地址时照样到点推送。
          await importAmsg2GlobalConfig(
              (data as any)[amsg2GlobalConfigField],
              { allowBackendConnection: options.allowBackendConnection },
          );
          (data as any)[amsg2GlobalConfigField] = undefined;
      }, 1);
      await runSection('美化偏好', data[beautyPreferencesField] !== undefined, async () => {
          importBeautyPreferences(data[beautyPreferencesField]);data[beautyPreferencesField]=undefined;
      });
      await runSection('美化作者身份', data[beautyAuthorLocalField] !== undefined, async () => {
          importBeautyAuthorBackup(data[beautyAuthorLocalField]);data[beautyAuthorLocalField]=undefined;
      });
      await runSection('桌面皮肤偏好', (data as any)[desktopSkinLocalField] !== undefined, async () => {
          await importDesktopSkinLocal((data as any)[desktopSkinLocalField]); // 界面配色 + 看板 banner（data URL→本机 blob）
          (data as any)[desktopSkinLocalField] = undefined;
      }, 1);
      await runSection('歌曲', data[songsField] !== undefined, async () => {
          await clearAndAdd(STORE_SONGS, data[songsField], '歌曲', false);
          data[songsField] = undefined as any;
      }, data[songsField]?.length || 0);
      await runSection('练习本', data[quizSessionsField] !== undefined, async () => {
          await clearAndAdd(STORE_QUIZZES, data[quizSessionsField], '练习本', false);
          data[quizSessionsField] = undefined as any;
      }, data[quizSessionsField]?.length || 0);
      await runSection('攻略本', data[guidebookSessionsField] !== undefined, async () => {
          await clearAndAdd(STORE_GUIDEBOOK, data[guidebookSessionsField], '攻略本', false);
          data[guidebookSessionsField] = undefined as any;
      }, data[guidebookSessionsField]?.length || 0);
      await runSection('定时消息', data[scheduledMessagesField] !== undefined, async () => {
          await clearAndAdd(STORE_SCHEDULED, data[scheduledMessagesField] || [], '定时消息', false);
          data[scheduledMessagesField] = undefined as any;
      }, data[scheduledMessagesField]?.length || 0);
      await runSection('人生模拟', data[lifeSimStateField] !== undefined, async () => {
          if (!hasStore(STORE_LIFE_SIM)) return;
          await beforeWrite(data[lifeSimStateField], '人生模拟', true);
          await withStore(STORE_LIFE_SIM, store => {
              store.clear();
              if (data[lifeSimStateField]) {
                  store.put({ ...data[lifeSimStateField], id: 'main' });
              }
          });
          data[lifeSimStateField] = undefined as any;
      }, data[lifeSimStateField] ? 1 : 0);
      await runSection('银行流水', data[bankTransactionsField] !== undefined, async () => {
          await clearAndAdd(STORE_BANK_TX, data[bankTransactionsField], '银行流水', false);
          data[bankTransactionsField] = undefined as any;
      }, data[bankTransactionsField]?.length || 0);
      await runSection('小红书活动', data[xhsActivitiesField] !== undefined, async () => {
          await clearAndAdd(STORE_XHS_ACTIVITIES, data[xhsActivitiesField], '小红书活动', false);
          data[xhsActivitiesField] = undefined as any;
      }, data[xhsActivitiesField]?.length || 0);
      await runSection('角色小红书主页', data[xhsOwnedPostsField] !== undefined, async () => {
          await clearAndAdd(STORE_XHS_OWNED_POSTS, data[xhsOwnedPostsField], '角色小红书主页', false);
          data[xhsOwnedPostsField] = undefined as any;
      }, data[xhsOwnedPostsField]?.length || 0);
      await runSection('小红书图库', data[xhsStockImagesField] !== undefined, async () => {
          await clearAndAdd(STORE_XHS_STOCK, data[xhsStockImagesField], '小红书图库', true);
          data[xhsStockImagesField] = undefined as any;
      }, data[xhsStockImagesField]?.length || 0);

      // Memory Palace (记忆宫殿)
      await runSection('记忆节点', data[memoryNodesField] !== undefined, async () => {
          await clearAndAdd('memory_nodes', data[memoryNodesField], '记忆节点', false);
          data[memoryNodesField] = undefined as any;
      }, data[memoryNodesField]?.length || 0);
      await runSection('记忆向量', data[memoryVectorsField] !== undefined, async () => {
          if (!data[memoryVectorsField] || !hasStore('memory_vectors')) {
              data[memoryVectorsField] = undefined as any;
              return;
          }
          await clearStore('memory_vectors');
          const CHUNK_SIZE = 50;
          const total = data[memoryVectorsField].length;
          for (let i = 0; i < total; i += CHUNK_SIZE) {
              const end = Math.min(i + CHUNK_SIZE, total);
              const chunk = data[memoryVectorsField].slice(i, end).filter(Boolean).map((v: any) => {
                  if (!v || !v.vector || !Array.isArray(v.vector)) return v;
                  const f32 = new Float32Array(v.vector);
                  return { ...v, vector: new Uint8Array(f32.buffer, f32.byteOffset, f32.byteLength) };
              });
              await withStore('memory_vectors', store => {
                  chunk.forEach((item: any) => store.put(item));
              });
              for (let j = i; j < end; j++) {
                  (data[memoryVectorsField] as any[])[j] = undefined;
              }
              report('记忆向量', 'items', end, total);
          }
          data[memoryVectorsField] = undefined as any;
      }, data[memoryVectorsField]?.length || 0);
      await runSection('记忆关系', data[memoryLinksField] !== undefined, async () => {
          await clearAndAdd('memory_links', data[memoryLinksField], '记忆关系', false);
          data[memoryLinksField] = undefined as any;
      }, data[memoryLinksField]?.length || 0);
      await runSection('话题盒', data[topicBoxesField] !== undefined, async () => {
          await clearAndAdd('topic_boxes', data[topicBoxesField], '话题盒', false);
          data[topicBoxesField] = undefined as any;
      }, data[topicBoxesField]?.length || 0);
      await runSection('期待事项', data[anticipationsField] !== undefined, async () => {
          await clearAndAdd('anticipations', data[anticipationsField], '期待事项', false);
          data[anticipationsField] = undefined as any;
      }, data[anticipationsField]?.length || 0);
      await runSection('事件盒', data[eventBoxesField] !== undefined, async () => {
          await clearAndAdd('event_boxes', data[eventBoxesField], '事件盒', false);
          data[eventBoxesField] = undefined as any;
      }, data[eventBoxesField]?.length || 0);
      await runSection('房间门牌', data[roomPlatesField] !== undefined, async () => {
          await clearAndAdd('room_plates', data[roomPlatesField], '房间门牌', false);
          data[roomPlatesField] = undefined as any;
      }, data[roomPlatesField]?.length || 0);
      await runSection('消化日志', data[digestReportsField] !== undefined, async () => {
          await clearAndAdd('digest_reports', data[digestReportsField], '消化日志', false);
          data[digestReportsField] = undefined as any;
      }, data[digestReportsField]?.length || 0);
      await runSection('记忆批次', data[memoryBatchesField] !== undefined, async () => {
          await clearAndAdd('memory_batches', data[memoryBatchesField], '记忆批次', false);
          data[memoryBatchesField] = undefined as any;
      }, data[memoryBatchesField]?.length || 0);

      // 角色日程表（每日日程 + 意识流）
      await runSection('每日程', data[dailySchedulesField] !== undefined, async () => {
          await clearAndAdd(STORE_DAILY_SCHEDULE, data[dailySchedulesField], '每日程', false);
          data[dailySchedulesField] = undefined as any;
      }, data[dailySchedulesField]?.length || 0);

      // 手账（跨角色聚合留痕本）
      await runSection('手账', data[handbooksField] !== undefined, async () => {
          await clearAndAdd(STORE_HANDBOOK, data[handbooksField], '手账', false);
          data[handbooksField] = undefined as any;
      }, data[handbooksField]?.length || 0);

      // 手账 Tracker（健康/生活打卡引擎）
      await runSection('打卡项目', data[trackersField] !== undefined, async () => {
          await clearAndAdd(STORE_TRACKERS, data[trackersField], '打卡项目', false);
          data[trackersField] = undefined as any;
      }, data[trackersField]?.length || 0);
      await runSection('打卡记录', data[trackerEntriesField] !== undefined, async () => {
          await clearAndAdd(STORE_TRACKER_ENTRIES, data[trackerEntriesField], '打卡记录', false);
          data[trackerEntriesField] = undefined as any;
      }, data[trackerEntriesField]?.length || 0);

      // 生活记录（档案 App：生理期/药盒/锻炼 + 药盒计划 + 设置）
      await runSection('生活记录', data[lifeRecordsField] !== undefined, async () => {
          await clearAndAdd(STORE_LIFE_RECORDS, data[lifeRecordsField], '生活记录', false);
          data[lifeRecordsField] = undefined as any;
      }, data[lifeRecordsField]?.length || 0);
      await runSection('药盒计划', data[medPlansField] !== undefined, async () => {
          await clearAndAdd(STORE_MED_PLANS, data[medPlansField], '药盒计划', false);
          data[medPlansField] = undefined as any;
      }, data[medPlansField]?.length || 0);
      await runSection('生活记录设置', data[lifeRecordSettingsField] !== undefined, async () => {
          await clearAndAdd(STORE_LIFE_SETTINGS, data[lifeRecordSettingsField], '生活记录设置', false);
          data[lifeRecordSettingsField] = undefined as any;
      }, data[lifeRecordSettingsField]?.length || 0);

      // 热点快照（全角色共享缓存）
      await runSection('热点快照', data[hotNewsSnapshotsField] !== undefined, async () => {
          await clearAndAdd(STORE_HOTNEWS, data[hotNewsSnapshotsField], '热点快照', false);
          data[hotNewsSnapshotsField] = undefined as any;
      }, data[hotNewsSnapshotsField]?.length || 0);

      // Pixel Home（小屋像素界面）
      await runSection('像素小屋素材', data[pixelHomeAssetsField] !== undefined, async () => {
          await clearAndAdd('pixel_home_assets', data[pixelHomeAssetsField], '像素小屋素材', true);
          data[pixelHomeAssetsField] = undefined as any;
      }, data[pixelHomeAssetsField]?.length || 0);
      await runSection('像素小屋布局', data[pixelHomeLayoutsField] !== undefined, async () => {
          await clearAndAdd('pixel_home_layouts', data[pixelHomeLayoutsField], '像素小屋布局', false);
          data[pixelHomeLayoutsField] = undefined as any;
      }, data[pixelHomeLayoutsField]?.length || 0);

      await runSection('用户资料', data[userProfileField] !== undefined, async () => {
          if (!hasStore(STORE_USER)) return;
          await beforeWrite(data[userProfileField], '用户资料', true);
          await withStore(STORE_USER, store => {
              store.clear();
              if (data[userProfileField]) {
                  store.put({ ...data[userProfileField], id: 'me' });
              }
          });
          data[userProfileField] = undefined as any;
      }, data[userProfileField] ? 1 : 0);

      await runSection('银行状态', data[bankStateField] !== undefined || data[bankDollhouseField] !== undefined, async () => {
          if (!hasStore(STORE_BANK_DATA)) return;
          await beforeWrite([data[bankStateField], data[bankDollhouseField]], '银行状态', true);
          await withStore(STORE_BANK_DATA, store => {
              store.clear();
              if (data[bankStateField]) {
                  store.put({ ...data[bankStateField], id: 'main_state' });
              }
              if (data[bankDollhouseField]) {
                  store.put({ id: 'dollhouse_state', data: data[bankDollhouseField] });
              }
          });
          data[bankStateField] = undefined as any;
          data[bankDollhouseField] = undefined as any;
      }, (data[bankStateField] ? 1 : 0) + (data[bankDollhouseField] ? 1 : 0));
  };
}
