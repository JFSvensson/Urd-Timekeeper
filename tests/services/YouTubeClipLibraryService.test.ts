/// <reference types="jest" />
import { StorageService } from '../../src/services/StorageService';
import {
  DEFAULT_YOUTUBE_CATEGORIES,
  YouTubeClipLibraryService,
} from '../../src/services/YouTubeClipLibraryService';

class MemoryStorage implements StorageService {
  private values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }
}

describe('YouTubeClipLibraryService', () => {
  let service: YouTubeClipLibraryService;

  beforeEach(() => {
    service = new YouTubeClipLibraryService(new MemoryStorage());
  });

  test('provides suggested categories and supports creating custom categories', () => {
    expect(service.getLibrary().categories).toEqual(DEFAULT_YOUTUBE_CATEGORIES);
    expect(service.addCategory('Studiero')).toBe('Studiero');
    expect(service.addCategory('studiero')).toBe('Studiero');
    expect(service.getLibrary().categories).toContain('Studiero');
    expect(
      service.getLibrary().categories.filter((category) => category === 'Studiero')
    ).toHaveLength(1);
  });

  test('stores one clip across multiple categories and deduplicates it', () => {
    const url =
      'https://www.youtube.com/watch?v=lMmLHchT4Ho&list=PLPGyKm3-2NErtwZHHgykIyOzKMyhlAo-2&index=2';

    expect(service.saveClip('Fokusklipp', url, ['Fokus', 'Harry Potter'])).toBe('added');
    expect(service.saveClip('Fokusklipp', url, ['Lugn musik'])).toBe('updated');

    const library = service.getLibrary();
    expect(library.clips).toHaveLength(1);
    expect(library.clips[0].categories).toEqual(['Fokus', 'Harry Potter', 'Lugn musik']);
    expect(library.clips[0].playlistId).toBe('PLPGyKm3-2NErtwZHHgykIyOzKMyhlAo-2');
  });

  test('persists custom categories and clips through storage', () => {
    const storage = new MemoryStorage();
    const firstService = new YouTubeClipLibraryService(storage);
    firstService.addCategory('Studiero');
    firstService.saveClip('Fokusklipp', 'https://youtu.be/lMmLHchT4Ho', ['Studiero']);

    const reloadedService = new YouTubeClipLibraryService(storage);
    expect(reloadedService.getLibrary().categories).toContain('Studiero');
    expect(reloadedService.getLibrary().clips[0].title).toBe('Fokusklipp');
  });

  test('rejects clips without a title, valid URL, or category', () => {
    expect(() => service.saveClip('', 'https://youtu.be/lMmLHchT4Ho', ['Fokus'])).toThrow(
      'Clip titles must contain'
    );
    expect(() => service.saveClip('Title', 'https://example.com', ['Fokus'])).toThrow(
      'valid YouTube video URL'
    );
    expect(() => service.saveClip('Title', 'https://youtu.be/lMmLHchT4Ho', [])).toThrow(
      'Select at least one valid category'
    );
  });

  test('removes a saved clip from the library', () => {
    service.saveClip('Fokusklipp', 'https://youtu.be/lMmLHchT4Ho', ['Fokus', 'Lo-fi']);

    expect(service.removeClip('lMmLHchT4Ho')).toBe(true);
    expect(service.getLibrary().clips).toHaveLength(0);
    expect(service.removeClip('lMmLHchT4Ho')).toBe(false);
  });

  test('surfaces invalid stored data instead of silently discarding it', () => {
    const storage = new MemoryStorage();
    storage.setItem('urd-timekeeper-youtube-clip-library', '{invalid');
    const brokenService = new YouTubeClipLibraryService(storage);

    expect(() => brokenService.getLibrary()).toThrow('invalid JSON');
  });
});
