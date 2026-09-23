/**
 * variant-builder-no-browser hook stdin tests
 *
 * Feeds real hook stdin JSON through both enforcement entry points
 * (pretool-bash-astro-init.ts and pretool-web-surface.ts):
 * - bound design-variant-batch agent blocked on Bash (both hooks) and on
 *   mcp__claude-in-chrome__navigate (web-surface hook)
 * - unbound child blocked while a variant-batch slot dispatch is claimed-unbound
 * - bound design-compose-batch agent allowed
 * - main session (no agent_id) allowed even with a pending variant dispatch
 * - unbound agent with no pending variant dispatch allowed
 */

import { spawnSync, type SpawnSyncReturns } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { test, expect } from 'bun:test';

const bashHookPath = path.join(__dirname, '..', 'pretool', 'pretool-bash-astro-init.ts');
const webSurfaceHookPath = path.join(__dirname, '..', 'pretool', 'pretool-web-surface.ts');

const SESSION = 'sess-variant-guard';
const SLOT = 'meta-batch-slot-1';
const VARIANT_WORKER = 'design-variant-batch';
const COMPOSE_WORKER = 'design-compose-batch';
const VARIANT_HANDOFF = '/.spec/orchestrator/handoffs/variant-b1.json';
const VARIANT_WINDOW_KEY = '.spec/orchestrator/handoffs/variant-b1.json';
const COMPOSE_HANDOFF = '/.spec/orchestrator/handoffs/compose-b1.json';
const COMPOSE_WINDOW_KEY = '.spec/orchestrator/handoffs/compose-b1.json';
const RULE_TAG = '[variant-builder-no-browser]';

function boundVariantState(agentId: string): Record<string, unknown> {
  return {
    skill_dispatches: {
      [VARIANT_WINDOW_KEY]: {
        session_id: SESSION,
        skill: SLOT,
        handoff_path: VARIANT_HANDOFF,
        log_path: '/.spec/orchestrator/logs/variant-b1.md',
        window_key: VARIANT_WINDOW_KEY,
        agent_id: agentId,
        opened_at: Date.now()
      }
    },
    slot_dispatches: {
      [SESSION + ':' + SLOT]: {
        session_id: SESSION,
        slot: SLOT,
        worker: VARIANT_WORKER,
        handoff_path: VARIANT_HANDOFF,
        claimed_at: Date.now()
      }
    }
  };
}

function pendingVariantState(): Record<string, unknown> {
  return {
    skill_dispatches: {
      [VARIANT_WINDOW_KEY]: {
        session_id: SESSION,
        skill: SLOT,
        handoff_path: VARIANT_HANDOFF,
        log_path: '/.spec/orchestrator/logs/variant-b1.md',
        window_key: VARIANT_WINDOW_KEY,
        opened_at: Date.now()
      }
    },
    slot_dispatches: {
      [SESSION + ':' + SLOT]: {
        session_id: SESSION,
        slot: SLOT,
        worker: VARIANT_WORKER,
        handoff_path: VARIANT_HANDOFF,
        claimed_at: Date.now()
      }
    }
  };
}

function boundComposeState(agentId: string): Record<string, unknown> {
  return {
    skill_dispatches: {
      [COMPOSE_WINDOW_KEY]: {
        session_id: SESSION,
        skill: COMPOSE_WORKER,
        handoff_path: COMPOSE_HANDOFF,
        log_path: '/.spec/orchestrator/logs/compose-b1.md',
        window_key: COMPOSE_WINDOW_KEY,
        agent_id: agentId,
        opened_at: Date.now()
      }
    }
  };
}

const sourceRoot = path.resolve(__dirname, '..', '..', '..');

function createHookRoot(state?: Record<string, unknown>): string {
  const rootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'variant-guard-'));
  fs.symlinkSync(
    path.join(sourceRoot, '.claude'),
    path.join(rootDir, '.claude'),
    process.platform === 'win32' ? 'junction' : 'dir'
  );
  const stateDir = path.join(rootDir, '.spec', 'orchestrator');
  fs.mkdirSync(stateDir, { recursive: true });
  if (state) {
    fs.writeFileSync(path.join(stateDir, '.hook-state.json'), JSON.stringify(state), 'utf8');
  }
  return rootDir;
}

