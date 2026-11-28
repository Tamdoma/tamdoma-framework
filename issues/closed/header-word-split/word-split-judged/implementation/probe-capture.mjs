// probe: capture site-1 of committed distinct-15 case, print header_fit forms
import { cpSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const REPO = process.argv[2];
const siteSrc = process.argv[3];
const { captureSite } = await import(REPO + '/.claude/skills/_shared/libraries/satellite-site-capture.ts');
const { launchIsolatedBrowser, closeBrowser } = await import(REPO + '/.claude/skills/_shared/libraries/page-measure.mjs');
const root = mkdtempSync(join(tmpdir(), 'u4-probe-'));
const siteRoot = join(root, 'site-1');
cpSync(siteSrc, siteRoot, { recursive: true });
const browser = await launchIsolatedBrowser();
try {
  await captureSite(siteRoot, browser);
} finally {
  await closeBrowser(browser);
}
for (const w of [360, 390, 1024, 1440]) {
  const j = JSON.parse(readFileSync(join(siteRoot, '08-review/capture', 'home-' + w + '-header.json'), 'utf8'));
  console.log(w, JSON.stringify(j.header_fit).slice(0, 300));
}
console.log('SCRATCH', root);
