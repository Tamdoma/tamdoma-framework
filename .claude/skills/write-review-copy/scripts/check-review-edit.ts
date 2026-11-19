#!/usr/bin/env bun
// check-review-edit.ts record <lane> <target> <out.json> [--units <id>[,<id>...]]
// check-review-edit.ts check <lane> <target> <before.json> [--units <id>[,<id>...]]
//
// Records the structure a copy review must keep for one lane, then compares
// the reviewed copy against that record. `check` prints one
// "REVIEW_EDIT_FINDING <kind> <page> <detail>" line per finding and exits 1,
// or exits 0 when clean. It never restores anything.
//
// Targets: website the pages dir, landing the project copy dir, pitch the
// pitch-copy.json path, satellite the network_root (scans */04-content).
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { load } from 'js-yaml';
import {
  BODY_LINK_SENTINEL,
  bodyLinks,
  parseMarkdownDocument,
  type FrontmatterValue,
  type JsonValue,
} from '../../write-satellite-content/scripts/content-weaver-contract.ts';

export type ReviewLane = 'website' | 'landing' | 'pitch' | 'satellite';
export type EditFinding = { kind: string; page: string; detail: string };

type WebsitePage = { kind: 'website'; sha256: string; frontmatter: string; section_ids: string[]; metadata_delimiters: number; approved_spans: string[] };
type LandingPage = { kind: 'landing'; headings: string[]; page_titles: string[] };
type PitchPage = { kind: 'pitch'; structure: JsonValue; empty_prose: string[] };
type SatelliteBody = { kind: 'satellite-body'; sentinel_count: number; link_targets: string[] };
type SatellitePage = { kind: 'satellite-page'; title: FrontmatterValue };
export type PageInvariants = WebsitePage | LandingPage | PitchPage | SatelliteBody | SatellitePage;
export type LaneRecord = { lane: ReviewLane; pages: Record<string, PageInvariants> };

const LANES: readonly ReviewLane[] = ['website', 'landing', 'pitch', 'satellite'];
const CONSTANTS_DIR: string = join(import.meta.dir, '..', '..', '_shared', 'constants');
const SECTION_START: RegExp = new RegExp(
  (JSON.parse(readFileSync(join(CONSTANTS_DIR, 'section-markers.json'), 'utf8')) as { pattern_regex: string }).pattern_regex,
);
const METADATA_DELIMITER: string = (
  JSON.parse(readFileSync(join(CONSTANTS_DIR, 'metadata-boundary.json'), 'utf8')) as { delimiter: string }
).delimiter;
// Both approved-marker forms (write-content/libraries/writer-brief.md §8): the
// marker shape matches INLINE_APPROVED_MARKER in extract-template-family.ts.
const APPROVED_SPAN: RegExp = /<!-- approved: [^\n]*? -->[\s\S]*?<!-- \/approved -->/g;
const FRONTMATTER: RegExp = /^---\n[\s\S]*?\n---\n/;
const PROSE_FIELDS: readonly string[] = ['headline', 'body', 'narration'];

const scan = (target: string, pattern: string): string[] => {
  const files: string[] = [...new Bun.Glob(pattern).scanSync({ cwd: target })].sort();
  if (files.length === 0) throw new Error(`no files match ${pattern} under ${target}`);
  return files;
};

const websitePage = (text: string): WebsitePage => {
  const lines: string[] = text.split('\n');
  return {
    kind: 'website',
    sha256: createHash('sha256').update(text).digest('hex'),
    frontmatter: text.match(FRONTMATTER)?.[0] ?? '',
    section_ids: lines.flatMap((line) => line.match(SECTION_START)?.slice(1, 2) ?? []),
    metadata_delimiters: lines.filter((line) => line === METADATA_DELIMITER).length,
    approved_spans: text.match(APPROVED_SPAN) ?? [],
  };
};

