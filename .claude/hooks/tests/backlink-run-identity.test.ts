/**
 * backlink-run-identity.test.ts
 *
 * Owner file for the backlink-run-identity leaf:
 * - criterion 2: a setup handoff built from the resolver's new-audit output is
 *   admitted, every setup route outputs_written path resolves to
 *   seo/<site_slug>/backlink-pulls/<run_id>/..., and on the base commit the
 *   same handoff is refused with `output-parity-mismatch`.
 * - criterion 3: pull, analysis and review handoffs carrying the resolver's
 *   resume output and manifest_path are admitted, and no outputs_written path
 *   in test-audit-backlink-portfolio contains an angle-bracket placeholder.
 * - criterion 4: a setup handoff missing site_slug or run_id is refused at
 *   admission naming the missing key.
 * - criterion 8 (declaration half): setup, pull and analysis declare
 *   site_slug and run_id as required inputs; review declares site_slug.
 *
 * Resume handoffs are built by spawning the real resolver against the
 * committed fixture manifest — proof uses resolver output, never a fixture
 * that supplies the identity itself (LESSONS.md:108).
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import type { HandoffObject } from '../types/contracts';
import {
  createHandoffValidationContext,
  validateHandoffSchema
} from '../validation/validate-handoff-schema';
import {
  canonicalSubroutineMarkdownFiles,
  loadSubroutineInputs,
  loadSubroutineOutputsWritten,
  resolveRouteEntries
} from '../infrastructure/subroutine-registry';
import { rootSpecDir } from '../infrastructure/paths';
import { writeActiveWorkspaceState } from './harness/state-fixtures';

const repoRoot = path.resolve(__dirname, '../../..');
const resolver = path.join(
  repoRoot,
  '.claude/skills/test-audit-backlink-portfolio/scripts/resolve-run-identity.ts'
);
const SKILL = 'test-audit-backlink-portfolio';
const FIXTURE_MANIFEST_REL = '.claude/hooks/tests/fixtures/backlink-run-identity/seo/fixture-run.test/backlink-pulls/2026-04-29T12-00-00Z/manifest.json';
const FIXTURE_MANIFEST = path.join(repoRoot, FIXTURE_MANIFEST_REL);

// seo/... deliverable paths are admitted only under an active named workspace
// artifact root (path-security isActiveNamedWorkspaceArtifactPath); seed the
// state file the way apply-change-routes.test.ts does, restoring it afterwards
// so parallel selftest files see the workspace they seeded themselves.
const STATE_PATH = path.join(rootSpecDir(), 'orchestrator', 'state.md');
const priorState = fs.existsSync(STATE_PATH) ? fs.readFileSync(STATE_PATH, 'utf8') : null;
writeActiveWorkspaceState(STATE_PATH, 'seo');

afterAll(() => {
  if (priorState === null) {
    fs.rmSync(STATE_PATH, { force: true });
  } else {
    writeActiveWorkspaceState(STATE_PATH, null);
    fs.writeFileSync(STATE_PATH, priorState, 'utf8');
  }
});

interface RunResult { code: number; stdout: string; stderr: string }

function runResolver(args: string[], cwd: string): RunResult {
  const proc = Bun.spawnSync(['bun', resolver, ...args], {
    cwd,
    env: { ...process.env },
    stdout: 'pipe',
    stderr: 'pipe'
  });
  return { code: proc.exitCode ?? -1, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

function newAuditIdentity(): { site_slug: string; run_id: string } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'backlink-identity-admit-'));
  fs.mkdirSync(path.join(root, 'seo', 'example.com'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'seo', 'example.com', 'target-vocabulary.yaml'),
    'brand_tokens: [fixture]\nservice_tokens: [repair]\nbody_scrape_sentinels: [sentinel]\n',
    'utf8'
  );
  const result = runResolver(['--root', root, '--target-url', 'https://www.example.com/path?q=1'], repoRoot);
  expect(result.code, `new-audit resolver should succeed: ${result.stderr}`).toBe(0);
  return JSON.parse(result.stdout) as { site_slug: string; run_id: string };
}

function resumeIdentity(): { site_slug: string; run_id: string } {
  const result = runResolver(['--manifest', FIXTURE_MANIFEST], repoRoot);
  expect(result.code, `resume resolver should succeed: ${result.stderr}`).toBe(0);
  return JSON.parse(result.stdout) as { site_slug: string; run_id: string };
}

function phaseHandoff(route: string, inputs: Record<string, unknown>, deliverableDir: string): HandoffObject {
  return {
    $schema: 'handoff-v1',
    id: `backlink-run-identity-${route}`,
    skill: SKILL,
    mode: 'direct',
    route,
    objective: `Run backlink ${route} with resolver-bound identity`,
    inputs,
    outputs: {
      log_path: '/.temp/backlink-run-identity/2026-10-12-log.md',
      deliverable_dir: deliverableDir
    },
    verified_inputs: Object.keys(inputs)
  } as unknown as HandoffObject;
}

const ctx = createHandoffValidationContext();

function assertAdmitted(route: string, inputs: Record<string, unknown>, deliverableDir: string): void {
  const resolved = resolveRouteEntries(SKILL, null, route);
  expect(
    resolved.entries.length,
    `route ${route} should resolve at least one phase subroutine: ${JSON.stringify(resolved.entries)}`
  ).toBeGreaterThan(0);
  const result = validateHandoffSchema(phaseHandoff(route, inputs, deliverableDir), SKILL, ctx);
  expect(result.valid, `${route} handoff should be admitted, got errors: ${JSON.stringify(result.errors)}`).toBe(true);
}

test('setup handoff built from resolver new-audit output is admitted', () => {
  const identity = newAuditIdentity();
  assertAdmitted(
    'setup',
    { scope: 'setup', target_url: 'https://www.example.com/path?q=1', ...identity },
    `seo/${identity.site_slug}/backlink-pulls/${identity.run_id}/`
  );
});

test('pull handoff carrying resolver resume output is admitted', () => {
  const identity = resumeIdentity();
  assertAdmitted(
    'pull',
    { scope: 'pull', manifest_path: FIXTURE_MANIFEST_REL, ...identity },
    `seo/${identity.site_slug}/backlink-pulls/${identity.run_id}/`
  );
});

test('analysis handoff carrying resolver resume output is admitted', () => {
  const identity = resumeIdentity();
  assertAdmitted(
    'analysis',
    { scope: 'analysis', manifest_path: FIXTURE_MANIFEST_REL, backlink_pull_result: {}, ...identity },
    // competitor-brand-names: the extraction step writes
    // seo/[site_slug]/target-vocabulary.yaml, so the analysis deliverable dir
    // widens from the run dir to the site dir.
    `seo/${identity.site_slug}/`
  );
});

test('review handoff carrying resolver resume output is admitted at its shared destination', () => {
  const identity = resumeIdentity();
  assertAdmitted(
    'review',
    { scope: 'review', manifest_path: FIXTURE_MANIFEST_REL, ...identity },
    `.spec/shared/deliverables/seo/backlink-portfolio-audit/${identity.site_slug}/`
  );
});

test('setup handoff missing site_slug is refused naming the key', () => {
  const identity = newAuditIdentity();
  const { site_slug: _dropped, ...withoutSlug } = { scope: 'setup', target_url: 'https://example.com', ...identity };
  const result = validateHandoffSchema(
    phaseHandoff('setup', withoutSlug, `seo/${identity.site_slug}/backlink-pulls/${identity.run_id}/`),
    SKILL,
    ctx
  );
  expect(result.valid).toBe(false);
  expect(
    result.errors.some((error) => error.includes('site_slug')),
    `refusal should name site_slug, got: ${JSON.stringify(result.errors)}`
  ).toBe(true);
});

test('setup handoff missing run_id is refused naming the key', () => {
  const identity = newAuditIdentity();
  const { run_id: _dropped, ...withoutRunId } = { scope: 'setup', target_url: 'https://example.com', ...identity };
  const result = validateHandoffSchema(
    phaseHandoff('setup', withoutRunId, `seo/${identity.site_slug}/backlink-pulls/${identity.run_id}/`),
    SKILL,
    ctx
  );
  expect(result.valid).toBe(false);
  expect(
    result.errors.some((error) => error.includes('run_id')),
    `refusal should name run_id, got: ${JSON.stringify(result.errors)}`
  ).toBe(true);
});

test('no outputs_written path in test-audit-backlink-portfolio contains an angle-bracket placeholder', () => {
  const offenders: string[] = [];
  for (const { skill, subroutine } of canonicalSubroutineMarkdownFiles()) {
    if (skill !== SKILL) continue;
    for (const entry of loadSubroutineOutputsWritten(skill, subroutine)) {
      if (typeof entry.path === 'string' && /[<>]/.test(entry.path)) {
        offenders.push(`${subroutine}: ${entry.path}`);
      }
    }
  }
  expect(offenders, `angle-bracket outputs_written paths remain: ${offenders.join('; ')}`).toEqual([]);
});

test('setup, pull and analysis declare site_slug and run_id required; review declares site_slug', () => {
  const required = (entry: string): string[] =>
    (loadSubroutineInputs(SKILL, entry)?.required ?? []).map((input) => input.key);
  for (const entry of ['phases/whole-skill-setup', 'phases/whole-skill-pull', 'phases/whole-skill-analysis']) {
    for (const key of ['site_slug', 'run_id']) {
      expect(
        required(entry).includes(key),
        `${entry} should declare ${key} in inputs.required, got: ${JSON.stringify(required(entry))}`
      ).toBe(true);
    }
  }
  expect(
    required('phases/whole-skill-review').includes('site_slug'),
    `review should declare site_slug in inputs.required, got: ${JSON.stringify(required('phases/whole-skill-review'))}`
  ).toBe(true);
});
