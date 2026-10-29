import { expect, test } from 'bun:test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseChromeJson, type ChromeJson } from '../../skills/_shared/libraries/chrome-copy';
import { caseNavLabels } from './fixtures/unit-outcome/rendered-review/case-nav-labels';

test('rendered-review builder reproduces nav labels for every committed site number', () => {
  const sitesRoot: string = join(import.meta.dir, 'fixtures/unit-outcome/rendered-review/distinct-15/case/sites');
  const siteIds: string[] = readdirSync(sitesRoot);
  for (const siteId of siteIds) {
    const chrome: ChromeJson = parseChromeJson(
      JSON.parse(readFileSync(join(sitesRoot, siteId, '04-content/chrome.json'), 'utf8')),
      siteId,
    );
    const siteNumber: number = Number(siteId.slice('site-'.length));
    const stem: string = Object.keys(chrome.nav_labels)[0].slice(1, -'-jobs'.length);
    expect(caseNavLabels(siteNumber, stem), siteId).toEqual(chrome.nav_labels);
  }
});