// Both title forms of write-draft-landing-copy: the hero `**Page Title:**` line
// and the template's first line under a `### Page Title` heading.
const landingPage = (text: string): LandingPage => {
  const lines: string[] = text.split('\n');
  return {
    kind: 'landing',
    headings: lines.filter((line) => line.startsWith('## ')),
    page_titles: lines.flatMap((line, index): string[] =>
      line.startsWith('**Page Title:**')
        ? [line]
        : line === '### Page Title'
          ? [lines.slice(index + 1).find((next) => next.trim() !== '') ?? '']
          : [],
    ),
  };
};

const pitchPage = (text: string): PitchPage => {
  const doc = JSON.parse(text) as { [key: string]: JsonValue };
  const sections = doc.sections as { [key: string]: JsonValue }[];
  return {
    kind: 'pitch',
    structure: {
      ...doc,
      sections: sections.map((section) => Object.fromEntries(Object.entries(section).filter(([key]) => !PROSE_FIELDS.includes(key)))),
    },
    empty_prose: sections.flatMap((section, index) =>
      PROSE_FIELDS.filter((field) => {
        const value: JsonValue = section[field];
        return typeof value !== 'string' || value.trim() === '';
      }).map((field) => `sections[${index}].${field}`),
    ),
  };
};

const satelliteBody = (text: string): SatelliteBody => ({
  kind: 'satellite-body',
  sentinel_count: text.split(BODY_LINK_SENTINEL).length - 1,
  link_targets: [...new Set(bodyLinks(text).map((link) => link.target_url))].sort(),
});

const satellitePage = (text: string): SatellitePage => ({
  kind: 'satellite-page',
  title: parseMarkdownDocument(text).frontmatter.title,
});

const read = (target: string, file: string): string => readFileSync(join(target, file), 'utf8');

export function recordLane(lane: ReviewLane, target: string, selection?: ReadonlySet<string>): LaneRecord {
  const pages: [string, PageInvariants][] =
    lane === 'website'
      ? scan(target, '**/*.md').filter((file) => selection === undefined || selection.has(file)).map((file) => [file, websitePage(read(target, file))])
      : lane === 'landing'
        ? [['landing-page.md', landingPage(read(target, 'landing-page.md'))]]
        : lane === 'pitch'
          ? [[basename(target), pitchPage(readFileSync(target, 'utf8'))]]
          : [
              ...scan(target, '*/04-content/bodies/*.body.md').map((file): [string, PageInvariants] => [
                `${file.split('/')[0]}/bodies/${basename(file, '.body.md')}`,
                satelliteBody(read(target, file)),
              ]),
              ...scan(target, '*/04-content/pages/*.md').map((file): [string, PageInvariants] => [
                `${file.split('/')[0]}/pages/${basename(file, '.md')}`,
                satellitePage(read(target, file)),
              ]),
            ];
  return { lane, pages: Object.fromEntries(pages) };
}

const differ = (kind: string, page: string, before: unknown, after: unknown): EditFinding[] => {
  const b: string = JSON.stringify(before);
  const a: string = JSON.stringify(after);
  return b === a ? [] : [{ kind, page, detail: `before=${b} after=${a}` }];
};

const structureDiff = (page: string, before: JsonValue | undefined, after: JsonValue | undefined, path: string): EditFinding[] => {
  const bothObjects: boolean = typeof before === 'object' && before !== null && typeof after === 'object' && after !== null
    && Array.isArray(before) === Array.isArray(after);
  if (!bothObjects) return differ('structured_field_changed', page, before, after).map((f) => ({ ...f, detail: `${path || '$'} ${f.detail}` }));
  const b = before as { [key: string]: JsonValue };
  const a = after as { [key: string]: JsonValue };
  const keys: string[] = [...new Set([...Object.keys(b), ...Object.keys(a)])];
  return keys.flatMap((key) => structureDiff(page, b[key], a[key], Array.isArray(before) ? `${path}[${key}]` : `${path}.${key}`));
};

