import { afterAll, describe, expect, mock, test } from 'bun:test';
import * as fs from 'fs';
import * as fsCjs from 'node:fs';
import * as path from 'path';
import { load as loadYaml } from 'js-yaml';
import { createTempProjectRoot } from './harness/temp-project-root';

// The mid-record overwrite reproduction mocks readFileSync before any
// module under test resolves so the compiled bindings capture the
// wrapper; armed=false makes every read a pass-through, and only a
// module that binds the mock (the evaluator) counts against seen.
const raceRead: { armed: boolean; target: string; validated: boolean; bytes: Buffer | null } = {
  armed: false, target: '', validated: false, bytes: null,
};
const fsReadReal = fsCjs.readFileSync;
const racingReadFileSync = (...args: Parameters<typeof fsReadReal>): ReturnType<typeof fsReadReal> => {
  const file = args[0];
  if (raceRead.armed && file === raceRead.target) {
    // The validation read asks for utf8; the revision hash reads raw
    // bytes. The sibling write lands on the raw read after validation.
    if (args[1] === 'utf8') {
      raceRead.validated = true;
    } else if (raceRead.validated && raceRead.bytes !== null) {
      return raceRead.bytes as ReturnType<typeof fsReadReal>;
    }
  }
  return fsReadReal(...args);
};
mock.module('node:fs', () => ({ ...fsCjs, readFileSync: racingReadFileSync }));
mock.module('fs', () => ({ ...fs, readFileSync: racingReadFileSync }));

const tempRoot = createTempProjectRoot('unit-outcomes-');
const TEMP_ROOT = tempRoot.root;

const {
  evaluateAttempt,
  outcomesPath,
  readOutcomes,
  requestIdFor,
  resolveOutputDir,
  unfinishedUnits,
  unitStatus,
} = require('../../skills/_shared/scripts/unit-outcomes') as typeof import('../../skills/_shared/scripts/unit-outcomes');
type UnitOutcome = import('../../skills/_shared/scripts/unit-outcomes').UnitOutcome;

afterAll(() => {
  tempRoot.cleanup();
});

// One scenario dir per test: manifest, handoff, artifacts and logs are plain
// files under $TMPDIR; every path field is absolute so no repo-root or hook
// state is needed.
function scenarioDir(name: string): string {
  return fs.mkdtempSync(path.join(TEMP_ROOT, name + '-'));
}

interface UnitSpec {
  unit_id: string;
  unit_type?: string;
  path?: string;
  spec_path?: string;
  context_paths?: string[];
  evidence_path?: string;
  review_only?: boolean;
  review_for?: string;
}

function writeFile(file: string, content: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, 'utf8');
}

function writeManifest(dir: string, units: UnitSpec[], extra = ''): string {
  const lines = [
    'blueprint: test-blueprint',
    'output_dir: ' + dir + '/out',
    'units:',
    ...units.flatMap((unit) => [
      '  - unit_id: ' + unit.unit_id,
      '    unit_type: ' + (unit.unit_type ?? 'page'),
      ...(unit.path === undefined ? [] : ['    path: ' + unit.path]),
      ...(unit.spec_path === undefined ? [] : ['    spec_path: ' + unit.spec_path]),
      ...(unit.context_paths === undefined ? [] : ['    context_paths: [' + unit.context_paths.join(', ') + ']']),
      ...(unit.evidence_path === undefined ? [] : ['    evidence_path: ' + unit.evidence_path]),
      ...(unit.review_only === true ? ['    review_only: true'] : []),
      ...(unit.review_for === undefined ? [] : ['    review_for: ' + unit.review_for]),
      '    status: pending',
    ]),
    extra,
  ].filter((line) => line !== '');
  const file = path.join(dir, 'manifest.yaml');
  writeFile(file, lines.join('\n') + '\n');
  return file;
}

interface HandoffSpec {
  id: string;
  batchId?: string;
  skill: string;
  manifestPath: string;
  assignmentsPath?: string;
  unitIds: string[];
  itemPaths?: Record<string, string>;
}

function writeHandoff(dir: string, spec: HandoffSpec): string {
  const file = path.join(dir, spec.id + '.json');
  writeFile(file, JSON.stringify({
    '$schema': 'handoff-v1',
    id: spec.id,
    mode: 'blueprint',
    skill: spec.skill,
    blueprint: 'test-blueprint',
    phase: 'testing',
    inputs: {
      manifest_path: spec.manifestPath,
      ...(spec.assignmentsPath === undefined ? {} : { batch_assignments_path: spec.assignmentsPath }),
    },
    outputs: { log_path: dir + '/' + spec.id + '.md' },
    work: {
      batchId: spec.batchId ?? 'b1',
      parallel_max: 4,
      items: spec.unitIds.map((unit_id) => ({
        unit_id,
        ...(spec.itemPaths?.[unit_id] === undefined ? {} : { path: spec.itemPaths[unit_id] }),
      })),
    },
  }, null, 2) + '\n');
  return file;
}

interface LogUnit {
  unit_id: string;
  result: 'done' | 'failed' | 'not_run';
  outputs?: string[];
  findings?: string[];
}

function writeLog(dir: string, skill: string, units: LogUnit[], name: string): string {
  const fm = [
    'skill: ' + skill,
    'result: ' + (units.some((u) => u.result !== 'done') ? 'PARTIAL' : 'DONE'),
    ...(units.some((u) => u.result !== 'done')
      ? ['coverage:', '  residue:', '    - unfinished units remain']
      : ['coverage: complete']),
    'units:',
    ...units.flatMap((u) => [
      '  - unit_id: ' + u.unit_id,
      '    result: ' + u.result,
      '    outputs: [' + (u.outputs ?? []).map((o) => JSON.stringify(o)).join(', ') + ']',
      '    findings: [' + (u.findings ?? []).map((f) => JSON.stringify(f)).join(', ') + ']',
    ]),
  ].join('\n');
  const file = path.join(dir, name);
  writeFile(file, '---\n' + fm + '\n---\n\n# log body\n');
  return file;
}

function byId(outcomes: UnitOutcome[], unitId: string): UnitOutcome {
  const found = outcomes.find((o) => o.unit_id === unitId);
  if (found === undefined) throw new Error('no outcome for ' + unitId);
  return found;
}

const sha = (s: string): string => require('node:crypto').createHash('sha256').update(s).digest('hex');

function writeSiteReview(file: string, result: 'pass' | 'fail'): void {
  writeFile(file, JSON.stringify({
    _schema_version: '1.0.0',
    site_id: 'site-a',
    build_record_hash: sha('build'),
    dist_tree_hash: sha('dist'),
    capture_manifest_hash: sha('capture'),
    review_session_id: 'sess-1',
    p1: [{ url_path: '/', width: 360, state: 'default', result, evidence: result === 'fail' ? [{ capture_path: 'c.png', selector: null, note: 'drift' }] : [] }],
    result,
    findings: [],
  }, null, 2) + '\n');
}

// all-kind-design-review (plan D8): the network-variety findings artifact
// binds every judged site's live capture manifest hash; a peer manifest
// change voids the recorded variety unit instead of any per-site review.
function writeVarietyFindings(file: string, hashes: Record<string, string>): void {
  writeFile(file, JSON.stringify({
    _schema_version: '1.1.0',
    review_session_id: 'sess-1',
    sites: Object.keys(hashes),
    capture_manifest_hashes: hashes,
    pairs: [],
    homepage_photos: {
      sites: Object.keys(hashes).map((site: string) => ({ site, photos: [] })),
      call: 'not_converged',
      reason: 'fixture: no two home pages show the same photo subject',
      groups: [],
    },
  }, null, 2) + '\n');
}

// unit-complete-by-own-content criteria 1-3 (#800): a write-satellite-batch
// page unit's own evidence file decides its outcome — a placeholder overwrite
// recorded complete today because the evaluator never hashed or parsed
// evidence_path. The unit flips to pending on an overwrite before or after
// the batch's record; untouched units of both batches stay complete.
interface SatellitePage { unit_id: string; path: string; spec_path: string; evidence_path: string; }

