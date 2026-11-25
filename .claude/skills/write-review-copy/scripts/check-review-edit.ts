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
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve, sep } from 'node:path';
import { load } from 'js-yaml';
import {
  loadCompositions,
  loadSecondary,
  loadWriterManifest,
  resolveFamilies,
  type WriterManifest,
} from '../../_shared/scripts/family-membership.ts';
import {
  BODY_LINK_SENTINEL,
  bodyLinks,
  parseMarkdownDocument,
  sha256,
  type FrontmatterValue,
  type JsonValue,
} from '../../write-satellite-content/scripts/content-weaver-contract.ts';
import { hasSectionBody, splitSections } from '../../_shared/libraries/page-sections/index.ts';
import { repoRelativePath, resolveRepoPathField, setRepoRootOverride } from '../../_shared/libraries/repo-paths/index.ts';

export type ReviewLane = 'website' | 'landing' | 'pitch' | 'satellite';
export type EditFinding = { kind: string; page: string; detail: string };

type WebsitePage = { kind: 'website'; sha256: string; frontmatter: string; section_ids: string[]; section_marker_lines: number[]; blank_sections: string[]; metadata_delimiters: number; approved_spans: string[] };
type LandingPage = { kind: 'landing'; headings: string[]; page_titles: string[] };
type PitchPage = { kind: 'pitch'; structure: JsonValue; empty_prose: string[] };
type SatelliteBody = { kind: 'satellite-body'; sentinel_count: number; link_targets: string[]; body_sha256: string };
type SatellitePage = { kind: 'satellite-page'; title: FrontmatterValue };
export type PageInvariants = WebsitePage | LandingPage | PitchPage | SatelliteBody | SatellitePage;
export type LaneRecord = { lane: ReviewLane; pages: Record<string, PageInvariants>; input_hashes?: Record<string, string>; scope?: string[] };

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
    section_marker_lines: lines.flatMap((line, index) => (SECTION_START.test(line) ? [index + 1] : [])),
    blank_sections: splitSections(text).filter((section) => !hasSectionBody(section.body)).map((section) => section.id),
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
  body_sha256: sha256(text),
});

const satellitePage = (text: string): SatellitePage => ({
  kind: 'satellite-page',
  title: parseMarkdownDocument(text).frontmatter.title,
});

const read = (target: string, file: string): string => readFileSync(join(target, file), 'utf8');

// Every units[].spec_path string in the manifest beside the target. A missing,
// empty, unparseable or row-less manifest yields none (candidates are optional).
const specPathRows = (target: string): string[] => {
  const manifestPath: string = join(target, 'manifest.yaml');
  if (!existsSync(manifestPath)) return [];
  let manifest: unknown;
  try {
    manifest = load(readFileSync(manifestPath, 'utf8'));
  } catch {
    return [];
  }
  const units: unknown = (manifest as { units?: unknown } | null)?.units;
  return (Array.isArray(units) ? units : []).flatMap((unit) => {
    const specPath: unknown = (unit as { spec_path?: unknown } | null)?.spec_path;
    return typeof specPath === 'string' && specPath !== '' ? [specPath] : [];
  });
};

// The workspace root is the parent of the last `deliverables` segment in the
// resolved target (same derivation as test-meta-content-coverage-cases.ts
// workspaceRootFromLogPath). No `deliverables` ancestor -> no workspace glob.
const workspaceRootFromTarget = (target: string): string | undefined => {
  const parts: string[] = resolve(target).split(sep);
  const at: number = parts.lastIndexOf('deliverables');
  return at === -1 ? undefined : parts.slice(0, at).join(sep) || sep;
};

// The project root is the parent of the first `.spec` segment in the resolved
// target. Binding it ahead of repo-paths makes spec_path rows and
// /.spec/shared/business resolve inside the target's own checkout: a review
// record can spawn with no CLAUDE_PROJECT_DIR/TAMDOMA_TEST_SPEC_ROOT env, so
// the ambient repo root must not decide where `/.spec/...` lands.
const projectRootFromTarget = (target: string): string | undefined => {
  const parts: string[] = resolve(target).split(sep);
  const at: number = parts.indexOf('.spec');
  return at === -1 ? undefined : parts.slice(0, at).join(sep) || sep;
};

