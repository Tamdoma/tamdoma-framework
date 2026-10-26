// Shared live-plan harness: the real init + providers + pools + network-plan
// producers plus the real prepare-briefs inside a synthesized repo root.
// Extracted from prepare-briefs-live-plan.test.ts so assemble-page.test.ts can
// run its assembled-title check (criterion 4a) on the same real artifacts
// instead of hand-writing a brief.

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  NETWORK_ID,
  execNetworkInit,
  execNetworkPlan,
  execPoolBuild,
  execProviderBuild,
  seedRun,
  trap,
  type Ctx,
} from '../../../workspaces/seo/satellite-network/test/run-fixture-network';
import { writeDirectionForSite } from './direction-fixture';

const WORKTREE = path.resolve(import.meta.dir, '..', '..', '..', '..');
const PREP = path.join(WORKTREE, '.claude/skills/write-satellite-content/scripts/prepare-briefs.ts');

const tmpRoots: string[] = [];

export function cleanupLiveRoots(): void {
  while (tmpRoots.length > 0) fs.rmSync(tmpRoots.pop()!, { recursive: true, force: true });
}

export const readJson = <T>(file: string): T => JSON.parse(fs.readFileSync(file, 'utf8')) as T;

interface RunResult {
  code: number;
  stdout: string;
  stderr: string;
}

// prepare-briefs resolves its roots through CLAUDE_PROJECT_DIR plus
// TAMDOMA_TEST_SPEC_ROOT; its spawned batch-lane resolves REPO via git, so the
// temp root needs a git init (seedRun recreates the root, init comes after).
export function runPrep(root: string): RunResult {
  const proc = Bun.spawnSync({
    cmd: [process.execPath, PREP, NETWORK_ID],
    cwd: root,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: root,
      TAMDOMA_TEST_SPEC_ROOT: path.join(root, '.spec')
    },
    stdout: 'pipe',
    stderr: 'pipe'
  });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

// The same live-plan harness the B2.1/B2.2 test drives: real seed, producers
// and prep output, no hand-written artifacts between them and the assertion.
export async function livePrepRun(): Promise<{ ctx: Ctx; siteIds: string[] }> {
  const runRoot = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'prep-allowlist-')));
  tmpRoots.push(runRoot);
  const ctx: Ctx = {
    runRoot,
    artifactRoot: path.join(runRoot, 'seo', 'satellite-network', NETWORK_ID),
    controlRoot: path.join(runRoot, '.spec', 'workspaces', 'seo', 'satellite-network', NETWORK_ID),
    report: []
  };

  const prevProjectDir = process.env.CLAUDE_PROJECT_DIR;
  const prevSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
  const prevCwd = process.cwd();
  const untrap = trap();
  try {
    seedRun(ctx);
    Bun.spawnSync({ cmd: ['git', 'init', '-q'], cwd: runRoot });
    process.env.CLAUDE_PROJECT_DIR = runRoot;
    process.env.TAMDOMA_TEST_SPEC_ROOT = path.join(runRoot, '.spec');
    process.chdir(runRoot);
    await execNetworkInit(ctx);
    await execProviderBuild(ctx);
    await execPoolBuild(ctx);
    await execNetworkPlan(ctx);
  } finally {
    process.chdir(prevCwd);
    untrap();
    if (prevProjectDir === undefined) delete process.env.CLAUDE_PROJECT_DIR;
    else process.env.CLAUDE_PROJECT_DIR = prevProjectDir;
    if (prevSpecRoot === undefined) delete process.env.TAMDOMA_TEST_SPEC_ROOT;
    else process.env.TAMDOMA_TEST_SPEC_ROOT = prevSpecRoot;
  }

  const ledger = readJson<{ sites: { site_id: string }[] }>(path.join(ctx.controlRoot, 'ledger.json'));
  const siteIds = ledger.sites.map((site) => site.site_id);

  // Same editorial_identity backfill as the B2.1/B2.2 test: prep schema-fails
  // without it until the persona generator emits the field.
  siteIds.forEach((siteId, index) => {
    const personaPath = path.join(ctx.artifactRoot, siteId, '01-persona', 'persona.json');
    const persona = readJson<{ editorial_identity?: Record<string, string> }>(personaPath);
    if (persona.editorial_identity === undefined) {
      persona.editorial_identity = {
        identity_id: 'ed-' + String(index + 1).padStart(2, '0'),
        site_reason: 'Help ' + siteId + ' readers compare local work.',
        topic_focus: 'Residential service repair and maintenance',
        research_method: 'Permit records and provider documentation',
        voice: 'Plain-spoken local explainer'
      };
      fs.writeFileSync(personaPath, JSON.stringify(persona, null, 2) + '\n');
    }
    // The prep phase's direction step, played by the hand-written fixture
    // (no model stage in tests): one file per planned site.
    writeDirectionForSite(ctx.artifactRoot, siteId);
  });

  const result = runPrep(runRoot);
  expectPrepOk(result);
  return { ctx, siteIds };
}

// expect() inside a shared helper reports the helper as the throw site; keep
// the failure text identical to what an inline expect produced.
function expectPrepOk(result: RunResult): void {
  if (result.code !== 0) {
    throw new Error('prepare-briefs exit ' + result.code + ': ' + result.stderr + result.stdout);
  }
}