// Manifest convention: path/spec_path in the worker log are output_dir-
// relative; evidence_path/spec_path resolve repo-relative or absolute. The
// manifest `path` here is declared output_dir-relative like the recorded
// satellite manifests.
function writeSatellitePage(dir: string, unitId: string, body: string): SatellitePage {
  const weaver = require('../../skills/write-satellite-content/scripts/content-weaver-contract') as typeof import('../../skills/write-satellite-content/scripts/content-weaver-contract');
  const siteId = unitId.split('/')[0];
  const slug = unitId.split('/').slice(1).join('/');
  const root = path.join(dir, 'out', siteId, '04-content');
  const pagePath = path.join(root, 'pages', slug + '.md');
  writeFile(pagePath, weaver.serializeMarkdownDocument({
    slug,
    kind: 'article',
    _schema_version: '2.0.0',
    title: slug,
    meta_description: 'Description for ' + slug,
    schema_payload_path: '02-schema/schema.json',
    url_path: '/' + slug,
    _weaver_seed: 'seed',
    _weaver_skill_version: '0.1.0',
    _weave_run_id: 'run-1',
  }, body));
  const specPath = path.join(root, 'briefs', slug + '.json');
  writeFile(specPath, '{"s":1}');
  const evidencePath = path.join(root, 'evidence', slug + '.json');
  writeSatelliteEvidence(evidencePath, slug, weaver.sha256(weaver.parseMarkdownDocument(fs.readFileSync(pagePath, 'utf8')).body));
  return { unit_id: unitId, path: siteId + '/04-content/pages/' + slug + '.md', spec_path: specPath, evidence_path: evidencePath };
}

function writeSatelliteEvidence(evidencePath: string, slug: string, bodyHash: string): void {
  writeFile(evidencePath, JSON.stringify({
    _schema_version: '1.0.0',
    slug,
    meta_description: 'Description for ' + slug,
    anchor_judgments_body_sha256: bodyHash,
    anchor_judgments: [],
    claim_bindings: [],
    applied_ideas: [],
    session_id: 'session-1',
    tool_use_id: 'toolu-1',
    generation: { source: 'session', session_id: 'session-1', tool_use_id: 'toolu-1', body_sha256: bodyHash },
  }, null, 2) + '\n');
}

// A schema-valid placeholder: the worker's overwrite writes both hash fields
// bound to a body that is not the page's own (#800).
function placeholderEvidence(evidencePath: string, slug: string): void {
  writeSatelliteEvidence(evidencePath, slug, sha('placeholder-body-' + slug));
}

const { main: batchLaneMain } = require('../../skills/_shared/scripts/batch-lane') as typeof import('../../skills/_shared/scripts/batch-lane');

describe('unit-complete-by-own-content: page evidence decides the outcome', () => {
  test('overwritten evidence before and after recording flips to pending; untouched units stay complete', () => {
    const dir = scenarioDir('satellite-evidence');
    const page01 = writeSatellitePage(dir, 'site-a/page-01', 'Body one paragraph.\n');
    const page02 = writeSatellitePage(dir, 'site-a/page-02', 'Body two paragraph.\n');
    const page03 = writeSatellitePage(dir, 'site-b/page-03', 'Body three paragraph.\n');
    const page04 = writeSatellitePage(dir, 'site-b/page-04', 'Body four paragraph.\n');
    const choiceArtifact = path.join(dir, 'out', 'site-a', '04-content', 'update-choices', 'cycle-1', 'idea-1.json');
    writeFile(choiceArtifact, '{"c":1}');
    // A dilutor_choice unit's evidence_path is never read by the evaluator:
    // the file below can rot and the unit still records and stays complete.
    const choiceEvidence = path.join(dir, 'out', 'site-a', '04-content', 'evidence', 'choice-1.json');
    writeFile(choiceEvidence, '{"seed":1}');
    const batchA = [
      { ...page01, unit_type: 'article' },
      { ...page02, unit_type: 'article' },
      { unit_id: 'site-a/choice-1', unit_type: 'dilutor_choice', path: 'site-a/04-content/update-choices/cycle-1/idea-1.json', evidence_path: choiceEvidence },
    ] satisfies UnitSpec[];
    const batchB = [
      { ...page03, unit_type: 'article' },
      { ...page04, unit_type: 'article' },
    ] satisfies UnitSpec[];
    const manifestPath = writeManifest(dir, [...batchA, ...batchB]);
    const recordBatch = (batchId: string, units: (UnitSpec & { path: string })[]): UnitOutcome[] => {
      const skill = 'write-satellite-batch';
      const handoff = writeHandoff(dir, {
        id: 'sat-r1-' + batchId, batchId, skill, manifestPath,
        unitIds: units.map((unit) => unit.unit_id),
      });
      const log = writeLog(dir, skill, units.map((unit): LogUnit => ({
        unit_id: unit.unit_id, result: 'done', outputs: [unit.path],
      })), 'sat-' + batchId + '.md');
      return evaluateAttempt(handoff, log);
    };
    const syncStatuses = (): Record<string, 'pending' | 'complete'> => {
      expect(batchLaneMain(['sync', manifestPath])).toBe(0);
      const manifest = loadYaml(fs.readFileSync(manifestPath, 'utf8')) as {
        units: { unit_id: string; status: 'pending' | 'complete' }[];
      };
      return Object.fromEntries(manifest.units.map(({ unit_id, status }) => [unit_id, status]));
    };

    const otherOutcomes = recordBatch('b2', batchB);
    expect(byId(otherOutcomes, page03.unit_id).disposition).toBe('complete');
    expect(byId(otherOutcomes, page04.unit_id).disposition).toBe('complete');

    // Criterion 1: the placeholder overwrite lands before batch A records.
    placeholderEvidence(page01.evidence_path, 'page-01');
    const outcomes = recordBatch('b1', batchA);
    expect(byId(outcomes, page01.unit_id).disposition).toBe('unresolved');
    expect(byId(outcomes, page02.unit_id).disposition).toBe('complete');
    expect(byId(outcomes, 'site-a/choice-1').disposition).toBe('complete');
    expect(syncStatuses()).toEqual({
      [page01.unit_id]: 'pending',
      [page02.unit_id]: 'complete',
      [page03.unit_id]: 'complete',
      [page04.unit_id]: 'complete',
      'site-a/choice-1': 'complete',
    });

    // Criteria 2 and 3: a post-record overwrite in batch B only voids that page.
    placeholderEvidence(page03.evidence_path, 'page-03');
    placeholderEvidence(choiceEvidence, 'choice-1');
    expect(syncStatuses()).toEqual({
      [page01.unit_id]: 'pending',
      [page02.unit_id]: 'complete',
      [page03.unit_id]: 'pending',
      [page04.unit_id]: 'complete',
      'site-a/choice-1': 'complete',
    });
  });

  // The sibling-worker overwrite can land between the evaluator's validation
  // read and its revision hash (#800's record race). The revision must pin
  // the bytes that were validated, so the overwrite records the failure
  // instead of recording itself as the new good revision.
  test('an overwrite between validation and revision is never recorded as the good bytes', () => {
    const dir = scenarioDir('satellite-race');
    const page = writeSatellitePage(dir, 'site-r/page-01', 'Raced body.\n');
    const goodBytes = fs.readFileSync(page.evidence_path);
    const units: UnitSpec[] = [
      { unit_id: page.unit_id, unit_type: 'article', path: page.path, spec_path: page.spec_path, evidence_path: page.evidence_path },
    ];
    const manifestPath = writeManifest(dir, units);
    const handoff = writeHandoff(dir, {
      id: 'sat-r-race', skill: 'write-satellite-batch', manifestPath,
      unitIds: [page.unit_id],
    });
    const log = writeLog(dir, 'write-satellite-batch', [
      { unit_id: page.unit_id, result: 'done', outputs: [page.path] },
    ], 'sat-race.md');

    raceRead.armed = true;
    raceRead.target = page.evidence_path;
    raceRead.validated = false;
    raceRead.bytes = Buffer.from(JSON.stringify({
      _schema_version: '1.0.0',
      slug: 'page-01',
      meta_description: 'Description for page-01',
      anchor_judgments_body_sha256: sha('placeholder-body-page-01'),
      anchor_judgments: [],
      claim_bindings: [],
      applied_ideas: [],
      session_id: 'session-1',
      tool_use_id: 'toolu-1',
      generation: { source: 'session', session_id: 'session-1', tool_use_id: 'toolu-1', body_sha256: sha('placeholder-body-page-01') },
    }, null, 2) + '\n');
    let outcomes: UnitOutcome[] = [];
    try {
      outcomes = evaluateAttempt(handoff, log);
    } finally {
      raceRead.armed = false;
    }
    expect(byId(outcomes, page.unit_id).disposition).toBe('complete');

    // The store pinned the validated bytes, so overwriting the file on disk
    // flips the unit back to pending on the next sync.
    placeholderEvidence(page.evidence_path, 'page-01');
    expect(batchLaneMain(['sync', manifestPath])).toBe(0);
    const manifest = loadYaml(fs.readFileSync(manifestPath, 'utf8')) as {
      units: { unit_id: string; status: 'pending' | 'complete' }[];
    };
    expect(manifest.units.find((unit) => unit.unit_id === page.unit_id)?.status).toBe('pending');
    const outcomesFile = JSON.parse(fs.readFileSync(path.join(path.dirname(manifestPath), 'unit-outcomes.json'), 'utf8')) as {
      requests: Record<string, { units: Record<string, { artifact_revision: Record<string, string> }> }>;
    };
    const revision = Object.values(outcomesFile.requests).flatMap((request) => Object.values(request.units));
    expect(revision[0].artifact_revision[page.evidence_path]).toBe(sha(goodBytes.toString('utf8')));
  });
});

