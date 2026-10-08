// Single framework copy of the Lens mockup extension-to-MIME map.
// Authority: Lens MOCKUP_CONTENT_TYPES in packages/shared/src/mockupPath.ts at
// LENS_MOCKUP_TYPES_SOURCE_REVISION. Every framework mockup consumer imports
// this module; no other mockup extension list may exist in the consumers.

export const LENS_MOCKUP_CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.vtt': 'text/vtt',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
};

export const LENS_MOCKUP_TYPES_SOURCE_REVISION = '9b5f6a46fb5d22c39da14f85682d4a31f959eac5';

export const LENS_MOCKUP_MAX_FILE_BYTES = 26214400;
