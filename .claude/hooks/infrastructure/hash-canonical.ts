import { createHash } from 'node:crypto';
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';
import * as yaml from 'js-yaml';

type JsonScalar = string | number | boolean | null;
type JsonValue = JsonScalar | JsonValue[] | { [key: string]: JsonValue };

export function sha256(value: string | Buffer): string {
  return createHash('sha256').update(value).digest('hex');
}

export function sortValue(value: JsonValue): JsonValue {
  if (Array.isArray(value)) return value.map(sortValue);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, entry]) => [key, sortValue(entry)])
    );
  }
  return value;
}

function normalizeText(value: Buffer | string): string {
  const text = Buffer.isBuffer(value) ? value.toString('utf8') : value;
  return text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
}

function stableJson(value: JsonValue): string {
  return `${JSON.stringify(sortValue(value), null, 2)}\n`;
}

function stableYaml(value: JsonValue): string {
  return yaml.dump(sortValue(value), {
    lineWidth: -1,
    noRefs: true,
    sortKeys: false
  }).replace(/\r\n/g, '\n');
}

function stableMarkdown(value: Buffer | string): string {
  return `${normalizeText(value)
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .replace(/\n*$/g, '')}\n`;
}

export function hashCanonicalContent(buffer: Buffer | string, ext: string): string {
  const normalizedExt = ext.toLowerCase();
  if (normalizedExt === '.json') {
    return sha256(stableJson(JSON.parse(normalizeText(buffer)) as JsonValue));
  }
  if (normalizedExt === '.yaml' || normalizedExt === '.yml') {
    return sha256(stableYaml(yaml.load(normalizeText(buffer)) as JsonValue));
  }
  if (normalizedExt === '.md') {
    return sha256(stableMarkdown(buffer));
  }
  return sha256(Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer));
}

async function readDirectoryHashes(rootPath: string, currentPath: string): Promise<Array<{ path: string; hash: string }>> {
  const entries = await readdir(currentPath, { withFileTypes: true });
  const sorted = entries.sort((left, right) => left.name.localeCompare(right.name));
  const hashes = await Promise.all(sorted.flatMap(async (entry) => {
    const entryPath = join(currentPath, entry.name);
    if (entry.isDirectory()) return readDirectoryHashes(rootPath, entryPath);
    const hash = await hashCanonicalPath(entryPath);
    return [{ path: relative(rootPath, entryPath).replace(/\\/g, '/'), hash }];
  }));
  return hashes.flat();
}

export async function hashCanonicalPath(path: string): Promise<string> {
  const pathStat = await stat(path);
  if (pathStat.isDirectory()) {
    return sha256(stableJson(await readDirectoryHashes(path, path)));
  }
  const buffer = await readFile(path);
  const match = path.match(/(\.[^.\\/]+)$/);
  return hashCanonicalContent(buffer, match ? match[1] : '.bin');
}

export function stableJsonForHash(value: JsonValue): string {
  return stableJson(value);
}
