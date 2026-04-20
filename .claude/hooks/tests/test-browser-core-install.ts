#!/usr/bin/env bun
/**
 * Browser-Core Install Presence Test
 *
 * Doubles as the framework:verify check "browser-core global skill is
 * installed on this machine":
 * - Unit-level: exercises the resolver against synthetic HOME
 *   directories with and without the skill present.
 * - Production-level: runs the resolver against the real HOME and
 *   fails with a clear actionable message when neither
 *   ~/.claude/skills/browser-core/ nor ~/.codex/skills/browser-core/
 *   is installed.
 *
 * This is installation-presence only. Live Chrome readiness is the
 * responsibility of `bun run browser-core:install-verify`, which runs
 * separately from the framework-verify lane.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  \u2713 ${name}`);
  } catch (e) {
    failed++;
    console.log(`  \u2717 ${name}`);
    console.log(`    Error: ${(e as Error).message}`);
  }
}

function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error(msg);
}

interface InstallResolution {
  present: boolean;
  claudeInstall: string | null;
  codexInstall: string | null;
  message: string;
}

/**
 * Resolve browser-core install presence. Accepts any number of runtime
 * home directories (typically both ~/.claude and ~/.codex) and returns
 * whichever installs are present plus an actionable message when none.
 */
function resolveBrowserCoreInstall(homeDir: string): InstallResolution {
  const claudePath = path.join(homeDir, '.claude', 'skills', 'browser-core', 'SKILL.md');
  const codexPath = path.join(homeDir, '.codex', 'skills', 'browser-core', 'SKILL.md');
  const claudeInstall = fs.existsSync(claudePath) ? claudePath : null;
  const codexInstall = fs.existsSync(codexPath) ? codexPath : null;

  if (claudeInstall || codexInstall) {
    return {
      present: true,
      claudeInstall,
      codexInstall,
      message:
        `browser-core installed at: ${[claudeInstall, codexInstall].filter(Boolean).join(' | ')}`,
    };
  }

  return {
    present: false,
    claudeInstall: null,
    codexInstall: null,
    message:
      `browser-core global skill is not installed on this machine.\n` +
      `Expected one of:\n` +
      `  - ${claudePath}\n` +
      `  - ${codexPath}\n` +
      `Run: bun run browser-core:install\n` +
      `(from the tamdoma-framework repo checkout)`,
  };
}

console.log('\nBrowser-Core Install Presence Tests');
console.log('='.repeat(50));

// ============================================================================
// Unit-level
// ============================================================================

console.log('\nunit:');

const tmpRoot = path.join(os.tmpdir(), `browser-core-install-test-${process.pid}`);
const absent = path.join(tmpRoot, 'absent');
const claudeOnly = path.join(tmpRoot, 'claude-only');
const codexOnly = path.join(tmpRoot, 'codex-only');
const bothPresent = path.join(tmpRoot, 'both-present');

function touch(file: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, '---\nname: browser-core\n---\n', 'utf8');
}

try {
  fs.mkdirSync(absent, { recursive: true });
  touch(path.join(claudeOnly, '.claude', 'skills', 'browser-core', 'SKILL.md'));
  touch(path.join(codexOnly, '.codex', 'skills', 'browser-core', 'SKILL.md'));
  touch(path.join(bothPresent, '.claude', 'skills', 'browser-core', 'SKILL.md'));
  touch(path.join(bothPresent, '.codex', 'skills', 'browser-core', 'SKILL.md'));

  test('absent HOME → not present, actionable message includes install command', () => {
    const r = resolveBrowserCoreInstall(absent);
    const normalized = r.message.replace(/\\/g, '/');
    assert(!r.present, 'expected not present');
    assert(normalized.includes('bun run browser-core:install'), 'message must name the install command');
    assert(normalized.includes('.claude/skills/browser-core/SKILL.md'), 'message must list expected Claude path');
    assert(normalized.includes('.codex/skills/browser-core/SKILL.md'), 'message must list expected Codex path');
  });

  test('Claude-only install → present', () => {
    const r = resolveBrowserCoreInstall(claudeOnly);
    assert(r.present, 'expected present');
    assert(r.claudeInstall !== null, 'expected claudeInstall set');
    assert(r.codexInstall === null, 'expected codexInstall null');
  });

  test('Codex-only install → present', () => {
    const r = resolveBrowserCoreInstall(codexOnly);
    assert(r.present, 'expected present');
    assert(r.codexInstall !== null, 'expected codexInstall set');
    assert(r.claudeInstall === null, 'expected claudeInstall null');
  });

  test('both runtimes installed → present, both paths reported', () => {
    const r = resolveBrowserCoreInstall(bothPresent);
    assert(r.present, 'expected present');
    assert(r.claudeInstall !== null && r.codexInstall !== null, 'expected both paths reported');
  });
} finally {
  fs.rmSync(tmpRoot, { recursive: true, force: true });
}

// ============================================================================
// Production-level: real HOME
// ============================================================================

console.log('\nreal environment:');

test('browser-core is installed on this machine', () => {
  const home = process.env.HOME || process.env.USERPROFILE;
  if (!home) throw new Error('HOME/USERPROFILE is not set; cannot resolve install paths');

  const r = resolveBrowserCoreInstall(home);
  if (!r.present) {
    throw new Error(r.message);
  }
  console.log(`    ${r.message}`);
});

// ============================================================================
// Summary
// ============================================================================

console.log('\n' + '='.repeat(50));
console.log(`Browser-Core Install Presence Tests: ${passed} passed, ${failed} failed`);

if (failed > 0) {
  process.exit(1);
}
