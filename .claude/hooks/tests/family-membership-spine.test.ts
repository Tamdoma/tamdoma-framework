/**
 * composition spine test (plan D6, brief-5 + brief-6)
 *
 * Twelve-stage spine per design.md's stage table. This leaf owns stages 1, 2
 * and 4 and created this file; later leaves replace their labelled stand-ins.
 *
 * Stage 1 (family-membership-resolver, REAL): replays the committed
 * page-planner recording under fixtures/composition-spine/recordings/
 * page-planner/. Asserts the recorded manifest's template unit carries the
 * complete SERVICE family member list (joined against the recorded writer
 * census: IA pageType=SERVICE rows), _batch-assignments names the family
 * unit, fit.txt shows batch-lane.ts fit accounted for it, and the unit's
 * content_files stay <= 3 while members >= 5 (members are not samples).
 *
 * Stage 2 (family-membership-resolver, REAL; brief-6): replays the committed
 * write-content recording under recordings/write-content/. Asserts the
 * recorded writer artifacts carry a real writer manifest (units[] with
 * unit_type/path/route and existing page files under artifacts/content/)
 * reproducing the committed census (5+ SERVICE members + decoy custom +
 * secondary), and that the planner recording's template members join into
 * the recorded writer manifest unit_ids — the planner consumed the writer's
 * real output, not a hand-written copy. Tier checks replay on every writer
 * dispatch (prep write-content + write-batch workers).
 *
 * Stage 4 (family-membership-resolver, REAL): runs the real
 * family-membership.ts check CLI on the recorded writer census
 * (recordings/write-content/artifacts/content/manifest.yaml +
 * live/secondary.txt) against the recorded composer output
 * (recordings/design-compose-batch/artifacts/compositions) and asserts
 * resolved families.service equals the recorded template pages[] member set.
 *
 * Tier-check replay: recomputes checkChildTier on each recorded composer
 * dispatch against its committed child transcript, expected pin from
 * meta.json (the model/effort the child actually ran).
 *
 * Stage 8 (hero-role-fields, REAL): runs the hero check over the recorded
 * composer hero bindings plus each member's recorded writer hero section
 * plus the committed SectionHero stubs: small-H1 heroes resolve with no
 * findings, non-H1 renders and H2 displays fail, an unbound H1 is a named
 * missing value, and heroes without display props skip.
 *
 * Stand-ins (stages 3, 5-7, 9-12): minimal committed-fixture presence
 * assertions, each labelled with its owner leaf per design.md.
 *
 * Pure replay: no network, no claude spawn; stage 4 spawns the resolver CLI
 * (bun) which is a local script run.
 */

import * as fs from 'fs';
import * as path from 'path';
import { test, expect } from 'bun:test';
import * as yaml from 'js-yaml';
import { checkChildTier } from '../../workflow/scripts/lib/session-trace';
import type { SkillDispatchRecord, TranscriptEntry } from '../../workflow/scripts/lib/session-trace';
import heroCheck from '../../skills/design-create-compositions/scripts/lib/hero-check.js';
import { joinRoute, readWireframes } from '../../skills/_shared/libraries/wireframe/wireframe';
import { expectCarriedSpec, type CarriedSpec } from './harness/carried-spec';

const { checkHeroSection } = heroCheck as {
  checkHeroSection: (args: {
    section: Record<string, unknown>;
    sources: { id: string; markdown: string }[];
    componentSource: string | null;
    page: { slug: string };
  }) => { page: string; consumerId: string; target: string; rule: string; producer: string }[];
};

const repoRoot = path.resolve(import.meta.dir, '../../..');
const fixtureRoot = path.join(repoRoot, '.claude/hooks/tests/fixtures/composition-spine');
const liveDir = path.join(fixtureRoot, 'live');
const recRoot = path.join(fixtureRoot, 'recordings');
const plannerRec = path.join(recRoot, 'page-planner');
const composerRec = path.join(recRoot, 'design-compose-batch');
const writerRec = path.join(recRoot, 'write-content');
const writerManifestPath = path.join(writerRec, 'artifacts', 'content', 'manifest.yaml');
const resolverScript = path.join(repoRoot, '.claude/skills/_shared/scripts/family-membership.ts');

