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
import { afterAll, beforeAll, expect, test } from 'bun:test';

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

beforeAll(() => {
  fs.mkdirSync(absent, { recursive: true });
  touch(path.join(claudeOnly, '.claude', 'skills', 'browser-core', 'SKILL.md'));
  touch(path.join(codexOnly, '.codex', 'skills', 'browser-core', 'SKILL.md'));
  touch(path.join(bothPresent, '.claude', 'skills', 'browser-core', 'SKILL.md'));
  touch(path.join(bothPresent, '.codex', 'skills', 'browser-core', 'SKILL.md'));
});

afterAll(() => {
  fs.rmSync(tmpRoot, { recursive: true, force: true });
});

test('absent HOME → not present, actionable message includes install command', () => {
    const r = resolveBrowserCoreInstall(absent);
    const normalized = r.message.replace(/\\/g, '/');
    expect(!r.present, 'expected not present').toBe(true);
    expect(normalized.includes('bun run browser-core:install'), 'message must name the install command').toBe(true);
    expect(normalized.includes('.claude/skills/browser-core/SKILL.md'), 'message must list expected Claude path').toBe(true);
    expect(normalized.includes('.codex/skills/browser-core/SKILL.md'), 'message must list expected Codex path').toBe(true);
  });

  test('Claude-only install → present', () => {
    const r = resolveBrowserCoreInstall(claudeOnly);
    expect(r.present, 'expected present').toBe(true);
    expect(r.claudeInstall !== null, 'expected claudeInstall set').toBe(true);
    expect(r.codexInstall === null, 'expected codexInstall null').toBe(true);
  });

  test('Codex-only install → present', () => {
    const r = resolveBrowserCoreInstall(codexOnly);
    expect(r.present, 'expected present').toBe(true);
    expect(r.codexInstall !== null, 'expected codexInstall set').toBe(true);
    expect(r.claudeInstall === null, 'expected claudeInstall null').toBe(true);
  });

  test('both runtimes installed → present, both paths reported', () => {
    const r = resolveBrowserCoreInstall(bothPresent);
    expect(r.present, 'expected present').toBe(true);
    expect(r.claudeInstall !== null && r.codexInstall !== null, 'expected both paths reported').toBe(true);
  });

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

