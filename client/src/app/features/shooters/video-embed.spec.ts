import { parseVideoUrl } from './video-embed';

describe('video embed parser', () => {
  it('parses YouTube watch, youtu.be, and shorts URLs into nocookie embeds', () => {
    const watch = parseVideoUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    expect(watch.provider).toBe('youtube');
    expect(watch.embedUrl).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1');
    expect(watch.thumbnailUrl).toBe('https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg');

    const short = parseVideoUrl('https://youtu.be/dQw4w9WgXcQ');
    expect(short.provider).toBe('youtube');
    expect(short.embedUrl).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1');

    const shorts = parseVideoUrl('https://youtube.com/shorts/dQw4w9WgXcQ');
    expect(shorts.provider).toBe('youtube');
  });

  it('parses Vimeo URLs and rejects unsafe schemes', () => {
    const vimeo = parseVideoUrl('https://vimeo.com/123456789');
    expect(vimeo.provider).toBe('vimeo');
    expect(vimeo.embedUrl).toBe('https://player.vimeo.com/video/123456789?autoplay=1');

    const unsafe = parseVideoUrl('javascript:alert(1)');
    expect(unsafe.safeHref).toBeNull();
    expect(unsafe.embedUrl).toBeNull();
  });
});