test.each(['dev-extract-batch', 'write-satellite-batch', 'test-rendered-satellite-batch'])('%s combines explicit mixed review results and retries only unfinished units', (skill: string) => {
  const dir: string = scenarioDir('mixed-review');
  const output: string = path.join(dir, 'out', 'site-a', '08-review', 'site-review.json');
  writeSiteReview(output, 'pass');
  const units: UnitSpec[] = ['site-a', 'site-b', 'site-c'].map((unit_id: string): UnitSpec => ({
    unit_id, path: unit_id + '/08-review/site-review.json', review_only: true,
  }));
  const manifestPath: string = writeManifest(dir, units);
  const handoff: string = writeHandoff(dir, {
    id: 'mixed-r1-b1', skill, manifestPath, unitIds: units.map((unit: UnitSpec): string => unit.unit_id),
    itemPaths: { 'site-a': output },
  });
  const log: string = writeLog(dir, skill, [
    { unit_id: 'site-a', result: 'done', outputs: [output], findings: ['review finding'] },
    { unit_id: 'site-b', result: 'failed', findings: ['execution failed'] },
    { unit_id: 'site-c', result: 'not_run' },
  ], 'mixed.md');
  const outcomes: UnitOutcome[] = evaluateAttempt(handoff, log);
  expect(outcomes.map((outcome: UnitOutcome): string => outcome.disposition)).toEqual(['complete', 'failed', 'unresolved']);
  expect(outcomes[0].evidence.findings).toEqual(['review finding']);
  const manifest: { blueprint: string; output_dir: string; units: UnitSpec[] } = require('js-yaml').load(fs.readFileSync(manifestPath, 'utf8'));
  const { createBatchItems } = require('../../skills/_shared/scripts/batch-size-fit') as typeof import('../../skills/_shared/scripts/batch-size-fit');
  expect(createBatchItems({ unit_ids: units.map((unit: UnitSpec): string => unit.unit_id) }, dir, manifest, dir + '/out')
    .map((unit): string => unit.unit_id as string)).toEqual(['site-b', 'site-c']);
  expect(units.map((unit: UnitSpec): string => unitStatus(dir, unit))).toEqual(['complete', 'pending', 'pending']);
});

describe('criterion 1+2: per-unit dispositions and findings evidence', () => {
  test('done+outputs complete, failed, not_run unresolved, done+missing output unresolved', () => {
    const dir = scenarioDir('d1');
    const spec1 = path.join(dir, 'specs', 'u1.json');
    const spec2 = path.join(dir, 'specs', 'u2.json');
    const spec3 = path.join(dir, 'specs', 'u3.json');
    const spec4 = path.join(dir, 'specs', 'u4.json');
    for (const spec of [spec1, spec2, spec3, spec4]) writeFile(spec, '{"s":1}');
    const out1 = path.join(dir, 'out', 'u1.md');
    writeFile(out1, 'u1 body');
    const manifest = writeManifest(dir, [
      { unit_id: 'u1', path: 'u1.md', spec_path: spec1 },
      { unit_id: 'u2', path: 'u2.md', spec_path: spec2 },
      { unit_id: 'u3', path: 'u3.md', spec_path: spec3 },
      { unit_id: 'u4', path: 'u4.md', spec_path: spec4 },
    ]);
    const missingOut = path.join(dir, 'out', 'u4.md');
    const handoff = writeHandoff(dir, {
      id: 'w-r1-b1', skill: 'test-batch-worker', manifestPath: manifest,
      unitIds: ['u1', 'u2', 'u3', 'u4'],
      itemPaths: { u1: out1, u2: path.join(dir, 'out', 'u2.md'), u3: path.join(dir, 'out', 'u3.md'), u4: missingOut },
    });
    const log = writeLog(dir, 'test-batch-worker', [
      { unit_id: 'u1', result: 'done', outputs: [out1], findings: ['fixed a typo'] },
      { unit_id: 'u2', result: 'failed', findings: ['spec unreadable'] },
      { unit_id: 'u3', result: 'not_run' },
      { unit_id: 'u4', result: 'done', outputs: [missingOut] },
    ], 'run1.md');

    const outcomes = evaluateAttempt(handoff, log);
    expect(byId(outcomes, 'u1').disposition).toBe('complete');
    expect(byId(outcomes, 'u1').kind).toBe('ordinary');
    expect(byId(outcomes, 'u1').evidence.findings).toEqual(['fixed a typo']);
    expect(byId(outcomes, 'u1').evidence.log_path).toBe(log);
    expect(byId(outcomes, 'u1').artifact_revision[out1]).toMatch(/^[0-9a-f]{64}$/);
    expect(byId(outcomes, 'u2').disposition).toBe('failed');
    expect(byId(outcomes, 'u3').disposition).toBe('unresolved');
    expect(byId(outcomes, 'u4').disposition).toBe('unresolved');
  });

  test('done with an empty output file is unresolved', () => {
    const dir = scenarioDir('d1e');
    const out = path.join(dir, 'out', 'u1.md');
    writeFile(out, '');
    const manifest = writeManifest(dir, [{ unit_id: 'u1', path: 'u1.md' }]);
    const handoff = writeHandoff(dir, {
      id: 'w-r1-b1', skill: 'test-batch-worker', manifestPath: manifest,
      unitIds: ['u1'], itemPaths: { u1: out },
    });
    const log = writeLog(dir, 'test-batch-worker', [
      { unit_id: 'u1', result: 'done', outputs: [out] },
    ], 'run.md');
    expect(byId(evaluateAttempt(handoff, log), 'u1').disposition).toBe('unresolved');
  });
});

describe('criterion 8: missing or refused log marks every dispatched unit unresolved', () => {
  test('null log path records all units unresolved with the attempt kept', () => {
    const dir = scenarioDir('d8');
    const manifest = writeManifest(dir, [{ unit_id: 'u1' }, { unit_id: 'u2' }]);
    const handoff = writeHandoff(dir, {
      id: 'w-r1-b1', skill: 'test-batch-worker', manifestPath: manifest, unitIds: ['u1', 'u2'],
    });
    const outcomes = evaluateAttempt(handoff, null);
    expect(outcomes.map((o) => o.disposition)).toEqual(['unresolved', 'unresolved']);
    const store = readOutcomes(dir);
    const rid = requestIdFor({ blueprint: 'test-blueprint', output_dir: dir + '/out', units: [{ unit_id: 'u1' }, { unit_id: 'u2' }] });
    // The request id is computed off the manifest the evaluator parsed; assert
    // via the store instead of duplicating field choices.
    const request = Object.values(store.requests)[0];
    expect(Object.keys(store.requests)).toHaveLength(1);
    expect(request.units.u1.attempts).toHaveLength(1);
    expect(request.units.u1.attempts[0].attempt_id).toBe('w-r1-b1');
    void rid;
  });

  test('a log parseLogFacts refuses records all units unresolved', () => {
    const dir = scenarioDir('d8r');
    const manifest = writeManifest(dir, [{ unit_id: 'u1' }, { unit_id: 'u2' }]);
    const handoff = writeHandoff(dir, {
      id: 'w-r1-b2', skill: 'test-batch-worker', manifestPath: manifest, unitIds: ['u1', 'u2'],
    });
    const badLog = path.join(dir, 'bad.md');
    writeFile(badLog, 'no frontmatter, not JSON either\n');
    const outcomes = evaluateAttempt(handoff, badLog);
    expect(outcomes.every((o) => o.disposition === 'unresolved')).toBe(true);
    expect(byId(outcomes, 'u1').evidence.findings[0]).toContain('units');
  });

  test('a log listing only part of the dispatch is refused to all unresolved', () => {
    const dir = scenarioDir('d8p');
    const manifest = writeManifest(dir, [{ unit_id: 'u1' }, { unit_id: 'u2' }]);
    const handoff = writeHandoff(dir, {
      id: 'w-r1-b3', skill: 'test-batch-worker', manifestPath: manifest, unitIds: ['u1', 'u2'],
    });
    const log = writeLog(dir, 'test-batch-worker', [{ unit_id: 'u1', result: 'done' }], 'partial.md');
    const outcomes = evaluateAttempt(handoff, log);
    expect(outcomes.every((o) => o.disposition === 'unresolved')).toBe(true);
  });
});

