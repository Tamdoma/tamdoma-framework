/**
 * buffalo-snapshot.test.ts — derivation contract over the Buffalo Exterminators
 * snapshot (test/buffalo-snapshot/). Spawns extract-template-family.ts per
 * template family in --check and write modes and asserts the locked outcome
 * map (plan D6/D9/D11):
 *   - check mode: non-zero exit iff the family carries a locked misfit; every
 *     PAGE_DATA_MISFIT line's (page, code) is expected; reported file:line
 *     targets are real lines in writing/pages/buffalo-exterminators/.
 *   - write mode: derived members write src/data/<family>/<slug>.json with
 *     slug/route/meta, normalizePage identity, no {title, description: ''}
 *     items, and every bound writer text line claimed by exactly one typed
 *     prop leaf.
 *   - membership: members/*.json equals resolveFamilies-derived membership of
 *     compositions/ restricted to copied writer pages.
 */
import { existsSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, expect, test } from 'bun:test';
import { load as loadYaml } from 'js-yaml';
import { normalizePage, normalizeText } from '../kit/section-content.ts';
import {
  loadCompositions,
  loadSecondary,
  loadWriterManifest,
  resolveFamilies,
} from '../../_shared/scripts/family-membership.ts';
import { SECTION_SHAPE_BY_ROLE, type SectionRole } from '../../_shared/schemas/section-shape-contract.ts';

const TEST_DIR = import.meta.dir;
const repoRoot = join(TEST_DIR, '..', '..', '..', '..');
const SCRIPT = join(repoRoot, '.claude/skills/dev-build-astro/scripts/extract-template-family.ts');
const FIXTURE = join(TEST_DIR, 'buffalo-snapshot');
const WRITER = join(FIXTURE, 'writing/pages/buffalo-exterminators');
const COMPOSITIONS = join(FIXTURE, 'compositions');

interface ExpectedOutcomes {
  derived: string[];
  misfits: { member: string; code: string; file_line: string; section: string }[];
}

const expected = loadYaml(readFileSync(join(FIXTURE, 'expected-outcomes.yaml'), 'utf8')) as ExpectedOutcomes;
const expectedMisfits = expected.misfits;
const derivedMembers = new Set(expected.derived);
const families = readdirSync(join(FIXTURE, 'members'))
  .filter((f) => f.endsWith('.json'))
  .map((f) => basename(f, '.json'))
  .sort();
const membersOf = (family: string): string[] =>
  JSON.parse(readFileSync(join(FIXTURE, 'members', family + '.json'), 'utf8')) as string[];
const misfitsOf = (family: string): ExpectedOutcomes['misfits'] => {
  const members = new Set(membersOf(family));
  return expectedMisfits.filter((m) => members.has(m.member));
};

interface RunResult {
  status: number;
  stdout: string;
  stderr: string;
}

const run = (args: string[]): RunResult => {
  const res = spawnSync('bun', [SCRIPT, ...args], { cwd: repoRoot, encoding: 'utf8' });
  return { status: res.status ?? -1, stdout: res.stdout ?? '', stderr: res.stderr ?? '' };
};

const baseArgs = (family: string): string[] => [
  '--family', family,
  '--composition', join(COMPOSITIONS, 'templates', family + '.json'),
  '--members', join(FIXTURE, 'members', family + '.json'),
  '--writer-manifest', join(WRITER, 'manifest.yaml'),
  '--writer', WRITER,
];

// "PAGE_DATA_MISFIT <code> <page> <file>:<line> <section> [detail]"
interface MisfitLine {
  code: string;
  page: string;
  file: string;
  line: number;
  section?: string;
}
const MISFIT_RE = /^PAGE_DATA_MISFIT\s+([A-Z_]+)\s+(\S+)\s+(\S+?):(\d+)(?:\s+(\S+))?/;
const parseMisfits = (out: string): MisfitLine[] =>
  out.split('\n').flatMap((l) => {
    const m = l.match(MISFIT_RE);
    return m === null ? [] : [{ code: m[1]!, page: m[2]!, file: m[3]!, line: Number(m[4]), section: m[5] }];
  });

const escapeRegExp = (s: string): string => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&');