// Website record inputs: every manifest spec_path row, every regular file
// under /.spec/shared/business, and each seo-planning meta-mapping.md in the
// workspace. Resolutions go through resolveRepoPathField; keys are repo-relative
// paths of files present at collection time. spec_path rows that resolve but
// do not exist report back through missing_specs for the record CLI to refuse.
type WebsiteInputs = { hashes: Record<string, string>; missing_specs: string[] };

const collectWebsiteInputs = (target: string): WebsiteInputs => {
  const projectRoot: string | undefined = projectRootFromTarget(target);
  if (projectRoot !== undefined) setRepoRootOverride(projectRoot);
  const specPaths: string[] = specPathRows(target);
  const businessDir: string = resolveRepoPathField('/.spec/shared/business');
  const workspace: string | undefined = workspaceRootFromTarget(target);
  const candidates: string[] = [
    ...specPaths.map((specPath) => resolveRepoPathField(specPath)),
    ...(existsSync(businessDir)
      ? [...new Bun.Glob('**/*').scanSync({ cwd: businessDir, dot: true })].sort().map((file) => join(businessDir, file))
      : []),
    ...(workspace === undefined
      ? []
      : [...new Bun.Glob('deliverables/testing/seo-planning/*/meta-mapping.md').scanSync({ cwd: workspace })].sort().map((file) => join(workspace, file))),
  ];
  const isFile = (path: string): boolean => existsSync(path) && statSync(path).isFile();
  const hashes: [string, string][] = candidates
    .filter(isFile)
    .map((candidate): [string, string] => [repoRelativePath(candidate), createHash('sha256').update(readFileSync(candidate)).digest('hex')]);
  return {
    hashes: Object.fromEntries([...new Map(hashes)].sort()),
    missing_specs: specPaths.filter((specPath) => !isFile(resolveRepoPathField(specPath))),
  };
};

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
  return lane === 'website'
    ? { lane, pages: Object.fromEntries(pages), input_hashes: collectWebsiteInputs(target).hashes }
    : { lane, pages: Object.fromEntries(pages) };
}

// The marker line a section_markers_changed finding cites: the first
// marker whose id moved (renames included), else the last marker in the
// current page (line 1 when unmarked).
const changedMarkerLine = (before: WebsitePage, after: WebsitePage): number => {
  const at = after.section_ids.findIndex((id, index) => id !== before.section_ids[index]);
  const index = at === -1 ? after.section_marker_lines.length - 1 : at;
  return after.section_marker_lines[index] ?? 1;
};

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
        ...(JSON.stringify(before.section_ids) === JSON.stringify(a.section_ids)
          ? []
          : [{ kind: 'section_markers_changed', page: `${page}:${changedMarkerLine(before, a)}`, detail: `before=${JSON.stringify(before.section_ids)} after=${JSON.stringify(a.section_ids)}` }]),
        ...(a.metadata_delimiters === 1 ? [] : [{ kind: 'metadata_delimiter', page, detail: `count=${a.metadata_delimiters} expected=1` }]),
        ...differ('approved_text_changed', page, before.approved_spans, a.approved_spans),
        ...a.blank_sections.map((id) => ({ kind: 'section_blank', page, detail: id })),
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
  const findings: EditFinding[] = Object.entries(before.pages).flatMap(([page, invariants]) => {
    const current: PageInvariants | undefined = after.pages[page];
    return current === undefined
      ? [{ kind: 'page_missing', page, detail: 'present in before record, absent now' }]
      : comparePage(page, invariants, current);
  });
  // Scoped satellite records hash-compare only bodies outside the scope:
  // the scan key '<site>/bodies/<slug>' maps to the unit id '<site>/<slug>'.
  // Legacy entries written before body_sha256 existed compare to nothing.
  if (before.lane === 'satellite' && before.scope !== undefined) {
    const scope: ReadonlySet<string> = new Set(before.scope);
    findings.push(
      ...Object.entries(before.pages).flatMap(([page, invariants]) => {
        if (invariants.kind !== 'satellite-body' || scope.has(page.replace('/bodies/', '/'))) return [];
        const recorded: string | undefined = invariants.body_sha256;
        if (recorded === undefined) return [];
        const current: PageInvariants | undefined = after.pages[page];
        const afterHash: string | undefined = current?.kind === 'satellite-body' ? current.body_sha256 : undefined;
        return recorded === afterHash
          ? []
          : [{ kind: 'body_changed_outside_scope', page, detail: `before=${recorded} after=${afterHash ?? 'missing'}` }];
      }),
    );
  }
  if (before.lane !== 'website') return findings;
  if (before.input_hashes === undefined) throw new Error('website before record has no input_hashes');
  if (after.input_hashes === undefined) throw new Error('website after record has no input_hashes');
  const beforeHashes: Record<string, string> = before.input_hashes;
  const afterHashes: Record<string, string> = after.input_hashes;
  const inputFindings: EditFinding[] = [...new Set([...Object.keys(beforeHashes), ...Object.keys(afterHashes)])]
    .sort()
    .flatMap((key) => {
      const b: string | undefined = beforeHashes[key];
      const a: string | undefined = afterHashes[key];
      const detail: string = b === undefined ? 'added' : a === undefined ? 'removed' : 'changed';
      return b === a ? [] : [{ kind: 'input_changed', page: key, detail }];
    });
  return [...findings, ...inputFindings];
}

