import { test, expect, afterAll } from 'bun:test';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { load as loadYaml } from 'js-yaml';
import { resetRepoRootCache } from '../libraries/repo-paths';
import { resetWorkspaceCache, setTestSpecRoot } from '../../../hooks/infrastructure/paths';
import { evaluateAttempt, readOutcomes } from './unit-outcomes';
import { splitStoppedBatch } from './retirement-retry';

/**
 * Mixed-batch split coverage (excluded-worker-stop U4, criterion 4): a
 * stopped batch holding selected (B) and excluded (C) units keeps exactly
 * the B units with a live `complete` disposition, retries B's other units
 * alone through the existing batch helper, and drops C units from both
 * outputs. Dispositions come from a real evaluateAttempt run.
 */

const TEMP_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'retirement-retry-'));

const withPinnedRoot = <T>(root: string, fn: () => T): T => {
  const prevProjectDir = process.env.CLAUDE_PROJECT_DIR;
  const prevSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
  process.env.CLAUDE_PROJECT_DIR = root;
  delete process.env.TAMDOMA_TEST_SPEC_ROOT;
  resetRepoRootCache();
  try {
    return fn();
  } finally {
    if (prevProjectDir === undefined) {
      delete process.env.CLAUDE_PROJECT_DIR;
    } else {
      process.env.CLAUDE_PROJECT_DIR = prevProjectDir;
    }
    if (prevSpecRoot === undefined) {
      delete process.env.TAMDOMA_TEST_SPEC_ROOT;
    } else {
      process.env.TAMDOMA_TEST_SPEC_ROOT = prevSpecRoot;
    }
    resetRepoRootCache();
  }
};

interface MixedSeed {
  root: string;
  manifestDir: string;
  manifest: Record<string, unknown>;
  retiredPaths: Set<string>;
}

function seedMixed(): MixedSeed {
  const root = fs.mkdtempSync(path.join(TEMP_ROOT, 'mixed-'));
  const manifestDir = path.join(root, 'batch');
  fs.mkdirSync(path.join(manifestDir, 'out'), { recursive: true });
  fs.mkdirSync(path.join(manifestDir, 'spec'), { recursive: true });
  fs.mkdirSync(path.join(manifestDir, 'logs'), { recursive: true });
  const manifest = {
    blueprint: 'website/local-business-website',
    output_dir: 'out',
    units: [
      { unit_id: 'b-one', unit_type: 'page', path: 'b-one.html', spec_path: 'batch/spec/b-one.json', status: 'pending' },
      { unit_id: 'b-two', unit_type: 'page', path: 'b-two.html', spec_path: 'batch/spec/b-two.json', status: 'pending' },
      { unit_id: 'c-one', unit_type: 'page', path: 'c-one.html', spec_path: 'batch/spec/c-one.json', status: 'pending' }
    ]
  };
  fs.writeFileSync(path.join(manifestDir, 'manifest.yaml'), '# mixed batch\nblueprint: website/local-business-website\noutput_dir: out\nunits:\n- unit_id: b-one\n  unit_type: page\n  path: b-one.html\n  spec_path: batch/spec/b-one.json\n  status: pending\n- unit_id: b-two\n  unit_type: page\n  path: b-two.html\n  spec_path: batch/spec/b-two.json\n  status: pending\n- unit_id: c-one\n  unit_type: page\n  path: c-one.html\n  spec_path: batch/spec/c-one.json\n  status: pending\n');
  for (const name of ['b-one', 'b-two', 'c-one']) {
    fs.writeFileSync(path.join(manifestDir, 'spec', name + '.json'), JSON.stringify({ unit: name }) + '\n');
  }
  // b-two's file exists on disk but its log result is failed: presence must
  // not keep it.
  fs.writeFileSync(path.join(manifestDir, 'out', 'b-one.html'), '<html>b-one</html>');
  fs.writeFileSync(path.join(manifestDir, 'out', 'b-two.html'), '<html>b-two</html>');
  fs.writeFileSync(path.join(manifestDir, 'out', 'c-one.html'), '<html>c-one</html>');
  fs.writeFileSync(path.join(manifestDir, 'logs', 'round-1.md'), [
    '---',
    'skill: design-variant-batch',
    'result: PARTIAL',
    'coverage:',
    '  residue:',
    '    - "b-two failed: variant-builder exited non-zero"',
    'units:',
    '  - unit_id: b-one',
    '    result: done',
    '    outputs:',
    '      - batch/out/b-one.html',
    '  - unit_id: b-two',
    '    result: failed',
    '    findings:',
    '      - "variant-builder exited non-zero for b-two"',
    '  - unit_id: c-one',
    '    result: done',
    '    outputs:',
    '      - batch/out/c-one.html',
    '---',
    '',
    '# Mixed round 1',
    ''
  ].join('\n'));
  const handoff = {
    $schema: 'handoff-v1',
    id: 'retirement-retry-r1',
    mode: 'direct',
    skill: 'design-variant-batch',
    blueprint: 'website/local-business-website',
    phase: 'mockups',
    inputs: { batch_id: 1, manifest_path: 'batch/manifest.yaml', output_path: 'batch/out/' },
    verified_inputs: ['manifest_path', 'output_path'],
    outputs: { deliverable_dir: 'batch/out/', log_path: 'batch/logs/round-1.md' },
    work: {
      batchId: 'b1',
      parallel_max: 5,
      items: [
        { unit_id: 'b-one', unit_type: 'page', path: 'b-one.html', output_path: 'batch/out/b-one.html', spec_path: 'batch/spec/b-one.json' },
        { unit_id: 'b-two', unit_type: 'page', path: 'b-two.html', output_path: 'batch/out/b-two.html', spec_path: 'batch/spec/b-two.json' },
        { unit_id: 'c-one', unit_type: 'page', path: 'c-one.html', output_path: 'batch/out/c-one.html', spec_path: 'batch/spec/c-one.json' }
      ]
    }
  };
  fs.writeFileSync(path.join(manifestDir, 'handoff-r1.json'), JSON.stringify(handoff, null, 2));
  return { root, manifestDir, manifest: manifest as unknown as Record<string, unknown>, retiredPaths: new Set(['batch/out/c-one.html']) };
}

