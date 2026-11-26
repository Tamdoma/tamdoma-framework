import { afterAll, describe, expect, test } from 'bun:test';
import * as fs from 'fs';
import * as path from 'path';
import { createTempProjectRoot } from './harness/temp-project-root';
import type { LogFactsWrite } from '../infrastructure/log-facts';

const SOURCE_ROOT = process.cwd();
const tempRoot = createTempProjectRoot('log-facts-');
const TEMP_ROOT = tempRoot.root;

const {
  UnresolvedLogFacts,
  contextFromHandoff,
  logFactsContextForLogPath,
  parseLogFacts,
  readLogFacts,
  renderLogFactsContract,
  sidecarPathFor,
  writeLogFacts
} = require('../infrastructure/log-facts') as typeof import('../infrastructure/log-facts');
const {
  closeDeclaredOutputWindow,
  openDeclaredOutputWindow,
  readHookState
} = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
const {
  normalizeRepoRelative: normalizePath,
  rootSpecPath
} = require('../infrastructure/paths') as typeof import('../infrastructure/paths');

afterAll(() => {
  tempRoot.cleanup();
});

const CONTEXT = {
  skill: 'test-batch-worker',
  route: 'whole-skill',
  entries: [],
  unit_ids: ['u1', 'u2']
};

const FACTS_LOG = `---
skill: test-batch-worker
result: DONE
coverage: complete
units:
  - unit_id: u1
    result: done
    outputs:
      - /.spec/testing/deliverables/run/u1.md
    findings:
      - u1 finding
  - unit_id: u2
    result: failed
    outputs: []
    findings:
      - u2 broke
inventory:
  - /.spec/testing/deliverables/run/extra.md
local_plans:
  - part/alpha
status: success
---

# Free prose body

Route: ignored
Coverage: ignored
## Summary is not special anymore
`;

function factsLog(frontmatter: string, body = '# body\n'): string {
  return `---\n${frontmatter}\n---\n${body}`;
}

function expectUnresolved(content: string, context: typeof CONTEXT | null, needles: string[]): void {
  try {
    parseLogFacts(content, context);
    throw new Error('expected UnresolvedLogFacts, parse succeeded');
  } catch (error) {
    expect(error instanceof UnresolvedLogFacts, `expected UnresolvedLogFacts, got ${error}`).toBe(true);
    const failure = error as InstanceType<typeof UnresolvedLogFacts>;
    for (const needle of needles) {
      expect(failure.message.includes(needle), `message names ${needle}: ${failure.message}`).toBe(true);
    }
  }
}

// local_plans ids used by tests must resolve to subroutine files of
// test-batch-worker under the temp root.
const SUBROUTINES_DIR = path.join(TEMP_ROOT, '.claude', 'skills', 'test-batch-worker', 'subroutines');
fs.mkdirSync(path.join(SUBROUTINES_DIR, 'part'), { recursive: true });
fs.writeFileSync(path.join(SUBROUTINES_DIR, 'part', 'alpha.md'), 'x', 'utf8');

describe('criterion 1: facts frontmatter parses, body ignored', () => {
  test('full facts log yields all fields', () => {
    const facts = parseLogFacts(FACTS_LOG, CONTEXT);
    expect(facts.skill).toBe('test-batch-worker');
    expect(facts.outcome).toBe('DONE');
    expect(facts.coverage).toEqual({ kind: 'complete' });
    expect(facts.units).toEqual([
      { unit_id: 'u1', result: 'done', outputs: ['/.spec/testing/deliverables/run/u1.md'], findings: ['u1 finding'] },
      { unit_id: 'u2', result: 'failed', outputs: [], findings: ['u2 broke'] }
    ]);
    expect(facts.inventory).toEqual(['/.spec/testing/deliverables/run/extra.md']);
    expect(facts.local_plans).toEqual(['part/alpha']);
  });

  test('optional keys default to empty arrays', () => {
    const facts = parseLogFacts(
      factsLog('skill: test-batch-worker\nresult: DONE\ncoverage: complete'),
      null
    );
    expect(facts.units).toEqual([]);
    expect(facts.inventory).toEqual([]);
    expect(facts.local_plans).toEqual([]);
  });
});

