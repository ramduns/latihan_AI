import { describe, expect, it } from 'vitest';
import { detectMediaByMagicBytes } from '../src/utils/magicBytes.js';
import { sanitizePlainText, sanitizeRichText, slugify } from '../src/utils/sanitize.js';

describe('detectMediaByMagicBytes', () => {
  it('detects valid JPEG, PNG, GIF, WebP, MP4, WebM buffers', () => {
    const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(detectMediaByMagicBytes(jpg)?.mimeType).toBe('image/jpeg');

    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    expect(detectMediaByMagicBytes(png)?.mimeType).toBe('image/png');

    const gif = Buffer.from('GIF89a000000', 'ascii');
    expect(detectMediaByMagicBytes(gif)?.mimeType).toBe('image/gif');

    const webp = Buffer.concat([Buffer.from('RIFF1234WEBP', 'ascii'), Buffer.alloc(4)]);
    expect(detectMediaByMagicBytes(webp)?.mimeType).toBe('image/webp');

    const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypisom', 'ascii')]);
    expect(detectMediaByMagicBytes(mp4)?.mimeType).toBe('video/mp4');

    const webm = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(detectMediaByMagicBytes(webm)?.mimeType).toBe('video/webm');
  });

  it('rejects SVG, HTML, and executable payloads', () => {
    const svg = Buffer.from('<svg onload="alert(1)"><script>alert(1)</script></svg>');
    expect(detectMediaByMagicBytes(svg)).toBeNull();

    const exe = Buffer.from('MZ\x90\x00\x03\x00\x00\x00\x04\x00\x00\x00');
    expect(detectMediaByMagicBytes(exe)).toBeNull();
  });
});

describe('sanitize helpers', () => {
  it('strips XSS scripts and unsafe attributes while preserving safe formatting', () => {
    const dirty =
      '<p>Hello <strong>World</strong></p><script>alert(1)</script><a href="https://example.com" onclick="steal()">Link</a>';
    const clean = sanitizeRichText(dirty);
    expect(clean).not.toContain('<script>');
    expect(clean).not.toContain('onclick');
    expect(clean).toContain('<strong>World</strong>');
    expect(clean).toContain('rel="noopener noreferrer nofollow"');
  });

  it('strips all HTML in plain text', () => {
    expect(sanitizePlainText('<b>Name</b> <script>x</script>')).toBe('Name');
    expect(sanitizePlainText('Desainer & Developer "A" <i>b</i>')).toBe('Desainer & Developer "A" b');
  });

  it('generates clean lowercase slugs', () => {
    expect(slugify('Desain Aplikasi Mobile 2026!')).toBe('desain-aplikasi-mobile-2026');
  });
});