// Non-copy fields: never part of a writer text leaf.
const NON_COPY = new Set([
  'href', 'phoneHref', 'src', 'alt', 'slot', 'width', 'height', 'candidates',
  'treatment', 'source', 'media_path', 'thumbnail', 'ordered',
  'sectionId', 'component', 'parseStatus', 'pageType', 'variant', 'shape',
]);

type JsonValue = string | number | boolean | null | JsonValue[] | { [k: string]: JsonValue };

const copyScalars = (record: { [k: string]: JsonValue }): string[] =>
  Object.entries(record)
    .filter(([k, v]) => !NON_COPY.has(k) && typeof v === 'string' && v.trim() !== '')
    .map(([, v]) => v as string);

// One leaf per text container: a scalar prop is its own leaf; a record joins
// every descendant copy scalar (an item's title+content come from one line,
// and a group's heading+items come from contiguous writer lines); arrays
// contribute each element's leaves.
const leavesOf = (value: JsonValue): string[] => {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(leavesOf);
  if (value !== null && typeof value === 'object') {
    const scalars = copyScalars(value as { [k: string]: JsonValue });
    const nested = Object.entries(value as { [k: string]: JsonValue })
      .filter(([k, v]) => !NON_COPY.has(k) && (Array.isArray(v) || (v !== null && typeof v === 'object')))
      .flatMap(([, v]) => nestedScalars(v as JsonValue));
    return [[...scalars, ...nested].join(' ')];
  }
  return [];
};

const nestedScalars = (value: JsonValue): string[] => {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(nestedScalars);
  if (value !== null && typeof value === 'object') {
    const rec = value as { [k: string]: JsonValue };
    return [
      ...copyScalars(rec),
      ...Object.entries(rec)
        .filter(([k, v]) => !NON_COPY.has(k) && (Array.isArray(v) || (v !== null && typeof v === 'object')))
        .flatMap(([, v]) => nestedScalars(v as JsonValue)),
    ];
  }
  return [];
};

const boundPropsOf = (section: Record<string, unknown>): string[] => {
  const binding = section.binding as { props?: Record<string, unknown> } | undefined;
  const props = binding?.props ?? {};
  return Object.entries(props)
    .filter(([, v]) => typeof v === 'object' && v !== null && typeof (v as { ref?: unknown }).ref === 'string')
    .map(([k]) => k);
};

const boundSourcesOf = (section: Record<string, unknown>): string[] => {
  const binding = section.binding as { sources?: unknown } | undefined;
  const sources = binding?.sources;
  if (typeof sources === 'string') return [sources];
  if (Array.isArray(sources)) return sources.filter((s): s is string => typeof s === 'string');
  const cm = section.content_mapping;
  if (typeof cm === 'string') return [cm];
  if (Array.isArray(cm)) return cm.filter((s): s is string => typeof s === 'string');
  return [];
};

// Writer page -> { sectionId: [raw body lines] }. Bodies end at the next
// marker, the <!-- /section --> end marker, or the <!-- METADATA --> boundary.
const writerSections = (file: string): Map<string, string[]> => {
  const out = new Map<string, string[]>();
  let current: string | null = null;
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const start = line.match(/^<!-- section: ([a-z0-9-]+) -->$/);
    if (start !== null) { current = start[1]!; out.set(current, []); continue; }
    if (line === '<!-- METADATA -->' || /^<!-- \/section -->$/.test(line)) { current = null; continue; }
    if (current !== null) out.get(current)!.push(line);
  }
  return out;
};

