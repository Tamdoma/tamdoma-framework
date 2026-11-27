/**
 * MINI-BLUEPRINT ENTRY TESTS (leaf: fold-mini-blueprint-planner)
 *
 * Proves the folded typed /admin-mini-blueprint contract:
 *
 * - The skill is one positional+fork skill (argument-kind positional,
 *   context fork, user-invocable, opus at high effort, no `!` inject lines,
 *   no kit key, no output-type), and its handback label is `Plan:`, never
 *   `Log:`.
 * - The runbook's `## Plan File Location` section is the one written home of
 *   the plan-file rule. Paths built by that rule from requests holding
 *   quotes, a newline, `../` and `Plan_V2 New FAQ` pass decideSpecPath,
 *   validateOrchestratorWork (main-session and fork callers) and
 *   validateLogRoute, in the root folder and in the active-workspace folder.
 *   A workspace path with no active workspace, or with a different one, is
 *   refused by decideSpecPath; a raw `../` filename segment is refused
 *   outright, which is why the slug rule collapses it before construction.
 *   The collision suffix `-<n>` keeps the same lanes.
 * - The skill picks its folder from `.spec/orchestrator/state.md`
 *   `workspace:` and points at the runbook for the name rule instead of
 *   restating it.
 * - `## Plan Walking` in the runbook points the Design Request Walk rules at
 *   admin-mini-blueprint/SKILL.md, and the named section exists there.
 * - The resume example shows planning prose before its `phases:` block and
 *   no phase names a positional skill.
 * - orchestrator.md routes the `Plan: <path>` trigger to the runbook, and
 *   the shape contract no longer carries the inline dispatching-entry
 *   paragraph.
 */

import * as fs from 'fs';
import * as path from 'path';
import { describe, test, expect, afterAll } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';

const SOURCE_ROOT = path.resolve(__dirname, '../../..');
const ENTRY_SKILL = path.join(SOURCE_ROOT, '.claude/skills/admin-mini-blueprint/SKILL.md');
const RUNBOOK_PATH = '.claude/workflow/orchestrator/mini-blueprint-plan.md';
const RESUME_EXAMPLE_PATH = '.claude/workflow/orchestrator/resume-round-trip-example.md';
const ORCHESTRATOR_MD_PATH = '.claude/workflow/orchestrator.md';
const SHAPE_CONTRACT_PATH = '.claude/workflow/skill-shape-contract.md';
const COMMANDS_DOC = '.claude/docs/commands.md';
const LLM_DOC = '.claude/docs/llm-context.md';

const project = createTempProjectRoot('mini-blueprint-entry-');
const tempRoot = project.root;

const { decideSpecPath } = require('../validation/validate-spec-path') as typeof import('../validation/validate-spec-path');
const { validateOrchestratorWork } = require('../validation/validate-orchestrator-work') as typeof import('../validation/validate-orchestrator-work');
const { validateLogRoute } = require('../validation/validate-log-route') as typeof import('../validation/validate-log-route');
const { extractFrontmatter, isFrontmatterError } = require('../infrastructure/frontmatter-utils') as typeof import('../infrastructure/frontmatter-utils');
const { resetWorkspaceCache, setTestSpecRoot } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
const { PREFIX_TO_CATEGORY } = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');
const LOG_CATEGORIES: ReadonlySet<string> = new Set(Object.values(PREFIX_TO_CATEGORY));

function assertContains(haystack: string, needle: string, msg: string): void {
  if (!haystack.includes(needle)) {
    throw new Error(`${msg}: expected content to contain ${JSON.stringify(needle)}`);
  }
}

function readSource(relativePath: string): string {
  return fs.readFileSync(path.join(SOURCE_ROOT, relativePath), 'utf8');
}

function runbookSection(heading: string): string {
  const runbook = readSource(RUNBOOK_PATH);
  const sectionMatch = runbook.match(new RegExp(`## ${heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\n([\\s\\S]*?)(?=\\n## |$)`));
  if (!sectionMatch) {
    throw new Error(`runbook has no \`## ${heading}\` section`);
  }
  return sectionMatch[1];
}

