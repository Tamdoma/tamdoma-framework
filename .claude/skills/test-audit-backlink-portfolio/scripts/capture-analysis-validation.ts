#!/usr/bin/env bun
/**
 * pass-two-review-notes recording driver (plan D6).
 *
 * Builds the lane-dedicated acceptance consumer from this worktree's
 * committed HEAD (createAcceptanceConsumer refuses a dirty tree; commit
 * first), seeds a scratch run folder with the
 * validation/anti-ai-smell/01-clean-both-reports reports, and runs one real
 * 'claude -p' prompt session capped at --max-budget-usd 1.50 (no Skill
 * dispatch: the skill's own route resolves the whole analysis, far past the
 * changed stage). The session reads the changed validator subroutine docs,
 * runs the blocking citation check, and writes the four analysis-complete
 * artifacts:
 *
 *   pass-2-note-team.md                pass-2-note-client.md
 *   analysis/source-citation-{team,client}.json
 *
 * The artifacts plus session.json and meta.json land under
 * kit/fixtures/recordings/pass-two-review-notes/run-artifacts/ and are
 * replayed by scripts/verify-analysis-completion.ts (test:
 * backlink-analysis-completion). A dirty worktree stops the consumer
 * build — commit first. Every run, completed or not, writes a receipt
 * (argv, outcome, cost, artifact check) to
 * .temp/capture-analysis-validation/receipt-<iso>.json.
 *
 * Usage: bun <this file>
 */
import { execFileSync, spawnSync } from 'node:child_process';
import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { buildArgv, launchSkillSession, SessionExitError, type SessionRecord } from '../../../workflow/scripts/lib/session-trace';
import {
  acceptConsumerTrust,
} from '../../../workflow/scripts/lib/satellite-replay-consumer';
import {
  createAcceptanceConsumer,
  type AcceptanceConsumer,
} from '../../../workflow/scripts/lib/context-acceptance-consumer';

const ROOT = path.resolve(import.meta.dir, '..', '..', '..', '..');
const SKILL_DIR = path.join(ROOT, '.claude', 'skills', 'test-audit-backlink-portfolio');
const SEED_DIR = path.join(SKILL_DIR, 'kit', 'fixtures', 'validation', 'anti-ai-smell', '01-clean-both-reports');
const RECORDINGS = path.join(SKILL_DIR, 'kit', 'fixtures', 'recordings', 'pass-two-review-notes');
// Lane-dedicated consumer: the shared proof-34b consumer is raced by
// concurrent lanes, so this lane captures through its own path (the
// satellite pattern). Trust is pre-accepted via acceptConsumerTrust because
// the path is fresh; createAcceptanceConsumer then verifies it read-only.
const CONSUMER = '/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-pass-two-review';
const RUN_REL = path.join('.temp', 'pass-two-review-notes', 'run');
const LAUNCH: { model: string; effort: string; skipPermissions: false; allowedTools: string[]; maxBudgetUsd: string } = {
  model: 'claude-sonnet-5-5',
  effort: 'medium',
  skipPermissions: false,
  allowedTools: ['Read', 'Write', 'Glob', 'Grep', 'Bash'],
  maxBudgetUsd: '1.50',
};
const ARTIFACTS = [
  'pass-2-note-team.md',
  'pass-2-note-client.md',
  'analysis/source-citation-team.json',
  'analysis/source-citation-client.json',
] as const;

function fail(msg: string): never {
  throw new Error('capture: ' + msg);
}

function writeJson(abs: string, v: unknown): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(v, null, 2) + '\n');
}

function copyFile(src: string, dest: string): void {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function sha256File(abs: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex');
}

function applyEnv(env: Record<string, string>): () => void {
  const saved: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(env)) {
    saved[k] = process.env[k];
    process.env[k] = v;
  }
  return () => {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  };
}

