/**
 * admission-timing Test (leaf: admission-reads, criterion 3)
 *
 * An admission that returns before host cancellation emits exactly one
 * structured warning when its elapsed duration reaches 75% of the 8s
 * admission timeout (duration_ms + stage_durations_ms in the meta), and
 * none below the threshold. The elapsed clock is pinned through the
 * product's declared test seam (TAMDOMA_TEST_ADMISSION_STARTED_MS, same
 * shape as session-lease's TAMDOMA_TEST_NOW_MS) so the warning is observed
 * on real spawned admissions without 6 seconds of sleep.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { pathToFileURL } from 'url';
import { spawnSync, type SpawnSyncReturns } from 'child_process';
import { afterAll, describe, expect, test } from 'bun:test';

const sourceRoot = path.resolve(__dirname, '..', '..', '..');
const timingUrl = pathToFileURL(path.join(sourceRoot, '.claude', 'hooks', 'infrastructure', 'admission-timing.ts')).href;
const pretoolSkillPath = path.join(sourceRoot, '.claude', 'hooks', 'pretool', 'pretool-skill.ts');

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'admission-timing-'));
const TRANSCRIPT_REL = '.temp/transcripts/sess-timing.jsonl';

function writeFile(rel: string, content: string): void {
  const p = path.join(tempRoot, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
}

function setupFixture(): void {
  fs.mkdirSync(path.join(tempRoot, '.claude', 'skills'), { recursive: true });
  writeFile('.claude/skills/test-timing/SKILL.md', `---
name: test-timing
version: "1.0.0"
description: "Timing fixture skill"
model: claude-opus-5-5
effort: medium
context: fork
argument-kind: handoff
output-type: log
---

# test-timing
`);
  fs.cpSync(path.join(sourceRoot, '.claude', 'schemas'), path.join(tempRoot, '.claude', 'schemas'), { recursive: true });
  writeFile('.spec/config.md', '---\nmode: direct\n---\n\n# Config\n');
  writeFile('.spec/orchestrator/state.md', '---\nworkspace: website\nlast_updated: null\n---\n\n# Root State\n');
  writeFile('.spec/workspaces/website/orchestrator/state.md', `---
mode: direct
workspace: website
workflow_state: ready
resume_state_path: .spec/workspaces/website/orchestrator/resume-state.md
phase: null
active_agent: null
blocked: false
last_updated: 2026-05-24T10:00:00.000Z
---

# Workspace State
`);
  writeFile('.spec/workspaces/website/orchestrator/handoffs/timing.json', `${JSON.stringify({
    $schema: 'handoff-v1',
    id: 'timing',
    mode: 'direct',
    skill: 'test-timing',
    inputs: {},
    outputs: { log_path: '.spec/workspaces/website/logs/testing/test-timing/2026-05-24-run.md' },
    user_confirmation: { proceed: true }
  }, null, 2)}\n`);
}

function writeTranscript(version: string): void {
  writeFile(TRANSCRIPT_REL, JSON.stringify({
    type: 'assistant', sessionId: 'sess-timing', version,
    message: { role: 'assistant', content: [{ type: 'text', text: 'ok' }] }
  }) + '\n');
}

function runAdmission(extraEnv: Record<string, string>, transcriptVersion = '2.1.289'): SpawnSyncReturns<string> {
  writeTranscript(transcriptVersion);
  return spawnSync('bun', [pretoolSkillPath], {
    cwd: tempRoot,
    input: JSON.stringify({
      tool_name: 'Skill',
      tool_input: { skill: 'test-timing', args: '.spec/workspaces/website/orchestrator/handoffs/timing.json' },
      session_id: 'sess-timing',
      tool_use_id: 'tu-timing',
      transcript_path: path.join(tempRoot, TRANSCRIPT_REL)
    }),
    encoding: 'utf8',
    timeout: 15000,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: tempRoot,
      TAMDOMA_TEST_SPEC_ROOT: path.join(tempRoot, '.spec'),
      ...extraEnv
    }
  });
}

function timingLines(stderr: string): string[] {
  return stderr.split('\n').filter((l) => l.includes('[admission-timing]'));
}

function parseMeta(line: string): Record<string, string> {
  const meta: Record<string, string> = {};
  for (const match of line.matchAll(/(\w+)=((?:"[^"]*")|(?:\S+))/g)) {
    meta[match[1]] = match[2];
  }
  return meta;
}

setupFixture();
spawnSync('git', ['init', '-q'], { cwd: tempRoot });
afterAll(() => {
  fs.rmSync(tempRoot, { recursive: true, force: true });
});

describe('admission timing warning (criterion 3)', () => {
  test('an admission reaching 75% of the 8s timeout emits exactly one structured warning', () => {
    const started = String(Date.now() - 7000); // elapsed ≥ 6000 ⇒ crosses 0.75 × 8000
    const result = runAdmission({ TAMDOMA_TEST_ADMISSION_STARTED_MS: started });
    expect(result.status, `expected allow, got ${result.status} stderr=${result.stderr}`).toBe(0);
    const lines = timingLines(result.stderr);
    expect(lines, 'exactly one timing warning').toHaveLength(1);
    const meta = parseMeta(lines[0]);
    expect(Number(meta.duration_ms), 'duration_ms present and ≥ 6000').toBeGreaterThanOrEqual(6000);
    const stages = JSON.parse(meta.stage_durations_ms) as Record<string, number>;
    const names = Object.keys(stages);
    expect(names.length, 'stage_durations_ms records the admission stages').toBeGreaterThanOrEqual(2);
    for (const [name, ms] of Object.entries(stages)) {
      expect(ms, `stage ${name} is non-negative`).toBeGreaterThanOrEqual(0);
    }
    const sum = Object.values(stages).reduce((a, b) => a + b, 0);
    expect(sum, 'disjoint stage durations cannot exceed total duration').toBeLessThanOrEqual(Number(meta.duration_ms));
  });

  test('an admission below the threshold emits no warning', () => {
    const result = runAdmission({});
    expect(result.status, `expected allow, got ${result.status} stderr=${result.stderr}`).toBe(0);
    expect(timingLines(result.stderr)).toHaveLength(0);
  });

  test('a blocked admission past the threshold still emits exactly one warning', () => {
    const started = String(Date.now() - 7000);
    const result = runAdmission({ TAMDOMA_TEST_ADMISSION_STARTED_MS: started }, '2.1.0');
    expect(result.status, `expected block, got ${result.status} stderr=${result.stderr}`).toBe(2);
    expect(result.stderr).toContain('[tamdoma][BLOCK][host-version-below-floor]');
    expect(timingLines(result.stderr)).toHaveLength(1);
  });

  test('a registry error past the threshold still emits exactly one structured warning', () => {
    const brokenSkill: string = path.join(tempRoot, '.claude/skills/test-broken');
    fs.symlinkSync(path.join(tempRoot, 'removed-skill-target'), brokenSkill, 'dir');
    try {
      const result: SpawnSyncReturns<string> = runAdmission({
        TAMDOMA_TEST_ADMISSION_STARTED_MS: String(Date.now() - 7000)
      });
      expect(result.status).toBe(2);
      expect(result.stderr).toContain('[pretool-skill-error]');
      const lines: string[] = timingLines(result.stderr);
      expect(lines).toHaveLength(1);
      const meta: Record<string, string> = parseMeta(lines[0]);
      expect(Number(meta.duration_ms)).toBeGreaterThanOrEqual(6000);
      const stages: Record<string, number> = JSON.parse(meta.stage_durations_ms);
      expect(Object.values(stages).reduce((sum: number, ms: number): number => sum + ms, 0))
        .toBeLessThanOrEqual(Number(meta.duration_ms));
    } finally {
      fs.unlinkSync(brokenSkill);
    }
  });

  test('the timeout stays 8s: module constant matches settings.json', () => {
    const settings = JSON.parse(fs.readFileSync(path.join(sourceRoot, '.claude', 'settings.json'), 'utf8')) as {
      hooks: { PreToolUse: Array<{ matcher: string; hooks: Array<{ command: string; timeout: number }> }> }
    };
    const skillEntry = settings.hooks.PreToolUse
      .filter((g) => g.matcher === 'Skill')
      .flatMap((g) => g.hooks)
      .find((h) => h.command.includes('pretool-skill.ts'));
    expect(skillEntry?.timeout, 'pretool-skill hook timeout in settings.json').toBe(8);
    const probe = spawnSync(process.execPath, ['-e',
      `const m = await import(${JSON.stringify(timingUrl)});` +
      `console.log('CONST:' + JSON.stringify({ timeout: m.ADMISSION_TIMEOUT_MS, fraction: m.WARN_FRACTION }));`
    ], { cwd: sourceRoot, env: process.env, encoding: 'utf8' });
    expect(probe.status, `probe failed: ${probe.stderr}`).toBe(0);
    const line = probe.stdout.split('\n').find((l) => l.startsWith('CONST:')) ?? '';
    expect(JSON.parse(line.slice(6))).toEqual({ timeout: 8000, fraction: 0.75 });
  });

  test('threshold boundary: warnAdmissionTiming is silent at 5999ms and warns at 6000ms', () => {
    const probe = spawnSync(process.execPath, ['-e', [
      `const m = await import(${JSON.stringify(timingUrl)});`,
      `const lines = [];`,
      `const emit = (level, code, message, meta) => lines.push({ level, code, meta });`,
      `m.warnAdmissionTiming({ startedAt: 0, now: 5999, marks: [['stdin',0],['admission',5999]], emit });`,
      `m.warnAdmissionTiming({ startedAt: 0, now: 6000, marks: [['stdin',0],['admission',6000]], emit });`,
      `console.log('WARNINGS:' + JSON.stringify(lines));`,
    ].join('\n')], { cwd: sourceRoot, env: process.env, encoding: 'utf8' });
    expect(probe.status, `probe failed: ${probe.stderr}`).toBe(0);
    const line = probe.stdout.split('\n').find((l) => l.startsWith('WARNINGS:')) ?? '';
    const warnings = JSON.parse(line.slice(9)) as Array<{ level: string; code: string; meta: Record<string, unknown> }>;
    expect(warnings).toHaveLength(1);
    expect(warnings[0].level).toBe('WARN');
    expect(warnings[0].code).toBe('admission-timing');
    expect(warnings[0].meta.duration_ms).toBe(6000);
    expect(JSON.parse(String(warnings[0].meta.stage_durations_ms))).toEqual({ stdin: 0, admission: 6000 });
  });
});
