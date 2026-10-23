/**
 * Photo header parsing and entry validation for the photo gate and build.
 *
 * readImageDimensions reads JPEG SOF and WebP VP8/VP8L/VP8X headers directly
 * (no dependency). validatePhotoEntries enforces the entry contract against a
 * page's target catalog: unknown targets halt PHOTO_TARGET_UNRESOLVED and bad
 * bytes, formats, sizes or alts halt PHOTO_ENTRY_INVALID, naming site, page
 * and file.
 */

export class PhotoHalt extends Error {
  constructor(
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = 'PhotoHalt';
  }
}

export type PhotoPlacement = 'hero-background' | 'hero-image' | 'section-background' | 'inline';

export interface PhotoEntry {
  file: string; // file name inside 06-images/pages/<page>/
  page: string; // page slug
  placement: PhotoPlacement;
  target: string; // 'hero', a data-section id, or '<block-index>:before|after'
  decorative: boolean;
  alt?: string;
}

export interface PhotoCatalog {
  hero: true;
  sections: { id: string; hasText: boolean }[];
  blocks: { index: number; excerptHash: string }[];
}

export interface PhotoValidationOptions {
  siteId: string;
  page: string; // url_path, used in halt messages
  file: (name: string) => Uint8Array | null; // entry file name -> bytes, null when absent
}

const MAX_LONGEST_SIDE = 1600;
export const INLINE_TARGET_RE = /^(\d+):(before|after)$/;

function label(opts: PhotoValidationOptions, file: string): string {
  return 'site ' + opts.siteId + ' page ' + opts.page + ' photo ' + file;
}

// ---------- header parsing ----------

const JPEG_SOF = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);

function jpegDimensions(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) return null;
    const marker = bytes[offset + 1] as number;
    if (marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd8)) {
      offset += 2; // stand-alone markers (RSTn, TEM, EOI) carry no length
      continue;
    }
    const length = (bytes[offset + 2] as number) * 256 + (bytes[offset + 3] as number);
    if (length < 2 || offset + 2 + length > bytes.length) return null;
    if (JPEG_SOF.has(marker)) {
      if (length < 7) return null;
      const height = (bytes[offset + 5] as number) * 256 + (bytes[offset + 6] as number);
      const width = (bytes[offset + 7] as number) * 256 + (bytes[offset + 8] as number);
      return width > 0 && height > 0 ? { width, height } : null;
    }
    offset += 2 + length;
  }
  return null;
}

function webpDimensions(bytes: Uint8Array): { width: number; height: number } | null {
  const ascii = (at: number, len: number): string =>
    String.fromCharCode(...bytes.slice(at, at + len));
  if (bytes.length < 20 || ascii(0, 4) !== 'RIFF' || ascii(8, 4) !== 'WEBP') return null;
  const chunk = ascii(12, 4);
  if (chunk === 'VP8 ') {
    // lossy bitstream: 3-byte frame tag, 0x9d012a start code, then 14-bit width/height
    if (bytes[23] !== 0x9d || bytes[24] !== 0x01 || bytes[25] !== 0x2a) return null;
    const width = ((bytes[26] as number) | ((bytes[27] as number) << 8)) & 0x3fff;
    const height = ((bytes[28] as number) | ((bytes[29] as number) << 8)) & 0x3fff;
    return width > 0 && height > 0 ? { width, height } : null;
  }
  if (chunk === 'VP8L') {
    if (bytes[20] !== 0x2f || bytes.length < 25) return null;
    const packed =
      (bytes[21] as number) |
      ((bytes[22] as number) << 8) |
      ((bytes[23] as number) << 16) |
      ((bytes[24] as number) << 24);
    const width = (packed & 0x3fff) + 1;
    const height = ((packed >> 14) & 0x3fff) + 1;
    return { width, height };
  }
  if (chunk === 'VP8X') {
    if (bytes.length < 30) return null;
    const u24 = (at: number): number =>
      (bytes[at] as number) | ((bytes[at + 1] as number) << 8) | ((bytes[at + 2] as number) << 16);
    const width = u24(24) + 1;
    const height = u24(27) + 1;
    return { width, height };
  }
  return null;
}

/** Intrinsic size from JPEG or WebP header bytes. ext is case-insensitive, leading dot optional. */
export function readImageDimensions(bytes: Uint8Array, ext: string): { width: number; height: number } {
  const normalized = ext.toLowerCase().replace(/^\./, '');
  const dims =
    normalized === 'jpg' || normalized === 'jpeg'
      ? jpegDimensions(bytes)
      : normalized === 'webp'
        ? webpDimensions(bytes)
        : null;
  if (dims === null) {
    throw new PhotoHalt('PHOTO_ENTRY_INVALID', 'unreadable ' + normalized + ' image header');
  }
  return dims;
}

// ---------- entry validation ----------

function haltInvalid(opts: PhotoValidationOptions, file: string, reason: string): never {
  throw new PhotoHalt('PHOTO_ENTRY_INVALID', label(opts, file) + ': ' + reason);
}

function haltUnresolved(opts: PhotoValidationOptions, entry: PhotoEntry): never {
  throw new PhotoHalt(
    'PHOTO_TARGET_UNRESOLVED',
    label(opts, entry.file) +
      ': placement ' +
      entry.placement +
      ' has no target "' +
      entry.target +
      '" in this page'
  );
}

function checkTarget(entry: PhotoEntry, catalog: PhotoCatalog, opts: PhotoValidationOptions): void {
  if (entry.placement === 'hero-background' || entry.placement === 'hero-image') {
    if (entry.target !== 'hero') haltUnresolved(opts, entry);
    return;
  }
  if (entry.placement === 'section-background') {
    if (!catalog.sections.some((section) => section.id === entry.target)) haltUnresolved(opts, entry);
    return;
  }
  const match = entry.target.match(INLINE_TARGET_RE);
  if (match === null) haltUnresolved(opts, entry);
  const index = Number.parseInt(match[1] as string, 10);
  if (!catalog.blocks.some((block) => block.index === index)) haltUnresolved(opts, entry);
}

/**
 * Validate photo entries for one page against its catalog. Entries are
 * pre-filtered to the page by the caller; each is checked for file presence,
 * WebP/JPEG format, the 1600px longest-side cap, alt rules and target
 * resolution.
 */
export function validatePhotoEntries(
  entries: PhotoEntry[],
  catalog: PhotoCatalog,
  opts: PhotoValidationOptions
): void {
  for (const entry of entries) {
    const ext = entry.file.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? '';
    if (ext !== 'jpg' && ext !== 'jpeg' && ext !== 'webp') {
      haltInvalid(opts, entry.file, 'unsupported format (webp or jpeg only)');
    }
    const bytes = opts.file(entry.file);
    if (bytes === null) haltInvalid(opts, entry.file, 'file not found');
    let dims: { width: number; height: number };
    try {
      dims = readImageDimensions(bytes, ext);
    } catch {
      haltInvalid(opts, entry.file, 'unreadable ' + ext + ' image header');
    }
    if (Math.max(dims.width, dims.height) > MAX_LONGEST_SIDE) {
      haltInvalid(opts, entry.file, 'longest side exceeds ' + String(MAX_LONGEST_SIDE) + 'px');
    }
    if (!entry.decorative && (entry.alt === undefined || entry.alt.trim() === '')) {
      haltInvalid(opts, entry.file, 'non-decorative photo needs alt text');
    }
    checkTarget(entry, catalog, opts);
  }
}
