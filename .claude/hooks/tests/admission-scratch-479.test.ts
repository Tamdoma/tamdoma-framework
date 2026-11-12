/**
 * admission-scratch-479 Test (leaf: admission-reads, criterion 4)
 *
 * Admission over a scratch session shaped like issue #479 — a ~35MB
 * transcript, a ~9MB hook state, and a 120-skill catalog — returns the same
 * verdict as the base hook. The base verdict was recorded at plan.synthesis
 * on the unmodified checkout with this exact fixture: exit 0 (allow), the
 * unfinished blueprint record reclaimed into attempt_records, a fresh
 * dispatch record written, one allow effort-guard decision, and no timing
 * warning.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';

const sourceRoot = path.resolve(__dirname, '..', '..', '..');
const pretoolSkillPath = path.join(sourceRoot, '.claude', 'hooks', 'pretool', 'pretool-skill.ts');

const NEW_HANDOFF = '.spec/workspaces/website/orchestrator/handoffs/new-direct.json';
const PRIOR_HANDOFF = '.spec/workspaces/website/orchestrator/handoffs/prior-blueprint.json';
const STATE_REL = '.spec/workspaces/website/orchestrator/.hook-state.json';
const TRANSCRIPT_LINES = 60000;
const PAD_RECORDS = 4000;

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'admission-479-'));
let transcriptPath = '';
let transcriptSize = 0;
let stateSize = 0;

function writeFile(rel: string, content: string): void {
  const p = path.join(tempRoot, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
}

beforeAll(() => {
  // 120 skills, each with body subdirectories (the shape whose recursive
  // walk cost 1.8s on the incident machine).
  for (let i = 1; i <= 120; i++) {
    const id = String(i).padStart(3, '0');
    const dir = `.claude/skills/test-scratch-${id}`;
    writeFile(`${dir}/SKILL.md`, `---
name: test-scratch-${id}
version: "1.0.0"
description: "Scratch skill ${id}"
model: claude-opus-5-5
effort: medium
context: fork
argument-kind: handoff
output-type: log
---

# test-scratch-${id}
`);
    for (const sub of ['scripts', 'test', 'data']) {
      writeFile(`${dir}/${sub}/body.txt`, 'body\n');
    }
  }
  writeFile('.claude/skills/_shared/libraries/some-lib/SKILL.md', '---\nname: some-lib\n---\n');
  writeFile('.claude/skills/_template/SKILL.md', '---\nname: template\n---\n');
  fs.cpSync(path.join(sourceRoot, '.claude', 'schemas'), path.join(tempRoot, '.claude', 'schemas'), { recursive: true });
  spawnSync('git', ['init', '-q'], { cwd: tempRoot });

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
  writeFile(PRIOR_HANDOFF, `${JSON.stringify({
    $schema: 'handoff-v1', id: 'prior-blueprint', mode: 'blueprint', skill: 'test-scratch-001',
    phase: 'p1', inputs: {},
    outputs: { log_path: '.spec/workspaces/website/logs/testing/test-scratch-001/2026-05-24-prior.md' },
    user_confirmation: { proceed: true }
  }, null, 2)}\n`);
  writeFile(NEW_HANDOFF, `${JSON.stringify({
    $schema: 'handoff-v1', id: 'new-direct', mode: 'direct', skill: 'test-scratch-001',
    inputs: {},
    outputs: { log_path: '.spec/workspaces/website/logs/testing/test-scratch-001/2026-05-24-new.md' },
    user_confirmation: { proceed: true }
  }, null, 2)}\n`);

  // ~35MB transcript: versioned assistant lines + a cost-state last line.
  transcriptPath = path.join(tempRoot, 'transcript.jsonl');
  const out = fs.createWriteStream(transcriptPath);
  const pad = 'x'.repeat(400);
  for (let i = 0; i < TRANSCRIPT_LINES; i++) {
    out.write(JSON.stringify({
      type: 'assistant', sessionId: 'sess-479', version: '2.1.289',
      message: { role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: pad + i }] }
    }) + '\n');
  }
  out.write(JSON.stringify({ type: 'cost-state' }) + '\n');
  out.end();
  return new Promise<void>((resolve, reject) => {
    out.on('finish', () => {
      // ~9MB hook state: an unfinished blueprint-mode record keyed by the
      // new handoff path (reclaim reads the big transcript to end-check the
      // dead caller session) plus padding records.
      const dispatches: Record<string, unknown> = {
        [NEW_HANDOFF]: {
          session_id: 'sess-479', skill: 'test-scratch-001',
          handoff_path: PRIOR_HANDOFF,
          log_path: '.spec/workspaces/website/logs/testing/test-scratch-001/2026-05-24-prior.md',
          window_key: NEW_HANDOFF,
          opened_at: Date.now(),
          caller_transcript_path: transcriptPath
        }
      };
      for (let i = 0; i < PAD_RECORDS; i++) {
        const key = `.spec/pad/handoff-${i}.json`;
        dispatches[key] = {
          session_id: `s-${i}`, skill: `test-scratch-${String((i % 120) + 1).padStart(3, '0')}`,
          handoff_path: key, log_path: `.spec/pad/logs/l-${i}.md`, window_key: key,
          opened_at: Date.now() + i, pad: 'y'.repeat(2000)
        };
      }
      writeFile(STATE_REL, JSON.stringify({ skill_dispatches: dispatches }));
      transcriptSize = fs.statSync(transcriptPath).size;
      stateSize = fs.statSync(path.join(tempRoot, STATE_REL)).size;
      resolve();
    });
    out.on('error', reject);
  });
}, 180000);

afterAll(() => {
  fs.rmSync(tempRoot, { recursive: true, force: true });
});

describe('admission over a #479-shaped scratch session (criterion 4)', () => {
  test('fixture is incident-shaped: multi-MB transcript and state, many skills', () => {
    expect(transcriptSize).toBeGreaterThan(20 * 1024 * 1024);
    expect(stateSize).toBeGreaterThan(5 * 1024 * 1024);
    expect(fs.readdirSync(path.join(tempRoot, '.claude', 'skills')).length).toBeGreaterThanOrEqual(120);
  });

  test('returns the recorded base verdict: allow, with the reclaim applied', () => {
    const result = spawnSync('bun', [pretoolSkillPath], {
      cwd: tempRoot,
      input: JSON.stringify({
        tool_name: 'Skill',
        tool_input: { skill: 'test-scratch-001', args: NEW_HANDOFF },
        session_id: 'sess-479-new',
        tool_use_id: 'tu-479',
        transcript_path: transcriptPath
      }),
      encoding: 'utf8',
      timeout: 30000,
      env: {
        ...process.env,
        CLAUDE_PROJECT_DIR: tempRoot,
        TAMDOMA_TEST_SPEC_ROOT: path.join(tempRoot, '.spec')
      }
    });
    expect(result.status, `expected exit 0, got ${result.status} stderr=${result.stderr}`).toBe(0);

    // The admission really ran the touched paths: the host-version gate read
    // the transcript (guard decision recorded allow), the reclaim read its
    // tail (old record preserved, new record written), the catalog scan
    // found the fixture skill.
    const state = JSON.parse(fs.readFileSync(path.join(tempRoot, STATE_REL), 'utf8')) as {
      skill_dispatches: Record<string, { session_id: string; tool_use_id?: string }>;
      attempt_records: Record<string, unknown>;
    };
    const record = state.skill_dispatches[NEW_HANDOFF];
    expect(record.session_id, 'reclaim replaced the dead session record').toBe('sess-479-new');
    expect(record.tool_use_id).toBe('tu-479');
    expect(
      Object.keys(state.attempt_records).some((k) => k.startsWith(NEW_HANDOFF)),
      'the dead session record is preserved in attempt_records'
    ).toBe(true);

    const decisionsPath = path.join(tempRoot, '.spec/workspaces/website/orchestrator/effort-guard-decisions.jsonl');
    const decisions = fs.readFileSync(decisionsPath, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l) as { decision: string });
    expect(decisions.some((d) => d.decision === 'allow'), 'an allow effort-guard decision was recorded').toBe(true);

    expect(
      result.stderr.split('\n').filter((l) => l.includes('[admission-timing]')),
      'a fast admission emits no timing warning'
    ).toHaveLength(0);
  });
});