describe('criterion 2: missing or empty coverage is unresolved naming fact and repair', () => {
  test('facts log missing coverage', () => {
    expectUnresolved(
      factsLog('skill: test-batch-worker\nresult: DONE\nunits: []'),
      null,
      ['coverage']
    );
  });

  test('facts log with empty coverage value', () => {
    expectUnresolved(
      factsLog('skill: test-batch-worker\nresult: DONE\ncoverage:\nunits: []'),
      null,
      ['coverage']
    );
  });

  test('residue without obligations', () => {
    expectUnresolved(
      factsLog('skill: test-batch-worker\nresult: PARTIAL\ncoverage:\n  residue: []'),
      null,
      ['residue']
    );
  });

  test('residue form carries obligations', () => {
    const facts = parseLogFacts(
      factsLog('skill: test-batch-worker\nresult: PARTIAL\ncoverage:\n  residue:\n    - header checks\n    - footer checks'),
      null
    );
    expect(facts.coverage).toEqual({ kind: 'residue', obligations: ['header checks', 'footer checks'] });
  });
});

describe('criterion 3: contradictions and outcome vocabulary', () => {
  test('coverage complete with result PARTIAL names both facts', () => {
    expectUnresolved(
      factsLog('skill: s\nresult: PARTIAL\ncoverage: complete'),
      null,
      ['coverage', 'PARTIAL']
    );
  });

  test('status disagreeing with result names both facts', () => {
    expectUnresolved(
      factsLog('skill: s\nresult: DONE\nstatus: failed\ncoverage: complete'),
      null,
      ['result', 'failed']
    );
  });

  test('result FAILED with complete coverage parses (ran everything, failed)', () => {
    const facts = parseLogFacts(
      factsLog('skill: s\nresult: FAILED\nstatus: failed\ncoverage: complete'),
      null
    );
    expect(facts.outcome).toBe('FAILED');
    expect(facts.coverage).toEqual({ kind: 'complete' });
  });

  // halt-record: the halt fact is optional, rides only on FAILED, and
  // carries the halt code skill-completion reports.
  test('result FAILED carrying a halt code parses the halt fact', () => {
    const facts = parseLogFacts(
      factsLog('skill: s\nresult: FAILED\ncoverage: complete\nhalt: SITE_REVIEW_MISSING'),
      null
    );
    expect(facts.outcome).toBe('FAILED');
    expect(facts.halt).toBe('SITE_REVIEW_MISSING');
  });

  test('halt on a non-FAILED result names both facts', () => {
    expectUnresolved(
      factsLog('skill: s\nresult: DONE\ncoverage: complete\nhalt: SITEMAP_PAGE_MISSING'),
      null,
      ['halt', 'FAILED']
    );
  });

  test('empty halt value is unresolved naming halt', () => {
    expectUnresolved(
      factsLog('skill: s\nresult: FAILED\ncoverage: complete\nhalt:'),
      null,
      ['halt']
    );
  });

  test('coverage residue without result PARTIAL names both facts', () => {
    expectUnresolved(
      factsLog('skill: s\nresult: DONE\ncoverage:\n  residue: [ob]'),
      null,
      ['coverage', 'PARTIAL']
    );
  });

  test('result read case-insensitively and trimmed', () => {
    const facts = parseLogFacts(
      factsLog('skill: s\nresult: " partial "\ncoverage:\n  residue: [ob]'),
      null
    );
    expect(facts.outcome).toBe('PARTIAL');
  });

  test('result outside DONE|PARTIAL|FAILED is unresolved', () => {
    expectUnresolved(
      factsLog('skill: s\nresult: MAYBE\ncoverage: complete'),
      null,
      ['result']
    );
  });
});

