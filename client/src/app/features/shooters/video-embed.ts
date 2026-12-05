export interface ParsedVideo {
  provider: 'youtube' | 'vimeo' | 'external';
  embedUrl: string | null;
  thumbnailUrl: string | null;
  safeHref: string | null;
}

const YOUTUBE_ID_RE = /^[a-zA-Z0-9_-]{11}$/;
const VIMEO_ID_RE = /^\d{4,12}$/;

/** Parses a video URL into a safe href plus optional YouTube/Vimeo embed & thumbnail URLs. */
export function parseVideoUrl(rawUrl: string | null | undefined): ParsedVideo {
  if (!rawUrl?.trim()) {
    return { provider: 'external', embedUrl: null, thumbnailUrl: null, safeHref: null };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { provider: 'external', embedUrl: null, thumbnailUrl: null, safeHref: null };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { provider: 'external', embedUrl: null, thumbnailUrl: null, safeHref: null };
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  const segments = parsed.pathname.split('/').filter(Boolean);

  if (host === 'youtu.be' && segments[0] && YOUTUBE_ID_RE.test(segments[0])) {
    const id = segments[0];
    return {
      provider: 'youtube',
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`,
      thumbnailUrl: `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
      safeHref: parsed.toString(),
    };
  }

  if (host === 'youtube.com' || host === 'm.youtube.com') {
    let id: string | null = null;
    if (parsed.pathname === '/watch') {
      id = parsed.searchParams.get('v');
    } else if (
      (segments[0] === 'embed' || segments[0] === 'shorts' || segments[0] === 'live') &&
      segments[1]
    ) {
      id = segments[1];
    }
    if (id && YOUTUBE_ID_RE.test(id)) {
      return {
        provider: 'youtube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`,
        thumbnailUrl: `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
        safeHref: parsed.toString(),
      };
    }
  }

  if (host === 'vimeo.com' && segments[0] && VIMEO_ID_RE.test(segments[0])) {
    const id = segments[0];
    return {
      provider: 'vimeo',
      embedUrl: `https://player.vimeo.com/video/${id}?autoplay=1`,
      thumbnailUrl: null,
      safeHref: parsed.toString(),
    };
  }

  return {
    provider: 'external',
    embedUrl: null,
    thumbnailUrl: null,
    safeHref: parsed.toString(),
  };
}
