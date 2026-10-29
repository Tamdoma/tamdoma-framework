import { readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

export interface PageMapEntry {
  route: string;
  unit_id: string | null;
  data_file: string | null;
  template: string | null;
  sources: string[];
}

export class PageMapError extends Error {
  code: 'MISSING_PAGE_MAP' | 'MANIFEST_SHAPE_MISMATCH';

  constructor(code: 'MISSING_PAGE_MAP' | 'MANIFEST_SHAPE_MISMATCH', message: string) {
    super(message);
    this.name = 'PageMapError';
    this.code = code;
  }
}

export function normalizeRoute(route: string): string {
  const trimmed = route.trim().toLowerCase();
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  const withoutHtml = withLeading.endsWith('.html') ? withLeading.slice(0, -'.html'.length) : withLeading;
  const withoutIndex = withoutHtml.replace(/(^|\/)index$/, '');
  const withoutSlash = withoutIndex.length > 1 && withoutIndex.endsWith('/') ? withoutIndex.slice(0, -1) : withoutIndex;
  return withoutSlash === '' ? '/' : withoutSlash;
}

export function toRepoRelativePosix(projectPath: string, absPath: string): string {
  return relative(projectPath, absPath).replace(/\\/g, '/');
}

export function readPageMap(projectPath: string): PageMapEntry[] {
  const mapPath = join(projectPath, '.page-map.json');
  let raw: string;
  try {
    raw = readFileSync(mapPath, 'utf8');
  } catch {
    throw new PageMapError('MISSING_PAGE_MAP', `${mapPath} is absent or unreadable`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new PageMapError('MANIFEST_SHAPE_MISMATCH', `${mapPath} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (!Array.isArray(parsed)) {
    throw new PageMapError('MANIFEST_SHAPE_MISMATCH', `${mapPath} must be a JSON array, got ${JSON.stringify(parsed)}`);
  }
  return parsed.map((value: unknown, index: number): PageMapEntry => checkEntry(mapPath, value, index));
}

function checkEntry(mapPath: string, value: unknown, index: number): PageMapEntry {
  const at = `${mapPath} entry ${index}`;
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new PageMapError('MANIFEST_SHAPE_MISMATCH', `${at} must be an object, got ${JSON.stringify(value)}`);
  }
  const entry = value as Record<string, unknown>;
  if (typeof entry.route !== 'string' || entry.route.length === 0) {
    throw new PageMapError('MANIFEST_SHAPE_MISMATCH', `${at} route must be a non-empty string, got ${JSON.stringify(entry.route)}`);
  }
  if (entry.unit_id !== null && typeof entry.unit_id !== 'string') {
    throw new PageMapError('MANIFEST_SHAPE_MISMATCH', `${at} unit_id must be a string or null, got ${JSON.stringify(entry.unit_id)}`);
  }
  if (entry.data_file !== null && typeof entry.data_file !== 'string') {
    throw new PageMapError('MANIFEST_SHAPE_MISMATCH', `${at} data_file must be a string or null, got ${JSON.stringify(entry.data_file)}`);
  }
  if (entry.template !== null && typeof entry.template !== 'string') {
    throw new PageMapError('MANIFEST_SHAPE_MISMATCH', `${at} template must be a string or null, got ${JSON.stringify(entry.template)}`);
  }
  if (!Array.isArray(entry.sources) || !entry.sources.every((source): source is string => typeof source === 'string')) {
    throw new PageMapError('MANIFEST_SHAPE_MISMATCH', `${at} sources must be a string array, got ${JSON.stringify(entry.sources)}`);
  }
  return { route: entry.route, unit_id: entry.unit_id, data_file: entry.data_file, template: entry.template, sources: entry.sources };
}