describe('criterion 4: context checks', () => {
  test('skill mismatch throws naming skills', () => {
    expectUnresolved(FACTS_LOG, { ...CONTEXT, skill: 'other-skill' }, ['other-skill', 'test-batch-worker']);
  });

  test('missing unit id throws naming it', () => {
    expectUnresolved(
      FACTS_LOG,
      { ...CONTEXT, unit_ids: ['u1', 'u2', 'u3'] },
      ['u3']
    );
  });

  test('extra unit id throws naming it', () => {
    const extra = factsLog(
      'skill: test-batch-worker\nresult: DONE\ncoverage: complete\nunits:\n  - { unit_id: u1, result: done }\n  - { unit_id: u2, result: done }\n  - { unit_id: u9, result: done }'
    );
    expectUnresolved(extra, CONTEXT, ['u9']);
  });

  test('unit result outside done|failed|not_run throws', () => {
    const bad = factsLog(
      'skill: test-batch-worker\nresult: DONE\ncoverage: complete\nunits:\n  - { unit_id: u1, result: done }\n  - { unit_id: u2, result: partial }'
    );
    expectUnresolved(bad, CONTEXT, ['partial', 'u2']);
  });

  test('local_plans resolve flat then nested under the skill', () => {
    const skillDir = path.join(TEMP_ROOT, '.claude', 'skills', 'test-batch-worker', 'subroutines');
    fs.mkdirSync(path.join(skillDir, 'nested-plan'), { recursive: true });
    fs.writeFileSync(path.join(skillDir, 'flat-plan.md'), 'x', 'utf8');
    fs.writeFileSync(path.join(skillDir, 'nested-plan', 'SKILL.md'), 'x', 'utf8');
    const log = factsLog(
      'skill: test-batch-worker\nresult: DONE\ncoverage: complete\nunits:\n  - { unit_id: u1, result: done }\n  - { unit_id: u2, result: done }\nlocal_plans: [flat-plan, nested-plan]'
    );
    expect(parseLogFacts(log, CONTEXT).local_plans).toEqual(['flat-plan', 'nested-plan']);
    expectUnresolved(
      log.replace('flat-plan, nested-plan', 'flat-plan, ghost-plan'),
      CONTEXT,
      ['ghost-plan']
    );
  });

  test('local_plans resolve under the batch.parent skill when not under the dispatched skill', () => {
    const skillsDir = path.join(TEMP_ROOT, '.claude', 'skills');
    fs.mkdirSync(path.join(skillsDir, 'test-batch-child'), { recursive: true });
    fs.writeFileSync(
      path.join(skillsDir, 'test-batch-child', 'SKILL.md'),
      '---\nname: test-batch-child\nargument-kind: none\nbatch:\n  parent: test-batch-parent\n---\n# child\n',
      'utf8'
    );
    fs.mkdirSync(path.join(skillsDir, 'test-batch-parent', 'subroutines', 'targeted'), { recursive: true });
    fs.writeFileSync(path.join(skillsDir, 'test-batch-parent', 'subroutines', 'targeted', 'page-kind-home.md'), 'x', 'utf8');
    const childContext = { ...CONTEXT, skill: 'test-batch-child' };
    const log = factsLog(
      'skill: test-batch-child\nresult: DONE\ncoverage: complete\nunits:\n  - { unit_id: u1, result: done }\n  - { unit_id: u2, result: done }\nlocal_plans: [targeted/page-kind-home]'
    );
    expect(parseLogFacts(log, childContext).local_plans).toEqual(['targeted/page-kind-home']);
    expectUnresolved(
      log.replace('targeted/page-kind-home', 'targeted/page-kind-ghost'),
      childContext,
      ['targeted/page-kind-ghost']
    );
  });
});

describe('criterion 5: null context skips context checks only', () => {
  test('foreign skill and unit ids pass with null context', () => {
    const facts = parseLogFacts(FACTS_LOG, null);
    expect(facts.units.map((unit) => unit.unit_id)).toEqual(['u1', 'u2']);
  });

  test('schema checks still run with null context', () => {
    expectUnresolved(
      factsLog('skill: s\nresult: BOGUS\ncoverage: complete'),
      null,
      ['result']
    );
  });
});

