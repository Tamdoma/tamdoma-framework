#!/usr/bin/env bun

import {
  CANONICAL_BROWSER_CORE_ENTRYPOINT,
  resolveBrowserDefaultChains,
} from '../infrastructure/browser-default-chain';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (e) {
    failed++;
    console.log(`  ✗ ${name}`);
    console.log(`    Error: ${(e as Error).message}`);
  }
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

console.log('\nBrowser Default Chain Tests');
console.log('='.repeat(50));

test('landing-pages flow resolves to the canonical browser-core adapter', () => {
  const chain = resolveBrowserDefaultChains(process.cwd())[0];
  assert(chain.adapterPath === CANONICAL_BROWSER_CORE_ENTRYPOINT, `unexpected adapter path: ${chain.adapterPath}`);
  assert(chain.steps.length === 3, `expected 3 chain steps; got ${chain.steps.length}`);
});

test('development-check flow resolves to the canonical browser-core adapter', () => {
  const chain = resolveBrowserDefaultChains(process.cwd())[1];
  assert(chain.adapterPath === CANONICAL_BROWSER_CORE_ENTRYPOINT, `unexpected adapter path: ${chain.adapterPath}`);
  assert(chain.steps.length === 2, `expected 2 chain steps; got ${chain.steps.length}`);
});

test('both resolved flows share the same adapter path', () => {
  const chains = resolveBrowserDefaultChains(process.cwd());
  assert(chains[0].adapterPath === chains[1].adapterPath, 'expected both flows to end at the same adapter');
});

console.log('\n' + '='.repeat(50));
console.log(`Browser Default Chain Tests: ${passed} passed, ${failed} failed`);

if (failed > 0) {
  process.exit(1);
}