describe('criterion 8 head: two attempts combine and re-evaluation is idempotent', () => {
  test('done in either attempt is complete; attempts[] preserved; no duplicate attempt', () => {
    const dir = scenarioDir('d8h');
    const out1 = path.join(dir, 'out', 'u1.md');
    const out2 = path.join(dir, 'out', 'u2.md');
    writeFile(out1, 'one');
    writeFile(out2, 'two');
    const manifest = writeManifest(dir, [{ unit_id: 'u1' }, { unit_id: 'u2' }]);
    const h1 = writeHandoff(dir, {
      id: 'w-r1-b1', skill: 'test-batch-worker', manifestPath: manifest, unitIds: ['u1', 'u2'],
      itemPaths: { u1: out1, u2: out2 },
    });
    const log1 = writeLog(dir, 'test-batch-worker', [
      { unit_id: 'u1', result: 'done', outputs: [out1] },
      { unit_id: 'u2', result: 'not_run' },
    ], 'r1.md');
    evaluateAttempt(h1, log1);

    const h2 = writeHandoff(dir, {
      id: 'w-r2-b1', skill: 'test-batch-worker', manifestPath: manifest, unitIds: ['u2'],
      itemPaths: { u2: out2 },
    });
    const log2 = writeLog(dir, 'test-batch-worker', [
      { unit_id: 'u2', result: 'done', outputs: [out2] },
    ], 'r2.md');
    const second = evaluateAttempt(h2, log2);
    expect(byId(second, 'u2').disposition).toBe('complete');

    const store = readOutcomes(dir);
    const request = Object.values(store.requests)[0];
    expect(request.units.u1.disposition).toBe('complete');
    expect(request.units.u1.attempts.map((a: { attempt_id: string }) => a.attempt_id)).toEqual(['w-r1-b1']);
    expect(request.units.u2.disposition).toBe('complete');
    expect(request.units.u2.attempts.map((a: { attempt_id: string }) => a.attempt_id)).toEqual(['w-r1-b1', 'w-r2-b1']);

    // Re-reading the same log records no second attempt.
    evaluateAttempt(h2, log2);
    const again = readOutcomes(dir);
    expect(Object.values(again.requests)[0].units.u2.attempts).toHaveLength(2);
  });

  test('a retry on the same handoff id lands as a new attempt after a killed run', () => {
    const dir = scenarioDir('d8k');
    const out1 = path.join(dir, 'out', 'u1.md');
    writeFile(out1, 'one');
    const manifest = writeManifest(dir, [{ unit_id: 'u1' }]);
    const handoff = writeHandoff(dir, {
      id: 'w-r1-b1', skill: 'test-batch-worker', manifestPath: manifest, unitIds: ['u1'],
      itemPaths: { u1: out1 },
    });
    // Killed first run: no log on disk.
    evaluateAttempt(handoff, null);
    expect(readOutcomes(dir).requests[Object.keys(readOutcomes(dir).requests)[0]].units.u1.disposition).toBe('unresolved');
    // The relaunched batch writes its log under the same handoff id.
    const retryLog = writeLog(dir, 'test-batch-worker', [
      { unit_id: 'u1', result: 'done', outputs: [out1] },
    ], 'w-r1-b1.md');
    const second = evaluateAttempt(handoff, retryLog);
    expect(byId(second, 'u1').disposition).toBe('complete');
    const request = Object.values(readOutcomes(dir).requests)[0];
    expect(request.units.u1.disposition).toBe('complete');
    expect(request.units.u1.attempts).toHaveLength(2);
    // A second pass over the same log stays idempotent.
    evaluateAttempt(handoff, retryLog);
    expect(Object.values(readOutcomes(dir).requests)[0].units.u1.attempts).toHaveLength(2);
  });
});

describe('criterion 1 tail: unfinishedUnits returns exactly the non-complete set', () => {
  test('no record, failed, unresolved, pending and voided complete are unfinished', () => {
    const dir = scenarioDir('d4');
    const out1 = path.join(dir, 'out', 'u1.md');
    writeFile(out1, 'kept');
    const manifest = writeManifest(dir, [
      { unit_id: 'u1' }, { unit_id: 'u2' }, { unit_id: 'u3' }, { unit_id: 'u4' }, { unit_id: 'u5' },
    ]);
    const handoff = writeHandoff(dir, {
      id: 'w-r1-b1', skill: 'test-batch-worker', manifestPath: manifest,
      unitIds: ['u1', 'u2', 'u3'],
      itemPaths: { u1: out1, u2: path.join(dir, 'out', 'u2.md'), u3: path.join(dir, 'out', 'u3.md') },
    });
    const log = writeLog(dir, 'test-batch-worker', [
      { unit_id: 'u1', result: 'done', outputs: [out1] },
      { unit_id: 'u2', result: 'failed' },
      { unit_id: 'u3', result: 'not_run' },
    ], 'run.md');
    evaluateAttempt(handoff, log);

    // Seed a pending record for u4 and void u1's complete with an outside edit.
    const storeFile = outcomesPath(dir);
    const store = JSON.parse(fs.readFileSync(storeFile, 'utf8'));
    const rid = Object.keys(store.requests)[0];
    store.requests[rid].units.u4 = {
      unit_id: 'u4', kind: 'ordinary', disposition: 'pending', request_id: rid,
      attempt_id: 'seeded', artifact_revision: {}, input_revision: '',
      evidence: { log_path: null, result: null, outputs: [], findings: [] },
      recorded_at: new Date().toISOString(), attempts: [],
    };
    fs.writeFileSync(storeFile, JSON.stringify(store, null, 2) + '\n');
    writeFile(out1, 'tampered bytes');

    const parsed = require('js-yaml').load(fs.readFileSync(manifest, 'utf8'));
    const unfinished = unfinishedUnits(dir, parsed);
    expect([...unfinished].sort()).toEqual(['u1', 'u2', 'u3', 'u4', 'u5']);
  });
});

describe('criterion 4: voiding and the same-request kept case', () => {
  test('external artifact edit voids; worker correction under a new attempt keeps complete', () => {
    const dir = scenarioDir('d5');
    const spec = path.join(dir, 'specs', 'u1.json');
    writeFile(spec, '{"s":1}');
    const out = path.join(dir, 'out', 'u1.md');
    writeFile(out, 'v1');
    const manifest = writeManifest(dir, [{ unit_id: 'u1', path: 'u1.md', spec_path: spec }]);
    const h1 = writeHandoff(dir, {
      id: 'w-r1-b1', skill: 'test-batch-worker', manifestPath: manifest,
      unitIds: ['u1'], itemPaths: { u1: out },
    });
    const log1 = writeLog(dir, 'test-batch-worker', [
      { unit_id: 'u1', result: 'done', outputs: [out] },
    ], 'r1.md');
    evaluateAttempt(h1, log1);
    const parsed = require('js-yaml').load(fs.readFileSync(manifest, 'utf8'));
    expect(unfinishedUnits(dir, parsed).size).toBe(0);
    expect(unitStatus(dir, { unit_id: 'u1' })).toBe('complete');

    // Voided: another actor rewrites the artifact between attempts.
    writeFile(out, 'v2 external');
    expect(unitStatus(dir, { unit_id: 'u1' })).toBe('pending');
    expect(unfinishedUnits(dir, parsed).has('u1')).toBe(true);
    const store = readOutcomes(dir);
    expect(Object.values(store.requests)[0].units.u1.current).toBe(false);

    // Kept: the worker's own correction lands under a new attempt and the new
    // artifact revision binds to the corrected bytes.
    const h2 = writeHandoff(dir, {
      id: 'w-r2-b1', skill: 'test-batch-worker', manifestPath: manifest,
      unitIds: ['u1'], itemPaths: { u1: out },
    });
    const log2 = writeLog(dir, 'test-batch-worker', [
      { unit_id: 'u1', result: 'done', outputs: [out], findings: ['corrected the body'] },
    ], 'r2.md');
    evaluateAttempt(h2, log2);
    expect(unitStatus(dir, { unit_id: 'u1' })).toBe('complete');
    expect(unfinishedUnits(dir, parsed).size).toBe(0);
    const after = readOutcomes(dir);
    const record = Object.values(after.requests)[0].units.u1;
    expect(record.current).toBe(true);
    expect(record.attempts).toHaveLength(2);
    expect(record.artifact_revision[out]).toBe(sha('v2 external'));
  });

  test('editing an input file voids the complete record', () => {
    const dir = scenarioDir('d5i');
    const spec = path.join(dir, 'specs', 'u1.json');
    writeFile(spec, '{"s":1}');
    const out = path.join(dir, 'out', 'u1.md');
    writeFile(out, 'body');
    const manifest = writeManifest(dir, [{ unit_id: 'u1', path: 'u1.md', spec_path: spec }]);
    const handoff = writeHandoff(dir, {
      id: 'w-r1-b1', skill: 'test-batch-worker', manifestPath: manifest,
      unitIds: ['u1'], itemPaths: { u1: out },
    });
    const log = writeLog(dir, 'test-batch-worker', [
      { unit_id: 'u1', result: 'done', outputs: [out] },
    ], 'run.md');
    evaluateAttempt(handoff, log);
    const parsed = require('js-yaml').load(fs.readFileSync(manifest, 'utf8'));
    expect(unitStatus(dir, { unit_id: 'u1' })).toBe('complete');

    writeFile(spec, '{"s":2}');
    expect(unitStatus(dir, { unit_id: 'u1' })).toBe('pending');
    expect(unfinishedUnits(dir, parsed).has('u1')).toBe(true);
  });
});