describe('criterion 7: logFactsContextForLogPath', () => {
  const HANDOFF_PATH = '/.spec/orchestrator/handoffs/log-facts-window.json';
  const LOG_PATH = '/.spec/testing/logs/test-batch-worker/2026-11-12-window-run.md';
  const handoff = {
    skill: 'test-batch-worker',
    mode: 'direct',
    inputs: {},
    outputs: { log_path: LOG_PATH },
    work: { items: [{ unit_id: 'u1' }, { unit_id: 'u2' }, { name: 'ignored' }] }
  };

  test('window exact_paths hit returns context from the handoff', () => {
    const handoffDisk = path.join(TEMP_ROOT, '.spec', 'orchestrator', 'handoffs', 'log-facts-window.json');
    fs.mkdirSync(path.dirname(handoffDisk), { recursive: true });
    fs.writeFileSync(handoffDisk, JSON.stringify(handoff), 'utf8');
    openDeclaredOutputWindow(normalizePath(HANDOFF_PATH), {
      handoff_path: HANDOFF_PATH,
      exact_paths: [normalizePath(LOG_PATH)],
      directory_roots: []
    }, Date.now(), {
      session_id: 'sess-1',
      skill: 'test-batch-worker',
      log_path: LOG_PATH
    });

    const context = logFactsContextForLogPath(LOG_PATH);
    expect(context).not.toBeNull();
    expect(context?.skill).toBe('test-batch-worker');
    expect(context?.route).toBeNull();
    expect(context?.entries).toEqual([]);
    expect(context?.unit_ids.sort()).toEqual(['u1', 'u2']);
  });

  test('dispatch fallback matches by log_path after the window closes', () => {
    closeDeclaredOutputWindow(normalizePath(HANDOFF_PATH));
    const context = logFactsContextForLogPath(normalizePath(LOG_PATH));
    expect(context?.skill).toBe('test-batch-worker');
    expect(context?.unit_ids.sort()).toEqual(['u1', 'u2']);
  });

  test('no match returns null', () => {
    expect(logFactsContextForLogPath('/.spec/testing/logs/none/2026-11-12-missing.md')).toBeNull();
  });
});

describe('criterion 6: readLogFacts resolves path fields and propagates', () => {
  test('reads through repo-relative and absolute forms', () => {
    const rel = '.spec/testing/logs/test-batch-worker/2026-11-12-facts.md';
    fs.mkdirSync(path.dirname(path.join(TEMP_ROOT, rel)), { recursive: true });
    fs.writeFileSync(path.join(TEMP_ROOT, rel), FACTS_LOG, 'utf8');
    expect(readLogFacts(rel, null).skill).toBe('test-batch-worker');
    expect(readLogFacts('/' + rel, null).skill).toBe('test-batch-worker');
    expect(readLogFacts(path.join(TEMP_ROOT, rel), null).skill).toBe('test-batch-worker');
  });

  test('UnresolvedLogFacts propagates unchanged', () => {
    const rel = '.spec/testing/logs/test-batch-worker/2026-11-12-bad-facts.md';
    fs.writeFileSync(path.join(TEMP_ROOT, rel), factsLog('skill: s\nresult: DONE'), 'utf8');
    try {
      readLogFacts(rel, null);
      throw new Error('expected throw');
    } catch (error) {
      expect(error instanceof UnresolvedLogFacts).toBe(true);
    }
  });
});