function writeRootState(workspace: string | null): void {
  const statePath = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, `---\nworkspace: ${workspace ?? ''}\n---\n`, 'utf8');
  setTestSpecRoot(path.join(tempRoot, '.spec'));
  resetWorkspaceCache();
}

// The checker's copy of the plan-file rule the runbook owns: lowercase, each
// run outside a-z0-9 becomes one hyphen, collisions take the first free -<n>.
function planSlug(request: string): string {
  return request.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

function buildPlanPaths(request: string, workspace: string | null): string[] {
  const base = `2026-11-27-${planSlug(request)}`;
  const names = [base, `${base}-1`];
  const folder = workspace === null
    ? '.spec/user/mini-blueprint'
    : `.spec/workspaces/${workspace}/user/mini-blueprint`;
  return names.map((name) => `${folder}/${name}.md`);
}

// The needle is composed so this file never contains the literal token: the
// removal sweep over live references would otherwise flag this test's own text.
const DELETED_SKILL = ['admin', 'design', 'mini', 'blueprint'].join('-');

const WORKSPACE = 'website';
const HOSTILE_REQUESTS = [
  'add a "quoted" pricing page',
  'add a page\nwith a newline',
  '../../.spec/config.md',
  'Plan_V2 New FAQ'
];

describe('mini-blueprint-entry', () => {
  test('plan paths built by the runbook rule pass every write judge in both folders', () => {
    const section = runbookSection('Plan File Location');
    assertContains(section, '.spec/user/mini-blueprint', 'the section names the root folder');
    assertContains(section, 'workspaces/', 'the section names the workspace folder');
    assertContains(section, '-<n>', 'the section names the collision suffix rule');

    for (const workspace of [null, WORKSPACE] as Array<string | null>) {
      writeRootState(workspace);
      for (const request of HOSTILE_REQUESTS) {
        for (const built of buildPlanPaths(request, workspace)) {
          const spec = decideSpecPath(built, workspace, LOG_CATEGORIES);
          expect(spec.allowed, `decideSpecPath must allow ${built} (workspace=${workspace}): ${spec.message}`).toBe(true);

          for (const caller of [{ agentId: null }, { agentId: 'worker-fork-1' }] as const) {
            const verdict = validateOrchestratorWork('Write', {
              file_path: path.join(tempRoot, built),
              content: '# plan',
              target_exists: false
            }, caller);
            expect(
              verdict.allowed,
              `validateOrchestratorWork (${caller.agentId === null ? 'main' : 'fork'}) must allow ${built}: ${verdict.message ?? ''}`
            ).toBe(true);
          }

          const route = validateLogRoute(built, '# plan body');
          expect(route.allowed, `validateLogRoute must allow ${built}: ${route.message ?? ''}`).toBe(true);
        }
      }
    }
    writeRootState(null);
  });

  test('a workspace path is refused with no active workspace or a different one', () => {
    const foreignPath = `.spec/workspaces/other/user/mini-blueprint/2026-11-27-${planSlug('Plan_V2 New FAQ')}.md`;

    writeRootState(null);
    const noWorkspace = decideSpecPath(`.spec/workspaces/${WORKSPACE}/user/mini-blueprint/2026-11-27-add-a-page.md`, null, LOG_CATEGORIES);
    expect(noWorkspace.allowed, 'workspace path with no active workspace must be refused').toBe(false);

    writeRootState(WORKSPACE);
    const wrongWorkspace = decideSpecPath(foreignPath, WORKSPACE, LOG_CATEGORIES);
    expect(wrongWorkspace.allowed, 'workspace path for a different workspace must be refused').toBe(false);

    writeRootState(null);
  });

  test('a raw ../ filename segment is refused and the slug rule leaves none', () => {
    writeRootState(null);
    const traversal = decideSpecPath('.spec/user/mini-blueprint/2026-11-27-../../.spec/config.md.md', null, LOG_CATEGORIES);
    expect(traversal.allowed, 'decideSpecPath refuses a raw ../ segment in the filename').toBe(false);

    for (const request of HOSTILE_REQUESTS) {
      const slug = planSlug(request);
      expect(slug.includes('..'), `slug of ${JSON.stringify(request)} carries no traversal segment`).toBe(false);
      expect(/^[a-z0-9-]+$/.test(slug), `slug ${slug} is lowercase a-z0-9-hyphen only`).toBe(true);
    }
  });

  test('the skill picks its folder from state.md workspace and points at the runbook', () => {
    const skill = fs.readFileSync(ENTRY_SKILL, 'utf8');
    assertContains(skill, 'state.md', 'the skill reads .spec/orchestrator/state.md for the workspace pick');
    assertContains(skill, 'workspace:', 'the skill names the workspace: frontmatter key');
    assertContains(skill, 'mini-blueprint-plan.md', 'the skill points at the runbook');
    assertContains(skill, 'Plan File Location', 'the skill points at the runbook plan-file location section instead of restating it');
  });

  test('the folded skill is one positional fork with the planner shape', () => {
    const skill = fs.readFileSync(ENTRY_SKILL, 'utf8');
    const fm = extractFrontmatter(skill);
    expect(fm !== null && !isFrontmatterError(fm), 'frontmatter parses').toBe(true);
    const parsed = fm as Record<string, unknown>;
    expect(parsed['name']).toBe('admin-mini-blueprint');
    expect(parsed['argument-kind'], 'argument-kind is positional').toBe('positional');
    expect(parsed['context'], 'context is fork').toBe('fork');
    expect(parsed['user-invocable'], 'user-invocable is true').toBe(true);
    expect(parsed['model'], 'model is the operator-pinned opus').toBe('claude-opus-5-5');
    expect(parsed['effort'], 'effort is the operator-pinned high').toBe('high');
    expect(parsed['output-type'], 'no output-type: the plan file is no log').toBe(undefined);
    expect(parsed['kit'], 'no kit key: the quickref is folded into the body').toBe(undefined);
    const injectLines = skill.split('\n').filter((line) => /^!`/.test(line));
    expect(injectLines, 'a positional skill carries no ! inject lines').toEqual([]);

    const handbackLines = skill.split('\n').filter((line) => line.includes('Plan: <path>') || line.includes('Plan: `'));
    expect(handbackLines.length > 0, 'the skill names the Plan: <path> handback label').toBe(true);
  });

  test('the skill states the planner rules carried over from the deleted skill', () => {
    const skill = fs.readFileSync(ENTRY_SKILL, 'utf8');
    for (const needle of [
      'Phase Plan Shape',
      'Design Request Walk',
      'Walk rules',
      'parallel-with',
      'checkpoint',
      'Malformed Plan'
    ]) {
      assertContains(skill, needle, `the folded skill carries ${needle}`);
    }
    assertContains(skill, 'missing essential detail', 'the fork asks for a missing essential detail instead of guessing');
  });

  test('the runbook binds approval, edits, malformed recovery and resume to the exact plan file', () => {
    const runbook = readSource(RUNBOOK_PATH);
    const scope = runbookSection('Scope');
    assertContains(scope, 'Plan: <path>', 'the scope names the Plan: <path> trigger');
    assertContains(scope, 'admin-mini-blueprint', 'the scope names the planner skill');

    const approval = runbookSection('Plan Approval');
    assertContains(approval, 'exact parsed plan file', 'approval binds to the exact parsed plan file');

    const edit = runbookSection('Plan Edit Then Approval');
    assertContains(edit, 'new plan file', 'an edit is written to a new plan file');

    const malformed = runbookSection('Malformed Plan Recovery');
    assertContains(malformed, '/admin-mini-blueprint', 'malformed recovery re-runs the typed skill');

    const resume = runbookSection('Session-Crash Resume');
    assertContains(resume, 'never pick the newest file', 'resume never picks the newest file');

    const parsing = runbook.split('## Plan Parsing')[1]?.split('\n## ')[0] ?? '';
    expect(parsing !== '', 'runbook has a Plan Parsing section').toBe(true);
    assertContains(parsing, 'exact plan path', 'Plan Parsing opens the exact plan path');
  });

  test('## Plan Walking points the Design Request Walk at admin-mini-blueprint/SKILL.md and the section exists there', () => {
    const runbook = readSource(RUNBOOK_PATH);
    const walking = runbook.split('## Plan Walking')[1]?.split('\n## ')[0] ?? '';
    expect(walking !== '', 'runbook has a Plan Walking section').toBe(true);
    assertContains(walking, 'draft --mode direct', 'every walk phase handoff is drafted through draft --mode direct');
    assertContains(walking, 'Design Request Walk', 'the Design Request Walk exception is named');
    assertContains(walking, 'admin-mini-blueprint/SKILL.md', 'the walk rules point at the folded skill');
    expect(walking.includes(DELETED_SKILL), 'no walk-rules pointer names the deleted skill').toBe(false);
    assertContains(walking, 'repairs: []', 'a walk review closes on a fresh run that writes repairs: []');
    assertContains(walking, 'Repair Lane', 'the close rule points at parallel.md Repair Lane');
    assertContains(walking, 'auto-advances after deterministic verification passes', 'the auto-advance claim survives for non-review phases');
    const autoLine = runbook.split('\n').find((l) => l.includes('auto-advances after deterministic verification passes')) ?? '';
    expect(autoLine, 'the auto-advance claim names which phases it covers: ' + autoLine).toMatch(/non-review|non-repair|except/i);

    const skill = fs.readFileSync(ENTRY_SKILL, 'utf8');
    const walkSection = skill.match(/## Design Request Walk\n([\s\S]*?)(?=\n## |$)/);
    expect(walkSection !== null, 'admin-mini-blueprint/SKILL.md carries the Design Request Walk section').toBe(true);
    assertContains(walkSection?.[1] ?? '', 'Walk rules', 'the named section exists with its walk rules');
  });

  test('the resume example shows planning before its phases block and no phase names a positional skill', () => {
    const example = readSource(RESUME_EXAMPLE_PATH);
    const section = example.split('## Mini-Blueprint')[1] ?? '';
    expect(section !== '', 'resume example has a Mini-Blueprint section').toBe(true);
    const fenceIndex = section.indexOf('phases:');
    expect(fenceIndex > 0, 'the example carries a phases: block').toBe(true);
    const before = section.slice(0, fenceIndex);
    assertContains(before, 'Plan:', 'planning prose precedes the phases block with the handback label');
    assertContains(before, 'admin-mini-blueprint', 'planning prose names the typed skill');

    const yamlMatch = section.match(/```yaml\n([\s\S]*?)```/);
    expect(yamlMatch !== null, 'the example carries one fenced yaml block').toBe(true);
    const phaseSkills = [...(yamlMatch?.[1] ?? '').matchAll(/^\s*skill:\s*([a-z0-9-]+)\s*$/gm)].map((match) => match[1]);
    expect(phaseSkills.length > 0, 'the example names phase skills').toBe(true);
    for (const skillName of phaseSkills) {
      const skillFile = path.join(SOURCE_ROOT, '.claude/skills', skillName, 'SKILL.md');
      expect(fs.existsSync(skillFile), `phase skill ${skillName} exists`).toBe(true);
      const fm = extractFrontmatter(fs.readFileSync(skillFile, 'utf8')) as Record<string, unknown> | null;
      expect(
        fm?.['argument-kind'],
        `phase skill ${skillName} is dispatched through the Skill lane, so it must not be positional`
      ).not.toBe('positional');
    }
  });

  test('orchestrator.md routes the Plan: trigger and the shape contract drops the dispatching-entry shape', () => {
    const orchestrator = readSource(ORCHESTRATOR_MD_PATH);
    const miniRow = orchestrator.split('\n').find((line) => line.includes('mini-blueprint-plan.md')) ?? '';
    expect(miniRow !== '', 'orchestrator.md routes to the mini-blueprint runbook').toBe(true);
    assertContains(miniRow, 'Plan: <path>', 'the trigger column names the Plan: <path> reply');

    const shapeContract = readSource(SHAPE_CONTRACT_PATH);
    expect(
      shapeContract.includes('inline dispatching-entry'),
      'the shape contract no longer carries the inline dispatching-entry paragraph'
    ).toBe(false);

    assertContains(readSource(COMMANDS_DOC), '/admin-mini-blueprint', 'commands.md names the typed entry');
    assertContains(readSource(LLM_DOC), 'admin-mini-blueprint', 'llm-context.md names the typed entry');
  });
});

afterAll(() => {
  project.cleanup();
});
