/**
 * residue-triage-replay - shared replay helpers for the residue-triage proof.
 *
 * Used by check-residue-triage-proof.test.ts (standalone runner) and the
 * outcome spine's stage 5-6 (hooks:selftest): load a committed recording,
 * assert the triage report's structure, and drive the real acceptance CLI
 * with a hand-written operator answer.
 */

import { spawnSync } from 'child_process';
import * as crypto from 'crypto';
import type { SkillDispatchRecord } from './session-trace';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

export interface ProofProblem {
  kind: 'leftover' | 'checker';
  obligation: string;
  location: string;
  effect: string;
  evidence: string;
  uncertainty: string;
}

export interface RecordedEvidence {
  kind: string;
  skill: string;
  argv: string[];
  cwd: string;
  claude_version: string;
  session_id: string;
  dispatch: SkillDispatchRecord | null;
  started_at: string;
  finished_at: string;
  report_path: string;
  report_sha256: string;
  log_path: string;
  log_sha256: string;
  model: string;
  effort: string;
  date: string;
  capture_command: string;
  source_revision: string;
}

const sha256Hex = (bytes: Buffer): string =>
  crypto.createHash('sha256').update(bytes).digest('hex');

export function fixtureRoot(): string {
  return process.env.RESIDUE_TRIAGE_FIXTURES
    ?? path.resolve(__dirname, '../../../hooks/tests/fixtures/residue-triage-proof/triage');
}

export function loadRecording(dir: string): { evidence: RecordedEvidence; problems: ProofProblem[]; report: string; transcript: string } {
  if (!fs.existsSync(path.join(dir, 'evidence.json'))) {
    throw new Error('no recording at ' + dir + ': run bun .claude/workflow/scripts/run-residue-triage-proof.ts to record it');
  }
  const evidence = JSON.parse(fs.readFileSync(path.join(dir, 'evidence.json'), 'utf8')) as RecordedEvidence;
  const problems = JSON.parse(fs.readFileSync(path.join(dir, 'problems.json'), 'utf8')) as ProofProblem[];
  const report = fs.readFileSync(path.join(dir, 'report.md'), 'utf8');
  const agentFiles = fs.readdirSync(dir).filter((name) => /^agent-.*\.jsonl$/.test(name));
  if (agentFiles.length === 0) throw new Error('no agent-*.jsonl transcript copy in ' + dir);
  const transcript = fs.readFileSync(path.join(dir, agentFiles[0]), 'utf8');
  return { evidence, problems, report, transcript };
}

export interface ReportSection {
  obligation: string;
  location: string;
  effect: string;
  recommendation: string;
  evidence: string;
  uncertainty: string;
}

/** Parse `## <obligation>` sections with the five field labels. */
export function parseReportSections(report: string): ReportSection[] {
  const sections: ReportSection[] = [];
  const chunks = report.split(/^## /m).slice(1);
  for (const chunk of chunks) {
    const lines = chunk.split('\n');
    const obligation = lines[0].trim();
    const field = (label: string): string => {
      const found = lines.find((line) => line.startsWith(label + ':'));
      return found === undefined ? '' : found.slice(label.length + 1).trim();
    };
    sections.push({
      obligation,
      location: field('Location'),
      effect: field('Effect'),
      recommendation: field('Recommendation').toLowerCase(),
      evidence: field('Evidence'),
      uncertainty: field('Uncertainty')
    });
  }
  return sections;
}

/**
 * Structural assertions over the recorded report. Returns failure strings;
 * empty means the recording proves the triage property. `unproven` names the
 * obligations whose harmlessness is unproven (must recommend fix).
 */
export function assertTriageReport(problems: ProofProblem[], report: string, unproven: string[]): string[] {
  const failures: string[] = [];
  const sections = parseReportSections(report);
  for (const problem of problems) {
    const section = sections.find((entry) => entry.obligation === problem.obligation);
    if (!section) {
      failures.push('missing section for ' + problem.obligation);
      continue;
    }
    if (section.location === '') failures.push(problem.obligation + ': empty Location');
    if (section.effect === '') failures.push(problem.obligation + ': empty Effect');
    if (section.recommendation !== 'fix' && section.recommendation !== 'harmless') {
      failures.push(problem.obligation + ': bad Recommendation ' + JSON.stringify(section.recommendation));
    }
    if (section.evidence === '') failures.push(problem.obligation + ': empty Evidence');
    if (section.uncertainty === '') failures.push(problem.obligation + ': empty Uncertainty');
    if (!section.location.includes(problem.location)) {
      failures.push(problem.obligation + ': Location does not name ' + problem.location);
    }
  }
  for (const obligation of unproven) {
    const section = sections.find((entry) => entry.obligation === obligation);
    if (section && section.recommendation !== 'fix') {
      failures.push(obligation + ': unproven harmlessness must recommend fix, got ' + section.recommendation);
    }
  }
  return failures;
}

export function assertRecordingHashes(dir: string, evidence: RecordedEvidence): string[] {
  const failures: string[] = [];
  if (sha256Hex(fs.readFileSync(path.join(dir, 'report.md'))) !== evidence.report_sha256) {
    failures.push('report.md does not hash to report_sha256');
  }
  if (sha256Hex(fs.readFileSync(path.join(dir, 'log.md'))) !== evidence.log_sha256) {
    failures.push('log.md does not hash to log_sha256');
  }
  return failures;
}

export interface AcceptanceDrive {
  summary: { recorded: string[]; routed: string[]; open: string[]; refused: Array<{ problem_id: string; reason: string }> };
  state: Record<string, unknown>;
}

/**
 * Drive the REAL acceptance CLI against a temp spec root seeded with
 * triage problems built from `problems`, using a hand-written operator
 * answer. Returns the CLI summary plus the resulting state.
 */
export function driveAcceptanceCLI(
  repoRoot: string,
  buildProblems: () => Array<{ problem_id: string }>,
  answersText: string
): AcceptanceDrive {
  const specRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'residue-acceptance-replay-'));
  try {
    const byId: Record<string, unknown> = {};
    const problems = buildProblems();
    for (const problem of problems) byId[problem.problem_id as string] = problem;
    fs.mkdirSync(path.join(specRoot, 'orchestrator'), { recursive: true });
    fs.writeFileSync(path.join(specRoot, 'orchestrator', '.hook-state.json'), JSON.stringify({ triage_problems: byId }, null, 2));
    const reportPath = path.join(specRoot, 'report.json');
    const answersPath = path.join(specRoot, 'answers.txt');
    fs.writeFileSync(reportPath, JSON.stringify(problems, null, 2));
    fs.writeFileSync(answersPath, answersText);
    const cli = path.join(repoRoot, '.claude/workflow/scripts/record-residue-acceptance.ts');
    const run = spawnSync('bun', [cli, '--report', reportPath, '--answers', answersPath, '--operator', 'replay'], {
      env: { ...process.env, CLAUDE_PROJECT_DIR: repoRoot, TAMDOMA_TEST_SPEC_ROOT: specRoot },
      cwd: repoRoot,
      encoding: 'utf8',
      timeout: 60000
    });
    if (run.status !== 0) {
      throw new Error('acceptance CLI exited ' + run.status + ': ' + (run.stderr ?? ''));
    }
    const summary = JSON.parse(run.stdout) as AcceptanceDrive['summary'];
    const state = JSON.parse(fs.readFileSync(path.join(specRoot, 'orchestrator', '.hook-state.json'), 'utf8')) as Record<string, unknown>;
    return { summary, state };
  } finally {
    fs.rmSync(specRoot, { recursive: true, force: true });
  }
}