const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/;
const SERVICE_FAMILY = 'service';

interface ManifestUnit {
  unit_id: string;
  unit_type: string;
  path?: string;
  route?: string;
  status?: string;
  generated?: string;
  members?: { unit_id: string; route: string; source_ref: string }[] | null;
  content_files?: string[];
}

interface RecordedManifest {
  blueprint: string;
  units: ManifestUnit[];
}

interface Assignments {
  batches: { batch_id: number; unit_ids: string[] }[];
}

interface Meta {
  case: string;
  kind: string;
  capture_command: string[];
  claude_version: string;
  source_revision: string;
  recorded_at_utc: string;
  launch: { consumer: string; model: string; effort: string; skip_permissions: boolean };
  expected_evidence: Record<string, unknown>;
  child?: { model: string; effort: string };
  tier_checks?: { model: string | null; effort: string | null; pass: boolean; failure: string | null }[];
}

function readJson(file: string): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
}

function readYaml<T>(file: string): T {
  return yaml.load(fs.readFileSync(file, 'utf8')) as T;
}

// The census the live planner/composer consumed: the recorded writer
// manifest's units[].
function writerCensus(): ManifestUnit[] {
  const manifest = readYaml<{ units?: ManifestUnit[] }>(writerManifestPath);
  return manifest.units ?? [];
}

// SERVICE family membership per the committed IA the planner read: every
// pageType=SERVICE row's slug.
function iaServiceMembers(): string[] {
  const ia = fs.readFileSync(path.join(liveDir, 'ia', 'ia.md'), 'utf8');
  const ids: string[] = [];
  for (const line of ia.split('\n')) {
    const m = /\|\s*SERVICE\s*\|\s*SERVICE\s*\|/.test(line)
      ? /\|\s*\/([a-z0-9-]+)\/\s*\|/.exec(line)
      : null;
    if (m) ids.push(m[1]);
  }
  return ids.sort();
}

function recordedServiceJson(): { templateType: string; pages: string[] } {
  return readJson(path.join(composerRec, 'artifacts', 'compositions', 'templates', SERVICE_FAMILY + '.json')) as unknown as {
    templateType: string;
    pages: string[];
  };
}

function metaErrors(dir: string): string[] {
  const metaPath = path.join(dir, 'meta.json');
  if (!fs.existsSync(metaPath)) return ['meta.json missing'];
  const meta = readJson(metaPath) as unknown as Meta;
  const errors: string[] = [];
  if (!Array.isArray(meta.capture_command) || meta.capture_command.length === 0
    || meta.capture_command.some((a) => typeof a !== 'string')) {
    errors.push('capture_command must be a non-empty string array');
  }
  if (typeof meta.claude_version !== 'string' || meta.claude_version === '') {
    errors.push('claude_version must be a non-empty string');
  }
  if (typeof meta.source_revision !== 'string' || !/^[0-9a-f]{40}$/.test(meta.source_revision)) {
    errors.push('source_revision must be a full git sha');
  }
  if (typeof meta.recorded_at_utc !== 'string' || !ISO_UTC.test(meta.recorded_at_utc)) {
    errors.push('recorded_at_utc must be an ISO UTC timestamp');
  }
  if (meta.launch?.skip_permissions !== false) errors.push('launch.skip_permissions must be false');
  return errors;
}

// ---------------------------------------------------------------------------
// Recording health (meta contract, both recordings)
// ---------------------------------------------------------------------------

test('recordings index lists the writer, planner and composer recordings', () => {
  const index = readJson(path.join(recRoot, 'recordings.json'));
  const names = ((index.recordings as { recording: string }[]) ?? []).map((r) => r.recording).sort();
  expect(names).toEqual(['design-compose-batch', 'page-planner', 'write-content']);
  for (const name of names) {
    expect(fs.statSync(path.join(recRoot, name), { throwIfNoEntry: false })?.isDirectory()).toBe(true);
    expect(metaErrors(path.join(recRoot, name)), name + ' meta.json').toEqual([]);
  }
});

// ---------------------------------------------------------------------------
// Stage 1: planner handoff (family-membership-resolver) -- real replay
// ---------------------------------------------------------------------------