describe('criterion 7: request_id fingerprints blueprint+output_dir+units', () => {
  test('identical manifest yields the same id; changed units yield a new id and stale outcomes', () => {
    const dir = scenarioDir('d7');
    const out = path.join(dir, 'out', 'u1.md');
    writeFile(out, 'body');
    const manifest = writeManifest(dir, [{ unit_id: 'u1', path: 'u1.md' }]);
    const handoff = writeHandoff(dir, {
      id: 'w-r1-b1', skill: 'test-batch-worker', manifestPath: manifest,
      unitIds: ['u1'], itemPaths: { u1: out },
    });
    const log = writeLog(dir, 'test-batch-worker', [
      { unit_id: 'u1', result: 'done', outputs: [out] },
    ], 'run.md');
    const first = evaluateAttempt(handoff, log);
    const rid = byId(first, 'u1').request_id;
    expect(rid).toMatch(/^sha256:[0-9a-f]{64}$/);

    // Identical re-prep: same fingerprint, outcome still matches.
    const parsed = require('js-yaml').load(fs.readFileSync(manifest, 'utf8'));
    expect(requestIdFor(parsed)).toBe(rid);
    expect(unfinishedUnits(dir, parsed).size).toBe(0);

    // Changed units: new request id, old complete record stops counting.
    const manifest2 = writeManifest(dir, [{ unit_id: 'u1', path: 'u1.md' }, { unit_id: 'u9', path: 'u9.md' }]);
    const reparsed = require('js-yaml').load(fs.readFileSync(manifest2, 'utf8'));
    const rid2 = requestIdFor(reparsed);
    expect(rid2).not.toBe(rid);
    const unfinished = unfinishedUnits(dir, reparsed);
    expect([...unfinished].sort()).toEqual(['u1', 'u9']);
    // The old record is preserved, not deleted; it stops counting because
    // its request_id no longer matches the manifest on disk.
    const store = readOutcomes(dir);
    expect(Object.keys(store.requests)).toEqual([rid]);
    expect(store.requests[rid].units.u1.current).toBe(false);
    expect(unitStatus(dir, { unit_id: 'u1' })).toBe('pending');
  });
});

describe('criterion 7 wording: family review evidence for review_only units', () => {
  test('review_for unit records family, representative and sampled_scope from assignments', () => {
    const dir = scenarioDir('d8f');
    const spec = path.join(dir, 'specs', 'rep.json');
    writeFile(spec, '{"s":1}');
    const repPath = path.join(dir, 'out', 'services-plumbing.json');
    writeFile(repPath, '{}');
    const manifest = writeManifest(dir, [
      { unit_id: 'services-plumbing', path: 'services-plumbing.json', spec_path: spec, review_only: true, review_for: 'services' },
    ]);
    const assignments = path.join(dir, '_content-batch-assignments.yaml');
    writeFile(assignments, 'script_families:\n  services: [services-plumbing, services-electrical]\nbatches: []\n');
    const handoff = writeHandoff(dir, {
      id: 'x-r1-b1', skill: 'dev-extract-batch', manifestPath: manifest, assignmentsPath: assignments,
      unitIds: ['services-plumbing'], itemPaths: { 'services-plumbing': repPath },
    });
    const log = writeLog(dir, 'dev-extract-batch', [
      { unit_id: 'services-plumbing', result: 'done', outputs: [repPath], findings: ['one field corrected'] },
    ], 'run.md');
    const outcome = byId(evaluateAttempt(handoff, log), 'services-plumbing');
    expect(outcome.kind).toBe('extraction-review');
    expect(outcome.disposition).toBe('complete');
    expect(outcome.evidence.family).toBe('services');
    expect(outcome.evidence.representative).toBe('services-plumbing');
    expect(outcome.evidence.sampled_scope).toEqual(['services-plumbing', 'services-electrical']);
  });

  test('without an assignments file sampled_scope falls back to the unit path', () => {
    const dir = scenarioDir('d8n');
    const repPath = path.join(dir, 'out', 'rep.json');
    writeFile(repPath, '{}');
    const manifest = writeManifest(dir, [
      { unit_id: 'rep', path: 'rep.json', review_only: true, review_for: 'families' },
    ]);
    const handoff = writeHandoff(dir, {
      id: 'x-r1-b2', skill: 'dev-extract-batch', manifestPath: manifest,
      unitIds: ['rep'], itemPaths: { rep: repPath },
    });
    const log = writeLog(dir, 'dev-extract-batch', [
      { unit_id: 'rep', result: 'done', outputs: [repPath] },
    ], 'run.md');
    const outcome = byId(evaluateAttempt(handoff, log), 'rep');
    expect(outcome.evidence.family).toBe('families');
    expect(outcome.evidence.sampled_scope).toEqual([repPath]);
  });
});

describe('kind adapters: rendered-review requires a schema-valid performed review', () => {
  test('pass and negative judgments complete with their findings', () => {
    const dir = scenarioDir('rr');
    const reviewFile = path.join(dir, 'out', 'site-a', '08-review', 'site-review.json');
    writeSiteReview(reviewFile, 'pass');
    const manifest = writeManifest(dir, [{ unit_id: 'site-a', path: 'site-a/08-review/site-review.json' }]);
    const handoff = writeHandoff(dir, {
      id: 't-r1-b1', skill: 'test-rendered-satellite-batch', manifestPath: manifest,
      unitIds: ['site-a'], itemPaths: { 'site-a': reviewFile },
    });
    const log = writeLog(dir, 'test-rendered-satellite-batch', [
      { unit_id: 'site-a', result: 'done', outputs: [reviewFile] },
    ], 'run.md');
    const outcome = byId(evaluateAttempt(handoff, log), 'site-a');
    expect(outcome.kind).toBe('rendered-review');
    expect(outcome.disposition).toBe('complete');

    writeSiteReview(reviewFile, 'fail');
    const handoff2 = writeHandoff(dir, {
      id: 't-r2-b1', skill: 'test-rendered-satellite-batch', manifestPath: manifest,
      unitIds: ['site-a'], itemPaths: { 'site-a': reviewFile },
    });
    const log2 = writeLog(dir, 'test-rendered-satellite-batch', [
      { unit_id: 'site-a', result: 'done', outputs: [reviewFile], findings: ['peer similarity failed'] },
    ], 'run2.md');
    const negative = byId(evaluateAttempt(handoff2, log2), 'site-a');
    expect(negative.disposition).toBe('complete');
    expect(negative.evidence.findings).toEqual(['peer similarity failed']);
    expect(unitStatus(dir, { unit_id: 'site-a' })).toBe('complete');
  });
});

