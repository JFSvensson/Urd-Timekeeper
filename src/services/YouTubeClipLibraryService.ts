import { BrowserStorageService } from './BrowserStorageService';
import { StorageService } from './StorageService';
import { parseYouTubeClipUrl, YouTubeClip } from './YouTubeClipService';

export interface SavedYouTubeClip extends YouTubeClip {
  title: string;
  url: string;
  categories: string[];
}

export interface YouTubeClipLibraryItem extends SavedYouTubeClip {
  isBuiltIn: boolean;
}

export interface YouTubeClipLibrary {
  categories: string[];
  clips: YouTubeClipLibraryItem[];
}

interface StoredYouTubeClipLibrary {
  version: 1;
  customCategories: string[];
  clips: SavedYouTubeClip[];
}

export const DEFAULT_YOUTUBE_CATEGORIES = [
  'Fokus',
  'Lugn musik',
  'Harry Potter',
  'Regn och åska',
  'Natur och hav',
  'Lo-fi',
  'Klassisk musik',
  'Filmmusik',
  'Spelmusik',
  'Meditation',
  'White noise',
  'Skrivande & läsning',
  'Fantasi & rollspel',
  'Sci-fi & postapokalyps',
  'Vinter & högtider',
];

const SOURCE_PLAYLIST_ID = 'PLPGyKm3-2NErtwZHHgykIyOzKMyhlAo-2';

type DefaultClipData = readonly [videoId: string, title: string, categories: string[]];

