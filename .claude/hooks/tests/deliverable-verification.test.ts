/**
 * Deliverable Verification Lifecycle Tests
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import {
  openDeliverableProblems,
  recordDeliverableOutcome,
  resolveRepoRelativePath,
  runDeliverableVerification
} from '../infrastructure/deliverable-verification';
import { recordAnswer } from '../infrastructure/residue-triage';
import { readHookState } from '../infrastructure/hook-state';
import { evaluateVerificationDisposition } from '../posttool/posttool-core';
import { resolveInRepo, setTestSpecRoot } from '../infrastructure/paths';

import { afterAll, expect, test } from 'bun:test';

const TEST_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'deliverable-verification-root-'));
const TEMP_ROOT = fs.mkdtempSync(path.join(TEST_ROOT, 'deliverable-verification-'));

const FILE_SKILL = 'design-create-design-system';
const DIR_SKILL = 'design-bootstrap-image-slots';
const PREP_SKILL = 'write-content';

function writeTempFile(relativePath: string, content: string): string {
  const fullPath = path.join(TEMP_ROOT, relativePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, 'utf8');
  return fullPath;
}

function repoStylePath(fullPath: string): string {
  return path.relative(process.cwd(), fullPath).replaceAll('\\', '/');
}

function writeFactsLog(
  name: string,
  opts: { skill: string; units?: Array<{ unit_id: string; result: string; outputs?: string[] }>; inventory?: string[]; body?: string }
): string {
  const units = opts.units ?? [];
  const unitsYaml = units.length === 0
    ? 'units: []'
    : ['units:', ...units.map((unit) => `  - unit_id: ${unit.unit_id}\n    result: ${unit.result}\n    outputs: [${(unit.outputs ?? []).join(', ')}]`)].join('\n');
  const inventoryYaml = (opts.inventory ?? []).join(', ');
  const fullPath = writeTempFile(
    `logs/${name}.md`,
    ['---', `skill: ${opts.skill}`, 'result: DONE', 'coverage: complete', unitsYaml, `inventory: [${inventoryYaml}]`, '---', '', '# Log', '', opts.body ?? '## Summary', '', 'worked'].join('\n')
  );
  return repoStylePath(fullPath);
}

function routeHandoff(skill: string, route: string, inputs: Record<string, unknown>, logPath: string): Record<string, unknown> {
  return { skill, mode: 'direct', route, inputs, outputs: { log_path: logPath } };
}

function prepHandoff(logPath: string, specDir: string, inputs: Record<string, unknown>): Record<string, unknown> {
  return routeHandoff(PREP_SKILL, 'prep', { spec_output_path: specDir, spec_path: specDir, ...inputs }, logPath);
}

console.log('Deliverable Verification Lifecycle Tests');
console.log('==================================================\n');

const LOG_130_BODY = [
  '## Deliverables Created',
  '- `.spec/workspaces/website/deliverables/design/mockups/stopsol/final.html` (round 1 output, byte-identical to the base)',
  '- `.spec/workspaces/website/deliverables/design/mockups/stopsol/_applied-annotations.json` (new, round 1 block)',
  '- No writer deliverable touched.'
].join('\n');

const LOG_182_BODY = [
  '## Deliverables Created',
  '- Unchanged: `notes.md`, `other.json`',
  '- Not written: `outputs.json` (no API results on the declined branch)'
].join('\n');

test('exact #130 log with a missing declared output fails naming that path', () => {
  const missing = repoStylePath(path.join(TEMP_ROOT, 'missing', 'tokens.yaml'));
  const logPath = writeFactsLog('run-130', { skill: FILE_SKILL, body: LOG_130_BODY });

  const result = runDeliverableVerification(logPath, routeHandoff(FILE_SKILL, 'default', { output_path: missing }, logPath), FILE_SKILL);

  expect(result.passed).toBe(false);
  expect(result.failed.map((item) => item.path)).toContain(missing);
});

test('deliverable bullet format changes nothing about the verdict', () => {
  const missing = repoStylePath(path.join(TEMP_ROOT, 'missing', 'invariant.yaml'));
  const bodies = [LOG_130_BODY, LOG_182_BODY, '## Summary\n\nworked'];
  const failedSets = bodies.map((body, index) => {
    const logPath = writeFactsLog(`invariant-${index}`, { skill: FILE_SKILL, body });
    const result = runDeliverableVerification(logPath, routeHandoff(FILE_SKILL, 'default', { output_path: missing }, logPath), FILE_SKILL);
    expect(result.passed).toBe(false);
    return result.failed.map((item) => item.path);
  });
  expect(failedSets[1]).toEqual(failedSets[0]);
  expect(failedSets[2]).toEqual(failedSets[0]);
});

test('#182 bare backticked names pass when every obligation exists', () => {
  const deliverablePath = writeTempFile('deliverables/real.md', '# Real content\n');
  const rel = repoStylePath(deliverablePath);
  const logPath = writeFactsLog('run-182', { skill: FILE_SKILL, body: LOG_182_BODY });

  const result = runDeliverableVerification(logPath, routeHandoff(FILE_SKILL, 'default', { output_path: rel }, logPath), FILE_SKILL);

  expect(result.passed).toBe(true);
});

test('missing file obligation fails; created file passes', () => {
  const target = path.join(TEMP_ROOT, 'deliverables', 'late.md');
  const rel = repoStylePath(target);
  const logPath = writeFactsLog('late', { skill: FILE_SKILL });

  const before = runDeliverableVerification(logPath, routeHandoff(FILE_SKILL, 'default', { output_path: rel }, logPath), FILE_SKILL);
  expect(before.passed).toBe(false);
  expect(before.failed.map((item) => item.path)).toContain(rel);

  writeTempFile('deliverables/late.md', '# Late\n');
  const after = runDeliverableVerification(logPath, routeHandoff(FILE_SKILL, 'default', { output_path: rel }, logPath), FILE_SKILL);
  expect(after.passed).toBe(true);
});

test('log-only batch passes only when every unit output exists', () => {
  const p1 = repoStylePath(writeTempFile('batch/u1.md', '# u1\n'));
  const p2 = repoStylePath(path.join(TEMP_ROOT, 'batch', 'u2.md'));
  const handoff: Record<string, unknown> = {
    skill: 'test-check-batch',
    mode: 'direct',
    inputs: {},
    outputs: {},
    work: { items: [{ unit_id: 'u1', output_path: p1 }, { unit_id: 'u2', output_path: p2 }] }
  };
  const logPath = writeFactsLog('batch', {
    skill: 'test-check-batch',
    units: [
      { unit_id: 'u1', result: 'done', outputs: [p1] },
      { unit_id: 'u2', result: 'done', outputs: [p2] }
    ]
  });

  const before = runDeliverableVerification(logPath, { ...handoff, outputs: { log_path: logPath } }, 'test-check-batch');
  expect(before.passed).toBe(false);
  expect(before.failed.map((item) => item.path)).toContain(p2);

  writeTempFile('batch/u2.md', '# u2\n');
  const after = runDeliverableVerification(logPath, { ...handoff, outputs: { log_path: logPath } }, 'test-check-batch');
  expect(after.passed).toBe(true);
});

test('directory obligation proves the directory, not its contents', () => {
  const outDir = path.join(TEMP_ROOT, 'brandpack');
  const handoff = (logPath: string): Record<string, unknown> =>
    routeHandoff(DIR_SKILL, 'manifest-only', { output_path: repoStylePath(outDir) }, logPath);
  const logPath = writeFactsLog('dirprobe', { skill: DIR_SKILL });

  const before = runDeliverableVerification(logPath, handoff(logPath), DIR_SKILL);
  expect(before.passed).toBe(false);
  expect(before.failed.length).toBe(3);

  fs.mkdirSync(path.join(outDir, '06-images', 'pages'), { recursive: true });
  fs.writeFileSync(path.join(outDir, '06-images', 'image-manifest.json'), '{}\n');
  fs.writeFileSync(path.join(outDir, '06-images', 'helper-prompt.md'), '# Helper\n');
  const after = runDeliverableVerification(logPath, handoff(logPath), DIR_SKILL);
  expect(after.passed).toBe(true);
});

test('nested declared output resolves as stated', () => {
  const rel = repoStylePath(path.join(TEMP_ROOT, 'nested', 'a', 'b', 'deep.md'));
  const logPath = writeFactsLog('nested', { skill: FILE_SKILL });

  const before = runDeliverableVerification(logPath, routeHandoff(FILE_SKILL, 'default', { output_path: rel }, logPath), FILE_SKILL);
  expect(before.passed).toBe(false);
  expect(before.failed.map((item) => item.path)).toContain(rel);

  writeTempFile('nested/a/b/deep.md', '# Deep\n');
  const after = runDeliverableVerification(logPath, routeHandoff(FILE_SKILL, 'default', { output_path: rel }, logPath), FILE_SKILL);
  expect(after.passed).toBe(true);
});

test('unresolved template obligation is unknown and fails', () => {
  const logPath = writeFactsLog('unresolved', { skill: FILE_SKILL });

  const result = runDeliverableVerification(logPath, routeHandoff(FILE_SKILL, 'default', {}, logPath), FILE_SKILL);

  expect(result.passed).toBe(false);
  expect(result.unknown.length).toBeGreaterThan(0);
});

test('unreadable log facts are unknown and fail', () => {
  const fullPath = writeTempFile('logs/badfacts.md', '---\nskill: x\nresult: BOGUS\ncoverage: complete\n---\n\n# Log\n');
  const logPath = repoStylePath(fullPath);

  const result = runDeliverableVerification(logPath, { skill: 'x', mode: 'direct', inputs: {}, outputs: { log_path: logPath } }, 'x');

  expect(result.passed).toBe(false);
  expect(result.unknown.length).toBeGreaterThan(0);
});

test('placeholder text in an existing obligation still fails', () => {
  const rel = repoStylePath(writeTempFile('deliverables/todo.md', '# [TODO]\n'));
  const logPath = writeFactsLog('todo', { skill: FILE_SKILL });

  const result = runDeliverableVerification(logPath, routeHandoff(FILE_SKILL, 'default', { output_path: rel }, logPath), FILE_SKILL);

  expect(result.passed).toBe(false);
  expect(result.checks.some((check) => check.name === 'placeholder' && !check.passed)).toBe(true);
});

test('an unsubstituted [Your X] slot fails; a real link starting with Your passes', () => {
  const slot = repoStylePath(writeTempFile('deliverables/slot.md', 'Call us at [Your Phone Number] today.\n'));
  const link = repoStylePath(writeTempFile('deliverables/link.md', 'See [Your Drinking Water report](https://example.com/report) for details.\n'));
  const slotLog = writeFactsLog('slot', { skill: FILE_SKILL });
  const linkLog = writeFactsLog('link', { skill: FILE_SKILL });

  const failed = runDeliverableVerification(slotLog, routeHandoff(FILE_SKILL, 'default', { output_path: slot }, slotLog), FILE_SKILL);
  const passed = runDeliverableVerification(linkLog, routeHandoff(FILE_SKILL, 'default', { output_path: link }, linkLog), FILE_SKILL);

  expect(failed.checks.some((check) => check.name === 'placeholder' && !check.passed)).toBe(true);
  expect(passed.checks.some((check) => check.name === 'placeholder' && !check.passed)).toBe(false);
});

test('unit log outputs resolve relative to the handoff output_dir', () => {
  const outdir = path.join(TEMP_ROOT, 'net-out');
  const rel = repoStylePath(writeTempFile('net-out/site-1/pages/home.md', '# home\n'));
  const unitRel = 'site-1/pages/home.md';
  const logPath = writeFactsLog('outdir-rel', {
    skill: 'x',
    units: [{ unit_id: 'site-1/home', result: 'done', outputs: [unitRel] }]
  });

  const result = runDeliverableVerification(
    logPath,
    {
      skill: 'x',
      mode: 'direct',
      inputs: { output_dir: path.relative(process.cwd(), outdir) },
      work: { items: [{ unit_id: 'site-1/home' }] },
      outputs: { log_path: logPath }
    },
    'x'
  );

  expect(rel.endsWith(unitRel)).toBe(true);
  expect(result.unknown).toEqual([]);
  expect(result.failed).toEqual([]);
  expect(result.passed).toBe(true);
});

test('missing handoff output is a structured failure', () => {
  const missing = repoStylePath(path.join(TEMP_ROOT, 'missing', 'handoff-out.md'));
  const logPath = writeFactsLog('handoff-out', { skill: 'x' });

  const result = runDeliverableVerification(
    logPath,
    { skill: 'x', mode: 'direct', inputs: {}, outputs: { log_path: logPath, deliverable_path: missing } },
    'x'
  );

  expect(result.passed).toBe(false);
  expect(result.failed).toContainEqual({ path: missing, source: 'handoff outputs.deliverable_path' });
});

test('empty log and legacy directory checks retain their failed paths', () => {
  const logPath: string = repoStylePath(writeTempFile('logs/empty.md', ''));
  const directory: string = path.join(TEMP_ROOT, 'empty-legacy');
  fs.mkdirSync(directory);
  const directoryPath: string = repoStylePath(directory);

  const result: ReturnType<typeof runDeliverableVerification> = runDeliverableVerification(
    logPath, { skill: 'x', mode: 'direct', deliverable_dir: directoryPath, outputs: {} }, 'x'
  );

  expect(result.passed).toBe(false);
  expect(result.failed.map((failure) => failure.path)).toContain(logPath);
  expect(result.failed.map((failure) => failure.path)).toContain(directoryPath);
});

test('runDeliverableVerification resolves .spec obligation via test spec root', () => {
  const specRoot = path.join(TEMP_ROOT, 'spec-root');
  setTestSpecRoot(specRoot);
  writeTempFile('spec-root/deliverables/spec-root-probe.md', '# Probe\n');
  const logPath = writeFactsLog('spec-root', { skill: FILE_SKILL });

  const result = runDeliverableVerification(
    logPath,
    routeHandoff(FILE_SKILL, 'default', { output_path: '.spec/deliverables/spec-root-probe.md' }, logPath),
    FILE_SKILL
  );

  expect(result.passed).toBe(true);
});

test('resolveRepoRelativePath routes .spec through test spec root', () => {
  const specRoot = path.join(TEMP_ROOT, 'spec-root');
  setTestSpecRoot(specRoot);
  const specInputs = ['.spec/x', '/.spec/x', '\\.spec\\x'];
  for (const input of specInputs) {
    expect(resolveRepoRelativePath(input)).toBe(path.join(specRoot, 'x'));
  }
  const baseInputs = ['.specification/x', '/home/x', '"quoted"', ' padded ', '//x'];
  for (const input of baseInputs) {
    expect(resolveRepoRelativePath(input)).toBe(resolveInRepo(input.replace(/^[/\\]+/, '')));
  }
});

test('prep rewrite handoff passes over the published batch assignments without a candidate', () => {
  const specRoot = path.join(TEMP_ROOT, 'spec-root');
  setTestSpecRoot(specRoot);
  const specDir = '.spec/writing/context/prep-obligation-rewrite/unit-specs';
  writeTempFile(`spec-root/${specDir.slice('.spec/'.length)}/_batch-assignments.yaml`, 'batches: []\n');
  const logPath = writeFactsLog('prep-rewrite', { skill: PREP_SKILL });

  const result = runDeliverableVerification(
    logPath,
    prepHandoff(logPath, specDir, { rewrite_unit_ids: ['services-drain-cleaning'] }),
    PREP_SKILL
  );

  expect(result.failed.map((item) => item.path)).not.toContainEqual(expect.stringContaining('_batch-assignments.candidate.yaml'));
  expect(result.passed).toBe(true);
});

test('prep full handoff passes over the published batch assignments without a candidate', () => {
  const specRoot = path.join(TEMP_ROOT, 'spec-root');
  setTestSpecRoot(specRoot);
  const specDir = '.spec/writing/context/prep-obligation-full/unit-specs';
  writeTempFile(`spec-root/${specDir.slice('.spec/'.length)}/_batch-assignments.yaml`, 'batches: []\n');
  const logPath = writeFactsLog('prep-full', { skill: PREP_SKILL });

  const result = runDeliverableVerification(logPath, prepHandoff(logPath, specDir, {}), PREP_SKILL);

  expect(result.passed).toBe(true);
});

test('a staged candidate alone does not satisfy the published assignments obligation', () => {
  const specRoot = path.join(TEMP_ROOT, 'spec-root');
  setTestSpecRoot(specRoot);
  const specDir = '.spec/writing/context/prep-obligation-candidate/unit-specs';
  writeTempFile(`spec-root/${specDir.slice('.spec/'.length)}/_batch-assignments.candidate.yaml`, 'batches: []\n');
  const logPath = writeFactsLog('prep-candidate-only', { skill: PREP_SKILL });

  const result = runDeliverableVerification(logPath, prepHandoff(logPath, specDir, {}), PREP_SKILL);

  expect(result.passed).toBe(false);
  expect(result.failed.map((item) => item.path)).toContain(`${specDir}/_batch-assignments.yaml`);
});

test('page-assembly-prep check 4 passes on an empty form-keys map and fails when it is missing', () => {
  const specRoot = path.join(TEMP_ROOT, 'spec-root');
  setTestSpecRoot(specRoot);
  const unitSpecsDir = '.spec/workspaces/landing-pages/context/development/f3-noforms/unit-specs';
  const logPath = writeFactsLog('astro-prep-noforms', { skill: 'dev-build-astro' });
  const handoff = routeHandoff(
    'dev-build-astro',
    'page-assembly-prep',
    { workspace: 'landing-pages', project_name: 'f3-noforms' },
    logPath
  );

  const missing = runDeliverableVerification(logPath, handoff, 'dev-build-astro');
  expect(missing.passed).toBe(false);
  expect(missing.failed.map((item) => item.path)).toContain(`/${unitSpecsDir}/form-keys.yaml`);
  expect(missing.checks.some((check) => check.name === 'obligation' && !check.passed && check.detail.includes('form-keys.yaml'))).toBe(true);

  writeTempFile(`spec-root/${unitSpecsDir.slice('.spec/'.length)}/form-keys.yaml`, '$schema: form-keys-v1\nforms: []\n');
  const written = runDeliverableVerification(logPath, handoff, 'dev-build-astro');
  expect(written.failed).toEqual([]);
  expect(written.checks.some((check) => check.name === 'obligation' && check.passed && check.detail.includes('form-keys.yaml'))).toBe(true);
  expect(written.passed).toBe(true);
});

// #762: page-assembly-finalize's outputs_written drops the conditional
// thank-you/form-error/data-pages obligations; 404 and StatusPanel stay.
const FINALIZE_SKILL = 'dev-build-astro';
const FINALIZE_OBLIGATIONS = [
  'src/pages/404.astro',
  'public/robots.txt',
  '.indexability-intent.json',
  'src/components/StatusPanel.astro',
  '.page-bindings.json',
  'page-map-writer.cjs'
];

function writeFinalizeProject(dirName: string, omit: string[] = []): string {
  const projectRel = `finalize-probe/${dirName}`;
  for (const rel of FINALIZE_OBLIGATIONS) {
    if (!omit.includes(rel)) {
      writeTempFile(`${projectRel}/${rel}`, rel.endsWith('.json') ? '{}\n' : `<!-- ${rel} -->\n`);
    }
  }
  return projectRel;
}

function finalizeHandoff(projectRel: string, logPath: string, inputs: Record<string, unknown> = {}): Record<string, unknown> {
  return routeHandoff(
    FINALIZE_SKILL,
    'page-assembly-finalize',
    { output_path: repoStylePath(path.join(TEMP_ROOT, projectRel)), ...inputs },
    logPath
  );
}

test('a formless page-assembly finalize passes check 4 without the dropped obligations', () => {
  const projectRel = writeFinalizeProject('formless');
  const logPath = writeFactsLog('finalize-formless', { skill: FINALIZE_SKILL });

  const result = runDeliverableVerification(logPath, finalizeHandoff(projectRel, logPath), FINALIZE_SKILL);

  expect(result.failed).toEqual([]);
  expect(result.passed).toBe(true);
});

test('an offer-bound finalize with page data only under src/offers/<slug>/data/ passes check 4', () => {
  const projectRel = writeFinalizeProject('offer-bound');
  writeTempFile(`${projectRel}/src/offers/offer-a/data/pages/home.json`, '{}\n');
  const logPath = writeFactsLog('finalize-offer', { skill: FINALIZE_SKILL });

  const result = runDeliverableVerification(
    logPath,
    finalizeHandoff(projectRel, logPath, { offer_slug: 'offer-a' }),
    FINALIZE_SKILL
  );

  expect(result.failed).toEqual([]);
  expect(result.passed).toBe(true);
});

test('a finalize missing 404.astro still fails check 4 naming that path', () => {
  const projectRel = writeFinalizeProject('missing-404', ['src/pages/404.astro']);
  const logPath = writeFactsLog('finalize-no-404', { skill: FINALIZE_SKILL });

  const result = runDeliverableVerification(logPath, finalizeHandoff(projectRel, logPath), FINALIZE_SKILL);

  expect(result.passed).toBe(false);
  expect(result.failed.map((item) => item.path).some((failed) => failed.endsWith('src/pages/404.astro'))).toBe(true);
});

test('a finalize missing StatusPanel.astro still fails check 4 naming that path', () => {
  const projectRel = writeFinalizeProject('missing-panel', ['src/components/StatusPanel.astro']);
  const logPath = writeFactsLog('finalize-no-panel', { skill: FINALIZE_SKILL });

  const result = runDeliverableVerification(logPath, finalizeHandoff(projectRel, logPath), FINALIZE_SKILL);

  expect(result.passed).toBe(false);
  expect(result.failed.map((item) => item.path).some((failed) => failed.endsWith('src/components/StatusPanel.astro'))).toBe(true);
});

test('evaluateVerificationDisposition blocks shared outputs when handoff path is missing', () => {
  const deliverablePath = writeTempFile('shared/tokens.md', '# Tokens\n');
  const logPath = writeFactsLog('shared', { skill: FILE_SKILL });

  const result = evaluateVerificationDisposition({
    skillName: 'design-create-design-system',
    logPath,
    handoff: {
      id: 'handoff-shared-outputs',
      skill: 'design-create-design-system',
      inputs: {},
      outputs: {
        log_path: logPath,
        deliverable_dir: repoStylePath(path.dirname(deliverablePath))
      }
    },
    handoffPath: null
  });

  expect(result.disposition, 'shared outputs should block without handoff path').toBe('blocked');
});

test('two failed attempts leave two records; scoped recheck clears only its own', () => {
  const failedPath = repoStylePath(path.join(TEMP_ROOT, 'two', 'attempts.md'));
  recordDeliverableOutcome({
    phase: 'two-attempts', dispatchKey: 'two/d1.json', skill: 's', logPath: 'logs/d1.md',
    failed: [{ path: failedPath, source: 'unit u1' }], unknown: [],
    handoff: null, handoffPath: 'two/d1.json'
  });
  recordDeliverableOutcome({
    phase: 'two-attempts', dispatchKey: 'two/d2.json', skill: 's', logPath: 'logs/d2.md',
    failed: [{ path: failedPath, source: 'unit u1' }], unknown: [],
    handoff: null, handoffPath: 'two/d2.json'
  });

  const both = openDeliverableProblems(readHookState(), { phase: 'two-attempts' });
  expect(both.length).toBe(2);
  expect(new Set(both.map((problem) => problem.evidence_revision)).size).toBe(2);

  recordDeliverableOutcome({
    phase: 'two-attempts', dispatchKey: 'two/d2.json', skill: 's', logPath: 'logs/d2.md',
    failed: [], unknown: [], handoff: null, handoffPath: 'two/d2.json'
  });

  const remaining = openDeliverableProblems(readHookState(), { phase: 'two-attempts' });
  expect(remaining.length).toBe(1);
  expect(remaining[0].dispatch).toBe('two/d1.json');

  recordDeliverableOutcome({
    phase: 'two-attempts', dispatchKey: 'two/d1.json', skill: 's', logPath: 'logs/d1.md',
    failed: [{ path: failedPath, source: 'unit u1' }], unknown: [],
    handoff: null, handoffPath: 'two/d1.json'
  });
  expect(openDeliverableProblems(readHookState(), { phase: 'two-attempts' }).length).toBe(1);
});

test('openDeliverableProblems filters by dispatch and skips accepted', () => {
  recordDeliverableOutcome({
    phase: 'filter-probe', dispatchKey: 'filter/d1.json', skill: 'filter-skill', logPath: 'logs/f.md',
    failed: [{ path: 'filter/a.md', source: 'unit u1' }], unknown: [],
    handoff: null, handoffPath: 'filter/d1.json'
  });
  recordDeliverableOutcome({
    phase: 'filter-probe', dispatchKey: 'filter/d2.json', skill: 'filter-skill', logPath: 'logs/f.md',
    failed: [{ path: 'filter/b.md', source: 'unit u2' }], unknown: [],
    handoff: null, handoffPath: 'filter/d2.json'
  });

  const scoped = openDeliverableProblems(readHookState(), { phase: 'filter-probe', dispatch: 'filter/d1.json' });
  expect(scoped.length).toBe(1);
  expect(scoped[0].obligation).toBe('filter/a.md');

  recordAnswer(scoped[0].problem_id, 'good enough', 'accepted for probe', 'operator', { phase: 'filter-probe', enteredAt: null });
  expect(openDeliverableProblems(readHookState(), { phase: 'filter-probe' }).length).toBe(1);
});

test('unknown checks retain each finding and attempt through a scoped recheck', () => {
  const logPath: string = repoStylePath(writeTempFile('logs/unknown-attempts.md',
    `---\nskill: ${FILE_SKILL}\nresult: BOGUS\ncoverage: complete\nunits: []\ninventory: []\n---\n# Log\n`));
  const verification: ReturnType<typeof runDeliverableVerification> = runDeliverableVerification(
    logPath, routeHandoff(FILE_SKILL, 'default', {}, logPath), FILE_SKILL
  );
  expect(verification.unknown).toHaveLength(2);

  const first: Parameters<typeof recordDeliverableOutcome>[0] = {
    phase: 'unknown-attempts', dispatchKey: 'unknown/d1.json', skill: FILE_SKILL, logPath,
    failed: verification.failed, unknown: verification.unknown,
    handoff: null, handoffPath: 'unknown/d1.json'
  };
  recordDeliverableOutcome(first);
  recordDeliverableOutcome(first);
  const original: ReturnType<typeof openDeliverableProblems> = openDeliverableProblems(readHookState(), { phase: first.phase });
  expect(original).toHaveLength(2);
  expect(original.every((problem) => problem.kind === 'unknown' && !problem.acceptable)).toBe(true);

  recordDeliverableOutcome({ ...first, dispatchKey: 'unknown/d2.json' });
  const both: ReturnType<typeof openDeliverableProblems> = openDeliverableProblems(readHookState(), { phase: first.phase });
  expect(both).toHaveLength(4);
  expect(new Set(both.map((problem) => problem.evidence_revision)).size).toBe(4);

  recordDeliverableOutcome({ ...first, dispatchKey: 'unknown/d2.json', failed: [], unknown: [] });
  const remaining: ReturnType<typeof openDeliverableProblems> = openDeliverableProblems(readHookState(), { phase: first.phase });
  expect(remaining.map((problem) => problem.problem_id).sort()).toEqual(original.map((problem) => problem.problem_id).sort());
  expect(remaining.every((problem) => problem.dispatch === first.dispatchKey)).toBe(true);
});

afterAll(() => {
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});
