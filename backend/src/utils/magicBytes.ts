import type { MediaType } from '../types/index.js';

export interface DetectedMedia {
  mediaType: MediaType;
  mimeType: string;
  extension: string;
}

/**
 * Validate uploaded media using binary magic bytes rather than trusting
 * client-provided Content-Type or filename extension. Rejects SVG & executables.
 */
export function detectMediaByMagicBytes(buffer: Buffer): DetectedMedia | null {
  if (buffer.length < 12) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mediaType: 'image', mimeType: 'image/jpeg', extension: 'jpg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mediaType: 'image', mimeType: 'image/png', extension: 'png' };
  }

  // GIF87a / GIF89a
  const gifHeader = buffer.subarray(0, 6).toString('ascii');
  if (gifHeader === 'GIF87a' || gifHeader === 'GIF89a') {
    return { mediaType: 'image', mimeType: 'image/gif', extension: 'gif' };
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { mediaType: 'image', mimeType: 'image/webp', extension: 'webp' };
  }

  // MP4: ....ftyp
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    return { mediaType: 'video', mimeType: 'video/mp4', extension: 'mp4' };
  }

  // WebM / EBML: 1A 45 DF A3
  if (
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3
  ) {
    return { mediaType: 'video', mimeType: 'video/webm', extension: 'webm' };
  }

  return null;
}