const DEFAULT_YOUTUBE_CLIP_DATA: DefaultClipData[] = [
  [
    'cuDzX5jIcAE',
    'harry potter lofi – beats to chill/practice magic to✨',
    ['Harry Potter', 'Lo-fi', 'Fokus'],
  ],
  [
    'lMmLHchT4Ho',
    'Classical Music for Writing',
    ['Klassisk musik', 'Fokus', 'Skrivande & läsning'],
  ],
  [
    'f_FSWEg9Wgk',
    'Classical Music for Late Night Studies',
    ['Klassisk musik', 'Lugn musik', 'Fokus', 'Skrivande & läsning'],
  ],
  [
    'p7U5yRgQ93A',
    'Classical Music for Reading',
    ['Klassisk musik', 'Fokus', 'Skrivande & läsning'],
  ],
  [
    '_BroK8h0eZg',
    'traveling through a medieval fantasy world but it gets darker (and spookier) the longer you write',
    ['Fantasi & rollspel', 'Fokus', 'Skrivande & läsning'],
  ],
  [
    '4PUHBL1vMNY',
    'Classical Music for When You’re on a Deadline',
    ['Klassisk musik', 'Fokus', 'Skrivande & läsning'],
  ],
  [
    'qX-2csu0AqE',
    'Classical Music for Reading | Relaxing Piano',
    ['Klassisk musik', 'Lugn musik', 'Fokus', 'Skrivande & läsning'],
  ],
  [
    'CahOLfYxiq0',
    'Lord of the Rings | Middle Earth Music & Ambience, 3 Hours',
    ['Filmmusik', 'Fantasi & rollspel', 'Fokus', 'Lugn musik'],
  ],
  [
    'x_9pslQU9Bk',
    'Chill Beats for Worldbuilding and Writing',
    ['Lo-fi', 'Fokus', 'Skrivande & läsning', 'Fantasi & rollspel'],
  ],
  [
    'BQrxsyGTztM',
    'Hogwarts Classroom | Harry Potter Music & Ambience - 5 Scenes for Studying, Focusing, & Sleep',
    ['Harry Potter', 'Fokus', 'Lugn musik'],
  ],
  [
    'GzGwoX4zZ-g',
    '1 Hour of Fantasy Adventure Music for Reading, Writing & Role-Playing | Original Music',
    ['Fantasi & rollspel', 'Fokus', 'Skrivande & läsning'],
  ],
  [
    'hkhx_VFXP0c',
    'Fairycore Classical Music',
    ['Klassisk musik', 'Lugn musik', 'Fantasi & rollspel'],
  ],
  [
    'hsVtymNVbsk',
    'Classical Morning | Relaxing, Uplifting Classical Music',
    ['Klassisk musik', 'Lugn musik', 'Fokus'],
  ],
  [
    'pQdTu0IeVho',
    'Peaceful Day at Hogwarts | Harry Potter Music & Ambience, Full Day/Night Cycle, Hogwarts Legacy',
    ['Harry Potter', 'Lugn musik', 'Spelmusik'],
  ],
  [
    '4rQiEXRF-zA',
    'The Forgotten - Haunted Village Halloween Ambience - Relaxing with Spooky and Fall Nature Sounds',
    ['Natur och hav', 'Lugn musik', 'Fantasi & rollspel'],
  ],
  [
    'chWt_nHLCoc',
    'Shire Tavern - Relaxing Chill Ambient Tavern Music - Lord of the Rings Calm Ambience',
    ['Filmmusik', 'Fantasi & rollspel', 'Lugn musik'],
  ],
  [
    'XuC7QDOhPw4',
    'Fantasy Ambience & Music for Reading & Role-Playing | Enchanted Forest Daytime',
    ['Fantasi & rollspel', 'Fokus', 'Skrivande & läsning', 'Natur och hav'],
  ],
  [
    'aK4JSwhdcdE',
    'Skyrim - Music & Ambience - Night',
    ['Spelmusik', 'Fantasi & rollspel', 'Lugn musik'],
  ],
  ['rSDoXnslLsg', 'Skyrim but it’s lofi beats | No AI', ['Spelmusik', 'Lo-fi', 'Fokus']],
  [
    'fnVlN327sn0',
    'Lord of The Rings but it’s lofi beats | No AI',
    ['Filmmusik', 'Fantasi & rollspel', 'Lo-fi', 'Fokus'],
  ],
  [
    '-dzW985FLyo',
    'Classical Music for Late Night Studies',
    ['Klassisk musik', 'Lugn musik', 'Fokus', 'Skrivande & läsning'],
  ],
  [
    'NF4qYm3U6Q4',
    'writing on a dark academia train bound for a snowy mountain village ✍🏼 ✨ (ambience + music)',
    ['Fokus', 'Skrivande & läsning', 'Lugn musik', 'Natur och hav'],
  ],
  [
    'XUMdWLzFrgA',
    'Classical Music for Writing',
    ['Klassisk musik', 'Fokus', 'Skrivande & läsning'],
  ],
  [
    'pCRAnf1UCLA',
    'Halloween at Hogwarts 🎃 | Harry Potter Music & Ambience',
    ['Harry Potter', 'Spelmusik', 'Fantasi & rollspel'],
  ],
  [
    'iWHgVak_Hs4',
    'Writing in a Dark Fantasy Castle on a Stormy Night | 2 HOUR IMMERSIVE WRITING SESSION',
    ['Fokus', 'Skrivande & läsning', 'Fantasi & rollspel', 'Regn och åska'],
  ],
  [
    '9ou1pl0XNRs',
    'Skyrim - Music & Ambience - Night [10 Hours]',
    ['Spelmusik', 'Fantasi & rollspel', 'Lugn musik'],
  ],
  [
    '2mcGhpbWlyg',
    'Research Center - Post Apocalyptic Dark Ambient Journey - Dark Dystopian Ambience',
    ['Sci-fi & postapokalyps', 'Lugn musik', 'Fokus'],
  ],
  [
    'XBMvxPA3-cM',
    'Haunted Library Ambience and Music 📖👻| slightly spooky Halloween atmosphere #halloweenambience',
    ['Fokus', 'Skrivande & läsning', 'Fantasi & rollspel'],
  ],
  [
    '66HCkWA4nFI',
    'Peaceful Christmas in Skyrim | Festive & Wintry Ambience | Skyrim Music & Ambience',
    ['Spelmusik', 'Vinter & högtider', 'Lugn musik'],
  ],
  [
    '4Ci4MIlgmhw',
    'Post-Apocalyptic Shelter. Sci-Fi Ambiance for Sleep, Study, Relaxation',
    ['Sci-fi & postapokalyps', 'Lugn musik', 'Fokus'],
  ],
  [
    'nWXlPRtYP-Q',
    'Summer Nights by the Campfire | Peaceful Skyrim Music & Ambience | 3 Hours',
    ['Spelmusik', 'Natur och hav', 'Lugn musik', 'Fantasi & rollspel'],
  ],
  [
    '4GFilTktGsA',
    'Study with Me in Minecraft | Rainy Cottage | 25/5 Pomodoro Timer [2hr] [4K]',
    ['Spelmusik', 'Fokus', 'Regn och åska', 'Skrivande & läsning'],
  ],
  ['dHcb08E_8ks', 'Morrowind but it’s lofi beats | No AI', ['Spelmusik', 'Lo-fi', 'Fokus']],
  ['ZxEMruEkgZc', 'Morrowind but it’s piano | No AI', ['Spelmusik', 'Lugn musik']],
  [
    'iZ56oxdEzT8',
    'Scandinavian Minimalism - Study & Work from your bed | Serene Lofi',
    ['Lo-fi', 'Fokus', 'Lugn musik'],
  ],
  [
    'GxpNROc3Cr8',
    'Playlist for reading or writing High Fantasy | ambient fantasy music',
    ['Fantasi & rollspel', 'Fokus', 'Skrivande & läsning'],
  ],
  [
    'aSgrT-TfowA',
    'isolophilia: strong affection for solitude and being alone | a playlist for a quiet day',
    ['Lugn musik', 'Fokus'],
  ],
  [
    '7TuOYTdL1K0',
    'Dark Fairytales Playlist | Ambience and Music | No AI',
    ['Fantasi & rollspel', 'Filmmusik', 'Lugn musik'],
  ],
  [
    'AGMA35to8Is',
    'Winter Storms Night in Skyrim | Festive & Wintry Ambience | Music and Ambience',
    ['Spelmusik', 'Vinter & högtider', 'Regn och åska', 'Lugn musik'],
  ],
  ['1K-BU1EGjnw', 'peaceful day at home ☕ no-ai lofi session', ['Lo-fi', 'Lugn musik', 'Fokus']],
  [
    'UyDebNj0l88',
    'On a Quest in Winter | winter fantasy landscape, going on adventure in snow storm',
    ['Fantasi & rollspel', 'Vinter & högtider', 'Natur och hav', 'Fokus'],
  ],
  [
    'xMaz_LprkJU',
    'warm christmas lofi session 🎄 enjoy real & cozy holiday vibes',
    ['Lo-fi', 'Vinter & högtider', 'Lugn musik'],
  ],
];

