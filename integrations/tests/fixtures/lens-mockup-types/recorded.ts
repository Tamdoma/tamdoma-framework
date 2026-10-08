// Recorded Lens type source for check-mockup-types.ts --self-test.
// Source: repos/Tamdoma/tamdoma-lens contents packages/shared/src/mockupPath.ts at the copy revision (short 9b5f6a4).
// Captured: 2026-10-08.
// Command: gh api -H "Accept: application/vnd.github.raw" "repos/Tamdoma/tamdoma-lens/contents/packages/shared/src/mockupPath.ts?ref=<LENS_MOCKUP_TYPES_SOURCE_REVISION>"
// Shared mockup object-path contract: the API Worker validates publish/delete
// paths with the same rules the Mockups Worker applies at serve time, so every
// written key is servable and every served key was writable.

export const MOCKUP_CONTENT_TYPES: Record<string, string> = {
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

export function mockupExtensionFor(path: string): string {
  const last = path.split('/').at(-1) ?? path;
  const index = last.lastIndexOf('.');
  return index === -1 ? '' : last.slice(index).toLowerCase();
}

// Core validator for a relative mockup object path (no client slug, no
// `/`→`index.html` expansion — expansion is serve-side only). Returns the
// normalized object path or null.
export function validateMockupObjectPath(path: string): string | null {
  const lower = path.toLowerCase();
  if (lower.includes('%2f') || lower.includes('%5c')) return null;
  if (path.includes('\\')) return null;
  if (path.endsWith('/')) return null;
  const segments = path.split('/').filter((segment) => segment.length > 0);
  if (segments.length === 0) return null;
  if (segments.some((segment) => segment === '..')) return null;
  return segments.join('/');
}

function decodeMockupPathname(pathname: string): string | null {
  const lower = pathname.toLowerCase();
  if (lower.includes('%2f') || lower.includes('%5c')) return null;
  try {
    return decodeURIComponent(pathname);
  } catch {
    return null;
  }
}

// Serve-side wrapper: splits `/<client-slug>/<object path>` from a raw request
// pathname, keeps the bare-slug `index.html` expansion, and delegates object
// path validation to the core.
export function parseMockupPath(
  pathname: string
): { clientSlug: string; objectPath: string } | null {
  const decoded = decodeMockupPathname(pathname);
  if (decoded === null) return null;
  const segments = decoded.split('/').filter((segment) => segment.length > 0);
  if (segments.length === 0) return null;
  const [clientSlug, ...rest] = segments;
  if (clientSlug === '..' || clientSlug.includes('\\')) return null;
  if (rest.length === 0) return { clientSlug, objectPath: 'index.html' };
  const objectPath = validateMockupObjectPath(rest.join('/'));
  if (objectPath === null) return null;
  return { clientSlug, objectPath };
}

// True when a page pathname sits at or under `/<clientSlug>/`; sibling slugs
// that share the slug as a prefix (`/client-ab`) do not match.
export function pathWithinClientSlug(pathname: string, clientSlug: string): boolean {
  return pathname === '/' + clientSlug || pathname.startsWith('/' + clientSlug + '/');
}