// all-kind-design-review (plan D8): the peer-freshness contract moved from
// per-site compared_with rows to the network-variety artifact — its
// capture_manifest_hashes bind every judged site's live manifest, so a peer
// manifest change voids the recorded variety unit (F6 retarget).
describe('criterion 6: evaluator freshness checks live peer captures through the variety findings', () => {
  test.each(['changed', 'missing'])('a %s peer capture voids the variety unit and prevents stale certification', (change: string) => {
    const dir: string = scenarioDir('peer-' + change);
    const findingsFile: string = path.join(dir, 'out', 'net-1', '08-review', 'variety-findings.json');
    const ownFile: string = path.join(dir, 'out', 'net-1', 'site-a', '08-review', 'capture', 'manifest.json');
    const peerFile: string = path.join(dir, 'out', 'net-1', 'site-b', '08-review', 'capture', 'manifest.json');
    writeFile(ownFile, 'own');
    writeFile(peerFile, 'peer');
    writeVarietyFindings(findingsFile, {
      'site-a': sha(fs.readFileSync(ownFile, 'utf8')),
      'site-b': sha(fs.readFileSync(peerFile, 'utf8')),
    });
    const units: UnitSpec[] = [{ unit_id: 'network-variety', unit_type: 'network-variety', path: 'net-1/08-review/variety-findings.json' }];
    const manifest: string = writeManifest(dir, units);
    const handoff: string = writeHandoff(dir, {
      id: 'peer-r1-b1', skill: 'test-rendered-satellite-batch', manifestPath: manifest,
      unitIds: ['network-variety'], itemPaths: { 'network-variety': findingsFile },
    });
    const log: string = writeLog(dir, 'test-rendered-satellite-batch', [
      { unit_id: 'network-variety', result: 'done', outputs: [findingsFile] },
    ], 'peer.md');
    expect(evaluateAttempt(handoff, log)[0].disposition).toBe('complete');
    expect(unitStatus(dir, { unit_id: 'network-variety' })).toBe('complete');
    if (change === 'changed') fs.appendFileSync(peerFile, ' ');
    else fs.unlinkSync(peerFile);
    expect(unitStatus(dir, { unit_id: 'network-variety' })).toBe('pending');
    expect([...unfinishedUnits(dir, { blueprint: 'test-blueprint', output_dir: dir + '/out', units })]).toEqual(['network-variety']);
    const retry: string = writeHandoff(dir, {
      id: 'peer-r2-b1', skill: 'test-rendered-satellite-batch', manifestPath: manifest,
      unitIds: ['network-variety'], itemPaths: { 'network-variety': findingsFile },
    });
    expect(evaluateAttempt(retry, log)[0].disposition).toBe('unresolved');
  });
});

// homepage-photo-subjects-vary criterion 1: parseVarietyArtifact reads an old
// 1.0.0 file or a malformed homepage_photos block as not current, so the
// variety unit reruns; a valid 1.1.0 file stays current.
describe('homepage-photo-subjects-vary: variety findings 1.1.0 currency', () => {
  const homepagePhotos = {
    sites: [{ site: 'site-a', photos: ['front desk'] }, { site: 'site-b', photos: ['staff at work'] }],
    call: 'not_converged',
    reason: 'the two home pages show different business scenes',
    groups: [],
  };
  const variants: Array<[string, Record<string, unknown>, 'complete' | 'pending']> = [
    ['a valid 1.1.0 file stays complete', { _schema_version: '1.1.0', homepage_photos: homepagePhotos }, 'complete'],
    ['an old 1.0.0 file reads as pending', { _schema_version: '1.0.0' }, 'pending'],
    ['a malformed homepage_photos block reads as pending', { _schema_version: '1.1.0', homepage_photos: { ...homepagePhotos, reason: '' } }, 'pending'],
  ];
  test.each(variants)('%s', (label: string, fields: Record<string, unknown>, expected: 'complete' | 'pending') => {
    const dir: string = scenarioDir('variety-currency-' + label.replace(/[^a-z0-9]+/gi, '-'));
    const findingsFile: string = path.join(dir, 'out', 'net-1', '08-review', 'variety-findings.json');
    const ownFile: string = path.join(dir, 'out', 'net-1', 'site-a', '08-review', 'capture', 'manifest.json');
    const peerFile: string = path.join(dir, 'out', 'net-1', 'site-b', '08-review', 'capture', 'manifest.json');
    writeFile(ownFile, 'own');
    writeFile(peerFile, 'peer');
    writeFile(findingsFile, JSON.stringify({
      review_session_id: 'sess-1',
      sites: ['site-a', 'site-b'],
      capture_manifest_hashes: {
        'site-a': sha(fs.readFileSync(ownFile, 'utf8')),
        'site-b': sha(fs.readFileSync(peerFile, 'utf8')),
      },
      pairs: [],
      ...fields,
    }, null, 2) + '\n');
    const units: UnitSpec[] = [{ unit_id: 'network-variety', unit_type: 'network-variety', path: 'net-1/08-review/variety-findings.json' }];
    const manifest: string = writeManifest(dir, units);
    const handoff: string = writeHandoff(dir, {
      id: 'currency-r1-b1', skill: 'test-rendered-satellite-batch', manifestPath: manifest,
      unitIds: ['network-variety'], itemPaths: { 'network-variety': findingsFile },
    });
    const log: string = writeLog(dir, 'test-rendered-satellite-batch', [
      { unit_id: 'network-variety', result: 'done', outputs: [findingsFile] },
    ], 'currency.md');
    evaluateAttempt(handoff, log);
    expect(unitStatus(dir, { unit_id: 'network-variety' })).toBe(expected);
    expect([...unfinishedUnits(dir, { blueprint: 'test-blueprint', output_dir: dir + '/out', units })])
      .toEqual(expected === 'pending' ? ['network-variety'] : []);
  });
});

describe('output_dir identity: one canonical folder per spelling (#390)', () => {
  // The id literal is the value requestIdFor returns for this manifest on
  // the pre-fix head; the slash-spelled manifest must hash to it unchanged.
  const ID_UNITS = [
    { unit_id: 'u1', unit_type: 'service-page', path: 'pages/u1.md', status: 'pending' },
    { unit_id: 'u2', unit_type: 'service-page', path: 'pages/u2.md', status: 'pending' },
  ];
  const ID_MANIFEST = { blueprint: 'test-blueprint', output_dir: '/.temp/output-dir-identity/out', units: ID_UNITS };
  const MAIN_ID = 'sha256:6d9e1f7ddd126f433b2aa33b01cb234339fab773123d31149628408eefd3f7c0';

  test('one request id for slash and no-slash spellings; no-slash id unchanged from main', () => {
    const withStatus = { ...ID_MANIFEST, units: ID_UNITS.map((u) => ({ ...u, status: 'complete' })) };
    expect(requestIdFor(ID_MANIFEST)).toBe(MAIN_ID);
    expect(requestIdFor({ ...ID_MANIFEST, output_dir: '/.temp/output-dir-identity/out/' })).toBe(MAIN_ID);
    expect(requestIdFor(withStatus)).toBe(MAIN_ID);
  });

  test('a handoff written with // unit paths reads its finished units complete', () => {
    const dir = scenarioDir('slash-legacy');
    const out = path.join(dir, 'out', 'u1.md');
    writeFile(out, 'u1 body');
    writeFile(path.join(TEMP_ROOT, '.odi5/out/u1.md'), 'u1 body');
    const manifestPath = path.join(dir, 'manifest.yaml');
    writeFile(manifestPath, [
      'blueprint: test-blueprint',
      'output_dir: ' + dir + '/out',
      'units:',
      '  - unit_id: u1',
      '    unit_type: service-page',
      '    path: u1.md',
      '    status: pending',
      '',
    ].join('\n'));
    // work.items carries the spelling a pre-fix create emitted: the
    // repo-absolute output_dir joined to the unit path with a stray '/'.
    const handoff = writeHandoff(dir, {
      id: 'legacy-r1-b1', skill: 'write-batch', manifestPath,
      unitIds: ['u1'], itemPaths: { u1: '/.odi5/out//u1.md' },
    });
    const log = writeLog(dir, 'write-batch', [
      { unit_id: 'u1', result: 'done', outputs: ['/.odi5/out//u1.md'] },
    ], 'run.md');
    expect(byId(evaluateAttempt(handoff, log), 'u1').disposition).toBe('complete');
  });

  test('resolveOutputDir: relative, empty, root and repo-absolute keys resolve like the pre-fix rule', () => {
    const envelopeDir = path.join(dir4Six, 'lane');
    expect(resolveOutputDir(envelopeDir, 'out')).toBe(path.join(envelopeDir, 'out'));
    expect(resolveOutputDir(envelopeDir, 'out/')).toBe(path.join(envelopeDir, 'out'));
    expect(resolveOutputDir(envelopeDir, '')).toBe(envelopeDir);
    expect(resolveOutputDir(envelopeDir, null)).toBe(envelopeDir);
    expect(resolveOutputDir(envelopeDir, '/')).toBe(TEMP_ROOT);
    expect(resolveOutputDir(envelopeDir, '/.odi6/out')).toBe(path.join(TEMP_ROOT, '.odi6/out'));
    expect(resolveOutputDir(envelopeDir, '/.odi6/out/')).toBe(path.join(TEMP_ROOT, '.odi6/out'));
  });
});