export const DEFAULT_YOUTUBE_CLIPS: SavedYouTubeClip[] = DEFAULT_YOUTUBE_CLIP_DATA.map(
  ([videoId, title, categories], index) => {
    const url = new URL('https://www.youtube.com/watch');
    url.searchParams.set('v', videoId);
    url.searchParams.set('list', SOURCE_PLAYLIST_ID);
    url.searchParams.set('index', String(index + 1));

    return {
      videoId,
      playlistId: SOURCE_PLAYLIST_ID,
      title,
      url: url.toString(),
      categories,
    };
  }
);

const STORAGE_KEY = 'urd-timekeeper-youtube-clip-library';
const MAX_CATEGORY_LENGTH = 40;
const MAX_TITLE_LENGTH = 100;

export class YouTubeClipLibraryService {
  constructor(private storage: StorageService = new BrowserStorageService()) {}

  getLibrary(): YouTubeClipLibrary {
    const stored = this.readLibrary();
    const savedClipsById = new Map(stored.clips.map((clip) => [clip.videoId, clip]));
    const builtInClips = DEFAULT_YOUTUBE_CLIPS.map((clip) => {
      const savedClip = savedClipsById.get(clip.videoId);
      return {
        ...clip,
        ...(savedClip
          ? {
              title: savedClip.title,
              url: savedClip.url,
              playlistId: savedClip.playlistId,
            }
          : {}),
        categories: [...new Set([...clip.categories, ...(savedClip?.categories ?? [])])],
        isBuiltIn: true,
      };
    });
    const builtInVideoIds = new Set(DEFAULT_YOUTUBE_CLIPS.map((clip) => clip.videoId));
    const savedClips = stored.clips
      .filter((clip) => !builtInVideoIds.has(clip.videoId))
      .map((clip) => ({ ...clip, categories: [...clip.categories], isBuiltIn: false }));

    return {
      categories: [...DEFAULT_YOUTUBE_CATEGORIES, ...stored.customCategories],
      clips: [...builtInClips, ...savedClips],
    };
  }

  addCategory(value: string): string {
    const name = value.trim();
    if (!name || name.length > MAX_CATEGORY_LENGTH) {
      throw new Error(`Category names must contain 1-${MAX_CATEGORY_LENGTH} characters.`);
    }

    const stored = this.readLibrary();
    const existing = [...DEFAULT_YOUTUBE_CATEGORIES, ...stored.customCategories].find(
      (category) => category.toLocaleLowerCase() === name.toLocaleLowerCase()
    );
    if (existing) return existing;

    stored.customCategories.push(name);
    this.writeLibrary(stored);
    return name;
  }