describe('criterion 8: old-format conversion boundary', () => {
  for (const name of ['complete', 'partial', 'failed']) {
    test(`batch-logs/${name}.md converts to facts`, () => {
      const content = fs.readFileSync(
        path.join(SOURCE_ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'batch-logs', `${name}.md`),
        'utf8'
      );
      const facts = parseLogFacts(content, { ...CONTEXT, unit_ids: [] });
      expect(facts.skill).toBe('test-batch-worker');
      if (name === 'complete') {
        expect(facts.outcome).toBe('DONE');
        expect(facts.coverage).toEqual({ kind: 'complete' });
      }
      if (name === 'partial') {
        expect(facts.outcome).toBe('PARTIAL');
        expect(facts.coverage).toEqual({ kind: 'residue', obligations: ['header checks'] });
      }
      if (name === 'failed') {
        expect(facts.outcome).toBe('FAILED');
        expect(facts.coverage).toEqual({ kind: 'complete' });
      }
    });
  }

  test('units derive from Written units and Failed lines against context ids', () => {
    const old = `---
skill: test-batch-worker
status: partial
result: PARTIAL
---
# Log
Route: local-plan: part/alpha
## Summary
Ran two of three units.
Coverage: residue: u3 not attempted
## Units
- Written units: u1 -> /.spec/out/u1.md
- Failed: u2: boom
`;
    const facts = parseLogFacts(old, { ...CONTEXT, unit_ids: ['u1', 'u2', 'u3'] });
    expect(facts.local_plans).toEqual(['part/alpha']);
    expect(facts.units).toEqual([
      { unit_id: 'u1', result: 'done', outputs: ['/.spec/out/u1.md'], findings: [] },
      { unit_id: 'u2', result: 'failed', outputs: [], findings: ['boom'] },
      { unit_id: 'u3', result: 'not_run', outputs: [], findings: [] }
    ]);
  });

  test('#136-style compact batch body is neither format', () => {
    const compact = `# Batch 7 Execution Log
Route: whole-skill
Turns: 2
- Units assigned: 3
- Written: 2
- Failed: 1 (u2: boom)
- Written units: u1 -> /out/u1.md
`;
    expectUnresolved(compact, null, ['neither']);
  });

  test('script-lane JSON status logs convert at the boundary', () => {
    const done = parseLogFacts(JSON.stringify({ status: 'completed', gate: 'x' }), null);
    expect(done.outcome).toBe('DONE');
    expect(done.coverage).toEqual({ kind: 'complete' });
    const failed = parseLogFacts(JSON.stringify({ status: 'failed', halt_code: 'X' }), null);
    expect(failed.outcome).toBe('FAILED');
    expect(failed.coverage).toEqual({ kind: 'complete' });
    const partial = parseLogFacts(JSON.stringify({ status: 'partial' }), null);
    expect(partial.outcome).toBe('PARTIAL');
    expect(partial.coverage.kind).toBe('residue');
    // A JSON log carries no skill name, so a non-null context rejects it.
    expect(() => parseLogFacts(JSON.stringify({ status: 'completed' }), CONTEXT)).toThrow(UnresolvedLogFacts);
    // JSON without a status/verdict signal stays unresolved.
    expectUnresolved(JSON.stringify({ note: 'no signal' }), null, ['neither']);
  });

  test('neither-format string throws naming the format', () => {
    expectUnresolved('# just prose\nnothing structured', null, ['neither']);
  });
});