test('stage 1: recorded planner manifest carries the complete family members list', () => {
  const manifest = readYaml<RecordedManifest>(path.join(plannerRec, 'artifacts', 'manifest.yaml'));
  const templateUnits = manifest.units.filter((u) => u.unit_type === 'template');
  expect(templateUnits.length).toBeGreaterThan(0);

  const family = templateUnits.find((u) => u.unit_id === SERVICE_FAMILY);
  expect(family, 'no service template unit in recorded manifest').toBeDefined();

  const memberIds = (family!.members ?? []).map((m) => m.unit_id).sort();
  const expected = iaServiceMembers();
  expect(memberIds, 'manifest members vs IA SERVICE census').toEqual(expected);
  expect(memberIds.length).toBeGreaterThanOrEqual(5);

  const censusIds = new Set(writerCensus().map((u) => u.unit_id));
  for (const id of memberIds) {
    expect(censusIds.has(id), 'member ' + id + ' missing from writer census').toBe(true);
  }

  // Members are the full family, not the shape sample: content_files stays
  // the 2-3 sample list while members covers the census.
  expect(family!.content_files!.length).toBeLessThanOrEqual(3);
  expect(memberIds.length).toBeGreaterThan(family!.content_files!.length);

  for (const m of family!.members!) {
    expect(typeof m.route === 'string' && m.route.startsWith('/'), 'member ' + m.unit_id + ' route').toBe(true);
    expect(typeof m.source_ref === 'string' && m.source_ref !== '', 'member ' + m.unit_id + ' source_ref').toBe(true);
  }

  for (const u of manifest.units.filter((x) => x.unit_type === 'custom')) {
    expect(u.members === null, 'custom unit ' + u.unit_id + ' must carry members: null').toBe(true);
  }
});

test('stage 1: published batch assignments carry the family unit and fit accounted for it', () => {
  const assignments = readYaml<Assignments>(path.join(plannerRec, 'artifacts', '_batch-assignments.yaml'));
  const assigned = assignments.batches.flatMap((b) => b.unit_ids);
  expect(assigned).toContain(SERVICE_FAMILY);

  const manifest = readYaml<RecordedManifest>(path.join(plannerRec, 'artifacts', 'manifest.yaml'));
  const unitIds = manifest.units.map((u) => u.unit_id);
  for (const id of unitIds) {
    expect(assigned, 'unit ' + id + ' unassigned').toContain(id);
  }

  const fit = fs.readFileSync(path.join(plannerRec, 'fit.txt'), 'utf8');
  expect(fit).not.toMatch(/reason=\S+/);
  expect(fit).toMatch(/batch=\S+ pages=\d+ size=\d+/);
});

// ---------------------------------------------------------------------------
// Stage 2: real writer output the planner consumed -- real replay (brief-6)
// ---------------------------------------------------------------------------

test('stage 2: recorded writer artifacts are a real writer manifest covering the census', () => {
  expect(fs.existsSync(writerManifestPath), 'recorded writer manifest.yaml').toBe(true);
  expect(fs.existsSync(path.join(writerRec, 'artifacts', 'unit-specs', '_batch-assignments.yaml')),
    'recorded writer _batch-assignments.yaml').toBe(true);

  const manifest = readYaml<{ units?: ManifestUnit[] }>(writerManifestPath);
  const units = manifest.units ?? [];
  expect(units.length).toBeGreaterThanOrEqual(7);

  const contentRoot = path.join(writerRec, 'artifacts', 'content');
  const unitIds = units.map((u) => u.unit_id);
  for (const u of units) {
    expect(typeof u.unit_type === 'string' && u.unit_type !== '', 'unit ' + u.unit_id + ' unit_type').toBe(true);
    expect(typeof u.path === 'string' && u.path !== '', 'unit ' + u.unit_id + ' path').toBe(true);
    expect(typeof u.route === 'string' && u.route.startsWith('/'), 'unit ' + u.unit_id + ' route').toBe(true);
    expect(fs.existsSync(path.join(contentRoot, u.path!)), 'unit ' + u.unit_id + ' page file ' + u.path).toBe(true);
  }

  // The writer reproduced the committed census: every IA SERVICE row plus the
  // decoy custom (writer page_type collides with a family type) and the
  // secondary unit.
  const serviceIds = units.filter((u) => u.unit_type === 'service-page').map((u) => u.unit_id).sort();
  expect(serviceIds, 'writer service units vs IA SERVICE census').toEqual(iaServiceMembers());
  expect(serviceIds.length).toBeGreaterThanOrEqual(5);
  expect(unitIds).toContain('about');
  expect(unitIds).toContain('privacy');

  // Join rule per brief-6 AC4: every member the planner published for the
  // family unit exists as a unit_id in the recorded writer manifest.
  const plannerManifest = readYaml<RecordedManifest>(path.join(plannerRec, 'artifacts', 'manifest.yaml'));
  const family = plannerManifest.units.find((u) => u.unit_id === SERVICE_FAMILY)!;
  const censusIdSet = new Set(unitIds);
  for (const m of family.members!) {
    expect(censusIdSet.has(m.unit_id), 'planner member ' + m.unit_id + ' absent from writer manifest').toBe(true);
  }
  // Route agreement: planner member routes resolve against writer routes.
  const routes = new Map(units.map((u) => [u.unit_id, u.route]));
  for (const m of family.members!) {
    expect(routes.get(m.unit_id), 'planner member ' + m.unit_id + ' route').toBe(m.route);
  }
});