const comparePage = (page: string, before: PageInvariants, after: PageInvariants): EditFinding[] => {
  switch (before.kind) {
    case 'website': {
      const a = after as WebsitePage;
      return [
        ...differ('frontmatter_changed', page, before.frontmatter, a.frontmatter),
        ...differ('section_markers_changed', page, before.section_ids, a.section_ids),
        ...(a.metadata_delimiters === 1 ? [] : [{ kind: 'metadata_delimiter', page, detail: `count=${a.metadata_delimiters} expected=1` }]),
        ...differ('approved_text_changed', page, before.approved_spans, a.approved_spans),
      ];
    }
    case 'landing': {
      const a = after as LandingPage;
      return [
        ...differ('heading_changed', page, before.headings, a.headings),
        ...differ('page_title_changed', page, before.page_titles, a.page_titles),
      ];
    }
    case 'pitch': {
      const a = after as PitchPage;
      return [
        ...structureDiff(page, before.structure, a.structure, ''),
        ...a.empty_prose.map((field) => ({ kind: 'prose_field_empty', page, detail: field })),
      ];
    }
    case 'satellite-body': {
      const a = after as SatelliteBody;
      return [
        ...differ('link_sentinel_changed', page, before.sentinel_count, a.sentinel_count),
        ...differ('link_targets_changed', page, [...new Set(before.link_targets)].sort(), a.link_targets),
      ];
    }
    case 'satellite-page':
      return differ('title_changed', page, before.title, (after as SatellitePage).title);
  }
};

export function compareLane(before: LaneRecord, after: LaneRecord): EditFinding[] {
  if (before.lane !== after.lane) throw new Error(`lane mismatch: before=${before.lane} after=${after.lane}`);
  return Object.entries(before.pages).flatMap(([page, invariants]) => {
    const current: PageInvariants | undefined = after.pages[page];
    return current === undefined
      ? [{ kind: 'page_missing', page, detail: 'present in before record, absent now' }]
      : comparePage(page, invariants, current);
  });
}

// --units ids bind to manifest.yaml beside the target: units[].unit_id ->
// units[].path, and that path is the scan key (output_dir-relative, target IS
// the output dir). Fails closed on any resolution gap.
const resolveSelection = (target: string, ids: string[]): ReadonlySet<string> => {
  const manifest = load(readFileSync(join(target, 'manifest.yaml'), 'utf8')) as { units?: { unit_id: string; path: string }[] } | undefined;
  const units: { unit_id: string; path: string }[] = manifest?.units ?? [];
  return new Set(
    ids.map((id) => {
      const path: string | undefined = units.find((unit) => unit.unit_id === id)?.path;
      if (path === undefined) throw new Error(`unit '${id}' not found in ${join(target, 'manifest.yaml')} units[]`);
      if (!existsSync(join(target, path))) throw new Error(`unit '${id}' page file missing: ${join(target, path)}`);
      return path;
    }),
  );
};

if (import.meta.main) {
  const [command, lane, target, recordPath, ...rest] = process.argv.slice(2);
  const usage = 'usage: check-review-edit.ts record|check <website|landing|pitch|satellite> <target> <record.json> [--units <id>[,<id>...]]';
  if (!['record', 'check'].includes(command) || !LANES.includes(lane as ReviewLane) || target === undefined || recordPath === undefined) {
    console.error(usage);
    process.exit(2);
  }
  const unitsFlag: number = rest.indexOf('--units');
  const ids: string[] | undefined = unitsFlag === -1 ? undefined : [...new Set((rest[unitsFlag + 1] ?? '').split(','))];
  if (rest.length !== (unitsFlag === -1 ? 0 : 2) || (ids !== undefined && ids.some((id) => id === ''))) {
    console.error(usage);
    process.exit(2);
  }
  if (ids !== undefined && lane !== 'website') {
    throw new Error(`--units is only defined for the website lane, got '${lane}'`);
  }
  const selection: ReadonlySet<string> | undefined = ids === undefined ? undefined : resolveSelection(target, ids);
  const current: LaneRecord = recordLane(lane as ReviewLane, target, selection);
  if (command === 'record') {
    writeFileSync(recordPath, `${JSON.stringify(current, null, 2)}\n`);
    process.exit(0);
  }
  const findings: EditFinding[] = compareLane(JSON.parse(readFileSync(recordPath, 'utf8')) as LaneRecord, current);
  for (const finding of findings) console.log(`REVIEW_EDIT_FINDING ${finding.kind} ${finding.page} ${finding.detail}`);
  process.exit(findings.length === 0 ? 0 : 1);
}