// Satellite --units ids are '<site>/<slug>', the site split at the FIRST
// slash so nested slugs resolve. An id resolves when the body file exists AND
// the site's weave-manifest.json lists the slug in pages[]. Validation only:
// the scan records every body in or out of scope, so nothing filters here.
// Any gap throws, the same fail-closed posture as resolveSelection.
const validateSatelliteUnits = (target: string, ids: string[]): void => {
  for (const id of ids) {
    const slash: number = id.indexOf('/');
    if (slash === -1) throw new Error(`satellite unit '${id}' has no <site>/<slug> slash`);
    const site: string = id.slice(0, slash);
    const slug: string = id.slice(slash + 1);
    const contentDir: string = join(target, site, '04-content');
    const bodyPath: string = join(contentDir, 'bodies', `${slug}.body.md`);
    if (!existsSync(bodyPath)) throw new Error(`satellite unit '${id}' body file missing: ${bodyPath}`);
    const manifestPath: string = join(contentDir, 'weave-manifest.json');
    if (!existsSync(manifestPath)) throw new Error(`satellite unit '${id}' site has no weave-manifest: ${manifestPath}`);
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as { pages?: { slug?: unknown }[] };
    if (!(manifest.pages ?? []).some((page) => page.slug === slug)) {
      throw new Error(`satellite unit '${id}' slug absent from ${manifestPath} pages[]`);
    }
  }
};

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

// Composition-binding derivation (plan D12): check website additionally
// resolves the sibling compositions tree
// <workspace>/deliverables/design/compositions/<project>/ (<project> = the
// pages dir basename), runs the page-data extractor --check over each family
// holding a reviewed member, and folds reported misfits into findings:
// copy_shape names defects the writer fixes, binding_drift the ones the
// composer fixes. No templates/*.json under that dir means no binding lane.
const EXTRACTOR: string = join(import.meta.dir, '..', '..', 'dev-build-astro', 'scripts', 'extract-template-family.ts');
const COPY_SHAPE_CODES: ReadonlySet<string> = new Set([
  'ITEM_FIELD_MISSING',
  'LINK_LED_BODY',
  'TABLE_COLUMNS',
  'COLLECTION_MIXED_UNITS',
  'OFFICE_ROWS_UNLABELED',
  'ITEM_NOT_NORMALIZED',
  'GROUP_WITHOUT_PROP',
  'LINK_TARGET_DROPPED',
]);
const PAGE_DATA_MISFIT: RegExp = /^PAGE_DATA_MISFIT (\S+) (\S+) (\S+):(\d+) ?(.*)$/;
const SECTION_FIELD_EMPTY: RegExp = /^SECTION_FIELD_EMPTY: (\S+)\/(\S+):(\S+):(\S+)$/;
const DERIVED_MEMBER: RegExp = /^DERIVED \S+\/(\S+)$/;
// Residual member-scoped halts (the extractor now emits member failures as
// PAGE_DATA_MISFIT lines, but a HALT naming a member can still arrive) carry
// "<member-slug> <writer-file>:<line>" at the start of the detail. A HALT
// line without that prefix is family-wide.
const MEMBER_HALT: RegExp = /^HALT: \S+: (\S+) (\S+:\d+)/;