afterAll(() => {
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
});

test('stopped mixed batch keeps proven B, retries the rest alone, drops C', () => {
  const seed = seedMixed();
  const split = withPinnedRoot(seed.root, () => {
    const outcomes = evaluateAttempt(path.join(seed.manifestDir, 'handoff-r1.json'), path.join(seed.manifestDir, 'logs', 'round-1.md'));
    expect(outcomes.map((outcome) => outcome.unit_id + ':' + outcome.disposition).sort()).toEqual([
      'b-one:complete',
      'b-two:failed',
      'c-one:complete'
    ]);
    const store = readOutcomes(seed.manifestDir);
    expect(Object.keys(store.requests).length).toBe(1);
    return splitStoppedBatch({
      manifestDir: seed.manifestDir,
      manifest: loadYaml(fs.readFileSync(path.join(seed.manifestDir, 'manifest.yaml'), 'utf8')) as Record<string, unknown>,
      batchUnitIds: ['b-one', 'b-two', 'c-one'],
      outdirRel: 'batch/out',
      retiredPaths: seed.retiredPaths
    });
  });
  expect(split.kept).toEqual(['b-one']);
  expect(split.retired).toEqual(['c-one']);
  expect(split.retryItems.map((item) => item.unit_id)).toEqual(['b-two']);
  expect(split.retryItems[0].output_path).toBe('batch/out/b-two.html');
  // C appears in neither output.
  expect(JSON.stringify(split.retryItems)).not.toContain('c-one');
});