// Post-session the recorded artifacts must describe a clean run bound to
// the seeded reports; verify-analysis-completion.ts replays them verbatim.
function verifyArtifacts(runDir: string): void {
  const shas = new Map<string, string>([
    ['team', sha256File(path.join(runDir, 'report-team.md'))],
    ['client', sha256File(path.join(runDir, 'report-client.md'))],
  ]);
  for (const rel of ARTIFACTS) {
    const abs = path.join(runDir, rel);
    if (!fs.existsSync(abs) || fs.statSync(abs).size === 0) {
      fail('session did not write ' + rel);
    }
  }
  for (const side of ['team', 'client'] as const) {
    const note = fs.readFileSync(path.join(runDir, `pass-2-note-${side}.md`), 'utf8');
    if (!note.startsWith('---') || !note.includes(`report_sha256: ${shas.get(side)}`)) {
      fail(`pass-2-note-${side}.md missing or unbound report_sha256`);
    }
    const rel = `analysis/source-citation-${side}.json`;
    const data = JSON.parse(fs.readFileSync(path.join(runDir, rel), 'utf8')) as Record<string, unknown>;
    if (data.status !== 'pass' || !Array.isArray(data.findings) || (data.findings as unknown[]).length !== 0) {
      fail(rel + ' does not record a clean result: ' + JSON.stringify(data));
    }
    if (data.report_sha256 !== shas.get(side)) {
      fail(rel + ' report_sha256 does not match the seeded report');
    }
  }
}

type Receipt = {
  argv: string[];
  launched: boolean;
  outcome: 'completed' | 'cap-stop' | 'failed';
  subtype: string;
  total_cost_usd: number | 'unknown';
  artifact_check: string;
  error: string | null;
};

function sessionCost(session: SessionRecord | null, error: unknown): { subtype: string; total_cost_usd: number | 'unknown' } {
  if (error instanceof SessionExitError && error.cost.known) {
    return { subtype: error.cost.subtype, total_cost_usd: error.cost.total_cost_usd };
  }
  if (session !== null) {
    const resultFile = path.join(CONSUMER, '.temp', 'hook-capture', 'result-' + session.session_id + '.json');
    const result = JSON.parse(fs.readFileSync(resultFile, 'utf8')) as { subtype: string; total_cost_usd: number };
    return { subtype: result.subtype, total_cost_usd: result.total_cost_usd };
  }
  return { subtype: 'unknown', total_cost_usd: 'unknown' };
}

