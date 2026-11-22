/**
 * PRETOOL BASH LEASE OBSERVER TESTS
 *
 * The Bash PreToolUse entry is a fail-open lease observer plus a forked
 * selection-writer guard. Spawned-hook proof: a payload whose session_id
 * matches the lease owner refreshes last_seen once the gap exceeds
 * LEASE_REFRESH_THROTTLE_MS; a foreign session, malformed stdin, and a
 * missing .spec all exit 0 without touching the lease. A payload carrying
 * agent_id whose command names approve-checkpoint.ts is refused: a forked
 * agent never resolves the open checkpoint gate, while the same command
 * without agent_id passes.
 */

import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { test, expect } from 'bun:test';

const SOURCE_ROOT = process.cwd();
const HOOK = path.join(SOURCE_ROOT, '.claude/hooks/pretool/pretool-bash-lease.ts');
const MIN = 60 * 1000;

function makeRoot(withSpec = true): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pretool-bash-lease-'));
  if (withSpec) {
    fs.mkdirSync(path.join(root, '.spec', 'orchestrator'), { recursive: true });
  }
  return root;
}

function leasePathAt(root: string): string {
  return path.join(root, '.spec', 'orchestrator', 'session-lease.json');
}

function writeLease(root: string, sessionId: string, lastSeen: number): void {
  fs.writeFileSync(leasePathAt(root), JSON.stringify({ session_id: sessionId, last_seen: lastSeen }));
}

function leaseAt(root: string): { session_id: string; last_seen: number } {
  return JSON.parse(fs.readFileSync(leasePathAt(root), 'utf8'));
}

function spawnObserver(root: string, payload: unknown, now: number): ReturnType<typeof spawnSync> {
  return spawnSync('bun', [HOOK], {
    cwd: root,
    input: typeof payload === 'string' ? payload : JSON.stringify(payload),
    encoding: 'utf8',
    timeout: 15000,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: root,
      TAMDOMA_TEST_SPEC_ROOT: path.join(root, '.spec'),
      TAMDOMA_TEST_NOW_MS: String(now),
      TAMDOMA_TEST_MODE: 'true'
    }
  });
}

function bashPayload(sessionId: string, command: string, agentId?: string): Record<string, unknown> {
  return { tool_name: 'Bash', tool_input: { command }, session_id: sessionId, ...(agentId !== undefined ? { agent_id: agentId } : {}) };
}

test('matching session_id refreshes last_seen past the refresh throttle', () => {
  const root = makeRoot();
  try {
    const now = Date.now();
    const stale = now - 2 * MIN;
    writeLease(root, 'sess-a', stale);
    const result = spawnObserver(root, bashPayload('sess-a', 'echo hi'), now);
    expect(result.status, 'owner payload exits 0: ' + result.stderr).toBe(0);
    expect(leaseAt(root), 'last_seen advanced to now').toEqual({ session_id: 'sess-a', last_seen: now });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('foreign session_id leaves the lease untouched', () => {
  const root = makeRoot();
  try {
    const now = Date.now();
    const stale = now - 2 * MIN;
    writeLease(root, 'sess-b', stale);
    const result = spawnObserver(root, bashPayload('sess-a', 'echo hi'), now);
    expect(result.status, 'foreign payload exits 0: ' + result.stderr).toBe(0);
    expect(leaseAt(root), 'foreign refresh writes nothing').toEqual({ session_id: 'sess-b', last_seen: stale });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('malformed stdin exits 0 (fail-open observer)', () => {
  const root = makeRoot();
  try {
    const result = spawnObserver(root, '{', Date.now());
    expect(result.status, 'malformed stdin exits 0: ' + result.stderr).toBe(0);
    expect(result.stdout).toBe('');
    expect(result.stderr).toBe('');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('lease write failure exits 0 without a block decision or changing the lease', () => {
  const root: string = makeRoot();
  try {
    const now: number = Date.now();
    writeLease(root, 'sess-a', now - 2 * MIN);
    const before: string = fs.readFileSync(leasePathAt(root), 'utf8');
    fs.mkdirSync(leasePathAt(root) + '.tmp');
    const result: ReturnType<typeof spawnSync> = spawnObserver(root, bashPayload('sess-a', 'echo hi'), now);
    expect(result.status, 'failed refresh allows Bash: ' + result.stderr).toBe(0);
    expect(result.stderr).toContain('[WARN][session-lease-refresh]');
    expect(result.stderr).toContain('EISDIR');
    expect(result.stdout).not.toContain('permissionDecision');
    expect(result.stderr).not.toContain('[BLOCK]');
    expect(fs.readFileSync(leasePathAt(root), 'utf8')).toBe(before);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('no lease file and no .spec exits 0 without creating a lease', () => {
  const root = makeRoot(false);
  try {
    const result = spawnObserver(root, bashPayload('sess-a', 'echo hi'), Date.now());
    expect(result.status, 'leaseless payload exits 0: ' + result.stderr).toBe(0);
    expect(fs.existsSync(leasePathAt(root)), 'observer never creates the lease').toBe(false);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('a forked approve-checkpoint.ts command is refused; the same command without agent_id passes', () => {
  const root = makeRoot();
  try {
    const now = Date.now();
    const stale = now - 2 * MIN;
    writeLease(root, 'sess-a', stale);
    const command = 'bun .claude/workflow/scripts/approve-checkpoint.ts --phase worker_gate';

    const forked = spawnObserver(root, bashPayload('sess-a', command, 'agent-forked'), now);
    expect(forked.status, 'forked caller refused: ' + String(forked.stderr) + String(forked.stdout)).not.toBe(0);
    const forkedOut = String(forked.stderr) + String(forked.stdout);
    expect(forkedOut).toContain('selection-writer');
    expect(forkedOut).toContain('approve-checkpoint.ts');
    expect(leaseAt(root), 'a refused forked call still observed the lease').toEqual({ session_id: 'sess-a', last_seen: now });

    writeLease(root, 'sess-a', stale);
    const main = spawnObserver(root, bashPayload('sess-a', command), now);
    expect(main.status, 'main session runs the script: ' + main.stderr).toBe(0);
    expect(leaseAt(root)).toEqual({ session_id: 'sess-a', last_seen: now });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('prescribed Bash command forms all exit 0', () => {
  const root = makeRoot();
  try {
    const now = Date.now();
    const commands = [
      'blepsis screenshot T dir/shot.png',
      'blepsis html T > dir/page.html',
      'bun run integration lens upload --dir x --agent-acknowledged-write true',
      "sed -i 's/a/b/' f.md",
      'paste a b | grep x',
      'bun -e \'require("fs").writeFileSync("f","x")\''
    ];
    for (const command of commands) {
      const result = spawnObserver(root, bashPayload('sess-a', command), now);
      expect(result.status, 'command exits 0: ' + command).toBe(0);
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