function runHook(
  hookPath: string,
  rootDir: string,
  stdin: Record<string, unknown>
): SpawnSyncReturns<string> {
  return spawnSync('bun', [hookPath], {
    cwd: rootDir,
    input: JSON.stringify(stdin),
    encoding: 'utf8',
    timeout: 10000,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: rootDir,
      TAMDOMA_TEST_SPEC_ROOT: path.join(rootDir, '.spec'),
      TAMDOMA_TEST_MODE: 'true'
    }
  });
}

function bashStdin(agentId?: string, sessionId: string = SESSION): Record<string, unknown> {
  const stdin: Record<string, unknown> = {
    tool_name: 'Bash',
    tool_input: { command: 'echo variant-guard-probe' },
    session_id: sessionId
  };
  if (agentId !== undefined) {
    stdin.agent_id = agentId;
  }
  return stdin;
}

console.log('\nVariant Builder No-Browser Hook Tests');
console.log('='.repeat(50));

test('bound design-variant-batch agent blocked on Bash through both entry points', () => {
  const rootDir = createHookRoot(boundVariantState('agent-v1'));
  try {
    for (const hookPath of [bashHookPath, webSurfaceHookPath]) {
      const result = runHook(hookPath, rootDir, bashStdin('agent-v1'));
      expect(result.status, path.basename(hookPath) + ' status').toBe(2);
      expect(result.stderr.includes(RULE_TAG), path.basename(hookPath) + ' stderr: ' + result.stderr).toBe(true);
      expect(result.stderr.includes(VARIANT_HANDOFF), 'block names bound dispatch').toBe(true);
    }
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
}, { timeout: 60000 });

test('bound design-variant-batch agent blocked on browser MCP navigate', () => {
  const rootDir = createHookRoot(boundVariantState('agent-v1'));
  try {
    const result = runHook(webSurfaceHookPath, rootDir, {
      tool_name: 'mcp__claude-in-chrome__navigate',
      tool_input: { url: 'https://example.com' },
      session_id: SESSION,
      agent_id: 'agent-v1'
    });
    expect(result.status, 'navigate status').toBe(2);
    expect(result.stderr.includes(RULE_TAG), 'navigate stderr: ' + result.stderr).toBe(true);
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
}, { timeout: 60000 });

test('unbound child blocked while variant-batch slot dispatch is claimed-unbound', () => {
  const rootDir = createHookRoot(pendingVariantState());
  try {
    const result = runHook(bashHookPath, rootDir, bashStdin('agent-child-unbound'));
    expect(result.status, 'pending-window status').toBe(2);
    expect(result.stderr.includes(RULE_TAG), 'pending-window stderr: ' + result.stderr).toBe(true);
    expect(result.stderr.includes(SLOT), 'block names pending slot').toBe(true);
    expect(result.stderr.includes(VARIANT_HANDOFF), 'block names pending handoff').toBe(true);
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
}, { timeout: 60000 });

test('bound design-compose-batch agent allowed on Bash', () => {
  const rootDir = createHookRoot(boundComposeState('agent-c1'));
  try {
    const result = runHook(bashHookPath, rootDir, bashStdin('agent-c1'));
    expect(result.status, 'compose status: ' + result.stderr).toBe(0);
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
}, { timeout: 60000 });

test('main session without agent_id allowed on Bash even with pending variant dispatch', () => {
  const rootDir = createHookRoot(pendingVariantState());
  try {
    const result = runHook(bashHookPath, rootDir, bashStdin());
    expect(result.status, 'main session status: ' + result.stderr).toBe(0);
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
}, { timeout: 60000 });

test('unbound agent with no pending variant dispatch allowed on Bash', () => {
  const rootDir = createHookRoot({});
  try {
    const result = runHook(bashHookPath, rootDir, bashStdin('agent-free'));
    expect(result.status, 'unbound status: ' + result.stderr).toBe(0);
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
}, { timeout: 60000 });