const dir4Six = path.join(TEMP_ROOT, 'six');

test('parallel batch completions preserve every unit and attempt', async () => {
  const dir: string = scenarioDir('concurrent');
  const units: UnitSpec[] = Array.from({ length: 5 }, (_, index: number): UnitSpec => ({
    unit_id: 'page-' + index,
    path: 'page-' + index + '.md',
    spec_path: path.join(dir, 'spec-' + index + '.md'),
  }));
  const manifest: string = writeManifest(dir, units);
  const evaluator: string = path.resolve(import.meta.dir, '../../skills/_shared/scripts/unit-outcomes.ts');
  const children: Bun.Subprocess[] = units.map((unit: UnitSpec): Bun.Subprocess => {
    const output: string = path.join(dir, 'out', unit.path!);
    writeFile(output, 'Content paragraph.\n'.repeat(300));
    writeFile(unit.spec_path!, 'Review inputs.\n'.repeat(300));
    const handoff: string = writeHandoff(dir, {
      id: unit.unit_id + '-r1-b1', skill: 'write-batch', manifestPath: manifest,
      unitIds: [unit.unit_id], itemPaths: { [unit.unit_id]: output },
    });
    const log: string = writeLog(dir, 'write-batch', [
      { unit_id: unit.unit_id, result: 'done', outputs: [output] },
    ], unit.unit_id + '.md');
    const code: string = `
      const { evaluateAttempt } = require(${JSON.stringify(evaluator)});
      const fs = require('node:fs');
      fs.writeFileSync(${JSON.stringify(path.join(dir, unit.unit_id + '.ready'))}, '');
      while (!fs.existsSync(${JSON.stringify(path.join(dir, 'go'))})) await Bun.sleep(1);
      const outcome = evaluateAttempt(${JSON.stringify(handoff)}, ${JSON.stringify(log)})[0];
      if (outcome.disposition !== 'complete') throw new Error(JSON.stringify(outcome));
    `;
    return Bun.spawn([process.execPath, '-e', code], { stdout: 'pipe', stderr: 'pipe' });
  });
  try {
    const deadline: number = Date.now() + 5000;
    while (!units.every((unit: UnitSpec): boolean => fs.existsSync(path.join(dir, unit.unit_id + '.ready')))) {
      if (Date.now() >= deadline) throw new Error('batch completion processes did not become ready');
      await Bun.sleep(5);
    }
    writeFile(path.join(dir, 'go'), '');
    const statuses: number[] = await Promise.all(children.map((child: Bun.Subprocess): Promise<number> => child.exited));
    expect(statuses).toEqual([0, 0, 0, 0, 0]);
    const request = Object.values(readOutcomes(dir).requests)[0];
    expect(Object.keys(request.units).sort()).toEqual(units.map((unit: UnitSpec): string => unit.unit_id));
    for (const unit of units) {
      expect(request.units[unit.unit_id].attempts).toHaveLength(1);
      expect(unitStatus(dir, unit)).toBe('complete');
    }
  } finally {
    for (const child of children) child.kill();
    await Promise.all(children.map((child: Bun.Subprocess): Promise<number> => child.exited));
  }
});

// ============================================================================
// unit-verdict-blocks: a directory standing where a declared output belongs
// is not delivery. Every read of a declared output treats it as missing and
// names it in missing[] as a directory with the fix instruction; fileBytes
// keeps raising every other error. The store re-records a same-key
// re-evaluation only when the disposition changed and no attempt of that key
// completed (Tamdoma/tamdoma-framework#875).
// ============================================================================

describe('unit-verdict-blocks criterion 1: directory outputs are not delivery', () => {
  test('T-F1: a failed unit listing a directory among outputs records failed and nothing throws', () => {
    const dir = scenarioDir('uvb-f1');
    const dirOut = path.join(dir, 'out', 'u1.md');
    fs.mkdirSync(dirOut, { recursive: true });
    const out2 = path.join(dir, 'out', 'u2.md');
    writeFile(out2, 'u2 body');
    const manifest = writeManifest(dir, [{ unit_id: 'u1', path: 'u1.md' }, { unit_id: 'u2', path: 'u2.md' }]);
    const handoff = writeHandoff(dir, {
      id: 'uvb-f1-r1', skill: 'test-batch-worker', manifestPath: manifest,
      unitIds: ['u1', 'u2'], itemPaths: { u1: dirOut, u2: out2 },
    });
    const log = writeLog(dir, 'test-batch-worker', [
      { unit_id: 'u1', result: 'failed', outputs: [dirOut], findings: ['broke'] },
      { unit_id: 'u2', result: 'done', outputs: [out2] },
    ], 'uvb-f1.md');
    let outcomes: UnitOutcome[] = [];
    expect(() => { outcomes = evaluateAttempt(handoff, log); }).not.toThrow();
    expect(byId(outcomes, 'u1').disposition).toBe('failed');
    expect(byId(outcomes, 'u2').disposition).toBe('complete');

    const { units } = Object.values(readOutcomes(dir).requests)[0];
    expect(units).toMatchObject({
      u1: { disposition: 'failed' },
      u2: { disposition: 'complete' },
    });
  });

  test('T-F2: a done unit whose output is a directory is unresolved and missing names the directory with the fix instruction', () => {
    const dir = scenarioDir('uvb-f2');
    const dirOut = path.join(dir, 'out', 'u1.md');
    fs.mkdirSync(dirOut, { recursive: true });
    const out2 = path.join(dir, 'out', 'u2.md');
    writeFile(out2, 'u2 body');
    const manifest = writeManifest(dir, [{ unit_id: 'u1', path: 'u1.md' }, { unit_id: 'u2', path: 'u2.md' }]);
    const handoff = writeHandoff(dir, {
      id: 'uvb-f2-r1', skill: 'test-batch-worker', manifestPath: manifest,
      unitIds: ['u1', 'u2'], itemPaths: { u1: dirOut, u2: out2 },
    });
    const log = writeLog(dir, 'test-batch-worker', [
      { unit_id: 'u1', result: 'done', outputs: [dirOut] },
      { unit_id: 'u2', result: 'done', outputs: [out2] },
    ], 'uvb-f2.md');
    let outcomes: UnitOutcome[] = [];
    expect(() => { outcomes = evaluateAttempt(handoff, log); }).not.toThrow();
    expect(byId(outcomes, 'u1').disposition).toBe('unresolved');
    expect(byId(outcomes, 'u1').evidence.missing).toEqual([dirOut + ' is a directory, list its files']);
    expect(byId(outcomes, 'u1').evidence.missing?.some((entry) => entry === dirOut)).toBe(false);
    expect(byId(outcomes, 'u2').disposition).toBe('complete');
  });

  test('T-F3: pinned page-unit reads treat directories as missing without throwing', () => {
    const dir = scenarioDir('uvb-f3');
    const page = writeSatellitePage(dir, 'site-p/page-01', 'Body paragraph.\n');
    // Evidence path becomes a directory: the pinned evidence read must not throw.
    fs.rmSync(page.evidence_path);
    fs.mkdirSync(page.evidence_path, { recursive: true });
    const manifest = writeManifest(dir, [
      { unit_id: page.unit_id, unit_type: 'article', path: page.path, spec_path: page.spec_path, evidence_path: page.evidence_path },
    ]);
    const handoff = writeHandoff(dir, {
      id: 'uvb-f3-r1', skill: 'write-satellite-batch', manifestPath: manifest,
      unitIds: [page.unit_id],
    });
    const log = writeLog(dir, 'write-satellite-batch', [
      { unit_id: page.unit_id, result: 'done', outputs: [page.path] },
    ], 'uvb-f3.md');
    let outcomes: UnitOutcome[] = [];
    expect(() => { outcomes = evaluateAttempt(handoff, log); }).not.toThrow();
    expect(byId(outcomes, page.unit_id).disposition).toBe('unresolved');
    expect(byId(outcomes, page.unit_id).evidence.missing).toContain(page.evidence_path + ' is a directory, list its files');

    // The unit page itself becomes a directory: the pinned page read must not throw either.
    const dir2 = scenarioDir('uvb-f3p');
    const page2 = writeSatellitePage(dir2, 'site-p/page-01', 'Body paragraph.\n');
    const pageAbs = path.join(dir2, 'out', page2.path);
    fs.rmSync(pageAbs);
    fs.mkdirSync(pageAbs, { recursive: true });
    const manifest2 = writeManifest(dir2, [
      { unit_id: page2.unit_id, unit_type: 'article', path: page2.path, spec_path: page2.spec_path, evidence_path: page2.evidence_path },
    ]);
    const handoff2 = writeHandoff(dir2, {
      id: 'uvb-f3p-r1', skill: 'write-satellite-batch', manifestPath: manifest2,
      unitIds: [page2.unit_id],
    });
    const log2 = writeLog(dir2, 'write-satellite-batch', [
      { unit_id: page2.unit_id, result: 'done', outputs: [page2.path] },
    ], 'uvb-f3p.md');
    let outcomes2: UnitOutcome[] = [];
    expect(() => { outcomes2 = evaluateAttempt(handoff2, log2); }).not.toThrow();
    expect(byId(outcomes2, page2.unit_id).disposition).toBe('unresolved');
    // The label rides the same form a plain-missing entry carries for that
    // path in this fixture: output_dir is absolute, so the unit path reads
    // and records absolute.
    expect(byId(outcomes2, page2.unit_id).evidence.missing).toContain(pageAbs + ' is a directory, list its files');
  });

  test('T-F4: fileBytes keeps raising every other error: a path through a regular file aborts and records nothing', () => {
    const dir = scenarioDir('uvb-f4');
    const blocker = path.join(dir, 'out', 'blocker');
    writeFile(blocker, 'plain file');
    // The output names the blocker as a directory: resolution must traverse
    // the regular file and readFileSync raises ENOTDIR. Repo-relative because
    // resolveDeclaredPath keeps only existing absolute paths absolute; the
    // traversal has to reach the blocker on disk.
    const throughFile = path.relative(TEMP_ROOT, blocker) + '/u1.md';
    const manifest = writeManifest(dir, [{ unit_id: 'u1', path: 'u1.md' }]);
    const handoff = writeHandoff(dir, {
      id: 'uvb-f4-r1', skill: 'test-batch-worker', manifestPath: manifest,
      unitIds: ['u1'], itemPaths: { u1: throughFile },
    });
    const log = writeLog(dir, 'test-batch-worker', [
      { unit_id: 'u1', result: 'done', outputs: [throughFile] },
    ], 'uvb-f4.md');
    expect(() => evaluateAttempt(handoff, log)).toThrow();
    expect(fs.existsSync(path.join(dir, 'unit-outcomes.json'))).toBe(false);
  });
});

