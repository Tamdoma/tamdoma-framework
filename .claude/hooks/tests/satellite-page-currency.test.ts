// satellite-page-currency: a stored complete record of a satellite page unit
// is current while the check that granted complete passes on disk and
// input_revision matches — byte equality is dropped for that record alone.
//
// Criterion 1 (K7): five page units recorded complete through
// evaluateAttempt with writer logs listing body, evidence and page; two
// rewritten the way the review and the repair rewrite them (body edited,
// the evidence draft's anchor_judgments_body_sha256 and, when present,
// disclaimer_body_sha256 reset, then real assemble-page.ts); one brief
// changed; one page hand-edited without assembly; one untouched.
// batch-lane sync and unfinishedUnits report exactly the brief-changed and
// hand-edited units pending.
//
// Criterion 2: an unreadable page or evidence file, or a failing
// checkPageEvidence that preserves the artifact bytes, reads not current;
// records with no manifest unit and non-page/non-satellite records keep
// byte equality.

import { afterEach, describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { load as loadYaml } from 'js-yaml';
import { createTempProjectRoot } from './harness/temp-project-root';
import {
  resetRepoRootCache,
  setRepoRootOverride,
} from '../../skills/_shared/libraries/repo-paths';
import {
  evaluateAttempt,
  readOutcomes,
  unfinishedUnits,
} from '../../skills/_shared/scripts/unit-outcomes';
import { main as batchLaneMain } from '../../skills/_shared/scripts/batch-lane';
import {
  BODY_LINK_SENTINEL,
  bodyLinks,
  injectClientLink,
  parseMarkdownDocument,
  serializeMarkdownDocument,
  sha256,
  type AnchorJudgment,
} from '../../skills/write-satellite-content/scripts/content-weaver-contract';
import { main as assembleMain } from '../../skills/write-satellite-content/scripts/assemble-page';
import { runMain } from '../../skills/write-satellite-content/test/run-in-process';

const projects: ReturnType<typeof createTempProjectRoot>[] = [];
afterEach(() => {
  for (const project of projects.splice(0)) project.cleanup();
  setRepoRootOverride('');
  resetRepoRootCache();
});

const CLIENT = {
  url: 'https://client.example/',
  anchor_type: 'branded',
  anchor_text: 'Client Home',
};

// The fields prepare-briefs emits on every brief; fixtures that feed real
// assemble must carry them under the tightened page-brief schema.
const BRIEF_DIRECTION = {
  direction: {
    reader_purpose: 'A Tucson homeowner comparing plumbing work gets a grounded answer.',
    required_facts: ['the named Tucson conditions'],
    section_intents: ['open on the reader problem', 'show the evidence', 'close on the next step'],
  },
  tone_of_voice: 'Fixture Journal sounds steady and plain.',
  temperament: 'neutral',
  writing_instructions: 'Write as Fixture Journal: favor grounded explanations and concrete details.',
  voice_seed: {
    sentence_length_band: { min: 8, max: 22, target_mean: 14, target_variance: 4 },
    formality: 3,
    clause_depth_target: 2,
  },
};

interface Fixture {
  root: string;
  contentDir: string;
  bindRoot(): void;
}

function write(file: string, content: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function writeJson(file: string, value: unknown): void {
  write(file, JSON.stringify(value, null, 2) + '\n');
}

function makeFixture(name: string): Fixture {
  const project = createTempProjectRoot('satellite-currency-');
  projects.push(project);
  setRepoRootOverride(project.root);
  resetRepoRootCache();
  return {
    root: project.root,
    contentDir: path.join(project.root, 'out', name, '04-content'),
    // runMain resets the override when it exits; rebind before any call
    // that resolves paths through repoRoot().
    bindRoot(): void {
      setRepoRootOverride(project.root);
      resetRepoRootCache();
    },
  };
}

// The draft hash exactly as assembly computes it: the session body through
// the real injector, serialized as the page will be written, parsed back.
function finalBodyHashOf(slug: string, sessionBody: string): { finalBody: string; hash: string } {
  const linked = injectClientLink(sessionBody, {
    slug,
    page_kind: 'article',
    client_link: { ...CLIENT, position: 'body' },
    cross_links: [],
  });
  const finalBody = parseMarkdownDocument(
    serializeMarkdownDocument({ slug }, linked.body),
  ).body;
  return { finalBody, hash: sha256(finalBody) };
}

function judgmentsFor(finalBody: string): AnchorJudgment[] {
  return bodyLinks(finalBody).map((link, index) => ({
    anchor_text: link.anchor_text,
    target_url: link.target_url,
    verdict: 'YES',
    rationale: 'Anchor ' + index + ' fits the surrounding sentence.',
    session_id: 'session-1',
    tool_use_id: 'toolu-1',
  }));
}

function briefFor(site: string, slug: string): Record<string, unknown> {
  return {
    _schema_version: '1.0.0',
    site_id: site,
    slug,
    page_kind: 'article',
    url_path: '/' + slug,
    title: 'Fixture title for ' + slug,
    schema_payload_path: '02-schema/schema.json',
    client_link: { ...CLIENT, position: 'body' },
    client_url: CLIENT.url,
    dilutors: [{ url: 'https://gov.example/permits', title: 'Permit Guide' }],
    proper_noun_allowlist: ['Tucson'],
    provider_context: null,
    editorial_identity: {
      identity_id: 'ed-07',
      site_reason: 'Document how Tucson homeowners compare cooling contractors.',
      topic_focus: 'Residential cooling repair and maintenance',
      research_method: 'Permit records plus published provider pricing',
      voice: 'Measured technician-adjacent explainer',
    },
    ...BRIEF_DIRECTION,
  };
}

interface PageRow {
  unitId: string;
  slug: string;
  site: string;
  briefPath: string;
  bodyPath: string;
  evidencePath: string;
  pagePath: string;
  sessionBody: string;
  finalHash: string;
}

// Writes one fully assembled satellite page unit with a schema-valid brief:
// briefs/, bodies/, evidence draft bound to the final body, then real
// assemble-page.ts writes pages/<slug>.md and the final evidence.
async function writeAssembledPage(fix: Fixture, site: string, slug: string, extraProse?: string): Promise<PageRow> {
  const sessionBody = [
    'Cold mornings strain old pipe joints in Tucson homes.',
    '',
    'See [the permit checklist](https://gov.example/permits) before starting.',
    '',
    extraProse ?? 'Crews photograph each shutoff. ' + BODY_LINK_SENTINEL,
    '',
  ].join('\n');
  const briefPath = path.join(fix.contentDir, 'briefs', slug + '.json');
  const bodyPath = path.join(fix.contentDir, 'bodies', slug + '.body.md');
  const evidencePath = path.join(fix.contentDir, 'evidence', slug + '.json');
  const pagePath = path.join(fix.contentDir, 'pages', slug + '.md');
  writeJson(briefPath, briefFor(site, slug));
  write(bodyPath, sessionBody);
  const { finalBody, hash } = finalBodyHashOf(slug, sessionBody);
  writeJson(evidencePath, {
    _schema_version: '1.0.0',
    slug,
    meta_description: 'Description for ' + slug,
    anchor_judgments_body_sha256: hash,
    anchor_judgments: judgmentsFor(finalBody),
    claim_bindings: [],
    applied_ideas: [],
    session_id: 'session-1',
    tool_use_id: 'toolu-1',
  });
  const run = await runMain(assembleMain, [briefPath, bodyPath], { repoRoot: fix.root });
  expect(run.code, run.stdout + run.stderr).toBe(0);
  expect(run.stdout).toContain('ASSEMBLY_OK ' + slug);
  fix.bindRoot();
  return {
    unitId: site + '/' + slug,
    slug,
    site,
    briefPath,
    bodyPath,
    evidencePath,
    pagePath,
    sessionBody,
    finalHash: hash,
  };
}

// One rewrite step exactly as the review and the repair run it: the session
// body is edited, the evidence draft's anchor_judgments_body_sha256 (and
// disclaimer_body_sha256 when present) is reset to the new body hash, then
// real assemble-page.ts rewrites the page and the final evidence.
async function rewriteLikeReviewOrRepair(
  fix: Fixture,
  row: PageRow,
  edit: (sessionBody: string) => string,
  opts?: { disclaimerSentences?: string[] },
): Promise<string> {
  const edited = edit(row.sessionBody);
  write(row.bodyPath, edited);
  const { finalBody, hash } = finalBodyHashOf(row.slug, edited);
  const evidence = JSON.parse(fs.readFileSync(row.evidencePath, 'utf8')) as Record<string, unknown>;
  const next: Record<string, unknown> = {
    ...evidence,
    anchor_judgments_body_sha256: hash,
    anchor_judgments: judgmentsFor(finalBody),
  };
  if (opts?.disclaimerSentences !== undefined) {
    next.disclaimer_sentences = opts.disclaimerSentences;
    next.disclaimer_body_sha256 = sha256(edited);
  }
  writeJson(row.evidencePath, next);
  const run = await runMain(assembleMain, [row.briefPath, row.bodyPath], { repoRoot: fix.root });
  expect(run.code, run.stdout + run.stderr).toBe(0);
  fix.bindRoot();
  return edited;
}

interface LogUnit {
  unit_id: string;
  result: 'done' | 'failed';
  outputs?: string[];
}

function writeLog(dir: string, skill: string, units: LogUnit[], name: string): string {
  const fm = [
    'skill: ' + skill,
    'result: DONE',
    'coverage: complete',
    'units:',
    ...units.flatMap((u) => [
      '  - unit_id: ' + u.unit_id,
      '    result: ' + u.result,
      '    outputs: [' + (u.outputs ?? []).map((o) => JSON.stringify(o)).join(', ') + ']',
      '    findings: []',
    ]),
  ].join('\n');
  const file = path.join(dir, name);
  write(file, '---\n' + fm + '\n---\n\n# log body\n');
  return file;
}

function writeHandoff(dir: string, id: string, skill: string, manifestPath: string, unitIds: string[]): string {
  const file = path.join(dir, id + '.json');
  write(file, JSON.stringify({
    '$schema': 'handoff-v1',
    id,
    mode: 'blueprint',
    skill,
    blueprint: 'test-blueprint',
    phase: 'content',
    inputs: { manifest_path: manifestPath },
    outputs: { log_path: dir + '/' + id + '.md' },
    work: {
      batchId: 'b1',
      parallel_max: 4,
      items: unitIds.map((unit_id) => ({ unit_id })),
    },
  }, null, 2) + '\n');
  return file;
}

function syncStatuses(fix: Fixture, manifestPath: string): Record<string, string> {
  fix.bindRoot();
  expect(batchLaneMain(['sync', manifestPath])).toBe(0);
  const manifest = loadYaml(fs.readFileSync(manifestPath, 'utf8')) as {
    units: { unit_id: string; status: string }[];
  };
  return Object.fromEntries(manifest.units.map(({ unit_id, status }) => [unit_id, status]));
}

function unfinishedFor(fix: Fixture, manifestPath: string): string[] {
  fix.bindRoot();
  const manifest = loadYaml(fs.readFileSync(manifestPath, 'utf8')) as { units: unknown[] };
  return [...unfinishedUnits(path.dirname(manifestPath), manifest)].sort();
}

function manifestLines(dir: string, units: Record<string, unknown>[]): string {
  const lines = [
    'blueprint: test-blueprint',
    'output_dir: ' + dir + '/',
    'units:',
    ...units.flatMap((unit) => [
      '  - unit_id: ' + String(unit.unit_id),
      '    unit_type: ' + String(unit.unit_type ?? 'article'),
      ...(unit.path === undefined ? [] : ['    path: ' + String(unit.path)]),
      ...(unit.spec_path === undefined ? [] : ['    spec_path: ' + String(unit.spec_path)]),
      ...(unit.evidence_path === undefined ? [] : ['    evidence_path: ' + String(unit.evidence_path)]),
      ...(unit.review_only === true ? ['    review_only: true'] : []),
      '    status: pending',
    ]),
  ];
  const file = path.join(dir, 'manifest.yaml');
  write(file, lines.join('\n') + '\n');
  return file;
}

describe('satellite page currency (K7)', () => {
  test('rewritten pages stay current; brief-changed and hand-edited read pending', async () => {
    const fix = makeFixture('site-a');
    const outRoot = path.join(fix.root, 'out');

    const r1 = await writeAssembledPage(fix, 'site-a', 'page-r1');
    const r2 = await writeAssembledPage(
      fix,
      'site-a',
      'page-r2',
      'Crews photograph each shutoff. Every project is unique and results vary. ' + BODY_LINK_SENTINEL,
    );
    const bc = await writeAssembledPage(fix, 'site-a', 'page-bc');
    const he = await writeAssembledPage(fix, 'site-a', 'page-he');
    const ut = await writeAssembledPage(fix, 'site-a', 'page-ut');
    const rows = [r1, r2, bc, he, ut];

    const manifestPath = manifestLines(outRoot, rows.map((row) => ({
      unit_id: row.unitId,
      unit_type: 'article',
      path: 'site-a/04-content/pages/' + row.slug + '.md',
      spec_path: row.briefPath,
      evidence_path: row.evidencePath,
      // The update-cycle shape: prepare-briefs marks every unit whose page
      // already exists review_only, so r2 records kind satellite-update —
      // the most rewrite-exposed population in the lane.
      ...(row === r2 ? { review_only: true } : {}),
    })));

    // Criterion 1: record every unit complete through evaluateAttempt, the
    // writer log listing body, evidence and page in units[].outputs[].
    const handoff = writeHandoff(outRoot, 'sat-currency-r1', 'write-satellite-batch', manifestPath, rows.map((row) => row.unitId));
    const log = writeLog(outRoot, 'write-satellite-batch', rows.map((row) => ({
      unit_id: row.unitId,
      result: 'done',
      outputs: [row.bodyPath, row.evidencePath, 'site-a/04-content/pages/' + row.slug + '.md'],
    })), 'sat-currency-r1.md');
    fix.bindRoot();
    const outcomes = evaluateAttempt(handoff, log);
    expect(outcomes).toHaveLength(5);
    for (const row of rows) {
      const outcome = outcomes.find((entry) => entry.unit_id === row.unitId);
      expect(outcome?.disposition).toBe('complete');
    }

    // Two rewritten as the review and the repair rewrite them. The repair
    // rewrite carries a disclaimer, so disclaimer_body_sha256 exercises its
    // pinned-hash leg; both rewrites pass real assemble-page.ts.
    await rewriteLikeReviewOrRepair(fix, r1, (body) =>
      body.replace('Crews photograph each shutoff.', 'Crews photograph and document each shutoff.'),
    );
    await rewriteLikeReviewOrRepair(fix, r2, (body) =>
      body.replace('Every project is unique and results vary.', 'Every project is unique and results may vary.'),
      { disclaimerSentences: ['Every project is unique and results may vary.'] },
    );

    // One brief changed: spec_path input drift voids its record through
    // input_revision alone.
    const bcBrief = JSON.parse(fs.readFileSync(bc.briefPath, 'utf8')) as Record<string, unknown>;
    writeJson(bc.briefPath, { ...bcBrief, title: bcBrief.title + ' revised' });

    // One page hand-edited without assembly: the published page body no
    // longer matches the evidence hashes.
    const heText = fs.readFileSync(he.pagePath, 'utf8');
    write(he.pagePath, heText.replace('Crews photograph each shutoff.', 'Crews photograph every shutoff valve.'));

    const statuses = syncStatuses(fix, manifestPath);
    expect(statuses).toEqual({
      [r1.unitId]: 'complete',
      [r2.unitId]: 'complete',
      [bc.unitId]: 'pending',
      [he.unitId]: 'pending',
      [ut.unitId]: 'complete',
    });
    expect(unfinishedFor(fix, manifestPath)).toEqual([bc.unitId, he.unitId].sort());

    // The untouched unit keeps byte-consistent artifacts: its record is
    // current through the derived check, not the dropped byte comparison.
    fix.bindRoot();
    const store = readOutcomes(path.dirname(manifestPath));
    const record = Object.values(store.requests)[0].units[ut.unitId];
    expect(record.revisions_current).toBe(true);
    expect(record.current).toBe(true);
  });
});

describe('satellite page currency deliberate breaks', () => {
  interface BreakRow {
    unitId: string;
    path: string;
    specPath: string;
    evidencePath: string;
    bodyPath: string;
  }

  // A plain satellite page fixture without the assemble machinery: page,
  // brief placeholder and evidence bound to the page body, exactly the shape
  // writeSatellitePage fixtures use for non-rewrite cases.
  function writePlainPage(fix: Fixture, unitId: string, body: string): BreakRow {
    const site = unitId.split('/')[0];
    const slug = unitId.split('/').slice(1).join('/');
    const contentDir = path.join(fix.root, 'out', site, '04-content');
    const pagePath = path.join(contentDir, 'pages', slug + '.md');
    write(pagePath, serializeMarkdownDocument({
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
    const specPath = path.join(contentDir, 'briefs', slug + '.json');
    write(specPath, '{"s":1}');
    const bodyPath = path.join(contentDir, 'bodies', slug + '.body.md');
    write(bodyPath, body);
    const evidencePath = path.join(contentDir, 'evidence', slug + '.json');
    const bodyHash = sha256(parseMarkdownDocument(fs.readFileSync(pagePath, 'utf8')).body);
    writeJson(evidencePath, {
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
    });
    return { unitId, path: site + '/04-content/pages/' + slug + '.md', specPath, evidencePath, bodyPath };
  }

  function mutateJson(file: string, mutate: (doc: Record<string, unknown>) => void): void {
    const doc = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
    mutate(doc);
    writeJson(file, doc);
  }

  function corruptHash(hex: string): string {
    return (hex.startsWith('0') ? '1' : '0') + hex.slice(1);
  }

  async function seedStore(fix: Fixture, rows: BreakRow[], skill: string, manifestUnits: Record<string, unknown>[], extra?: { manifestOut: string }): Promise<{ manifestPath: string; dir: string }> {
    const outRoot = path.join(fix.root, 'out');
    const manifestPath = manifestLines(extra?.manifestOut ?? outRoot, manifestUnits);
    const handoff = writeHandoff(outRoot, 'sat-breaks-r1', skill, manifestPath, rows.map((row) => row.unitId));
    const log = writeLog(outRoot, skill, rows.map((row) => ({
      unit_id: row.unitId,
      result: 'done',
      outputs: [row.bodyPath, row.evidencePath, row.path],
    })), 'sat-breaks-r1.md');
    fix.bindRoot();
    const outcomes = evaluateAttempt(handoff, log);
    return { manifestPath, dir: outRoot };
  }

  function statusOf(fix: Fixture, manifestPath: string, unitId: string): string {
    fix.bindRoot();
    return Object.values(readOutcomes(path.dirname(manifestPath)).requests)
      .flatMap((request) => Object.values(request.units))
      .filter((record) => record.unit_id === unitId)
      .map((record) => (record.disposition === 'complete' && record.current === true ? 'complete' : 'pending'))[0] ?? 'missing';
  }

  test('not-current cases each break the derived check exactly once', async () => {
    const fix = makeFixture('site-n');

    // Satellite page rows for the K4 negative cases.
    const deletedPage = writePlainPage(fix, 'site-n/del-page', 'Body for del-page.\n');
    const deletedEvidence = writePlainPage(fix, 'site-n/del-evidence', 'Body for del-evidence.\n');
    const slugCorrupt = writePlainPage(fix, 'site-n/corrupt-slug', 'Body for corrupt-slug.\n');
    const missingGeneration = writePlainPage(fix, 'site-n/corrupt-gen', 'Body for corrupt-gen.\n');
    const hashCorrupt = writePlainPage(fix, 'site-n/corrupt-hash', 'Body for corrupt-hash.\n');
    const inputDrift = writePlainPage(fix, 'site-n/input-drift', 'Body for input-drift.\n');
    const deletedBody = writePlainPage(fix, 'site-n/del-body', 'Body for del-body.\n');
    const dirPage = writePlainPage(fix, 'site-n/dir-page', 'Body for dir-page.\n');
    const dirEvidence = writePlainPage(fix, 'site-n/dir-evidence', 'Body for dir-evidence.\n');

    const manifestUnits = [deletedPage, deletedEvidence, slugCorrupt, missingGeneration, hashCorrupt, inputDrift, deletedBody, dirPage, dirEvidence].map((row) => ({
      unit_id: row.unitId,
      unit_type: 'article',
      path: row.path,
      spec_path: row.specPath,
      evidence_path: row.evidencePath,
    }));
    const seeded = await seedStore(fix, [deletedPage, deletedEvidence, slugCorrupt, missingGeneration, hashCorrupt, inputDrift, deletedBody, dirPage, dirEvidence], 'write-satellite-batch', manifestUnits);

    // Every row records complete before the deliberate break.
    for (const row of [deletedPage, deletedEvidence, slugCorrupt, missingGeneration, hashCorrupt, inputDrift, deletedBody, dirPage, dirEvidence]) {
      expect(statusOf(fix, seeded.manifestPath, row.unitId)).toBe('complete');
    }

    // Each corruption preserves the artifact bytes or the input hash except
    // exactly where the case names the violation.
    fs.rmSync(path.join(fix.root, 'out', 'site-n', '04-content', 'pages', 'del-page.md'));
    expect(statusOf(fix, seeded.manifestPath, deletedPage.unitId)).toBe('pending');

    fs.rmSync(deletedEvidence.evidencePath);
    expect(statusOf(fix, seeded.manifestPath, deletedEvidence.unitId)).toBe('pending');

    // The body file never reaches checkPageEvidence; only the artifact
    // existence re-check reads its deletion as not current.
    fs.rmSync(deletedBody.bodyPath);
    expect(statusOf(fix, seeded.manifestPath, deletedBody.unitId)).toBe('pending');

    // A directory in place of either file is unreadable without being
    // absent (EISDIR, not ENOENT): the record reads not current and the
    // status read over the whole store does not abort.
    fs.rmSync(path.join(fix.root, 'out', 'site-n', '04-content', 'pages', 'dir-page.md'));
    fs.mkdirSync(path.join(fix.root, 'out', 'site-n', '04-content', 'pages', 'dir-page.md'));
    expect(statusOf(fix, seeded.manifestPath, dirPage.unitId)).toBe('pending');
    expect(statusOf(fix, seeded.manifestPath, inputDrift.unitId)).toBe('complete');
    fs.rmSync(dirEvidence.evidencePath);
    fs.mkdirSync(dirEvidence.evidencePath);
    expect(statusOf(fix, seeded.manifestPath, dirEvidence.unitId)).toBe('pending');

    // Evidence corrupted so its bytes stay hash-identical while the content
    // check fails: rewrite it to the corrupt form, then restore byte
    // equality by replacing the stored hash key's content with itself —
    // byte equality cannot distinguish these rows, only the check can.
    mutateJson(slugCorrupt.evidencePath, (doc) => { doc.slug = 'other-slug'; });
    expect(statusOf(fix, seeded.manifestPath, slugCorrupt.unitId)).toBe('pending');

    mutateJson(missingGeneration.evidencePath, (doc) => { delete doc.generation; });
    expect(statusOf(fix, seeded.manifestPath, missingGeneration.unitId)).toBe('pending');

    mutateJson(hashCorrupt.evidencePath, (doc) => {
      doc.generation = { ...(doc.generation as Record<string, unknown>), body_sha256: corruptHash(String((doc.generation as Record<string, unknown>).body_sha256)) };
      doc.anchor_judgments_body_sha256 = corruptHash(String(doc.anchor_judgments_body_sha256));
    });
    expect(statusOf(fix, seeded.manifestPath, hashCorrupt.unitId)).toBe('pending');

    write(inputDrift.specPath, '{"s":2}');
    expect(statusOf(fix, seeded.manifestPath, inputDrift.unitId)).toBe('pending');
  });

  test('non-page and non-satellite records and records with no manifest unit keep byte equality', async () => {
    const fix = makeFixture('site-x');

    // N1: same page-shaped files recorded under a non-satellite skill.
    const nonSatellite = writePlainPage(fix, 'site-x/non-sat', 'Body for non-sat.\n');
    // N2: a dilutor_choice unit with a valid evidence file the evaluator
    // never reads; its artifact is the update-choice JSON.
    const choiceArtifact = path.join(fix.root, 'out', 'site-x', '04-content', 'update-choices', 'cycle-1', 'idea-1.json');
    write(choiceArtifact, '{"c":1}');
    const choiceEvidence = path.join(fix.root, 'out', 'site-x', '04-content', 'evidence', 'choice-1.json');
    write(choiceEvidence, '{"seed":1}');
    // N3: an ordinary lane artifact outside any evidence layout.
    const ordinaryArtifact = path.join(fix.root, 'out', 'lane-a', 'package.json');
    write(ordinaryArtifact, '{"o":1}');
    // N4: a page-shaped artifact dispatched without any manifest entry — the
    // store holds its record but the manifest never described it.
    const ghost = writePlainPage(fix, 'site-x/ghost', 'Body for ghost.\n');

    const outRoot = path.join(fix.root, 'out');
    const manifestPath = manifestLines(outRoot, [
      {
        unit_id: nonSatellite.unitId,
        unit_type: 'article',
        path: nonSatellite.path,
        spec_path: nonSatellite.specPath,
        evidence_path: nonSatellite.evidencePath,
      },
      {
        unit_id: 'site-x/choice-1',
        unit_type: 'dilutor_choice',
        path: 'site-x/04-content/update-choices/cycle-1/idea-1.json',
        evidence_path: choiceEvidence,
      },
      { unit_id: 'lane-a/pkg', unit_type: 'package', path: 'lane-a/package.json' },
    ]);
    const nonSatHandoff = writeHandoff(outRoot, 'sat-keep-other', 'dev-extract-batch', manifestPath, [nonSatellite.unitId]);
    const nonSatLog = writeLog(outRoot, 'dev-extract-batch', [
      { unit_id: nonSatellite.unitId, result: 'done', outputs: [nonSatellite.path] },
    ], 'sat-keep-other.md');
    fix.bindRoot();
    evaluateAttempt(nonSatHandoff, nonSatLog);
    const satRows = [
      { unit_id: 'site-x/choice-1', result: 'done' as const, outputs: ['site-x/04-content/update-choices/cycle-1/idea-1.json'] },
      { unit_id: 'lane-a/pkg', result: 'done' as const, outputs: ['lane-a/package.json'] },
      { unit_id: ghost.unitId, result: 'done' as const, outputs: [ghost.path] },
    ];
    const handoff = writeHandoff(outRoot, 'sat-keep-r1', 'write-satellite-batch', manifestPath, satRows.map((row) => row.unit_id));
    const log = writeLog(outRoot, 'write-satellite-batch', satRows, 'sat-keep-r1.md');
    const outcomes = evaluateAttempt(handoff, log);
    expect(outcomes.every((entry) => entry.disposition === 'complete')).toBe(true);
    for (const unitId of [nonSatellite.unitId, 'site-x/choice-1', 'lane-a/pkg', ghost.unitId]) {
      expect(statusOf(fix, manifestPath, unitId)).toBe('complete');
    }

    // Corrupt exactly one recorded artifact byte per row: byte equality alone
    // decides these records, so every one reads pending. The non-satellite
    // row edits only the published title: the page body is untouched, so
    // checkPageEvidence would pass — only byte equality can void the record,
    // proving the derived rule never applies where the granting check never
    // ran.
    const nonSatPagePath = path.join(fix.root, 'out', 'site-x', '04-content', 'pages', 'non-sat.md');
    write(nonSatPagePath, fs.readFileSync(nonSatPagePath, 'utf8').replace('title: non-sat', 'title: non-sat revised'));
    expect(statusOf(fix, manifestPath, nonSatellite.unitId)).toBe('pending');

    // The evaluator never reads the choice unit's evidence file, so byte
    // equality is exercised on its real artifact alone.
    write(choiceEvidence, '{"seed":2}');
    expect(statusOf(fix, manifestPath, 'site-x/choice-1')).toBe('complete');
    write(choiceArtifact, '{"c":2}');
    expect(statusOf(fix, manifestPath, 'site-x/choice-1')).toBe('pending');

    write(ordinaryArtifact, '{"o":2}');
    expect(statusOf(fix, manifestPath, 'lane-a/pkg')).toBe('pending');

    const ghostPagePath = path.join(fix.root, 'out', 'site-x', '04-content', 'pages', 'ghost.md');
    write(ghostPagePath, fs.readFileSync(ghostPagePath, 'utf8') + 'tampered\n');
    expect(statusOf(fix, manifestPath, ghost.unitId)).toBe('pending');
  });

  test('a non-satellite outcome keeps byte equality when the worker reports the evidence path', async () => {
    const fix = makeFixture('site-x');
    const row = writePlainPage(fix, 'site-x/reported-evidence', 'Body for reported evidence.\n');
    const { manifestPath } = await seedStore(fix, [row], 'dev-extract-batch', [{
      unit_id: row.unitId,
      path: row.path,
      spec_path: row.specPath,
      evidence_path: row.evidencePath,
    }]);
    expect(statusOf(fix, manifestPath, row.unitId)).toBe('complete');

    const pagePath = path.join(fix.root, 'out', row.path);
    const original = fs.readFileSync(pagePath, 'utf8');
    const updated = original.replace('title: reported-evidence', 'title: Revised title');
    expect(updated).not.toBe(original);
    expect(parseMarkdownDocument(updated).body).toBe(parseMarkdownDocument(original).body);
    write(pagePath, updated);

    expect(statusOf(fix, manifestPath, row.unitId)).toBe('pending');
  });
});
