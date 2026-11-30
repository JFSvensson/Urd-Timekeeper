import { BrowserStorageService } from './BrowserStorageService';
import { StorageService } from './StorageService';
import { parseYouTubeClipUrl, YouTubeClip } from './YouTubeClipService';

export interface SavedYouTubeClip extends YouTubeClip {
  title: string;
  url: string;
  categories: string[];
}

export interface YouTubeClipLibrary {
  categories: string[];
  clips: SavedYouTubeClip[];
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
];

const STORAGE_KEY = 'urd-timekeeper-youtube-clip-library';
const MAX_CATEGORY_LENGTH = 40;
const MAX_TITLE_LENGTH = 100;

export class YouTubeClipLibraryService {
  constructor(private storage: StorageService = new BrowserStorageService()) {}

  getLibrary(): YouTubeClipLibrary {
    const stored = this.readLibrary();
    return {
      categories: [...DEFAULT_YOUTUBE_CATEGORIES, ...stored.customCategories],
      clips: stored.clips.map((clip) => ({ ...clip, categories: [...clip.categories] })),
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
    if (existingClipIndex >= 0) {
      const existingClip = stored.clips[existingClipIndex];
      stored.clips[existingClipIndex] = {
        ...existingClip,
        ...parsedClip,
        title,
        url,
        categories: [...new Set([...existingClip.categories, ...selectedCategories])],
      };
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
