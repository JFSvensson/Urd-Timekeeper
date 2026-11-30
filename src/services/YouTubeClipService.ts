export interface YouTubeClip {
  videoId: string;
  playlistId?: string;
}

const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const PLAYLIST_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;
const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtu.be',
]);

export function parseYouTubeClipUrl(value: string): YouTubeClip | null {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }

  if (
    !['https:', 'http:'].includes(url.protocol) ||
    !YOUTUBE_HOSTS.has(url.hostname.toLowerCase())
  ) {
    return null;
  }

  const path = url.pathname.split('/').filter(Boolean);
  let videoId: string | null = null;

  if (url.hostname.endsWith('youtu.be')) {
    videoId = path.length === 1 ? path[0] : null;
  } else if (path.length === 1 && path[0] === 'watch') {
    videoId = url.searchParams.get('v');
  } else if (path.length === 2 && ['embed', 'live', 'shorts', 'v'].includes(path[0])) {
    videoId = path[1];
  }

  if (!videoId || !VIDEO_ID_PATTERN.test(videoId)) {
    return null;
  }

  const playlistId = url.searchParams.get('list');
  if (playlistId && !PLAYLIST_ID_PATTERN.test(playlistId)) {
    return null;
  }

  return playlistId ? { videoId, playlistId } : { videoId };
}

export function createYouTubeEmbedUrl(clip: YouTubeClip): string {
  const url = new URL(`https://www.youtube-nocookie.com/embed/${clip.videoId}`);
  url.searchParams.set('autoplay', '1');
  url.searchParams.set('playsinline', '1');

  if (clip.playlistId) {
    url.searchParams.set('listType', 'playlist');
    url.searchParams.set('list', clip.playlistId);
  }

  return url.toString();
}