// ---------------------------------------------------------------------------
// Stage 8: hero checks (hero-role-fields) -- real
// ---------------------------------------------------------------------------

const HERO_STUBS = path.join(repoRoot, '.claude/skills/design-create-compositions/test/hero-check-fixtures/components');

function recordedHeroSection(composition: Record<string, unknown>): Record<string, unknown> {
  const contentArea = composition.contentArea as { sections?: unknown[] } | undefined;
  const sections = (contentArea?.sections ?? composition.sections ?? []) as Record<string, unknown>[];
  const hero = sections.find((section) => section.shape === 'hero');
  if (!hero) throw new Error('no hero section in recorded composition');
  return hero;
}

function writerPageMarkdown(unitId: string): string {
  const contentRoot = path.join(writerRec, 'artifacts', 'content');
  for (const dir of ['service-pages', 'core-pages', 'legal-pages']) {
    const file = path.join(contentRoot, dir, unitId + '.md');
    if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8');
  }
  throw new Error('no recorded writer page for ' + unitId);
}

function heroSectionBody(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const start = lines.findIndex((line) => line.includes('<!-- section: hero -->'));
  if (start === -1) throw new Error('no hero marker in recorded writer page');
  const end = lines.findIndex((line, i) => i > start
    && (line.includes('<!-- section:') || line.includes('<!-- METADATA -->')));
  return lines.slice(start, end === -1 ? lines.length : end).join('\n');
}

function heroSourcesFor(unitId: string): { id: string; markdown: string }[] {
  return [{ id: 'hero', markdown: heroSectionBody(writerPageMarkdown(unitId)) }];
}

test('stage 8: recorded service hero resolves on every member with no findings', () => {
  const composition = readJson(path.join(composerRec, 'artifacts', 'compositions', 'templates', SERVICE_FAMILY + '.json'));
  const hero = recordedHeroSection(composition);
  const componentSource = fs.readFileSync(path.join(HERO_STUBS, 'SectionHeroSmallH1.astro'), 'utf8');
  const pages = [...recordedServiceJson().pages].sort();
  expect(pages.length).toBeGreaterThanOrEqual(5);
  for (const slug of pages) {
    const findings = checkHeroSection({ section: hero, sources: heroSourcesFor(slug), componentSource, page: { slug } });
    expect(findings, 'member ' + slug + ' hero findings').toEqual([]);
  }
});

test('stage 8: recorded custom about hero resolves with no findings', () => {
  const composition = readJson(path.join(composerRec, 'artifacts', 'compositions', 'custom', 'about.json'));
  const hero = recordedHeroSection(composition);
  const componentSource = fs.readFileSync(path.join(HERO_STUBS, 'SectionHeroSmallH1.astro'), 'utf8');
  const findings = checkHeroSection({
    section: hero, sources: heroSourcesFor('about'), componentSource, page: { slug: 'about' },
  });
  expect(findings).toEqual([]);
});

