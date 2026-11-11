// Shared rendered-site fixture for the capture-time font gate: seed site-2
// tree plus the committed site-2 package (optionally mutated before render),
// statically checked so only the browser gate can refuse. Used by
// chain-capture-font-gate.test.ts and chain-capture-private-browser.test.ts.

import { expect } from 'bun:test';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  checkPackageRender,
  parseSitePackage,
  validateSitePackage
} from '../../../../skills/_shared/libraries/site-design';
import { CONTACT_FIELD_PROFILES } from '../lib/satellite-vocabulary';
import { renderSitePackage } from '../../../../skills/dev-render-satellite/scripts/site-package-render';

const HERE = dirname(fileURLToPath(import.meta.url));
const CHAIN_HOME = join(HERE, 'fixture-network', 'homepage-chain');
const SEED_SITE = join(CHAIN_HOME, 'seed', 'sites', 'site-2');
const SEED_PACKAGE = join(CHAIN_HOME, 'site-packages', 'site-2');

export const FONT_GATE_SITE_ID = 'site-2';
const SITE_ROOT = 'siteRoot';

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;

export interface FontFixtureSite {
  siteRoot: string;
  packageDir: string;
  cleanup: () => void;
}

export const fontFixtureSite = async (mutatePackage: (packageDir: string) => void): Promise<FontFixtureSite> => {
  const root = mkdtempSync(join(tmpdir(), 'chain-font-gate-'));
  const siteRoot = join(root, SITE_ROOT);
  cpSync(SEED_SITE, siteRoot, { recursive: true });
  const packageDir = join(siteRoot, '05-design-system', 'site-design');
  cpSync(SEED_PACKAGE, packageDir, { recursive: true });
  writeFileSync(join(siteRoot, '04-content', 'home-display.json'),
    JSON.stringify({ schema_version: 1, headline: { text: 'Font gate home', claims: [] }, lines: [] }) + '\n');
  mutatePackage(packageDir);
  const pkg = parseSitePackage(readFileSync(join(packageDir, 'manifest.json'), 'utf8'));
  const sitemap = readJson<{ pages: Array<{ page_kind: string; contact_pair?: { field_profile: string } }> }>(
    join(siteRoot, '03-ia', 'sitemap.json')
  );
  const contactProfile = CONTACT_FIELD_PROFILES.find(
    (profile) => profile.id === sitemap.pages.find((page) => page.page_kind === 'contact')?.contact_pair?.field_profile
  );
  expect(validateSitePackage(packageDir, [], contactProfile), 'mutated package still passes static checks').toEqual([]);
  expect(checkPackageRender(packageDir, pkg), 'mutated package renders').toEqual([]);
  const out = await renderSitePackage({
    siteId: FONT_GATE_SITE_ID,
    siteRoot,
    siteUrl: 'https://font-gate.example',
    seed: null,
    rendererVersion: '1.12.1',
    prepare: false
  });
  expect(out.pages.length).toBeGreaterThan(0);
  return { siteRoot, packageDir, cleanup: () => rmSync(root, { recursive: true, force: true }) };
};
