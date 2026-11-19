// topic-facts-snapshot.test.ts: criterion 7 of topic-facts-research. The
// committed pilot-trials snapshot is the recorded real research session. Its
// topic-facts.json must exist beside dilutor-eligibility.json, pass the real
// --check on the restored tree, and carry the reviewed judgment: one known
// answering passage present, one known off-topic passage from the same
// capture absent. Stays unproven: other pages' excerpt quality; the targeted
// search path; judgment soundness beyond the reviewed page.

import { afterAll, expect, test } from 'bun:test';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { captureFileName, main as topicFactsMain, normalizeCaptureText, type TopicFactsFile } from '../scripts/topic-facts';
import { seedPilotAboutTitles } from './about-titles-helpers';

const SNAPSHOT_DIR = join(import.meta.dir, '../../../workflow/scripts/fixtures/pilot-trials/snapshot');
const NETWORK_ID = 'fixture-network-2026-q1';

// Reviewed expectations, filled from the recorded session's facts and capture.
// The answering excerpt is copied verbatim from the recorded judgment; the
// off-topic excerpt is copied verbatim from the same capture and judged
// not to answer the page title.
const REVIEWED_PAGE = { site_id: 'site-1', slug: 'roto-rooter-jingle-turns-67' };
const REVIEWED_ANSWERING = 'As far as we can tell, the Roto-Rooter jingle is the oldest continuously-used jingle in advertising history and it turned 67 years old this year.';
const REVIEWED_OFFTOPIC = 'What Is the Statue of Liberty Worth in Scrap Metal?';

const root = mkdtempSync(join(tmpdir(), 'topic-facts-snapshot-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

// Restore every recorded file under the consumer-relative paths the manifest
// lists, so the check reads exactly the recorded tree.
const manifest = JSON.parse(readFileSync(join(SNAPSHOT_DIR, 'manifest.json'), 'utf8')) as { files: Array<{ path: string }> };
for (const entry of manifest.files) {
  const src = join(SNAPSHOT_DIR, 'files', entry.path);
  if (!existsSync(src)) continue;
  const dest = join(root, entry.path);
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(src, dest);
}

const net00 = join(root, 'seo/satellite-network', NETWORK_ID, '00-network');
const configPath = join(root, '.spec/workspaces/seo/satellite-network', NETWORK_ID, 'satellite-network-config.json');
seedPilotAboutTitles(net00);

test('the recorded research session produced a bound topic-facts.json that passes --check', async () => {
  expect(existsSync(join(net00, 'topic-facts.json')), 'snapshot must carry the recorded topic-facts.json').toBe(true);

  // replan-fit-selection: the recorded artifact was frozen on the old
  // drawn-title page form, so the plan-selection check reports it STALE
  // pages — the designed legacy-disagreement verdict — and the producer's
  // own remedy (refreeze the recorded judgments under the same selection)
  // restores a bound artifact.
  let stdout = '';
  let stderr = '';
  const stale = await topicFactsMain(
    ['--check', '--network-config', configPath, '--output-dir', net00, '--pages', 'plan'],
    (chunk) => { stdout += chunk; },
    (chunk) => { stderr += chunk; }
  );
  expect(stale, 'the pre-leaf binding must read STALE pages: ' + stdout + stderr).toBe(1);
  expect(stdout).toBe('STALE pages\n');

  stdout = '';
  stderr = '';
  const refit = await topicFactsMain(
    ['--freeze', '--network-config', configPath, '--output-dir', net00,
     '--judgments', join(net00, 'topic-facts-judgments.json'), '--now', '2026-10-20T00:00:00Z', '--pages', 'plan'],
    (chunk) => { stdout += chunk; },
    (chunk) => { stderr += chunk; }
  );
  expect(refit, 'refreeze over the recorded judgments failed: ' + stderr).toBe(0);

  stdout = '';
  stderr = '';
  const code = await topicFactsMain(
    ['--check', '--network-config', configPath, '--output-dir', net00, '--pages', 'plan'],
    (chunk) => { stdout += chunk; },
    (chunk) => { stderr += chunk; }
  );
  expect(code, 'recorded facts --check failed: ' + stdout + stderr).toBe(0);
  expect(stdout).toMatch(/^OK \d+ pages\n$/);
});

test('every recorded fact excerpt occurs verbatim in its capture', () => {
  const file = JSON.parse(readFileSync(join(net00, 'topic-facts.json'), 'utf8')) as TopicFactsFile;
  expect(file.pages.length).toBeGreaterThan(0);
  let factCount = 0;
  for (const page of file.pages) {
    for (const fact of page.facts) {
      const capture = JSON.parse(
        readFileSync(join(net00, 'captures', captureFileName(fact.source_url)), 'utf8')
      ) as { text: string; sha256: string };
      expect(capture.sha256).toBe(fact.capture_sha256);
      expect(normalizeCaptureText(capture.text)).toContain(normalizeCaptureText(fact.excerpt));
      factCount += 1;
    }
  }
  expect(factCount).toBeGreaterThan(0);
});

test('the reviewed page carries the answering passage and not the off-topic passage from the same capture', () => {
  expect(REVIEWED_PAGE.slug, 'REVIEWED constants must be filled from the re-recorded session').not.toBe('');
  const file = JSON.parse(readFileSync(join(net00, 'topic-facts.json'), 'utf8')) as TopicFactsFile;
  const page = file.pages.find((entry) => entry.site_id === REVIEWED_PAGE.site_id && entry.slug === REVIEWED_PAGE.slug);
  expect(page, REVIEWED_PAGE.site_id + '/' + REVIEWED_PAGE.slug + ' missing from recorded facts').toBeTruthy();
  const excerpts = page!.facts.map((fact) => normalizeCaptureText(fact.excerpt));
  expect(excerpts).toContain(normalizeCaptureText(REVIEWED_ANSWERING));
  expect(excerpts).not.toContain(normalizeCaptureText(REVIEWED_OFFTOPIC));
});