test('stage 8: bound title rendered outside H1 fails; display rendered as H2 fails', () => {
  const composition = readJson(path.join(composerRec, 'artifacts', 'compositions', 'templates', SERVICE_FAMILY + '.json'));
  const hero = recordedHeroSection(composition);
  const slug = [...recordedServiceJson().pages].sort()[0];
  const divFindings = checkHeroSection({
    section: hero,
    sources: heroSourcesFor(slug),
    componentSource: fs.readFileSync(path.join(HERO_STUBS, 'SectionHeroDivH1.astro'), 'utf8'),
    page: { slug },
  });
  expect(divFindings.map((finding) => finding.rule)).toEqual(['hero-h1-not-h1']);
  const h2Findings = checkHeroSection({
    section: hero,
    sources: heroSourcesFor(slug),
    componentSource: fs.readFileSync(path.join(HERO_STUBS, 'SectionHeroH2Display.astro'), 'utf8'),
    page: { slug },
  });
  expect(h2Findings.map((finding) => finding.rule)).toEqual(['hero-display-not-paragraph']);
});

test('stage 8: hero display without a bound H1 is a named missing value', () => {
  const composition = readJson(path.join(composerRec, 'artifacts', 'compositions', 'templates', SERVICE_FAMILY + '.json'));
  const hero = recordedHeroSection(composition);
  const binding = hero.binding as Record<string, unknown>;
  const mutated = { ...hero, binding: { ...binding, shown: ['body'] } };
  const slug = [...recordedServiceJson().pages].sort()[0];
  const findings = checkHeroSection({
    section: mutated,
    sources: heroSourcesFor(slug),
    componentSource: fs.readFileSync(path.join(HERO_STUBS, 'SectionHeroSmallH1.astro'), 'utf8'),
    page: { slug },
  });
  expect(findings).toEqual([{ page: slug, consumerId: 'hero', target: 'h1', rule: 'hero-h1-unbound', producer: 'hero-role-fields' }]);
});

test('stage 8: recorded composer reports the missing CTA instead of inventing one', () => {
  const composition = readJson(path.join(composerRec, 'artifacts', 'compositions', 'templates', SERVICE_FAMILY + '.json'));
  const hero = recordedHeroSection(composition);
  const binding = hero.binding as { props: Record<string, unknown>; shown: string[] };
  expect(binding.props, 'invented CTA props').not.toHaveProperty('ctaText');
  expect(binding.props, 'invented CTA props').not.toHaveProperty('ctaHref');
  expect(String(hero.rationale)).toMatch(/missing/i);
});

test('stage 8: H1-only writer source names its missing display value', () => {
  const composition = readJson(path.join(composerRec, 'artifacts', 'compositions', 'templates', SERVICE_FAMILY + '.json'));
  const hero = recordedHeroSection(composition);
  const slug = [...recordedServiceJson().pages].sort()[0];
  const findings = checkHeroSection({
    section: hero,
    sources: [{ id: 'hero', markdown: '<!-- section: hero -->\n# Plumbing Repair\n' }],
    componentSource: fs.readFileSync(path.join(HERO_STUBS, 'SectionHeroSmallH1.astro'), 'utf8'),
    page: { slug },
  });
  expect(findings).toContainEqual({ page: slug, consumerId: 'hero', target: 'body', rule: 'hero-display-missing', producer: 'hero-role-fields' });
});

test('stage 8: recorded about hero carries the mockup eyebrow literal and reports the CTA conflict', () => {
  const composition = readJson(path.join(composerRec, 'artifacts', 'compositions', 'custom', 'about.json'));
  const hero = recordedHeroSection(composition);
  const binding = hero.binding as { props: Record<string, { literal?: unknown }> };
  expect(binding.props.eyebrow).toEqual({ literal: 'Our story' });
  expect(binding.props, 'invented CTA props').not.toHaveProperty('ctaText');
  expect(binding.props, 'invented CTA props').not.toHaveProperty('ctaHref');
  expect(String(hero.rationale)).toMatch(/disagrees|not bound/);
});