  saveClip(titleValue: string, urlValue: string, categories: string[]): 'added' | 'updated' {
    const title = titleValue.trim();
    if (!title || title.length > MAX_TITLE_LENGTH) {
      throw new Error(`Clip titles must contain 1-${MAX_TITLE_LENGTH} characters.`);
    }

    const url = urlValue.trim();
    const parsedClip = parseYouTubeClipUrl(url);
    if (!parsedClip) {
      throw new Error('A valid YouTube video URL is required.');
    }

    const stored = this.readLibrary();
    const availableCategories = new Set([
      ...DEFAULT_YOUTUBE_CATEGORIES,
      ...stored.customCategories,
    ]);
    const selectedCategories = [...new Set(categories)];
    if (
      selectedCategories.length === 0 ||
      selectedCategories.some((category) => !availableCategories.has(category))
    ) {
      throw new Error('Select at least one valid category for the clip.');
    }

    const existingClipIndex = stored.clips.findIndex((clip) => clip.videoId === parsedClip.videoId);
    const existingClip =
      existingClipIndex >= 0
        ? stored.clips[existingClipIndex]
        : DEFAULT_YOUTUBE_CLIPS.find((clip) => clip.videoId === parsedClip.videoId);
    if (existingClip) {
      const updatedClip: SavedYouTubeClip = {
        ...parsedClip,
        title,
        url,
        categories: [...new Set([...existingClip.categories, ...selectedCategories])],
      };
      if (existingClipIndex >= 0) {
        stored.clips[existingClipIndex] = updatedClip;
      } else {
        stored.clips.push(updatedClip);
      }
      this.writeLibrary(stored);
      return 'updated';
    }

    stored.clips.push({ ...parsedClip, title, url, categories: selectedCategories });
    this.writeLibrary(stored);
    return 'added';
  }

  removeClip(videoId: string): boolean {
    const stored = this.readLibrary();
    const remainingClips = stored.clips.filter((clip) => clip.videoId !== videoId);
    if (remainingClips.length === stored.clips.length) return false;

    stored.clips = remainingClips;
    this.writeLibrary(stored);
    return true;
  }

  private readLibrary(): StoredYouTubeClipLibrary {
    const raw = this.storage.getItem(STORAGE_KEY);
    if (raw === null) {
      return { version: 1, customCategories: [], clips: [] };
    }

    let value: unknown;
    try {
      value = JSON.parse(raw);
    } catch {
      throw new Error('The saved YouTube clip library contains invalid JSON.');
    }

    if (!isStoredLibrary(value)) {
      throw new Error('The saved YouTube clip library has an invalid format.');
    }

    return {
      version: 1,
      customCategories: [...value.customCategories],
      clips: value.clips.map((clip) => ({ ...clip, categories: [...clip.categories] })),
    };
  }

  private writeLibrary(library: StoredYouTubeClipLibrary): void {
    this.storage.setItem(STORAGE_KEY, JSON.stringify(library));
  }
}

function isStoredLibrary(value: unknown): value is StoredYouTubeClipLibrary {
  if (!isRecord(value) || value.version !== 1) return false;
  if (!Array.isArray(value.customCategories) || !value.customCategories.every(isCategoryName)) {
    return false;
  }
  if (!Array.isArray(value.clips) || !value.clips.every(isSavedClip)) return false;

  const categories = new Set([...DEFAULT_YOUTUBE_CATEGORIES, ...value.customCategories]);
  return value.clips.every(
    (clip) =>
      clip.categories.length > 0 && clip.categories.every((category) => categories.has(category))
  );
}

function isSavedClip(value: unknown): value is SavedYouTubeClip {
  if (
    !isRecord(value) ||
    typeof value.title !== 'string' ||
    !value.title.trim() ||
    value.title.length > MAX_TITLE_LENGTH ||
    typeof value.url !== 'string' ||
    !Array.isArray(value.categories) ||
    !value.categories.every((category) => typeof category === 'string')
  ) {
    return false;
  }

  const parsed = parseYouTubeClipUrl(value.url);
  return (
    parsed !== null && parsed.videoId === value.videoId && parsed.playlistId === value.playlistId
  );
}

function isCategoryName(value: unknown): value is string {
  return (
    typeof value === 'string' && value.trim().length > 0 && value.length <= MAX_CATEGORY_LENGTH
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