describe('unit-verdict-blocks criterion 1 tail: the currency read treats a directory as drift', () => {
  test('T-F5: an output replaced by a directory after completion voids the record instead of throwing', () => {
    const dir = scenarioDir('uvb-f5');
    const out1 = path.join(dir, 'out', 'u1.md');
    writeFile(out1, 'good bytes');
    const manifest = writeManifest(dir, [{ unit_id: 'u1', path: 'u1.md' }]);
    const handoff = writeHandoff(dir, {
      id: 'uvb-f5-r1', skill: 'test-batch-worker', manifestPath: manifest,
      unitIds: ['u1'], itemPaths: { u1: out1 },
    });
    const log = writeLog(dir, 'test-batch-worker', [
      { unit_id: 'u1', result: 'done', outputs: [out1] },
    ], 'uvb-f5.md');
    expect(byId(evaluateAttempt(handoff, log), 'u1').disposition).toBe('complete');
    // Drift: the file becomes a directory. Currency must read it as not
    // delivered — the record voids — not as a read error that aborts the
    // whole store read.
    fs.rmSync(out1);
    fs.mkdirSync(out1, { recursive: true });
    expect(unitStatus(dir, { unit_id: 'u1' })).toBe('pending');
    const store = readOutcomes(dir);
    expect(Object.values(store.requests)[0].units.u1.current).toBe(false);
  });
});

describe('unit-verdict-blocks criterion 3: same-key re-evaluation records only a changed disposition', () => {
  test('T-G1: a changed disposition under an unchanged log records a new attempt', () => {
    const dir = scenarioDir('uvb-g1');
    const out1 = path.join(dir, 'out', 'u1.md');
    const manifest = writeManifest(dir, [{ unit_id: 'u1', path: 'u1.md' }]);
    const handoff = writeHandoff(dir, {
      id: 'uvb-g1-r1', skill: 'test-batch-worker', manifestPath: manifest,
      unitIds: ['u1'], itemPaths: { u1: out1 },
    });
    // First pass: the output is missing, the log already names it — unresolved.
    const log = writeLog(dir, 'test-batch-worker', [
      { unit_id: 'u1', result: 'done', outputs: [out1] },
    ], 'uvb-g1.md');
    expect(byId(evaluateAttempt(handoff, log), 'u1').disposition).toBe('unresolved');
    // The worker delivers the file without touching the log; the recheck
    // re-evaluates the identical log bytes under the same handoff id.
    writeFile(out1, 'delivered after the block\n');
    const second = evaluateAttempt(handoff, log);
    expect(byId(second, 'u1').disposition).toBe('complete');
    const request = Object.values(readOutcomes(dir).requests)[0];
    expect(request.units.u1.disposition).toBe('complete');
    expect(request.units.u1.attempts).toHaveLength(2);
    expect(request.units.u1.attempts[0].disposition).toBe('unresolved');
    expect(request.units.u1.attempts[1].disposition).toBe('complete');
    expect(request.units.u1.attempts[1].attempt_id).toBe('uvb-g1-r1');
  });

  test('T-G2: an unchanged disposition under an unchanged log records no new attempt', () => {
    const dir = scenarioDir('uvb-g2');
    const out1 = path.join(dir, 'out', 'u1.md');
    const manifest = writeManifest(dir, [{ unit_id: 'u1', path: 'u1.md' }]);
    const handoff = writeHandoff(dir, {
      id: 'uvb-g2-r1', skill: 'test-batch-worker', manifestPath: manifest,
      unitIds: ['u1'], itemPaths: { u1: out1 },
    });
    const log = writeLog(dir, 'test-batch-worker', [
      { unit_id: 'u1', result: 'done', outputs: [out1] },
    ], 'uvb-g2.md');
    expect(byId(evaluateAttempt(handoff, log), 'u1').disposition).toBe('unresolved');
    // Nothing is delivered; the recheck re-evaluates the identical log bytes.
    evaluateAttempt(handoff, log);
    const request = Object.values(readOutcomes(dir).requests)[0];
    expect(request.units.u1.attempts).toHaveLength(1);
    expect(request.units.u1.disposition).toBe('unresolved');
  });

  test('T-G3: a unit completed under that key is never re-recorded; post-completion drift still voids through revisionsMatch', () => {
    const dir = scenarioDir('uvb-g3');
    const out1 = path.join(dir, 'out', 'u1.md');
    writeFile(out1, 'good bytes');
    const manifest = writeManifest(dir, [{ unit_id: 'u1', path: 'u1.md' }]);
    const handoff = writeHandoff(dir, {
      id: 'uvb-g3-r1', skill: 'test-batch-worker', manifestPath: manifest,
      unitIds: ['u1'], itemPaths: { u1: out1 },
    });
    const log = writeLog(dir, 'test-batch-worker', [
      { unit_id: 'u1', result: 'done', outputs: [out1] },
    ], 'uvb-g3.md');
    expect(byId(evaluateAttempt(handoff, log), 'u1').disposition).toBe('complete');
    // The artifact drifts after completion; the identical log is re-evaluated.
    writeFile(out1, 'tampered after completion');
    evaluateAttempt(handoff, log);
    const store = readOutcomes(dir);
    const request = Object.values(store.requests)[0];
    expect(request.units.u1.attempts, 'the completed unit is never re-recorded under that key').toHaveLength(1);
    expect(request.units.u1.current, 'the drifted bytes void the record through revisionsMatch').toBe(false);
    expect(request.units.u1.disposition).toBe('complete');
    expect(request.units.u1.artifact_revision[out1]).toBe(sha('good bytes'));
  });
});