test('stage 8: planner emits approved evidence and the composer run reads it', () => {
  const manifest = readYaml<RecordedManifest>(path.join(plannerRec, 'artifacts', 'manifest.yaml'));
  const about = manifest.units.find((u) => u.unit_id === 'about');
  const service = manifest.units.find((u) => u.unit_id === SERVICE_FAMILY);
  for (const unit of [about, service]) {
    const evidence = (unit as unknown as Record<string, unknown>).design_evidence_path;
    expect(typeof evidence === 'string' && evidence.endsWith('_component-library.html'), (unit as ManifestUnit).unit_id + ' design_evidence_path').toBe(true);
  }
  expect(String((about as unknown as Record<string, unknown>).mockup_path)).toMatch(/mockups\/about\.html$/);
  expect((service as unknown as Record<string, unknown>).mockup_path).toBeNull();

  const transcript = fs.readFileSync(path.join(composerRec, 'dispatch-1', 'transcript.jsonl'), 'utf8');
  const readPaths: string[] = [];
  for (const line of transcript.split('\n')) {
    if (line.trim() === '') continue;
    const entry = JSON.parse(line) as { message?: { content?: { type?: string; name?: string; input?: { file_path?: string } }[] } };
    for (const block of entry.message?.content ?? []) {
      if (block.type === 'tool_use' && block.name === 'Read' && typeof block.input?.file_path === 'string') {
        readPaths.push(block.input.file_path);
      }
    }
  }
  expect(readPaths.some((p) => p.endsWith('_component-library.html')), 'composer Read of design evidence').toBe(true);
  expect(readPaths.some((p) => p.endsWith('mockups/about.html')), 'composer Read of custom mockup').toBe(true);
});

test('stage 8: hero without display props skips', () => {
  const slug = [...recordedServiceJson().pages].sort()[0];
  const findings = checkHeroSection({
    section: {
      shape: 'hero',
      binding: {
        consumer_id: 'hero', sources: ['hero'], component: 'comp-hero',
        props: { heading: { ref: 'hero' } }, shown: ['heading'],
      },
    },
    sources: heroSourcesFor(slug),
    componentSource: null,
    page: { slug },
  });
  expect(findings).toEqual([]);
});

// ---------------------------------------------------------------------------
// Stages 3, 5-7, 9-12: labelled stand-ins (minimal committed-fixture presence)
// ---------------------------------------------------------------------------

const STAND_INS: { stage: number; owner: string; label: string; assert: () => void }[] = [
  {
    stage: 3,
    owner: 'section-content-authority',
    label: 'stage 3 stand-in: authority normalizer fixture presence',
    assert: () => {
      expect(fs.existsSync(path.join(fixtureRoot, 'happy', 'compositions', 'custom', 'about.json'))).toBe(true);
    },
  },
  {
    stage: 5,
    owner: 'candidate-binding-check',
    label: 'stage 5 stand-in: design-time function check fixture presence',
    assert: () => {
      expect(fs.existsSync(path.join(fixtureRoot, 'happy', 'compositions', 'templates', SERVICE_FAMILY + '.json'))).toBe(true);
    },
  },
  {
    stage: 6,
    owner: 'agent-content-extraction',
    label: 'stage 6 stand-in: extraction output fixture presence',
    assert: () => {
      expect(fs.existsSync(path.join(writerRec, 'artifacts', 'content'))).toBe(true);
    },
  },
  {
    stage: 7,
    owner: 'agent-content-extraction (candidate-binding-check contract)',
    label: 'stage 7 stand-in: post-extraction function check fixture presence',
    assert: () => {
      expect(fs.existsSync(path.join(writerRec, 'artifacts', 'content'))).toBe(true);
    },
  },
  {
    stage: 9,
    owner: 'action-function-checks',
    label: 'stage 9 stand-in: action function checks fixture presence',
    assert: () => {
      expect(fs.existsSync(path.join(fixtureRoot, 'happy'))).toBe(true);
    },
  },
  {
    stage: 10,
    owner: 'section-content-authority',
    label: 'stage 10 stand-in: assembly output fixture presence',
    assert: () => {
      expect(fs.existsSync(path.join(fixtureRoot, 'happy'))).toBe(true);
    },
  },
  {
    stage: 11,
    owner: 'agent-content-extraction',
    label: 'stage 11 stand-in: fixture Astro build fixture presence',
    assert: () => {
      expect(fs.existsSync(path.join(fixtureRoot, 'happy'))).toBe(true);
    },
  },
  {
    stage: 12,
    owner: 'agent-content-extraction',
    label: 'stage 12 stand-in: rendered typed-payload coverage fixture presence',
    assert: () => {
      expect(fs.existsSync(path.join(fixtureRoot, 'happy'))).toBe(true);
    },
  },
];

