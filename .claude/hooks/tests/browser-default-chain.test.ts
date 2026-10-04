import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { test, expect } from 'bun:test';
import {
  CANONICAL_BROWSER_ENTRYPOINT,
  resolveBrowserDefaultChains,
} from '../infrastructure/browser-default-chain';

console.log('\nBrowser Default Chain Tests');
console.log('='.repeat(50));

test('landing-pages flow resolves to the canonical browser entrypoint', () => {
  const chain = resolveBrowserDefaultChains(process.cwd())[0];
  expect(chain.adapterPath === CANONICAL_BROWSER_ENTRYPOINT, `unexpected adapter path: ${chain.adapterPath}`).toBe(true);
  expect(chain.steps.length === 3, `expected 3 chain steps; got ${chain.steps.length}`).toBe(true);
});

test('development-check flow resolves to the canonical browser entrypoint', () => {
  const chain = resolveBrowserDefaultChains(process.cwd())[1];
  expect(chain.adapterPath === CANONICAL_BROWSER_ENTRYPOINT, `unexpected adapter path: ${chain.adapterPath}`).toBe(true);
  expect(chain.steps.length === 2, `expected 2 chain steps; got ${chain.steps.length}`).toBe(true);
});

test('both resolved flows share the same adapter path', () => {
  const chains = resolveBrowserDefaultChains(process.cwd());
  expect(chains[0].adapterPath === chains[1].adapterPath, 'expected both flows to end at the same adapter').toBe(true);
});

test('a browser-core script entrypoint is rejected with the mismatch error', () => {
  const rootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'browser-default-chain-'));
  try {
    const connectorDir = path.join(rootDir, '.claude', 'skills', '_shared', 'subroutines', 'connectors');
    fs.mkdirSync(connectorDir, { recursive: true });
    fs.writeFileSync(
      path.join(connectorDir, 'browser-automation.md'),
      '**Entrypoint (both runtimes):** `$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs`\n'
    );
    const subroutineDir = path.join(rootDir, '.claude', 'skills', '_shared', 'subroutines', 'validation');
    fs.mkdirSync(subroutineDir, { recursive: true });
    fs.writeFileSync(
      path.join(subroutineDir, 'page-speed.md'),
      'Invoke subroutine: `connectors/browser-automation`\n'
    );
    const blueprintDir = path.join(rootDir, '.claude', 'workspaces', 'landing-pages', 'blueprints');
    fs.mkdirSync(blueprintDir, { recursive: true });
    fs.writeFileSync(
      path.join(blueprintDir, 'advertising-landing-page.md'),
      'subroutines/validation/page-speed.md\n'
    );
    expect(() => resolveBrowserDefaultChains(rootDir)).toThrow(
      /connector entrypoint mismatch: expected blepsis, got/
    );
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
});
