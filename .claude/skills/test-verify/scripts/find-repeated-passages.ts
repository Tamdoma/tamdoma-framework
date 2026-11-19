// Cross-page repeat evidence for write-content pages. Prints candidate groups of sentences (table rows
// included) repeated across pages of one page_type; a model decides each candidate, so the exit code
// never reports them. Thresholds are evidence tuning. Pages are ordered untouched first, then selected,
// each parent first (shallower route), and only selected pages are asked to change. Legal and custom
// pages, approved spans, review quotes, blockquotes, headings and Handoff Notes are never compared.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { load, YAMLException } from 'js-yaml';

type ManifestUnit = { unit_id: string; path: string; route: string };
type Page = { unit: ManifestUnit; pageType: string; selected: boolean; source: string };
type Sentence = { unit: ManifestUnit; text: string; runs: ReadonlySet<string>; keeper: number };
type Change = { page: string; unit_id: string; text: string };
type Candidate = { passage: string; keep: { page: string; unit_id: string }; change: Change[] };

const MIN_WORDS = 12;
const RUN = 5;
const SHARED_SHARE = 0.5;
const UNCOMPARED_TYPES: ReadonlySet<string> = new Set(['legal', 'custom']);
const UNIT_FIELDS = ['unit_id', 'path', 'route'] as const;

class InputError extends Error {}

function readText(path: string): string {
  try {
    return readFileSync(path, 'utf8');
  } catch (error) {
    if (!(error instanceof Error && 'code' in error)) throw error;
    throw new InputError(`cannot read ${path}: ${error.message}`);
  }
}

function parseYaml(text: string, path: string): unknown {
  try {
    return load(text);
  } catch (error) {
    if (error instanceof YAMLException) throw new InputError(`unparseable YAML ${path}: ${error.message}`);
    throw error;
  }
}

function readUnits(manifestPath: string): ManifestUnit[] {
  const manifest = parseYaml(readText(manifestPath), manifestPath) as { units?: Array<Partial<ManifestUnit>> } | null;
  const units = manifest?.units;
  if (!Array.isArray(units)) throw new InputError(`manifest has no units array: ${manifestPath}`);
  return units.map((unit, index) => {
    const missing = UNIT_FIELDS.find((field) => typeof unit[field] !== 'string' || unit[field] === '');
    if (missing !== undefined) throw new InputError(`units[${index}].${missing} missing: ${manifestPath}`);
    return { unit_id: unit.unit_id as string, path: unit.path as string, route: unit.route as string };
  });
}

function pageType(source: string, path: string): string {
  const match = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(source.replace(/\r\n/g, '\n'));
  const value = match === null ? undefined : (parseYaml(match[1], path) as { page_type?: unknown } | null)?.page_type;
  if (typeof value !== 'string' || value === '') throw new InputError(`frontmatter page_type missing: ${path}`);
  return value;
}