for (const s of STAND_INS) {
  test(s.label + ' [stand-in; owner: ' + s.owner + ']', () => {
    s.assert();
  });
}

// ---------------------------------------------------------------------------
// Stage 4: family resolver + complete assignment check (real CLI run)
// ---------------------------------------------------------------------------

test('stage 4: resolver on the recorded writer census resolves the recorded pages[] set', () => {
  const compositions = path.join(composerRec, 'artifacts', 'compositions');
  expect(fs.existsSync(compositions), 'recorded composer compositions dir').toBe(true);

  const proc = Bun.spawnSync([
    'bun', resolverScript, 'check',
    '--compositions', compositions,
    '--writer-manifest', writerManifestPath,
    '--secondary', path.join(liveDir, 'secondary.txt'),
  ], { cwd: repoRoot, stdout: 'pipe', stderr: 'pipe' });
  const stdout = proc.stdout.toString();
  expect(proc.exitCode, 'family-membership check failed: ' + stdout + proc.stderr.toString()).toBe(0);

  const out = JSON.parse(stdout) as { families: Record<string, string[]>; custom: string[]; secondary: string[] };
  const recordedPages = [...recordedServiceJson().pages].sort();
  const plannerMembers = readYaml<RecordedManifest>(path.join(plannerRec, 'artifacts', 'manifest.yaml'))
    .units.find((u) => u.unit_id === SERVICE_FAMILY)!
    .members!.map((m) => m.unit_id).sort();

  expect(out.families[SERVICE_FAMILY], 'resolved family vs recorded pages[]').toEqual(recordedPages);
  expect(recordedPages, 'recorded pages[] vs planner members').toEqual(plannerMembers);
  expect(out.custom).toEqual(['about']);
  expect(out.secondary).toEqual(['privacy']);
});

// ---------------------------------------------------------------------------
// Composer child tier check (replayed on committed transcripts)
// ---------------------------------------------------------------------------

test('writer recording: checkChildTier passes on every recorded dispatch', () => {
  const meta = readJson(path.join(writerRec, 'meta.json')) as unknown as Meta;
  const expected = meta.child;
  expect(expected && typeof expected.model === 'string' && typeof expected.effort === 'string',
    'writer meta.child must record the observed model+effort').toBe(true);

  // dispatch-N dirs carry the write-batch workers; the prep dispatch's
  // session.json sits at the recording root.
  const dispatchDirs = fs.readdirSync(writerRec)
    .filter((name) => /^dispatch-\d+$/.test(name))
    .sort();
  expect(dispatchDirs.length).toBeGreaterThan(0);
  expect(dispatchDirs.length).toBe((meta.tier_checks?.length ?? 0) - 1);

  const sessions = [
    path.join(writerRec, 'session.json'),
    ...dispatchDirs.map((d) => path.join(writerRec, d, 'session.json')),
  ];
  for (const [i, sessionPath] of sessions.entries()) {
    const stored = readJson(sessionPath) as { dispatch: SkillDispatchRecord };
    const dir = path.dirname(sessionPath);
    const transcriptPath = path.join(dir, 'transcript.jsonl');
    const entries = fs.readFileSync(transcriptPath, 'utf8')
      .split('\n')
      .filter((line) => line.trim() !== '')
      .map((line) => JSON.parse(line) as TranscriptEntry);
    const assistant = entries.filter((e) => e.type === 'assistant');
    expect(assistant.length, sessionPath + ' assistant entries').toBeGreaterThan(0);

    const result = checkChildTier(
      { ...stored.dispatch, child_transcript_path: transcriptPath },
      { path: transcriptPath, entries },
      { model: meta.tier_checks![i]!.model ?? '', effort: meta.tier_checks![i]!.effort ?? '' },
    );
    expect(result, sessionPath + ' tier check: ' + JSON.stringify(result)).toEqual({ pass: true, failure: null });
    expect(meta.tier_checks![i]!.pass).toBe(true);
  }
});

