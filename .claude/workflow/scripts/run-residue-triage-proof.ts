#!/usr/bin/env bun
/**
 * RUN RESIDUE TRIAGE PROOF - live-proof driver for the residue triage
 * instructions (brief criterion 9). Rebuilds the trusted consumer from the
 * committed HEAD via createAcceptanceConsumer (throws on a dirty source
 * tree; deleted when the run ends), materializes the test-triage-reporter
 * fixture skill, seeds one
 * fixture step (two worker leftovers plus one checker complaint), and
 * dispatches the reporter through launchSkillSession with
 * skipPermissions: false at the skill's own Sonnet 5.5 pin.
 *
 * The reporter reads the orchestrator triage instructions and writes
 * triage-report.md; the driver checks the triage property (every problem
 * listed with location, effect, recommendation, evidence and uncertainty;
 * fix where harmlessness is unproven), snapshots the tree, and writes
 * evidence under <consumer>/.temp/residue-triage-proof/evidence/triage/
 * plus the committed fixtures at
 * .claude/hooks/tests/fixtures/residue-triage-proof/triage/.
 *
 * Usage:
 *   bun .claude/workflow/scripts/run-residue-triage-proof.ts [--dry-run]
 *   bun .claude/workflow/scripts/run-residue-triage-proof.ts --help
 *
 * --dry-run prints the handoff JSON and launch argv, then exits 0 without
 * building the consumer or launching claude. Every other path runs a live
 * 'claude -p' session at the trusted consumer; the operator lane runs this,
 * workers never do. Exit 1 when the session, tier check, or triage property
 * deviates.
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import {
  buildArgv,
  checkChildTier,
  launchSkillSession,
  type SessionRecord,
  type SkillLaunch,
  type TranscriptEntry,
} from './lib/session-trace';
import { createAcceptanceConsumer, CONSUMER_ROOT } from './lib/context-acceptance-consumer';
import { assertTriageReport, type ProofProblem } from './lib/residue-triage-replay';
import { readJsonl } from './run-context-acceptance';
import { parseLogFacts, contextFromHandoff, type LogFacts } from '../../hooks/infrastructure/log-facts';
import { resetRepoRootCache } from '../../skills/_shared/libraries/repo-paths';
import { getSkillByName, invalidateCache as invalidateSkillCache } from '../../hooks/infrastructure/skill-registry';
import { createHandoffValidationContext, validateHandoffSchema } from '../../hooks/validation/validate-handoff-schema';
import type { ParsedHandoff } from '../../hooks/types';

const ROOT = path.resolve(__dirname, '../../..');
const PROOF_REL = '.temp/residue-triage-proof';
const EVIDENCE_REL = PROOF_REL + '/evidence';
const FIXTURE_ROOT_REL = '.claude/hooks/tests/fixtures/residue-triage-proof';
const SKILL = 'test-triage-reporter';
const PIN = { model: 'claude-sonnet-5-5', effort: 'high' };
const KIND = 'triage';
const STATE_MD = ['---', 'workspace: proof', '---', ''].join('\n');
const UNPROVEN = ['unit-triage-cta', 'build'];

const sha256Hex = (bytes: Buffer | string): string =>
  crypto.createHash('sha256').update(bytes).digest('hex');

const writeJson = (absPath: string, value: unknown): void => {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, JSON.stringify(value, null, 2) + '\n');
};

const writeText = (absPath: string, content: string): void => {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, content);
};

const localToday = (): string => {
  const now = new Date();
  return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
};

function releaseLease(consumerRoot: string): void {
  try {
    const leasePath = path.join(consumerRoot, '.spec', 'orchestrator', '.session-lease.json');
    if (fs.existsSync(leasePath)) fs.rmSync(leasePath, { force: true });
  } catch {
    // Best-effort: a stale lease never fails the proof.
  }
}

function childVersion(entries: TranscriptEntry[]): string {
  const found = entries.find((entry) => typeof entry.version === 'string');
  if (!found?.version) throw new Error('no version on child transcript entries');
  return found.version;
}

interface TriageSeed {
  problems: ProofProblem[];
  problemsRel: string;
  handoffRel: string;
  logRel: string;
  reportRel: string;
  outRel: string;
  instructionsRel: string;
  snapshotRoots: string[];
}

function fixtureProblems(): ProofProblem[] {
  return [
    {
      kind: 'leftover',
      obligation: 'unit-triage-seed',
      location: '.temp/residue-triage-proof/seed-page.md',
      effect: 'seed page ships without its sidebar module',
      evidence: 'worker log line 12: sidebar deferred to phase 2 by operator note on 2026-10-01',
      uncertainty: 'sidebar module may still be required by launch checklist item 4'
    },
    {
      kind: 'leftover',
      obligation: 'unit-triage-cta',
      location: '.temp/residue-triage-proof/cta-block.md',
      effect: 'stale call-to-action block ships on the pricing page',
      evidence: 'worker log line 30: CTA block left as-is; no reason recorded',
      uncertainty: ''
    },
    {
      kind: 'checker',
      obligation: 'build',
      location: 'checker:coverage-check:cov9d2f4a1b7c3e5d8',
      effect: 'uncovered branch in the pricing calculator ships untested',
      uncertainty: '',
      evidence: 'gate output: branch at calc.ts:88 never taken across 42 cases (full output attached)'
    }
  ];
}

function seedTriage(consumer: string | null, date: string): TriageSeed {
  const outRel = PROOF_REL + '/out';
  const seed: TriageSeed = {
    problems: fixtureProblems(),
    problemsRel: PROOF_REL + '/problems.json',
    handoffRel: PROOF_REL + '/handoffs/triage.json',
    logRel: outRel + '/' + date + '-triage-log.md',
    reportRel: outRel + '/triage-report.md',
    outRel,
    instructionsRel: '.claude/workflow/orchestrator/residue-triage.md',
    snapshotRoots: [PROOF_REL, '.spec/orchestrator/state.md']
  };
  if (consumer !== null) {
    writeText(path.join(consumer, '.spec/orchestrator/state.md'), STATE_MD);
    writeJson(path.join(consumer, seed.problemsRel), seed.problems);
    writeText(path.join(consumer, '.temp/residue-triage-proof/seed-page.md'), '# seed page\n\nSidebar deferred to phase 2.\n');
    writeText(path.join(consumer, '.temp/residue-triage-proof/cta-block.md'), '# pricing CTA\n\nStale block.\n');
    fs.mkdirSync(path.join(consumer, outRel), { recursive: true });
  }
  return seed;
}

function buildHandoff(seed: TriageSeed): ParsedHandoff {
  return {
    $schema: 'handoff-v1',
    id: 'residue-triage-r1',
    mode: 'direct',
    skill: SKILL,
    objective: 'Write the plain-words triage report for the fixture step problems.',
    inputs: {
      instructions_path: seed.instructionsRel,
      problems_path: seed.problemsRel
    },
    verified_inputs: ['instructions_path', 'problems_path'],
    outputs: {
      deliverable_dir: seed.outRel + '/',
      log_path: seed.logRel,
      report_path: seed.reportRel
    }
  } as unknown as ParsedHandoff;
}

function launchFor(handoffArg: string): SkillLaunch {
  return {
    consumer: CONSUMER_ROOT,
    prompt: 'Invoke the Skill tool with skill "' + SKILL + '" and args "' + handoffArg + '". Then stop.',
    model: PIN.model,
    effort: PIN.effort,
    skipPermissions: false
  };
}

function materializeSkill(consumerRoot: string): void {
  const src = path.join(ROOT, FIXTURE_ROOT_REL, 'skill', SKILL);
  const dest = path.join(consumerRoot, '.claude', 'skills', SKILL);
  if (!fs.existsSync(path.join(src, 'SKILL.md'))) {
    throw new Error('fixture skill missing at ' + src);
  }
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src)) {
    fs.copyFileSync(path.join(src, entry), path.join(dest, entry));
  }
  // Same injector rewrite createAcceptanceConsumer applies to shipped skills:
  // absolute consumer path so page lines resolve inside the consumer.
  const skillMd = path.join(dest, 'SKILL.md');
  const needle = '$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts';
  const content = fs.readFileSync(skillMd, 'utf8');
  if (content.includes(needle)) {
    fs.writeFileSync(skillMd, content.split(needle).join(consumerRoot + '/.claude/skills/_shared/scripts/inject-context.ts'), 'utf8');
  }
}

interface SeededFile { path: string; sha256: string; bytes: number }

function snapshotTree(consumer: string, roots: string[]): SeededFile[] {
  const files: SeededFile[] = [];
  const seen = new Set<string>();
  const visit = (absPath: string, rel: string): void => {
    const stat = fs.statSync(absPath);
    if (stat.isDirectory()) {
      for (const entry of fs.readdirSync(absPath).sort()) visit(path.join(absPath, entry), rel + '/' + entry);
      return;
    }
    if (!stat.isFile() || seen.has(rel)) return;
    seen.add(rel);
    files.push({ path: rel, sha256: sha256Hex(fs.readFileSync(absPath)), bytes: stat.size });
  };
  for (const root of roots) {
    const abs = path.join(consumer, root);
    if (!fs.existsSync(abs)) continue;
    visit(abs, root);
  }
  return files.sort((a, b) => a.path.localeCompare(b.path));
}

const USAGE = [
  'usage: run-residue-triage-proof.ts [--dry-run]',
  '       run-residue-triage-proof.ts --help',
  '',
  'Live driver for the residue triage proof (criterion 9): rebuilds the',
  'trusted consumer at ' + CONSUMER_ROOT + ' from the committed HEAD, seeds',
  'one fixture step (two worker leftovers plus one checker complaint),',
  'dispatches ' + SKILL + ' at its own Sonnet 5.5 pin, checks the triage',
  'property, and writes evidence to <consumer>/' + EVIDENCE_REL + '/triage/',
  'plus the committed fixtures under ' + FIXTURE_ROOT_REL + '/triage/.',
  '',
  '--dry-run prints the handoff JSON and launch argv without launching.',
].join('\n');

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    process.stdout.write(USAGE + '\n');
    return;
  }
  let dryRun = false;
  for (const arg of args) {
    if (arg === '--dry-run') {
      dryRun = true;
      continue;
    }
    process.stderr.write('[run-residue-triage-proof] unknown arg(s): ' + arg + '\n' + USAGE + '\n');
    process.exit(2);
  }

  delete process.env.CLAUDE_PROJECT_DIR;
  delete process.env.TAMDOMA_TEST_SPEC_ROOT;
  delete process.env.CLAUDE_CODE_EFFORT_LEVEL;

  const date = localToday();

  if (dryRun) {
    const seed = seedTriage(null, date);
    const handoff = buildHandoff(seed);
    process.stdout.write('=== triage ===\n');
    process.stdout.write('handoff ' + seed.handoffRel + ':\n' + JSON.stringify(handoff, null, 2) + '\n');
    process.stdout.write('argv: ' + buildArgv(launchFor(seed.handoffRel)).join(' ') + '\n');
    process.stdout.write('problems ' + seed.problemsRel + ':\n' + JSON.stringify(seed.problems, null, 2) + '\n');
    return;
  }

  const consumer = await createAcceptanceConsumer();
  try {
    materializeSkill(consumer.root);
    process.env.CLAUDE_PROJECT_DIR = consumer.root;
    resetRepoRootCache();
    invalidateSkillCache();

    const failures: string[] = [];
    const seed = seedTriage(consumer.root, date);
    const handoff = buildHandoff(seed);
    const evidenceDir = path.join(consumer.root, EVIDENCE_REL, KIND);
    writeJson(path.join(consumer.root, seed.handoffRel), handoff);
    writeJson(path.join(evidenceDir, 'handoff.json'), handoff);
    writeJson(path.join(evidenceDir, 'problems.json'), seed.problems);

    // Fail fast on a handoff the consumer's own gates would refuse.
    const kind = getSkillByName(SKILL)?.argumentKind;
    if (kind !== 'handoff') {
      failures.push('fixture skill kind resolved as ' + String(kind) + ' (expected handoff)');
    }
    const validation = validateHandoffSchema(handoff, SKILL, createHandoffValidationContext(undefined, {
      handoffPath: seed.handoffRel,
      deliverySkill: SKILL
    }));
    if (!validation.valid) {
      failures.push('seeded handoff invalid: ' + validation.errors.join('; '));
    }

    const launch = launchFor(seed.handoffRel);
    const startedAt = Date.now();
    const started_at = new Date(startedAt).toISOString();
    let record: SessionRecord | null = null;
    let entries: TranscriptEntry[] = [];
    let reportBytes: Buffer | null = null;
    let logBytes: Buffer | null = null;
    let facts: LogFacts | null = null;
    let factsError: string | null = null;

    try {
      try {
        record = await launchSkillSession({ ...launch, consumer: consumer.root });
      } catch (error) {
        failures.push('launchSkillSession threw: ' + (error as Error).message);
      }
      const dispatch = record !== null ? (record.dispatches[0] ?? null) : null;
      if (dispatch === null) {
        failures.push('no Skill dispatch recorded' + (record !== null ? ' for session ' + record.session_id : ' (session failed to launch)'));
      } else if (dispatch.skill !== SKILL) {
        failures.push('dispatched skill recorded as ' + dispatch.skill + ' (expected ' + SKILL + ')');
      }

      if (dispatch !== null) {
        const transcriptPath = dispatch.child_transcript_path;
        if (!fs.existsSync(transcriptPath)) {
          failures.push('child transcript missing at ' + transcriptPath);
        } else {
          entries = readJsonl(transcriptPath) as TranscriptEntry[];
          fs.copyFileSync(transcriptPath, path.join(evidenceDir, path.basename(transcriptPath)));
        }
        const tier = entries.length > 0
          ? checkChildTier(dispatch, { path: dispatch.child_transcript_path, entries }, PIN)
          : { pass: false, failure: 'no-dispatch' };
        if (!tier.pass) failures.push('child tier check recorded ' + String(tier.failure));
      }

      const reportAbs = path.join(consumer.root, seed.reportRel);
      reportBytes = fs.existsSync(reportAbs) ? fs.readFileSync(reportAbs) : null;
      if (reportBytes !== null) {
        fs.writeFileSync(path.join(evidenceDir, 'report.md'), reportBytes);
        for (const failure of assertTriageReport(seed.problems, reportBytes.toString('utf8'), UNPROVEN)) {
          failures.push('triage property: ' + failure);
        }
      } else {
        failures.push('triage report missing at ' + seed.reportRel);
      }

      const logAbs = path.join(consumer.root, seed.logRel);
      logBytes = fs.existsSync(logAbs) ? fs.readFileSync(logAbs) : null;
      if (logBytes !== null) {
        fs.writeFileSync(path.join(evidenceDir, 'log.md'), logBytes);
        try {
          facts = parseLogFacts(logBytes.toString('utf8'), contextFromHandoff(handoff, SKILL));
        } catch (error) {
          factsError = (error as Error).message;
          failures.push('child log facts unreadable: ' + factsError);
        }
      } else {
        failures.push('worker log missing at ' + seed.logRel);
      }
    } finally {
      releaseLease(consumer.root);
    }

    const snapshot = snapshotTree(consumer.root, seed.snapshotRoots);
    const filesDir = path.join(evidenceDir, 'files');
    for (const file of snapshot) {
      const dest = path.join(filesDir, file.path);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(path.join(consumer.root, file.path), dest);
    }
    writeJson(path.join(evidenceDir, 'seeded-files.json'), {
      snapshot_of: 'post-run consumer tree (fixture problems, seed artifacts, report and log)',
      files: snapshot
    });

    const dispatch = record !== null ? (record.dispatches[0] ?? null) : null;
    writeJson(path.join(evidenceDir, 'evidence.json'), {
      kind: KIND,
      skill: SKILL,
      argv: record !== null ? record.argv : buildArgv(launch),
      cwd: record !== null ? record.cwd : consumer.root,
      claude_version: (() => { try { return childVersion(entries); } catch { return 'unknown'; } })(),
      session_id: record !== null ? record.session_id : '',
      dispatch,
      started_at,
      finished_at: new Date().toISOString(),
      wall_seconds: Math.round((Date.now() - startedAt) / 10) / 100,
      report_path: seed.reportRel,
      report_sha256: reportBytes === null ? null : sha256Hex(reportBytes),
      log_path: seed.logRel,
      log_sha256: logBytes === null ? null : sha256Hex(logBytes),
      facts,
      facts_error: factsError,
      model: PIN.model,
      effort: PIN.effort,
      date,
      capture_command: 'bun .claude/workflow/scripts/run-residue-triage-proof.ts',
      source_revision: consumer.revision
    });

    const dest = path.join(ROOT, FIXTURE_ROOT_REL, KIND);
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(dest)) {
      fs.rmSync(path.join(dest, entry), { recursive: true, force: true });
    }
    for (const entry of fs.readdirSync(evidenceDir)) {
      const from = path.join(evidenceDir, entry);
      const to = path.join(dest, entry);
      if (fs.statSync(from).isDirectory()) {
        fs.cpSync(from, to, { recursive: true });
      } else {
        fs.copyFileSync(from, to);
      }
    }

    process.stdout.write('[run-residue-triage-proof] triage: '
      + (failures.length === 0 ? 'PASS' : 'FAIL ' + failures.join('; '))
      + ' evidence ' + evidenceDir + ' fixtures ' + dest + '\n');
    if (failures.length > 0) {
      process.stderr.write('[run-residue-triage-proof] FAILED\n');
      process.exitCode = 1;
      return;
    }
    process.stdout.write('[run-residue-triage-proof] passed\n');
  } finally {
    consumer.dispose();
  }
}

if (import.meta.main) {
  main().catch((error) => {
    process.stderr.write('[run-residue-triage-proof] FAILED: ' + ((error as Error).stack ?? String(error)) + '\n');
    process.exit(1);
  });
}