describe('writer: writeLogFacts', () => {
  const HANDOFF_PATH = '/.spec/orchestrator/handoffs/writer-dispatch.json';

  const seedDispatch = (unitIds: string[], logPath: string): void => {
    const handoff = {
      skill: 'dev-cf-pages-deploy',
      mode: 'direct',
      inputs: {},
      outputs: { log_path: logPath },
      ...(unitIds.length === 0 ? {} : { work: { items: unitIds.map((id) => ({ unit_id: id })) } })
    };
    const handoffDisk = rootSpecPath('orchestrator', 'handoffs', 'writer-dispatch.json');
    fs.mkdirSync(path.dirname(handoffDisk), { recursive: true });
    fs.writeFileSync(handoffDisk, JSON.stringify(handoff), 'utf8');
    openDeclaredOutputWindow(normalizePath(HANDOFF_PATH), {
      handoff_path: HANDOFF_PATH,
      exact_paths: [normalizePath(logPath)],
      directory_roots: []
    }, Date.now(), {
      session_id: 'sess-writer',
      skill: 'dev-cf-pages-deploy',
      log_path: logPath
    });
  };

  test('writeLogFacts renders facts that parse back through the dispatch-context reader', async () => {
    const logPath = path.join(TEMP_ROOT, 'writer-roundtrip.log');
    seedDispatch(['u1'], logPath);
    await writeLogFacts(logPath, {
      skill: 'dev-cf-pages-deploy',
      outcome: 'DONE',
      coverage: { kind: 'complete' },
      units: [{ unit_id: 'u1', result: 'done', outputs: ['/.spec/out/u1.md'], findings: ['edge: μ handled'] }],
      inventory: ['/.spec/out/u1.md'],
      local_plans: []
    } satisfies LogFactsWrite, '# Run log\n', 'writer-dispatch');
    const facts = readLogFacts(logPath, logFactsContextForLogPath(logPath));
    expect(facts.skill).toBe('dev-cf-pages-deploy');
    expect(facts.outcome).toBe('DONE');
    expect(facts.coverage).toEqual({ kind: 'complete' });
    expect(facts.units).toEqual([
      { unit_id: 'u1', result: 'done', outputs: ['/.spec/out/u1.md'], findings: ['edge: μ handled'] }
    ]);
    expect(facts.inventory).toEqual(['/.spec/out/u1.md']);
    expect(facts.local_plans).toEqual([]);
  });

  test('writeLogFacts refuses contradictory facts and writes nothing', async () => {
    const logPath = path.join(TEMP_ROOT, 'writer-refused.log');
    seedDispatch([], logPath);
    await expect(writeLogFacts(logPath, {
      skill: 'dev-cf-pages-deploy',
      outcome: 'PARTIAL',
      coverage: { kind: 'complete' },
      units: [],
      inventory: [],
      local_plans: []
    } satisfies LogFactsWrite, '# Run log\n', 'writer-dispatch')).rejects.toThrow(UnresolvedLogFacts);
    expect(fs.existsSync(logPath)).toBe(false);
  });

  test('writeLogFacts refuses units that do not match the dispatch context', async () => {
    const logPath = path.join(TEMP_ROOT, 'writer-units-refused.log');
    seedDispatch(['u1'], logPath);
    await expect(writeLogFacts(logPath, {
      skill: 'dev-cf-pages-deploy',
      outcome: 'DONE',
      coverage: { kind: 'complete' },
      units: [],
      inventory: [],
      local_plans: []
    } satisfies LogFactsWrite, '# Run log\n', 'writer-dispatch')).rejects.toThrow(/missing unit ids/);
    expect(fs.existsSync(logPath)).toBe(false);
  });

  test('writeLogFacts emits a halt fact that parses back and refuses halt on DONE', async () => {
    const logPath = path.join(TEMP_ROOT, 'writer-halt.log');
    seedDispatch([], logPath);
    await writeLogFacts(logPath, {
      skill: 'dev-cf-pages-deploy',
      outcome: 'FAILED',
      coverage: { kind: 'complete' },
      halt: 'SITEMAP_PAGE_MISSING',
      units: [],
      inventory: [],
      local_plans: []
    } satisfies LogFactsWrite, 'HALT: SITEMAP_PAGE_MISSING: missing page\n', 'writer-dispatch');
    const facts = readLogFacts(logPath, logFactsContextForLogPath(logPath));
    expect(facts.outcome).toBe('FAILED');
    expect(facts.halt).toBe('SITEMAP_PAGE_MISSING');
    expect(fs.readFileSync(sidecarPathFor(logPath), 'utf8')).toContain('halt: SITEMAP_PAGE_MISSING');

    const donePath = path.join(TEMP_ROOT, 'writer-halt-done.log');
    seedDispatch([], donePath);
    await expect(writeLogFacts(donePath, {
      skill: 'dev-cf-pages-deploy',
      outcome: 'DONE',
      coverage: { kind: 'complete' },
      halt: 'SITEMAP_PAGE_MISSING',
      units: [],
      inventory: [],
      local_plans: []
    } satisfies LogFactsWrite, '# Run log\n', 'writer-dispatch')).rejects.toThrow(UnresolvedLogFacts);
    expect(fs.existsSync(donePath)).toBe(false);
  });
});