test('split refuses until the batch stop is confirmed', () => {
  const seed = seedMixed();
  withPinnedRoot(seed.root, () => {
    evaluateAttempt(path.join(seed.manifestDir, 'handoff-r1.json'), path.join(seed.manifestDir, 'logs', 'round-1.md'));
  });
  const specRoot = path.join(seed.root, '.spec');
  fs.mkdirSync(path.join(specRoot, 'orchestrator'), { recursive: true });
  fs.writeFileSync(path.join(specRoot, 'config.md'), '---\nmode: direct\nstarted: null\n---\n');
  const prevProjectDir = process.env.CLAUDE_PROJECT_DIR;
  const prevSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
  process.env.CLAUDE_PROJECT_DIR = seed.root;
  process.env.TAMDOMA_TEST_SPEC_ROOT = specRoot;
  resetRepoRootCache();
  try {
    const { recordTermination, invalidateCache } = require('../../../hooks/infrastructure/hook-state');
    const manifest = loadYaml(fs.readFileSync(path.join(seed.manifestDir, 'manifest.yaml'), 'utf8')) as Record<string, unknown>;
    const args = {
      manifestDir: seed.manifestDir,
      manifest,
      batchUnitIds: ['b-one', 'b-two', 'c-one'],
      outdirRel: 'batch/out',
      retiredPaths: seed.retiredPaths,
      batchWindowKey: 'batch/handoff-r1.json'
    };
    expect(() => splitStoppedBatch(args)).toThrow('no confirmed termination');
    recordTermination('batch/handoff-r1.json', {
      dispatch_id: 'batch/handoff-r1.json',
      task_id: 'task-mixed',
      stopped_at: new Date().toISOString(),
      confirmed: true
    });
    invalidateCache();
    const split = splitStoppedBatch(args);
    expect(split.kept).toEqual(['b-one']);
    expect(split.retryItems.map((item) => item.unit_id)).toEqual(['b-two']);
  } finally {
    if (prevProjectDir === undefined) {
      delete process.env.CLAUDE_PROJECT_DIR;
    } else {
      process.env.CLAUDE_PROJECT_DIR = prevProjectDir;
    }
    if (prevSpecRoot === undefined) {
      delete process.env.TAMDOMA_TEST_SPEC_ROOT;
    } else {
      process.env.TAMDOMA_TEST_SPEC_ROOT = prevSpecRoot;
    }
    resetRepoRootCache();
    resetWorkspaceCache();
  }
});

test('retry-alone dispatch passes admission while C still refuses', () => {
  const seed = seedMixed();
  const specRoot = path.join(seed.root, '.spec');
  fs.mkdirSync(path.join(specRoot, 'orchestrator'), { recursive: true });
  fs.mkdirSync(path.join(specRoot, 'workspaces', 'ws', 'orchestrator'), { recursive: true });
  fs.writeFileSync(path.join(specRoot, 'config.md'), '---\nmode: direct\nstarted: null\n---\n');
  fs.writeFileSync(path.join(specRoot, 'orchestrator', 'state.md'), '---\nworkspace: ws\n---\n');
  fs.writeFileSync(path.join(specRoot, 'workspaces', 'ws', 'orchestrator', 'state.md'), '---\nmode: blueprint\nretired_designs:\n  - {"path": "batch/out/c-one.html", "retired_at": "2026-10-08T00:00:00.000Z"}\n---\n');
  const prevProjectDir = process.env.CLAUDE_PROJECT_DIR;
  const prevSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
  process.env.CLAUDE_PROJECT_DIR = seed.root;
  process.env.TAMDOMA_TEST_SPEC_ROOT = specRoot;
  setTestSpecRoot(specRoot);
  resetRepoRootCache();
  resetWorkspaceCache();
  try {
    const { validateRetiredDispatch } = require('../../../hooks/validation/validate-orchestrator-work');
    const retryHandoff = {
      id: 'retry-alone', skill: 'test', inputs: {},
      outputs: { log_path: 'batch/logs/r2.md' },
      work: { items: [{ unit_id: 'b-two', output_path: 'batch/out/b-two.html' }] }
    };
    expect(validateRetiredDispatch('h2', retryHandoff).allowed).toBe(true);
    const excludedHandoff = {
      id: 'retry-c', skill: 'test', inputs: {},
      outputs: { log_path: 'batch/logs/r2c.md' },
      work: { items: [{ unit_id: 'c-one', output_path: 'batch/out/c-one.html' }] }
    };
    const refused = validateRetiredDispatch('h3', excludedHandoff);
    expect(refused.allowed).toBe(false);
    expect(refused.message).toContain('retired');
  } finally {
    if (prevProjectDir === undefined) {
      delete process.env.CLAUDE_PROJECT_DIR;
    } else {
      process.env.CLAUDE_PROJECT_DIR = prevProjectDir;
    }
    if (prevSpecRoot === undefined) {
      delete process.env.TAMDOMA_TEST_SPEC_ROOT;
    } else {
      process.env.TAMDOMA_TEST_SPEC_ROOT = prevSpecRoot;
    }
    resetRepoRootCache();
    resetWorkspaceCache();
  }
});