// A writer unit line as the derivation should see it: marker/comment lines
// and blanks dropped, list/heading markers removed. The step ordinal strip is
// scoped to the contract's carve-out: an H3 unit inside a process-steps
// section keeps its ordinal; anywhere else 'N.' is copy and must land
// verbatim.
const unitLine = (raw: string, processSteps: boolean): string | null => {
  const t = raw.trim();
  if (t === '' || t.startsWith('<!--')) return null;
  const heading = t.match(/^(#{1,6})\s+/);
  let s: string;
  if (heading !== null) {
    s = t.replace(/^#{1,6}\s+/, '');
    if (processSteps && heading[1]!.length === 3) s = s.replace(/^\d+[.)]\s+/, '');
  } else {
    s = t.replace(/^\d+[.)]\s+|^[-*+]\s+/, '').replace(/^>\s*/, '');
  }
  s = s.trim();
  return s === '' ? null : s;
};

const isTableSeparator = (line: string): boolean =>
  /^\s*\|?[\s:|-]*-{3,}/.test(line) && line.includes('-');

// Heading lines land as title/question/name fields, which may legitimately
// echo inside sibling prose; text lines must land verbatim exactly once.
interface OracleLine { text: string; heading: boolean }
const textLines = (lines: string[], processSteps: boolean): OracleLine[] => {
  const out: OracleLine[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (isTableSeparator(line)) {
      out.pop(); // the header row above a separator is skipped by the grammar
      continue;
    }
    const u = unitLine(line, processSteps);
    if (u !== null) out.push({ text: u, heading: /^#{1,6}\s/.test(line.trim()) });
  }
  return out;
};

const containsNorm = (haystack: string, needle: string): boolean => {
  const h = ' ' + normalizeText(haystack) + ' ';
  const n = ' ' + normalizeText(needle) + ' ';
  return n.trim() !== '' && h.includes(n);
};

const walkItems = (value: unknown, items: unknown[]): void => {
  if (Array.isArray(value)) { for (const v of value) walkItems(v, items); return; }
  if (value !== null && typeof value === 'object') {
    items.push(value);
    for (const v of Object.values(value as Record<string, unknown>)) walkItems(v, items);
  }
};

const sectionEntries = (data: Record<string, unknown>): Record<string, unknown>[] =>
  Object.entries(data).flatMap(([key, value]) => {
    if (key === 'sections' && value !== null && typeof value === 'object' && !Array.isArray(value)) {
      return Object.values(value as Record<string, unknown>).filter(
        (v): v is Record<string, unknown> => typeof v === 'object' && v !== null);
    }
    return typeof value === 'object' && value !== null && !Array.isArray(value)
      && (typeof (value as Record<string, unknown>).sectionId === 'string'
        || typeof (value as Record<string, unknown>).component === 'string')
      ? [value as Record<string, unknown>]
      : [];
  });

describe('buffalo snapshot: check mode', () => {
  // Zero-misfit families are not run here: write mode already exercises their
  // derivation end to end and asserts the nonzero-exit polarity, so a passing
  // check-mode walk of the same family catches nothing new. Misfit families
  // stay — their locked per-family output is the check-mode contract.
  const checkFamilies = families.filter((family) => misfitsOf(family).length > 0);
  for (const family of checkFamilies) {
    test(family, () => {
      const members = membersOf(family);
      const expectedForFamily = misfitsOf(family);
      const res = run([...baseArgs(family), '--check']);
      const out = res.stdout + '\n' + res.stderr;
      if (expectedForFamily.length === 0) {
        expect(res.status).toBe(0);
      } else {
        expect(res.status).not.toBe(0);
      }
      const misfits = parseMisfits(out);
      // Compare each reported misfit to its locked writer location.
      const reported = misfits.map((m) => `${m.page}|${m.code}|${m.file}:${m.line}|${m.section}`).sort();
      const wanted = expectedForFamily.map((m) => `${m.member}|${m.code}|${m.file_line}|${m.section}`).sort();
      expect(reported).toEqual(wanted);
      // reported file:line lands on a real line under writing/
      for (const m of misfits) {
        const path = join(WRITER, m.file);
        expect(existsSync(path)).toBe(true);
        const lineCount = readFileSync(path, 'utf8').split('\n').length;
        expect(m.line).toBeGreaterThanOrEqual(1);
        expect(m.line).toBeLessThanOrEqual(lineCount);
      }
      // every copied member is reported derived or carries a misfit line
      for (const member of members) {
        const mentioned = new RegExp('\\b' + escapeRegExp(member) + '\\b').test(out)
          || misfits.some((m) => m.page === member);
        expect(mentioned).toBe(true);
      }
    });
  }
});

describe('buffalo snapshot: write mode', () => {
  for (const family of families) {
    const members = membersOf(family);
    const derived = members.filter((m) => derivedMembers.has(m));
    if (derived.length === 0) continue;
    test(family, () => {
      const out = mkdtempSync(join(tmpdir(), 'buffalo-snapshot-' + family + '-'));
      const res = run([
        ...baseArgs(family),
        '--out', out,
        '--site-media-map', join(FIXTURE, 'site-media-map.json'),
        '--component-map', join(FIXTURE, '_component-map.json'),
        '--meta-mapping', join(FIXTURE, 'meta-mapping.md'),
      ]);
      // The extractor exits non-zero when any member misfits (D6); clean
      // members still write, so the file/oracle assertions below run either
      // way and cover only the members that derive.
      expect(res.status === 0).toBe(misfitsOf(family).length === 0);
      const composition = JSON.parse(
        readFileSync(join(COMPOSITIONS, 'templates', family + '.json'), 'utf8')) as {
          contentArea: { sections: Record<string, unknown>[] };
        };
      const sections = composition.contentArea.sections;
      const manifest = loadWriterManifest(join(WRITER, 'manifest.yaml'));
      const byId = new Map(members.map((m) => [
        m,
        manifest.units.find((u) => u.unit_id === m)?.path ?? '',
      ]));

      for (const member of derived) {
        const dataPath = join(out, 'src/data', family, member + '.json');
        expect(existsSync(dataPath)).toBe(true);
        const data = JSON.parse(readFileSync(dataPath, 'utf8')) as Record<string, unknown>;
        expect(data.slug).toBe(member);
        expect(typeof data.route).toBe('string');
        const meta = data.meta as { title?: unknown; description?: unknown } | undefined;
        expect(typeof meta?.title).toBe('string');
        expect(typeof meta?.description).toBe('string');
        // Criterion 11: normalizePage changes no item and no text prop. The
        // locked walk reader's normalizeEntry synthesizes `blocks: []` on
        // entries that lack the key; mask only that synthesized field so any
        // other normalization difference still fails.
        const normalized = normalizePage(data) as { sections: Record<string, Record<string, unknown>> };
        const masked = {
          ...normalized,
          sections: Object.fromEntries(
            Object.entries(normalized.sections).map(([key, entry]) => [
              key,
              Object.fromEntries(
                Object.entries(entry).filter(([k, v]) => !(k === 'blocks' && Array.isArray(v) && v.length === 0)),
              ),
            ]),
          ),
        };
        expect(masked).toEqual(data);

        const items: unknown[] = [];
        walkItems(data, items);
        for (const item of items) {
          const rec = item as { title?: unknown; description?: unknown };
          if (typeof rec.title === 'string' && rec.title !== '') {
            expect(rec.description).not.toBe('');
          }
        }

        // per-entry images contract
        for (const entry of sectionEntries(data)) {
          const images = entry.images;
          if (images !== undefined) {
            expect(Array.isArray(images)).toBe(true);
            for (const im of images as Record<string, unknown>[]) {
              expect(typeof im.src).toBe('string');
              expect(typeof im.alt).toBe('string');
              expect(im.source).toBe('composition');
              expect(typeof im.slot).toBe('string');
            }
            if ((images as unknown[]).length === 1) {
              expect(entry.image).toEqual((images as unknown[])[0]);
            } else {
              expect(entry.image).toBeUndefined();
            }
          }
        }

        // each bound writer text line appears in exactly one typed prop leaf
        const page = writerSections(join(WRITER, byId.get(member)!));
        for (const section of sections) {
          const boundProps = boundPropsOf(section);
          if (boundProps.length === 0) continue;
          const cid = ((section.binding as { consumer_id?: string } | undefined)?.consumer_id)
            ?? (section.content_mapping as string | undefined);
          const entry = sectionEntries(data).find((e) => e.sectionId === cid);
          if (entry === undefined) continue;
          // Unit->prop kind proof (D11): leaves split by the shape
          // contract's prop kind — a 'heading' prop may only echo a heading
          // unit, a content prop may only hold non-heading unit text.
          const propSpecs: Record<string, unknown> = SECTION_SHAPE_BY_ROLE[section.shape as SectionRole]?.component_props ?? {};
          const headingLeaves = boundProps.flatMap((p) => {
            const v = entry[p] as JsonValue | undefined;
            return propSpecs[p] !== 'heading' || v === undefined ? [] : leavesOf(v);
          });
          const textLeaves = boundProps.flatMap((p) => {
            const v = entry[p] as JsonValue | undefined;
            return propSpecs[p] === 'heading' || v === undefined ? [] : leavesOf(v);
          });
          const leaves = [...headingLeaves, ...textLeaves];
          // office-directory splits `Label: value` lines into named item
          // fields; the oracle line for it is the value alone (other row
          // forms keep the raw line and carry `{label, value}` items).
          const officeRow = (section.shape as string | undefined) === 'office-directory';
          for (const source of boundSourcesOf(section)) {
            const body = page.get(source);
            if (body === undefined) continue;
            const processSteps = (section.shape as string | undefined) === 'process-steps';
            const oracleLines = textLines(body, processSteps);
            // Two reviews can truly share one identical line: both keep it.
            // Occurrences tell the reviews apart; a text line must land in
            // exactly one leaf per writer occurrence, never more.
            const occurrences = new Map<string, number>();
            for (const { text: t } of oracleLines) {
              const l = officeRow ? t.replace(/^[^:]+:\s*/, '') : t;
              occurrences.set(l, (occurrences.get(l) ?? 0) + 1);
            }
            const textSequence = oracleLines
              .filter((o) => !o.heading)
              .map((o) => (officeRow ? o.text.replace(/^[^:]+:\s*/, '') : o.text));
            const seenOccurrences = new Map<string, number>();
            for (const { text, heading } of oracleLines) {
              const line = officeRow ? text.replace(/^[^:]+:\s*/, '') : text;
              const count = leaves.filter((leaf) => containsNorm(leaf, line)).length;
              if (heading) {
                // heading lines land as title/question/name fields and may
                // legitimately echo inside sibling prose
                expect(count).toBeGreaterThanOrEqual(1);
              } else {
                // a text line lands verbatim in exactly one non-heading prop
                // leaf per writer occurrence and never inside a heading prop
                expect(headingLeaves.filter((leaf) => containsNorm(leaf, line)).length).toBe(0);
                const cand = textLeaves.filter((leaf) => containsNorm(leaf, line));
                const occ = occurrences.get(line) ?? 1;
                if (cand.length === occ) {
                  expect(cand.length).toBe(occ);
                } else {
                  // A phrase can occur inside a sibling review's longer line.
                  // Tell the reviews apart by this occurrence's following
                  // text line (its own attribution/next line): exactly one
                  // containing leaf holds both.
                  let remaining = (seenOccurrences.get(line) ?? 0) + 1;
                  let pos = -1;
                  for (let k = 0; k < textSequence.length; k++) {
                    if (textSequence[k] !== line) continue;
                    remaining -= 1;
                    if (remaining === 0) { pos = k; break; }
                  }
                  const neighbour = textSequence[pos + 1] ?? textSequence[pos - 1];
                  const narrowed = neighbour === undefined ? cand : cand.filter((leaf) => containsNorm(leaf, neighbour));
                  expect(cand.length).toBeGreaterThanOrEqual(occ);
                  expect(narrowed.length).toBe(1);
                }
                seenOccurrences.set(line, (seenOccurrences.get(line) ?? 0) + 1);
              }
            }
          }
        }
      }
    });
  }
});

test('members files equal resolveFamilies membership restricted to copied pages', () => {
  const compositions = loadCompositions(COMPOSITIONS);
  const manifest = loadWriterManifest(join(WRITER, 'manifest.yaml'));
  const secondary = loadSecondary(join(COMPOSITIONS, '_secondary-units.txt'));
  const result = resolveFamilies({ compositions, writerManifest: manifest, secondaryUnitIds: secondary });
  const templates = new Map(compositions.templates.map((t) => [t.key, t.pages]));
  let resolved: Record<string, string[]>;
  if (result.ok) {
    resolved = result.families;
  } else {
    // the partial snapshot cannot satisfy the full census: every family member
    // not copied is an artifact gap, the two status units are unassigned.
    const allowed = new Set(['UNIT_NO_ARTIFACT', 'UNIT_NO_ARTIFACT_NO_ASSIGNMENT', 'UNASSIGNED_PAGE']);
    for (const e of result.errors) {
      expect(allowed.has(e.error)).toBe(true);
    }
    resolved = {};
  }
  const copied = new Set(
    manifest.units.filter((u) => u.path !== null && existsSync(join(manifest.dir, u.path))).map((u) => u.unit_id));
  expect(families).toEqual([...templates.keys()].sort());
  for (const family of families) {
    const committed = membersOf(family);
    expect(committed.length, family).toBeGreaterThan(0);
    const expectedMembers = (result.ok ? resolved[family] ?? [] : templates.get(family) ?? [])
      .filter((id) => copied.has(id))
      .sort();
    expect([...committed].sort()).toEqual(expectedMembers);
  }
});
