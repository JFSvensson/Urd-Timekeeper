/// <reference types="jest" />
import { createYouTubeEmbedUrl, parseYouTubeClipUrl } from '../../src/services/YouTubeClipService';

describe('YouTubeClipService', () => {
  test('parses a video URL with a playlist and selected video', () => {
    expect(
      parseYouTubeClipUrl(
        'https://www.youtube.com/watch?v=lMmLHchT4Ho&list=PLPGyKm3-2NErtwZHHgykIyOzKMyhlAo-2&index=2'
      )
    ).toEqual({
      videoId: 'lMmLHchT4Ho',
      playlistId: 'PLPGyKm3-2NErtwZHHgykIyOzKMyhlAo-2',
    });
  });

  test.each([
    'https://youtu.be/lMmLHchT4Ho',
    'https://www.youtube.com/shorts/lMmLHchT4Ho',
    'https://www.youtube.com/embed/lMmLHchT4Ho',
  ])('parses supported video URL %s', (url) => {
    expect(parseYouTubeClipUrl(url)).toEqual({ videoId: 'lMmLHchT4Ho' });
  });

  test.each([
    'https://notyoutube.com/watch?v=lMmLHchT4Ho',
    'https://youtube.com.example.org/watch?v=lMmLHchT4Ho',
    'javascript://youtube.com/watch?v=lMmLHchT4Ho',
    'https://www.youtube.com/watch?v=not-a-video-id',
    'https://www.youtube.com/playlist?list=PLPGyKm3-2NErtwZHHgykIyOzKMyhlAo-2',
  ])('rejects unsupported or invalid URL %s', (url) => {
    expect(parseYouTubeClipUrl(url)).toBeNull();
  });

  test('creates a video-only privacy-enhanced embed URL for a playlist clip', () => {
    const clip = parseYouTubeClipUrl(
      'https://www.youtube.com/watch?v=lMmLHchT4Ho&list=PLPGyKm3-2NErtwZHHgykIyOzKMyhlAo-2&index=2'
    );

    expect(clip).not.toBeNull();
    if (!clip) {
      throw new Error('Expected the YouTube URL to be valid.');
    }

    const embedUrl = new URL(createYouTubeEmbedUrl(clip));
    expect(embedUrl.origin).toBe('https://www.youtube-nocookie.com');
    expect(embedUrl.pathname).toBe('/embed/lMmLHchT4Ho');
    expect(embedUrl.searchParams.get('autoplay')).toBe('1');
    expect(embedUrl.searchParams.get('playsinline')).toBe('1');
    expect(embedUrl.searchParams.has('listType')).toBe(false);
    expect(embedUrl.searchParams.has('list')).toBe(false);
  });
});
