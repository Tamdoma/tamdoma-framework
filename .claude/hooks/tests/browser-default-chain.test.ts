import { test, expect } from 'bun:test';
import {
  CANONICAL_BROWSER_CORE_ENTRYPOINT,
  resolveBrowserDefaultChains,
} from '../infrastructure/browser-default-chain';

console.log('\nBrowser Default Chain Tests');
console.log('='.repeat(50));

test('landing-pages flow resolves to the canonical browser-core adapter', () => {
  const chain = resolveBrowserDefaultChains(process.cwd())[0];
  expect(chain.adapterPath === CANONICAL_BROWSER_CORE_ENTRYPOINT, `unexpected adapter path: ${chain.adapterPath}`).toBe(true);
  expect(chain.steps.length === 3, `expected 3 chain steps; got ${chain.steps.length}`).toBe(true);
});

test('development-check flow resolves to the canonical browser-core adapter', () => {
  const chain = resolveBrowserDefaultChains(process.cwd())[1];
  expect(chain.adapterPath === CANONICAL_BROWSER_CORE_ENTRYPOINT, `unexpected adapter path: ${chain.adapterPath}`).toBe(true);
  expect(chain.steps.length === 2, `expected 2 chain steps; got ${chain.steps.length}`).toBe(true);
});

test('both resolved flows share the same adapter path', () => {
  const chains = resolveBrowserDefaultChains(process.cwd());
  expect(chains[0].adapterPath === chains[1].adapterPath, 'expected both flows to end at the same adapter').toBe(true);
});