describe('script-outcome-sidecar: the sidecar is the script outcome home', () => {
  const HANDOFF_ID = '2026-11-25T22-00-00Z__sidecar-dispatch';
  const SIDECAR_HANDOFF_PATH = '/.spec/orchestrator/handoffs/sidecar-writer.json';

  // Same seeding shape as the writer describe above, with the handoff id
  // real dispatches always carry.
  const seedSidecarDispatch = (logPath: string, handoffId: string = HANDOFF_ID): void => {
    const handoff = {
      id: handoffId,
      skill: 'dev-cf-pages-deploy',
      mode: 'direct',
      inputs: {},
      outputs: { log_path: logPath }
    };
    const handoffDisk = rootSpecPath('orchestrator', 'handoffs', 'sidecar-writer.json');
    fs.mkdirSync(path.dirname(handoffDisk), { recursive: true });
    fs.writeFileSync(handoffDisk, JSON.stringify(handoff), 'utf8');
    openDeclaredOutputWindow(normalizePath(SIDECAR_HANDOFF_PATH), {
      handoff_path: SIDECAR_HANDOFF_PATH,
      exact_paths: [normalizePath(logPath)],
      directory_roots: []
    }, Date.now(), {
      session_id: 'sess-sidecar',
      skill: 'dev-cf-pages-deploy',
      log_path: logPath
    });
  };

  const SIDECAR_FACTS = {
    skill: 'dev-cf-pages-deploy',
    outcome: 'DONE',
    coverage: { kind: 'complete' },
    units: [],
    inventory: [],
    local_plans: []
  } satisfies LogFactsWrite;

  test('writeLogFacts stamps the sidecar with the handoff id and writes the log without facts frontmatter', async () => {
    const logPath = path.join(TEMP_ROOT, 'sidecar-roundtrip.log');
    seedSidecarDispatch(logPath);
    await writeLogFacts(logPath, SIDECAR_FACTS, '# free body\n', HANDOFF_ID);
    const written = fs.readFileSync(logPath, 'utf8');
    expect(written.includes('coverage:'), 'the log body carries no facts frontmatter').toBe(false);
    expect(written.startsWith('---'), 'no frontmatter block opens the log').toBe(false);
    const sidecar = sidecarPathFor(logPath);
    expect(fs.existsSync(sidecar), 'sidecar written beside the log').toBe(true);
    const sidecarText = fs.readFileSync(sidecar, 'utf8');
    expect(sidecarText).toContain('handoff_id: ' + HANDOFF_ID);
    expect(sidecarText).toContain('result: DONE');
    expect(sidecarText).toContain('coverage: complete');
  });

  test('readLogFacts reads the sidecar even when the log body carries contradicting prose', async () => {
    const logPath = path.join(TEMP_ROOT, 'sidecar-read.log');
    seedSidecarDispatch(logPath);
    await writeLogFacts(logPath, SIDECAR_FACTS, '# notes\n', HANDOFF_ID);
    // An agent rewrite of the whole file, carrying residue-shaped text and a
    // HALT line: with no facts frontmatter anywhere, the facts can only come
    // from the sidecar.
    fs.writeFileSync(logPath, '# session notes\n\ncoverage:\n  residue: [agent note]\nHALT: FAKE_AGENT_LINE\n');
    const facts = readLogFacts(logPath, logFactsContextForLogPath(logPath));
    expect(facts.outcome).toBe('DONE');
    expect(facts.coverage).toEqual({ kind: 'complete' });
  });

  test('readLogFacts refuses a sidecar whose handoff id differs from the dispatch naming both ids', async () => {
    const logPath = path.join(TEMP_ROOT, 'sidecar-mismatch.log');
    seedSidecarDispatch(logPath, HANDOFF_ID);
    await writeLogFacts(logPath, SIDECAR_FACTS, '# notes\n', HANDOFF_ID);
    fs.writeFileSync(logPath, '# session notes\n');
    const mismatched = { skill: 'dev-cf-pages-deploy', route: null, entries: [], unit_ids: [], handoff_id: 'other-dispatch-99' };
    try {
      readLogFacts(logPath, mismatched);
      throw new Error('expected UnresolvedLogFacts, read succeeded');
    } catch (error) {
      expect(error instanceof UnresolvedLogFacts, 'expected UnresolvedLogFacts, got ' + error).toBe(true);
      const message = (error as InstanceType<typeof UnresolvedLogFacts>).message;
      expect(message.includes(HANDOFF_ID), 'message names the sidecar id: ' + message).toBe(true);
      expect(message.includes('other-dispatch-99'), 'message names the dispatch id: ' + message).toBe(true);
    }
  });

  test('a matching handoff id parses; a null context reads without comparison', async () => {
    const logPath = path.join(TEMP_ROOT, 'sidecar-match.log');
    seedSidecarDispatch(logPath, HANDOFF_ID);
    await writeLogFacts(logPath, SIDECAR_FACTS, '# notes\n', HANDOFF_ID);
    fs.writeFileSync(logPath, '# session notes\n');
    const matched = { skill: 'dev-cf-pages-deploy', route: null, entries: [], unit_ids: [], handoff_id: HANDOFF_ID };
    expect(readLogFacts(logPath, matched).outcome).toBe('DONE');
    expect(readLogFacts(logPath, null).outcome).toBe('DONE');
  });

  test('a mismatched sidecar names both ids even when the dispatch skill differs', async () => {
    const logPath = path.join(TEMP_ROOT, 'sidecar-cross-skill.log');
    seedSidecarDispatch(logPath);
    await writeLogFacts(logPath, SIDECAR_FACTS, '# notes\n', HANDOFF_ID);
    fs.writeFileSync(logPath, '# session notes\n');
    // A retry under a different gate: another skill and another id. The
    // criterion's guard is the handoff id, so the refusal must name both ids
    // even when the skill check would fire first. Before the fix the skill
    // contradiction preempted the id comparison and only the two skill names
    // appeared.
    const otherDispatch = { skill: 'test-audit-satellite-network', route: null, entries: [], unit_ids: [], handoff_id: 'network-review-verify-gate-2' };
    try {
      readLogFacts(logPath, otherDispatch);
      throw new Error('expected UnresolvedLogFacts, read succeeded');
    } catch (error) {
      expect(error instanceof UnresolvedLogFacts, 'expected UnresolvedLogFacts, got ' + error).toBe(true);
      if (error instanceof UnresolvedLogFacts) {
        expect(error.message).toContain(HANDOFF_ID);
        expect(error.message).toContain('network-review-verify-gate-2');
      }
    }
  });

  test('a malformed sidecar is unresolved and never falls through to the log body', async () => {
    const logPath = path.join(TEMP_ROOT, 'sidecar-malformed.log');
    seedSidecarDispatch(logPath);
    await writeLogFacts(logPath, SIDECAR_FACTS, '# notes\n', HANDOFF_ID);
    fs.writeFileSync(sidecarPathFor(logPath), 'skill: dev-cf-pages-deploy\nresult: BOGUS\ncoverage: complete\nhandoff_id: ' + HANDOFF_ID + '\n');
    try {
      readLogFacts(logPath, null);
      throw new Error('expected UnresolvedLogFacts, read succeeded');
    } catch (error) {
      expect(error instanceof UnresolvedLogFacts, 'expected UnresolvedLogFacts, got ' + error).toBe(true);
    }
  });

  test('a sidecar missing handoff_id is unresolved naming the fact', async () => {
    const logPath = path.join(TEMP_ROOT, 'sidecar-noid.log');
    seedSidecarDispatch(logPath);
    await writeLogFacts(logPath, SIDECAR_FACTS, '# notes\n', HANDOFF_ID);
    fs.writeFileSync(sidecarPathFor(logPath), 'skill: dev-cf-pages-deploy\nresult: DONE\ncoverage: complete\n');
    try {
      readLogFacts(logPath, null);
      throw new Error('expected UnresolvedLogFacts, read succeeded');
    } catch (error) {
      expect(error instanceof UnresolvedLogFacts, 'expected UnresolvedLogFacts, got ' + error).toBe(true);
      expect((error as InstanceType<typeof UnresolvedLogFacts>).fact).toBe('handoff_id');
    }
  });

  test('a halt fact round-trips through the sidecar', async () => {
    const logPath = path.join(TEMP_ROOT, 'sidecar-halt.log');
    seedSidecarDispatch(logPath);
    await writeLogFacts(logPath, {
      ...SIDECAR_FACTS,
      outcome: 'FAILED',
      halt: 'VERIFY_DILUTOR_SITE_OVERLAP'
    }, 'halt_detail: VERIFY_DILUTOR_SITE_OVERLAP: detail\n', HANDOFF_ID);
    fs.writeFileSync(logPath, 'halt_detail: VERIFY_DILUTOR_SITE_OVERLAP: detail\n');
    const facts = readLogFacts(logPath, logFactsContextForLogPath(logPath));
    expect(facts.outcome).toBe('FAILED');
    expect(facts.halt).toBe('VERIFY_DILUTOR_SITE_OVERLAP');
  });

  test('a log without a sidecar parses exactly as before (agent logs unchanged)', () => {
    const facts = parseLogFacts(FACTS_LOG, null);
    expect(facts.skill).toBe('test-batch-worker');
    expect(facts.outcome).toBe('DONE');
  });
});

describe('criterion 9: contract doc matches the renderer', () => {
  test('committed log-facts-contract.md is byte-identical to renderLogFactsContract()', () => {
    const committed = fs.readFileSync(
      path.join(SOURCE_ROOT, '.claude', 'skills', '_shared', 'log-facts-contract.md'),
      'utf8'
    );
    expect(committed).toBe(renderLogFactsContract());
    expect(renderLogFactsContract()).toBe(renderLogFactsContract());
  });
});
