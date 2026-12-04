// topic-facts-snapshot.test.ts: criterion 7 of topic-facts-research. The
// committed pilot-trials snapshot is the recorded real research session. Its
// topic-facts.json must exist beside dilutor-eligibility.json, pass the real
// --check on the restored tree, and match a freeze of the recorded judgments.

import { afterAll, expect, test } from 'bun:test';
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createTempProjectRoot } from '../../../hooks/tests/harness/temp-project-root';
import { resetRepoRootCache } from '../../_shared/libraries/repo-paths';
import { captureFileName, loadTopicFacts, main as topicFactsMain, normalizeCaptureText, type TopicFactsFile } from '../scripts/topic-facts';
import { seedPilotAboutTitles } from './about-titles-helpers';

const SNAPSHOT_DIR = join(import.meta.dir, '../../../workflow/scripts/fixtures/pilot-trials/snapshot');
const NETWORK_ID = 'fixture-network-2026-q1';

// research-worker-commands cutover: the scripts refuse path arguments
// outside the project and spec roots, so the restored snapshot tree must
// live inside a temp project root the env binds for the in-process runs.
const project = createTempProjectRoot('topic-facts-snapshot-');
resetRepoRootCache();
const root = project.root;
afterAll(() => {
  project.cleanup();
  resetRepoRootCache();
});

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

  // research-sourced-facts: the snapshot is re-recorded at the leaf's head,
  // so the artifact is frozen under the current producer and the plan-
  // selection check passes directly — the pre-leaf STALE/refreeze dance this
  // test ran over the pre-replay recording has no artifact left to test.
  let stdout = '';
  let stderr = '';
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

test('freezing the recorded judgments reproduces the snapshot pages and facts', async () => {
  const factsPath = join(net00, 'topic-facts.json');
  const recorded = loadTopicFacts(factsPath);
  let stderr = '';
  const code = await topicFactsMain(
    ['--freeze', '--network-config', configPath, '--output-dir', net00, '--pages', 'plan',
      '--judgments', join(net00, 'topic-facts-judgments.json'), '--now', recorded.generated_at],
    () => undefined,
    (chunk) => { stderr += chunk; }
  );
  expect(code, 'recorded judgment freeze failed: ' + stderr).toBe(0);
  expect(loadTopicFacts(factsPath).pages).toEqual(recorded.pages);
});
