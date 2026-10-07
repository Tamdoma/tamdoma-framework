/**
 * composition spine test (plan D6, brief-5)
 *
 * Twelve-stage spine per design.md's stage table. This leaf owns stages 1 and
 * 4 and created this file; later leaves replace their labelled stand-ins.
 *
 * Stage 1 (family-membership-resolver, REAL): replays the committed
 * page-planner recording under fixtures/composition-spine/recordings/
 * page-planner/. Asserts the recorded manifest's template unit carries the
 * complete SERVICE family member list (joined against the committed live
 * census: IA pageType=SERVICE rows), _batch-assignments names the family
 * unit, fit.txt shows batch-lane.ts fit accounted for it, and the unit's
 * hand-written content_files stay <= 3 while members >= 5 (members are not
 * samples).
 *
 * Stage 4 (family-membership-resolver, REAL): runs the real
 * family-membership.ts check CLI on the committed live census
 * (live/content/manifest.yaml + live/secondary.txt) against the recorded
 * composer output (recordings/design-compose-batch/artifacts/compositions)
 * and asserts resolved families.service equals the recorded template
 * pages[] member set.
 *
 * Tier-check replay: recomputes checkChildTier on each recorded composer
 * dispatch against its committed child transcript, expected pin from
 * meta.json (the model/effort the child actually ran).
 *
 * Stand-ins (stages 2-3, 5-12): minimal committed-fixture presence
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

const repoRoot = path.resolve(import.meta.dir, '../../..');
const fixtureRoot = path.join(repoRoot, '.claude/hooks/tests/fixtures/composition-spine');
const liveDir = path.join(fixtureRoot, 'live');
const recRoot = path.join(fixtureRoot, 'recordings');
const plannerRec = path.join(recRoot, 'page-planner');
const composerRec = path.join(recRoot, 'design-compose-batch');
const resolverScript = path.join(repoRoot, '.claude/skills/_shared/scripts/family-membership.ts');

const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/;
const SERVICE_FAMILY = 'service';

interface ManifestUnit {
  unit_id: string;
  unit_type: string;
  path?: string;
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

// The committed fixture census the live runs consumed: writer units from
// live/content/manifest.yaml.
function liveCensus(): { unit_id: string; generated?: string }[] {
  const manifest = readYaml<{ units?: { unit_id: string; generated?: string }[] }>(
    path.join(liveDir, 'content', 'manifest.yaml'),
  );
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

test('recordings index lists the planner and composer recordings', () => {
  const index = readJson(path.join(recRoot, 'recordings.json'));
  const names = ((index.recordings as { recording: string }[]) ?? []).map((r) => r.recording).sort();
  expect(names).toEqual(['design-compose-batch', 'page-planner']);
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

  const censusIds = new Set(liveCensus().map((u) => u.unit_id));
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
// Stages 2-3, 5-12: labelled stand-ins (minimal committed-fixture presence)
// ---------------------------------------------------------------------------

const STAND_INS: { stage: number; owner: string; label: string; assert: () => void }[] = [
  {
    stage: 2,
    owner: 'writer+composer output (outside leaf; this leaf re-recorded the composer half)',
    label: 'stage 2 stand-in: recorded composer output present pending its owner leaf',
    assert: () => {
      expect(fs.existsSync(path.join(composerRec, 'artifacts', 'compositions', 'templates', SERVICE_FAMILY + '.json'))).toBe(true);
      expect(fs.existsSync(path.join(fixtureRoot, 'happy', 'compositions'))).toBe(true);
    },
  },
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
      expect(fs.existsSync(path.join(liveDir, 'content'))).toBe(true);
    },
  },
  {
    stage: 7,
    owner: 'agent-content-extraction (candidate-binding-check contract)',
    label: 'stage 7 stand-in: post-extraction function check fixture presence',
    assert: () => {
      expect(fs.existsSync(path.join(liveDir, 'content'))).toBe(true);
    },
  },
  {
    stage: 8,
    owner: 'hero-role-fields',
    label: 'stage 8 stand-in: hero checks fixture presence',
    assert: () => {
      expect(fs.existsSync(path.join(fixtureRoot, 'happy'))).toBe(true);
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

test('stage 4: resolver on the live census resolves the recorded pages[] set', () => {
  const compositions = path.join(composerRec, 'artifacts', 'compositions');
  expect(fs.existsSync(compositions), 'recorded composer compositions dir').toBe(true);

  const proc = Bun.spawnSync([
    'bun', resolverScript, 'check',
    '--compositions', compositions,
    '--writer-manifest', path.join(liveDir, 'content', 'manifest.yaml'),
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