test('composer recording: checkChildTier passes on every recorded dispatch', () => {
  const meta = readJson(path.join(composerRec, 'meta.json')) as unknown as Meta;
  const expected = meta.child;
  expect(expected && typeof expected.model === 'string' && typeof expected.effort === 'string',
    'meta.child must record the observed model+effort').toBe(true);

  const dispatchDirs = fs.readdirSync(composerRec)
    .filter((name) => /^dispatch-\d+$/.test(name))
    .sort();
  expect(dispatchDirs.length).toBeGreaterThan(0);
  expect(dispatchDirs.length).toBe(meta.tier_checks?.length ?? 0);

  for (const [i, name] of dispatchDirs.entries()) {
    const dir = path.join(composerRec, name);
    const stored = readJson(path.join(dir, 'session.json')) as {
      dispatch: SkillDispatchRecord;
    };
    const dispatch = stored.dispatch;
    const transcriptPath = path.join(dir, 'transcript.jsonl');
    const entries = fs.readFileSync(transcriptPath, 'utf8')
      .split('\n')
      .filter((line) => line.trim() !== '')
      .map((line) => JSON.parse(line) as TranscriptEntry);
    const assistant = entries.filter((e) => e.type === 'assistant');
    expect(assistant.length, name + ' assistant entries').toBeGreaterThan(0);

    const result = checkChildTier(
      { ...dispatch, child_transcript_path: transcriptPath },
      { path: transcriptPath, entries },
      { model: meta.tier_checks![i]!.model ?? '', effort: meta.tier_checks![i]!.effort ?? '' },
    );
    expect(result, name + ' tier check: ' + JSON.stringify(result)).toEqual({ pass: true, failure: null });
    expect(meta.tier_checks![i]!.pass).toBe(true);
  }
});

// wireframe-readers-move criterion 5a: the re-recorded prep carried the live wireframe briefs and meta-mapping H1
// into every unit spec, and the re-recorded planner points each unit at the stem list the shared reader names.
test('wireframe briefs: recorded prep specs carry the live briefs and H1, and planner wireframe paths name each route stem', () => {
  const wireframes = readWireframes(path.join(liveDir, 'wireframes'));
  const metaMapping = require('../../skills/_shared/libraries/meta-slice/meta-mapping.js') as {
    parseMetaMapping: (markdown: string) => Map<string, { h1: string }>;
    normalizeRouteKey: (route: string) => string;
  };
  const rows = metaMapping.parseMetaMapping(fs.readFileSync(path.join(liveDir, 'meta-mapping.md'), 'utf8'));
  const specDir = path.join(writerRec, 'artifacts', 'unit-specs');
  const specs = fs.readdirSync(specDir).filter((file: string) => file.endsWith('.yaml') && !file.startsWith('_') && file !== 'internal-links.yaml');
  expect(specs.length).toBeGreaterThan(0);
  for (const file of specs) {
    const spec = readYaml<CarriedSpec>(path.join(specDir, file));
    expectCarriedSpec(spec, joinRoute(wireframes, spec.route), rows.get(metaMapping.normalizeRouteKey(spec.route))!.h1);
  }

  const routeOf = new Map(writerCensus().map((unit: ManifestUnit) => [unit.unit_id, unit.route]));
  const planned = readYaml<{ units: { unit_id: string; unit_type: string; wireframe_path: string | null; members: { route: string }[] | null }[] }>(
    path.join(plannerRec, 'artifacts', 'manifest.yaml'),
  ).units.filter((unit) => unit.wireframe_path !== null);
  expect(planned.length).toBeGreaterThan(0);
  for (const unit of planned) {
    const routes = unit.members === null ? [routeOf.get(unit.unit_id)!] : unit.members.map((member) => member.route);
    for (const route of routes) {
      expect(unit.wireframe_path!.endsWith(`/wireframes/${joinRoute(wireframes, route).stem}.md`), `${unit.unit_id} ${route} ${unit.wireframe_path}`).toBe(true);
    }
  }
});