const deriveWebsiteFindings = (target: string, selection: ReadonlySet<string> | undefined): EditFinding[] => {
  const workspace: string | undefined = workspaceRootFromTarget(target);
  if (workspace === undefined) return [];
  const compositionsDir: string = join(workspace, 'deliverables', 'design', 'compositions', basename(resolve(target)));
  const templatesDir: string = join(compositionsDir, 'templates');
  if (!existsSync(templatesDir) || readdirSync(templatesDir).filter((file) => file.endsWith('.json')).length === 0) return [];
  const manifest: WriterManifest = loadWriterManifest(join(target, 'manifest.yaml'));
  const compositions = loadCompositions(compositionsDir);
  const secondaryPath: string = join(compositionsDir, '_secondary-units.txt');
  const resolved = resolveFamilies({
    compositions,
    writerManifest: manifest,
    secondaryUnitIds: existsSync(secondaryPath) ? loadSecondary(secondaryPath) : [],
  });
  const pathOf = new Map<string, string>(
    manifest.units.flatMap((unit): [string, string][] => (unit.path === null ? [] : [[unit.unit_id, unit.path]])),
  );
  const fileExists = (unitId: string): boolean => {
    const path: string | undefined = pathOf.get(unitId);
    return path !== undefined && existsSync(join(manifest.dir, path));
  };
  // Resolution errors fall back to snapshot membership: the template's
  // pages[] crossed with census units whose writer file exists.
  const families: Record<string, string[]> =
    resolved.ok === true
      ? resolved.families
      : Object.fromEntries(
          compositions.templates.map((template): [string, string[]] => [
            template.key,
            template.pages.filter((page) => fileExists(page)),
          ]),
        );
  const reviewed = (unitId: string): boolean => {
    const path: string | undefined = pathOf.get(unitId);
    return selection === undefined || (path !== undefined && selection.has(path));
  };
  const findings: EditFinding[] = [];
  const tempDir: string = mkdtempSync(join(tmpdir(), 'check-review-edit-'));
  try {
    for (const template of compositions.templates) {
      const members: string[] = (families[template.key] ?? []).filter((member) => fileExists(member));
      if (!members.some(reviewed)) continue;
      const membersFile: string = join(tempDir, template.key + '.members.json');
      writeFileSync(membersFile, JSON.stringify(members));
      const run = spawnSync(
        'bun',
        [
          EXTRACTOR,
          '--family', template.key,
          '--composition', join(templatesDir, template.key + '.json'),
          '--members', membersFile,
          '--writer-manifest', join(resolve(target), 'manifest.yaml'),
          '--writer', resolve(target),
          '--check',
        ],
        { encoding: 'utf8' },
      );
      // Per-member accounting: every misfit line is attributed to the member
      // page it names, and only a reviewed member's lines become findings. A
      // member's misfits never mask another member's outcome.
      const stderr: string = run.stderr ?? '';
      const derivedMembers = new Set<string>();
      for (const line of (run.stdout ?? '').split('\n')) {
        const derived: RegExpMatchArray | null = line.match(DERIVED_MEMBER);
        if (derived !== null) derivedMembers.add(derived[1] ?? '');
      }
      const misfitsByMember = new Map<string, EditFinding[]>();
      let misfitLines = 0;
      for (const line of stderr.split('\n')) {
        const misfit: RegExpMatchArray | null = line.match(PAGE_DATA_MISFIT);
        if (misfit !== null) {
          misfitLines += 1;
          const code: string = misfit[1] ?? '';
          const page: string = misfit[2] ?? '';
          if (!reviewed(page)) continue;
          const memberFindings: EditFinding[] = misfitsByMember.get(page) ?? [];
          memberFindings.push({
            kind: COPY_SHAPE_CODES.has(code) ? 'copy_shape' : 'binding_drift',
            page,
            detail: `${code} ${misfit[3] ?? ''}:${misfit[4] ?? ''}${misfit[5] === undefined || misfit[5] === '' ? '' : ' ' + misfit[5]}`,
          });
          misfitsByMember.set(page, memberFindings);
          continue;
        }
        const fieldEmpty: RegExpMatchArray | null = line.match(SECTION_FIELD_EMPTY);
        if (fieldEmpty !== null) {
          misfitLines += 1;
          const page: string = fieldEmpty[1] ?? '';
          if (!reviewed(page)) continue;
          const memberFindings: EditFinding[] = misfitsByMember.get(page) ?? [];
          memberFindings.push({
            kind: 'binding_drift',
            page,
            detail: `SECTION_FIELD_EMPTY ${fieldEmpty[2] ?? ''}:${fieldEmpty[3] ?? ''}:${fieldEmpty[4] ?? ''}`,
          });
          misfitsByMember.set(page, memberFindings);
        }
      }
      for (const memberFindings of misfitsByMember.values()) findings.push(...memberFindings);
      // A member-scoped halt (HALT: CODE: <slug> <file>:<line> ...) becomes a
      // binding_drift finding on the named member only when that member is
      // reviewed; a halt on an unreviewed member adds nothing. Any other HALT
      // line — or a non-zero run with zero parseable misfit lines at all — is
      // family-wide: stderr passes through verbatim and the run lands as one
      // binding_drift finding naming the family and its first HALT line.
      const haltedMember: string | undefined = stderr.split('\n')
        .find((line) => line.startsWith('HALT:'))
        ?.match(MEMBER_HALT)?.[1];
      const haltLine: string | undefined = stderr.split('\n').find((line) => line.startsWith('HALT:'));
      if (haltedMember !== undefined && haltLine !== undefined) {
        if (reviewed(haltedMember)) {
          findings.push({ kind: 'binding_drift', page: haltedMember, detail: haltLine });
          misfitsByMember.set(haltedMember, []);
        }
      } else if (haltLine !== undefined || ((run.status ?? -1) !== 0 && misfitLines === 0)) {
        process.stderr.write(stderr);
        findings.push({ kind: 'binding_drift', page: template.key, detail: haltLine ?? `extractor exited ${run.status ?? 'spawn failure'}` });
      }
      // A reviewed member only passes on evidence: when the run ended
      // abnormally, a member that produced neither a misfit nor a DERIVED
      // outcome never reached its own derivation — finding at its writer
      // file's first section marker.
      if ((run.status ?? -1) !== 0) {
        for (const member of members) {
          if (!reviewed(member) || misfitsByMember.has(member) || derivedMembers.has(member)) continue;
          const relPath: string = pathOf.get(member) ?? '';
          const anchor: number = websitePage(read(manifest.dir, relPath)).section_marker_lines[0] ?? 1;
          findings.push({
            kind: 'binding_drift',
            page: member,
            detail: `MEMBER_UNCHECKED ${relPath}:${anchor} the run ended before this member produced an outcome`,
          });
        }
      }
    }
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
  return findings;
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
  if (ids !== undefined && lane !== 'website' && lane !== 'satellite') {
    throw new Error(`--units is only defined for the website and satellite lanes, got '${lane}'`);
  }
  if (ids !== undefined && lane === 'satellite') validateSatelliteUnits(target, ids);
  const selection: ReadonlySet<string> | undefined = ids === undefined || lane !== 'website' ? undefined : resolveSelection(target, ids);
  const current: LaneRecord = recordLane(lane as ReviewLane, target, selection);
  if (command === 'record') {
    if (lane === 'website') {
      const missingSpec: string | undefined = collectWebsiteInputs(target).missing_specs[0];
      if (missingSpec !== undefined) throw new Error(`spec_path ${missingSpec} does not resolve to an existing file`);
    }
    const record: LaneRecord =
      lane === 'satellite' && ids !== undefined ? { ...current, scope: [...new Set(ids)].sort() } : current;
    writeFileSync(recordPath, `${JSON.stringify(record, null, 2)}\n`);
    process.exit(0);
  }
  const beforeRecord: LaneRecord = JSON.parse(readFileSync(recordPath, 'utf8')) as LaneRecord;
  if (lane === 'satellite' && ids !== undefined) {
    const scope: readonly string[] = beforeRecord.scope ?? [];
    const same: boolean = ids.length === scope.length && ids.every((id) => scope.includes(id));
    if (!same) {
      throw new Error(`--units [${ids.join(',')}] differs from the before record scope [${scope.join(',')}]`);
    }
  }
  const findings: EditFinding[] = [
    ...compareLane(beforeRecord, current),
    ...(lane === 'website' ? deriveWebsiteFindings(target, selection) : []),
  ];
  for (const finding of findings) console.log(`REVIEW_EDIT_FINDING ${finding.kind} ${finding.page} ${finding.detail}`);
  process.exit(findings.length === 0 ? 0 : 1);
}
