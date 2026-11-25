/**
 * gate-input-scope criterion tests
 *
 * c1/c2: a display-copy dispatch completes once directory args stop binding —
 * a real `check-home-display.ts` gate run plus `completeDispatch` on a
 * synthetic network fixture copied from the homepage-chain seed (scrubbed
 * domains), with `evaluateAttempt`'s unit-outcomes write and a sibling
 * home-display write under the same network root. c5: a declared artifact
 * resolving to a directory refuses as a config error naming the gate.
 * c6: every gate passing a directory-shaped argument declares `artifacts`
 * across the real configs. c7: `formatCompletionNotice` prints detail
 * verbatim — full `home-display-complete` id and the word "complete" in a
 * log-facts repair instruction.
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import { normalizeRepoRelative, resetWorkspaceCache, specPath } from '../infrastructure/paths';
import { resetRepoRootCache } from '../../skills/_shared/libraries/repo-paths';
import { invalidateCache as invalidateSkillCache, getSkillByName } from '../infrastructure/skill-registry';
import { mutateHookStateStrict, readHookState } from '../infrastructure/hook-state';
import type { SkillDispatch } from '../infrastructure/hook-state';
import { executeVerificationGates } from '../infrastructure/verification-gates';
import { completeDispatch, consumeVerificationGates, formatCompletionNotice } from '../posttool/skill-completion';
import { loadDeclaredArgTypes } from '../infrastructure/subroutine-registry';
import type { ParsedHandoff } from '../types';

const SOURCE_ROOT = process.cwd();
const SKILL = 'write-satellite-content';
const SESSION = 'sess-gate-input-scope';

// Homepage-chain seed: real providers dossier, persona, sitemap and the
// recorded display-copy output, all scrubbed to example domains.
const CHAIN = '.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain';
const NETWORK_CONFIG = '.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json';

let project: TempProjectRoot;
let previousCwd = '';
let netRoot = '';

function copySource(rel: string, dest: string): void {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(path.join(SOURCE_ROOT, rel), dest);
}

function writeRepoFile(rel: string, content: string): string {
  const absolute = path.join(project.root, rel.replace(/^\/+/, ''));
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(absolute, content);
  return absolute;
}

function seedNetwork(): void {
  netRoot = path.join(project.root, 'net');
  // The real skill is copied in (canonicalSubroutineMarkdownFiles requires a
  // real directory) while every other skills/ entry is linked, so SKILL.md
  // declarations, routes, sibling imports and the gate script run unchanged.
  const skillsDir = path.join(project.root, '.claude', 'skills');
  fs.mkdirSync(skillsDir, { recursive: true });
  const skillDir = path.join(skillsDir, SKILL);
  if (!fs.existsSync(skillDir)) {
    // Every .claude top-level entry is linked except skills/, so gate-script
    // imports into _shared, hooks, workflows and workspaces resolve.
    for (const entry of fs.readdirSync(path.join(SOURCE_ROOT, '.claude'))) {
      if (entry === 'skills') continue;
      fs.symlinkSync(path.join(SOURCE_ROOT, '.claude', entry), path.join(project.root, '.claude', entry));
    }
    for (const entry of fs.readdirSync(path.join(SOURCE_ROOT, '.claude', 'skills'))) {
      if (entry === SKILL) continue;
      fs.symlinkSync(path.join(SOURCE_ROOT, '.claude', 'skills', entry), path.join(skillsDir, entry), 'dir');
    }
    fs.cpSync(path.join(SOURCE_ROOT, '.claude', 'skills', SKILL), skillDir, { recursive: true });
  }
  copySource(`${CHAIN}/seed/00-network/providers.json`, path.join(netRoot, '00-network', 'providers.json'));
  writeRepoFile('net/00-network/homepage-design-manifest.yaml', 'units: []\n');
  for (const siteId of ['site-1', 'site-2']) {
    copySource(`${CHAIN}/seed/sites/${siteId}/01-persona/persona.json`, path.join(netRoot, siteId, '01-persona', 'persona.json'));
    copySource(`${CHAIN}/seed/sites/${siteId}/03-ia/sitemap.json`, path.join(netRoot, siteId, '03-ia', 'sitemap.json'));
    copySource(`${CHAIN}/recordings/s1-display-copy/${siteId}/04-content/home-display.json`, path.join(netRoot, siteId, '04-content', 'home-display.json'));
  }
  copySource(NETWORK_CONFIG, path.join(netRoot, 'control', 'satellite-network-config.json'));
}

function displayHandoff(logPath: string, handoffPath: string): ParsedHandoff {
  return {
    $schema: 'handoff-v1',
    id: 'display-copy-fixture-net-site-1',
    skill: SKILL,
    mode: 'direct',
    route: 'display-copy',
    inputs: {
      mode: 'display-copy',
      network_id: 'fixture-network-2026-q1',
      site_id: 'site-1',
      network_config_path: 'net/control/satellite-network-config.json',
      network_root: 'net',
      providers_path: 'net/00-network/providers.json',
      manifest_path: 'net/00-network/homepage-design-manifest.yaml',
    },
    outputs: {
      deliverable_dir: 'net/site-1/04-content/',
      log_path: logPath,
    },
    work: {
      items: [{
        unit_id: 'site-1',
        unit_type: 'site',
        path: 'net/site-1/04-content/home-display.json',
        spec_path: '',
      }],
    },
  } as ParsedHandoff;
}

function seedDispatch(label: string, handoffAbs: string, logRel: string): SkillDispatch {
  const windowKey = normalizeRepoRelative(handoffAbs);
  const dispatch: SkillDispatch = {
    session_id: SESSION,
    tool_use_id: 'tu-' + label,
    skill: SKILL,
    handoff_path: windowKey,
    log_path: logRel,
    window_key: windowKey,
    opened_at: Date.now() - 1000,
  };
  mutateHookStateStrict((state) => {
    state.skill_dispatches = state.skill_dispatches || {};
    state.skill_dispatches[dispatch.window_key] = dispatch;
  });
  return dispatch;
}

function factsLog(): string {
  return [
    '---',
    'skill: ' + SKILL,
    'result: DONE',
    'coverage: complete',
    'units:',
    '  - unit_id: site-1',
    '    result: done',
    '    outputs:',
    '      - net/site-1/04-content/home-display.json',
    'inventory: []',
    '---',
    '',
    '# Execution Log',
    '',
  ].join('\n');
}

beforeAll(() => {
  project = createTempProjectRoot('gate-input-scope-');
  previousCwd = process.cwd();
});

afterAll(() => {
  process.chdir(previousCwd);
  resetWorkspaceCache();
  resetRepoRootCache();
  invalidateSkillCache();
  project.cleanup();
});

beforeEach(() => {
  resetHookState();
  process.chdir(project.root);
  resetWorkspaceCache();
  resetRepoRootCache();
  invalidateSkillCache();
  seedNetwork();
});

function runDisplayCopyDispatch(label: string): { dispatch: SkillDispatch; handoff: ParsedHandoff; notice: string | null } {
  const logAbs = writeRepoFile('.spec/testing/logs/' + SKILL + '/' + label + '.md', factsLog());
  const handoffAbs = writeRepoFile('.spec/orchestrator/handoffs/' + label + '.json', '');
  const logRel = normalizeRepoRelative(logAbs);
  const handoff = displayHandoff(logRel, handoffAbs);
  fs.writeFileSync(handoffAbs, JSON.stringify(handoff, null, 2));
  const dispatch = seedDispatch(label, handoffAbs, logRel);
  const gateResult = executeVerificationGates({
    skillName: SKILL,
    handoff,
    phase: 'direct-mode',
    attempt: { session: dispatch.session_id, window_key: dispatch.window_key, opened_at: dispatch.opened_at },
  });
  expect(gateResult.error, 'display-copy gate must resolve and run: ' + String(gateResult.error)).toBeNull();
  const runs = Object.values(readHookState(true).gate_runs ?? {});
  const homeDisplay = runs.find((run) => run.gateId === 'home-display-complete');
  expect(homeDisplay?.outcome?.kind, 'home-display-complete must pass on the fixture: ' + JSON.stringify(runs)).toBe('passed');
  return { dispatch, handoff, notice: null };
}

describe('criterion 1: a passed display-copy dispatch completes', () => {
  test('completion writes unit outcomes and a sibling writes its own home-display.json', () => {
    const { dispatch, handoff } = runDisplayCopyDispatch('c1');
    // The sibling site's writer saves its own sidecar under the same
    // network root between the gate run and this dispatch's completion.
    const sibling = path.join(netRoot, 'site-2', '04-content', 'home-display.json');
    fs.writeFileSync(sibling, fs.readFileSync(sibling, 'utf8') + '\n');
    const notice = completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff });
    // evaluateAttempt inside completeDispatch writes
    // net/00-network/unit-outcomes.json before consumeVerificationGates.
    expect(fs.existsSync(path.join(netRoot, '00-network', 'unit-outcomes.json')), 'unit outcomes written under the network root').toBe(true);
    expect(notice, 'completion must pass once directory args stop binding').toContain('passed');
  });
});

describe('criterion 2: an edited bound artifact still blocks, naming gate and path', () => {
  test('a post-gate edit to home-display.json blocks the completion', () => {
    const { dispatch, handoff } = runDisplayCopyDispatch('c2');
    const target = path.join(netRoot, 'site-1', '04-content', 'home-display.json');
    fs.writeFileSync(target, fs.readFileSync(target, 'utf8') + '\n');
    const notice = completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff });
    expect(notice, 'a changed bound artifact must block').toContain('blocked');
  });

  test('the blocked notice names the full gate id and the changed path', () => {
    const { dispatch, handoff } = runDisplayCopyDispatch('c2-detail');
    // Isolate the gate staleness detector: earlier tests in this file share
    // the network outcome store, so the artifact edit this test makes reads
    // as post-completion drift against their recorded proofs and the
    // completion blocks on the unit outcome ahead of the gate class (the
    // leaf design's ordering). Dropping the store removes the unrelated
    // detector; the first proof of this artifact then completes in-store and
    // only the post-gate edit can block, which is the gate's own verdict.
    fs.rmSync(path.join(netRoot, '00-network', 'unit-outcomes.json'), { force: true });
    const target = path.join(netRoot, 'site-1', '04-content', 'home-display.json');
    fs.writeFileSync(target, fs.readFileSync(target, 'utf8') + '\n');
    const notice = completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff }) ?? '';
    expect(notice, 'the notice names the gate').toContain('home-display-complete');
    expect(notice, 'the notice names the bound path that changed').toContain('04-content/home-display.json');
    expect(notice, 'the stale report names the rerun command').toContain('recheck-completion.ts');
  });
});

describe('criterion 5: a declared directory artifact is a config refusal naming the gate', () => {
  const DIR_SKILL = 'test-dir-artifact';

  function seedDirArtifactSkill(): { handoff: ParsedHandoff; attempt: { session: string; window_key: string; opened_at: number } } {
    const skillDir = path.join(project.root, '.claude', 'skills', DIR_SKILL);
    fs.mkdirSync(path.join(skillDir, 'scripts'), { recursive: true });
    fs.writeFileSync(path.join(skillDir, 'SKILL.md'), [
      '---',
      'name: ' + DIR_SKILL,
      'version: "1.0.0"',
      'description: "Fixture skill for the directory-artifact refusal"',
      'argument-kind: handoff',
      'output-type: log',
      'inputs:',
      '  optional:',
      '    - key: dir_path',
      '      type: path',
      '---',
      '',
      '# ' + DIR_SKILL,
      '',
    ].join('\n'));
    fs.writeFileSync(path.join(skillDir, 'scripts', 'probe.ts'), 'process.exit(0);\n');
    fs.writeFileSync(path.join(skillDir, 'verification-gates.json'), JSON.stringify({
      $schema: 'verification-gates-v1',
      skill: DIR_SKILL,
      gates: [{
        id: 'dir-artifact-gate',
        type: 'script',
        script: 'scripts/probe.ts',
        blocking: true,
        args: ['${dir_path}'],
        artifacts: ['${dir_path}'],
      }],
    }));
    fs.mkdirSync(path.join(netRoot, 'artifact-dir'), { recursive: true });
    invalidateSkillCache();
    const handoff = {
      id: 'dir-artifact-handoff',
      skill: DIR_SKILL,
      mode: 'direct',
      inputs: { dir_path: path.join(netRoot, 'artifact-dir') },
      outputs: { log_path: 'dir-artifact-log.md' },
    } as ParsedHandoff;
    return { handoff, attempt: { session: SESSION, window_key: '.spec/dir-artifact.json', opened_at: 1 } };
  }

  test('executeVerificationGates refuses the gate naming its id', () => {
    const { handoff, attempt } = seedDirArtifactSkill();
    const result = executeVerificationGates({ skillName: DIR_SKILL, handoff, phase: 'direct-mode', attempt });
    expect(result.error, 'a directory artifact must refuse at applicability').not.toBeNull();
    expect(String(result.error), 'the refusal names the gate').toContain('dir-artifact-gate');
  });

  test('consumeVerificationGates produces the config finding naming the gate', () => {
    const { handoff, attempt } = seedDirArtifactSkill();
    const skill = getSkillByName(DIR_SKILL);
    expect(skill, 'fixture skill registered').not.toBeNull();
    const consumed = consumeVerificationGates(
      skill!, DIR_SKILL, handoff, 'direct-mode', attempt,
      { dispatchKey: null, handoffPath: null, recoveryCommand: 'review' },
      { origin: null },
    );
    const problems = readHookState(true).triage_problems ?? {};
    const checker = Object.values(problems).find((problem) => problem.kind === 'checker');
    expect(consumed.produced.length, 'the refusal produces one finding').toBe(1);
    expect(JSON.stringify(checker ?? {}), 'the finding names the gate').toContain('dir-artifact-gate');
  });
});

describe('criterion 6: every directory-argument gate declares artifacts', () => {
  test('every gate across the real verification-gates.json files carrying a directory-shaped arg declares artifacts', () => {
    const skillsRoot = path.join(SOURCE_ROOT, '.claude', 'skills');
    const violations: string[] = [];
    for (const entry of fs.readdirSync(skillsRoot, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const skillDir = path.join(skillsRoot, entry.name);
      const gatesFile = path.join(skillDir, 'verification-gates.json');
      if (!fs.existsSync(gatesFile)) continue;
      const types = loadDeclaredArgTypes(skillDir);
      const config = JSON.parse(fs.readFileSync(gatesFile, 'utf8')) as { gates?: Array<Record<string, unknown>> };
      for (const gate of config.gates ?? []) {
        const args = Array.isArray(gate.args) ? gate.args.filter((arg): arg is string => typeof arg === 'string') : [];
        const directoryShaped = args.some((arg) => {
          const pathKeys = [...arg.matchAll(/\$\{(\w+)\}/g)].filter((match) => types.get(match[1]) === 'path');
          if (pathKeys.length === 0) return false;
          const tail = arg.slice(arg.lastIndexOf('/') + 1);
          return !/\.[A-Za-z0-9]+$/.test(tail);
        });
        if (directoryShaped && !Object.prototype.hasOwnProperty.call(gate, 'artifacts')) {
          violations.push(entry.name + ' gate ' + String(gate.id ?? 'unknown'));
        }
      }
    }
    expect(violations, 'gates passing a directory argument must declare artifacts (possibly []): ' + violations.join(', ')).toEqual([]);
  });
});

describe('criterion 7: the notice prints details verbatim', () => {
  test('a blocked detail keeps the full home-display-complete gate id', () => {
    const line = formatCompletionNotice({
      outcome: 'blocked',
      skill: SKILL,
      code: 'GATE_UNRUN',
      file: null,
      field: null,
      detail: 'verification gates unrun: home-display-complete; run check-home-display.ts',
      log: null,
    });
    expect(line, 'the notice keeps the full gate id').toContain('home-display-complete');
  });

  test('a blocked detail keeps the word complete in a log-facts repair instruction', () => {
    const repair = 'coverage is missing; set coverage to "complete" or "residue: [<obligation>, ...]"';
    const line = formatCompletionNotice({
      outcome: 'blocked',
      skill: SKILL,
      code: 'LOG_FACTS_UNRESOLVED',
      file: 'log.md',
      field: 'coverage',
      detail: 'log-facts unresolved: ' + repair,
      log: 'log.md',
    });
    expect(line, 'the repair instruction survives verbatim').toContain('"complete"');
  });
});