async function main(): Promise<void> {
  const recRel = path.relative(ROOT, RECORDINGS);
  const recStatus = execFileSync('git', ['status', '--porcelain', '--', recRel], { cwd: ROOT, encoding: 'utf8' }).trim();
  if (recStatus !== '') {
    const untracked = recStatus.split('\n').filter((l) => l.startsWith('??')).map((l) => l.slice(3).trim());
    if (untracked.length < recStatus.split('\n').length) fail('recording tree has staged/modified files; commit or revert first');
    for (const rel of untracked) fs.rmSync(path.join(ROOT, rel), { recursive: true, force: true });
  }

  const prompt = [
    'You are running the blocking report-validation stage of a backlink audit inside this repository.',
    `The run root is ${RUN_REL} and it contains report-team.md and report-client.md.`,
    'Read .claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md and .claude/skills/test-audit-backlink-portfolio/subroutines/validation/source-citation-check.md and follow their Procedure sections exactly against both reports.',
    'The shared humanizer contract index at .claude/skills/_shared/libraries/humanizer-contract/INDEX.md is advisory reading for the notes; the citation contract is at .claude/skills/test-audit-backlink-portfolio/libraries/citation-resolver-contract.md; kit indexes live under .claude/skills/test-audit-backlink-portfolio/kit/.',
    `Write both source-citation JSON result files and both pass-2 note files exactly where the docs name them under ${RUN_REL}: analysis/source-citation-team.json, analysis/source-citation-client.json, pass-2-note-team.md, pass-2-note-client.md.`,
    'Every report_sha256 value is the sha256 hex of that side\'s report file (compute it with `sha256sum`). Note files open with a --- frontmatter block carrying report_sha256, then located concerns with suggested rewrites or an explicit no-concerns conclusion.',
    `When done, run \`find ${RUN_REL} -type f | sort\` and print the file list plus each file\'s first line. Then stop.`,
  ].join(' ');
  const argv = buildArgv({ consumer: CONSUMER, prompt, ...LAUNCH });

  acceptConsumerTrust(CONSUMER);
  const consumer: AcceptanceConsumer = await createAcceptanceConsumer({ root: ROOT, consumerRoot: CONSUMER });
  let launched = false;
  let session: SessionRecord | null = null;
  let artifactCheck = 'not-run';
  let caught: unknown = null;
  try {
    const runDir = path.join(CONSUMER, RUN_REL);
    fs.rmSync(runDir, { recursive: true, force: true });
    copyFile(path.join(SEED_DIR, 'report-team.md'), path.join(runDir, 'report-team.md'));
    copyFile(path.join(SEED_DIR, 'report-client.md'), path.join(runDir, 'report-client.md'));

    console.log('capture: launching validation session');
    const restore = applyEnv(consumer.env);
    try {
      launched = true;
      session = await launchSkillSession({ consumer: CONSUMER, prompt, ...LAUNCH });
    } finally {
      restore();
    }

    try {
      verifyArtifacts(runDir);
      artifactCheck = 'pass';
    } catch (e) {
      artifactCheck = 'fail: ' + (e as Error).message;
      throw e;
    }

    const recDir = RECORDINGS;
    fs.rmSync(path.join(recDir, 'run-artifacts'), { recursive: true, force: true });
    fs.rmSync(path.join(recDir, 'input'), { recursive: true, force: true });
    for (const rel of ARTIFACTS) {
      copyFile(path.join(runDir, rel), path.join(recDir, 'run-artifacts', rel));
    }
    copyFile(path.join(SEED_DIR, 'report-team.md'), path.join(recDir, 'input', 'report-team.md'));
    copyFile(path.join(SEED_DIR, 'report-client.md'), path.join(recDir, 'input', 'report-client.md'));
    writeJson(path.join(recDir, 'session.json'), session);
    const parentTranscript = path.join(
      process.env.HOME ?? '/nonexistent',
      '.claude', 'projects', CONSUMER.replace(/[^A-Za-z0-9_-]/g, '-'), session.session_id + '.jsonl',
    );
    if (!fs.existsSync(parentTranscript)) {
      throw new Error(`parent transcript missing: ${parentTranscript}`);
    }
    copyFile(parentTranscript, path.join(recDir, 'transcript-parent.jsonl'));
    writeJson(path.join(recDir, 'meta.json'), {
      source: 'live claude -p prompt session over the seeded 01-clean-both-reports run root',
      revision: consumer.revision,
      captured_at: new Date().toISOString(),
      command: 'bun .claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts',
      claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
      consumer_root: CONSUMER,
      launch: { model: LAUNCH.model, effort: LAUNCH.effort, allowedTools: LAUNCH.allowedTools, maxBudgetUsd: LAUNCH.maxBudgetUsd },
    });
    console.log('capture: recordings written to ' + recDir);
  } catch (e) {
    caught = e;
    throw e;
  } finally {
    const receiptPath = path.join(ROOT, '.temp', 'capture-analysis-validation', 'receipt-' + new Date().toISOString() + '.json');
    const capStop = caught instanceof SessionExitError && caught.cost.known && caught.cost.subtype === 'error_max_budget_usd';
    const receipt: Receipt = {
      argv,
      launched,
      outcome: caught === null ? 'completed' : capStop ? 'cap-stop' : 'failed',
      ...sessionCost(session, caught),
      artifact_check: artifactCheck,
      error: caught === null ? null : (caught as Error).message,
    };
    writeJson(receiptPath, receipt);
    console.log('capture: receipt ' + receiptPath);
    consumer.dispose();
  }
}

await main();