const routeDepth = (route: string): number => route.split('/').filter((part) => part !== '').length;
const words = (text: string): string[] => text.toLowerCase().match(/[a-z']+/g) ?? [];

function wordRuns(text: string): ReadonlySet<string> {
  const list = words(text);
  return new Set(list.slice(0, Math.max(0, list.length - RUN + 1)).map((_, at) => list.slice(at, at + RUN).join(' ')));
}

function proseSentences(source: string): string[] {
  const body = source.replace(/\r\n/g, '\n').replace(/^---\n[\s\S]*?\n---\n/, '').split('<!-- METADATA -->')[0];
  const prose = body
    .replace(/<!-- approved:[^\n]*? -->[\s\S]*?<!-- \/approved -->/g, '\n')
    .replace(/<!--[\s\S]*?-->/g, '\n')
    .split('\n')
    .filter((line) => !/^\s*(#|>)/.test(line))
    .map((line) => line.replace(/^\s*\|/, '').replace(/\|\s*$/, '').replace(/\s*\|\s*/g, ' '))
    .join('\n')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/"[^"\n]*"|“[^”\n]*”/g, ' ');
  return prose
    .split(/(?<=[.!?])\s+|\n+/)
    .map((text) => text.replace(/^[\s*_-]+|[\s*_]+$/g, '').trim())
    .filter((text) => words(text).length >= MIN_WORDS);
}

function typeCandidates(pages: Page[]): Candidate[] {
  const ordered = [...pages].sort((a, b) => Number(a.selected) - Number(b.selected) || routeDepth(a.unit.route) - routeDepth(b.unit.route));
  const seen: Sentence[] = [];
  const index = new Map<string, number[]>();
  const groups = new Map<number, Change[]>();
  for (const page of ordered) {
    const sentences: Sentence[] = proseSentences(page.source).map((text) => {
      const runs = wordRuns(text);
      const match = page.selected ? bestMatch(runs, seen, index) : -1;
      return { unit: page.unit, text, runs, keeper: match === -1 ? -1 : seen[match].keeper === -1 ? match : seen[match].keeper };
    });
    for (const sentence of sentences) {
      if (sentence.keeper !== -1) groups.set(sentence.keeper, [...(groups.get(sentence.keeper) ?? []), { page: sentence.unit.path, unit_id: sentence.unit.unit_id, text: sentence.text }]);
      const at = seen.push(sentence) - 1;
      for (const run of sentence.runs) index.set(run, [...(index.get(run) ?? []), at]);
    }
  }
  return [...groups.entries()].map(([at, change]) => ({ passage: seen[at].text, keep: { page: seen[at].unit.path, unit_id: seen[at].unit.unit_id }, change }));
}

function bestMatch(runs: ReadonlySet<string>, seen: Sentence[], index: ReadonlyMap<string, number[]>): number {
  const counts = new Map<number, number>();
  for (const run of runs) for (const at of index.get(run) ?? []) counts.set(at, (counts.get(at) ?? 0) + 1);
  const hits = [...counts.entries()]
    .map(([at, shared]) => ({ at, share: shared / (runs.size + seen[at].runs.size - shared) }))
    .filter((hit) => hit.share >= SHARED_SHARE)
    .sort((a, b) => b.share - a.share);
  return hits.length === 0 ? -1 : hits[0].at;
}

function findRepeatedPassages(manifestPath: string, selectedIds: string[] | null): Candidate[] {
  const units = readUnits(manifestPath);
  const unknown = (selectedIds ?? []).filter((id) => !units.some((unit) => unit.unit_id === id));
  if (unknown.length > 0) throw new InputError(`--units names unknown unit ids ${unknown.join(', ')}: ${manifestPath}`);
  const pages: Page[] = units.map((unit) => {
    const file = join(dirname(manifestPath), unit.path);
    const source = readText(file);
    return { unit, pageType: pageType(source, file), selected: selectedIds === null || selectedIds.includes(unit.unit_id), source };
  });
  const types = [...new Set(pages.map((page) => page.pageType))].filter((type) => !UNCOMPARED_TYPES.has(type));
  return types.flatMap((type) => typeCandidates(pages.filter((page) => page.pageType === type)));
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const unitsAt = args.indexOf('--units');
  const ids = unitsAt === -1 ? null : (args[unitsAt + 1] ?? '').split(',').filter((id) => id !== '');
  const positional = args.filter((_, at) => unitsAt === -1 || (at !== unitsAt && at !== unitsAt + 1));
  if (positional.length !== 1 || (ids !== null && ids.length === 0)) {
    console.error('usage: bun .claude/skills/test-verify/scripts/find-repeated-passages.ts <manifest.yaml> [--units <unit_id>[,<unit_id>...]]');
    process.exit(2);
  }
  try {
    console.log(JSON.stringify({ candidates: findRepeatedPassages(positional[0], ids) }));
  } catch (error) {
    if (!(error instanceof InputError)) throw error;
    console.error(`find-repeated-passages: ${error.message}`);
    process.exit(2);
  }
}
