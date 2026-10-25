/**
 * motion-probe-visibility — controlled-probe-visibility leaf tests.
 *
 * Real-browser coverage of the probe's activate-and-verify step and the
 * document_hidden record path, plus the fade fixture's status outcomes:
 * an opacity-transition toggle must record 'visible', a control whose
 * target stays display:none records 'not_visible', and a document that
 * stays hidden records 'unknown' + 'document_hidden' with per-load
 * reasons — never 'not_visible'. The review doc's coverage-gap wording
 * is checked as tokens (prose compliance itself is unproven, no model
 * run — leaf plan D9).
 */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { serveStatic, type StaticServer } from '../../../../_shared/libraries/static-http.mjs';
import {
  closeBrowser, closeCaseBrowser, closePage, evalOnPage, launchIsolatedBrowser,
  navigateTab, openBlankTab, openCaseBrowser,
  type IsolatedBrowser,
} from '../../../../_shared/libraries/page-measure.mjs';
import { ensureDocVisible, runMotionProbe } from './motion-probe.mjs';

const FIXTURE_DIR: string = path.join(import.meta.dir, '../../../test/variant-review-fixtures/probe');
const REVIEW_DOC: string = path.join(import.meta.dir, '../../../subroutines/phases/rendered-variant-review.md');
const FADE_MAP = JSON.parse(readFileSync(path.join(FIXTURE_DIR, 'probe-map-fade.json'), 'utf8'));

const shared: { server?: StaticServer; browser?: IsolatedBrowser } = {};

beforeAll(async (): Promise<void> => {
  shared.server = await serveStatic(FIXTURE_DIR, null);
  shared.browser = await launchIsolatedBrowser();
});

afterAll(async (): Promise<void> => {
  if (shared.browser) await closeBrowser(shared.browser);
  if (shared.server) await shared.server.close();
});

async function withProbe<T>(run: (b: IsolatedBrowser) => Promise<T>): Promise<T> {
  const caseBrowser = await openCaseBrowser(shared.browser!);
  try {
    return await run(caseBrowser);
  } finally {
    await closeCaseBrowser(caseBrowser);
  }
}

function itemById(record: { items: Array<{ id: string }> }, id: string) {
  return record.items.find((i) => i.id === id);
}

// Criterion 1 + 2(second half): the fade toggle records 'visible' and the
// never-visible target records 'not_visible' through the real probe.
test('fade fixture: opacity-transition toggle records visible; hidden target records not_visible', async (): Promise<void> => {
  const record = await withProbe((b) => runMotionProbe(b, shared.server!.origin + '/fade.html', FADE_MAP));
  const fade = itemById(record as { items: Array<{ id: string; status: string }> }, 'fade-panel');
  const never = itemById(record as { items: Array<{ id: string; status: string }> }, 'never-panel');
  expect(fade?.status, JSON.stringify(record)).toBe('visible');
  expect(never?.status, JSON.stringify(record)).toBe('not_visible');
});

// Criterion 3: a document hidden at the call is measured after activation —
// open tab A, cover it with tab B so its visibilityState really reads
// 'hidden', then the probe-local step activates it back to 'visible'.
test('a covered (hidden) tab is re-activated and measured visible', async (): Promise<void> => {
  await withProbe(async (b) => {
    const covered = await openBlankTab(b);
    await navigateTab(b, covered, shared.server!.origin + '/fade.html');
    const cover = await openBlankTab(b);
    try {
      const before = await evalOnPage(b, covered, 'JSON.stringify(document.visibilityState)');
      expect(before).toBe('hidden');
      const state = await ensureDocVisible(b, covered);
      expect(state).not.toBe('hidden');
      const after = await evalOnPage(b, covered, 'JSON.stringify(document.visibilityState)');
      expect(after).toBe('visible');
    } finally {
      await closePage(b, cover);
      await closePage(b, covered);
    }
  });
});

// Criterion 4: a document still hidden after activation records
// 'unknown' + 'document_hidden' with a reason on every load state,
// never 'not_visible'. read_state is the design's narrow seam: it
// supplies the visibility read the probe's own step would make.
test('a document still hidden after activation records unknown/document_hidden', async (): Promise<void> => {
  const hidden = async (): Promise<string> => 'hidden';
  const record = await withProbe((b) =>
    runMotionProbe(b, shared.server!.origin + '/fade.html', FADE_MAP, hidden));
  const fade = itemById(
    record as { items: Array<{ id: string; status: string; status_reason?: string; loads: Record<string, string>; controls: Array<{ document_hidden?: boolean }> }> },
    'fade-panel');
  expect(fade?.status, JSON.stringify(record)).toBe('unknown');
  expect(fade?.status_reason, JSON.stringify(record)).toBe('document_hidden');
  expect(fade?.status, JSON.stringify(record)).not.toBe('not_visible');
  for (const state of ['reduced_motion', 'js_off'] as const) {
    expect(fade?.loads[state], `${state}: ` + JSON.stringify(fade)).toBe('unknown');
    expect(fade?.loads[`${state}_reason`], `${state}_reason: ` + JSON.stringify(fade)).toBe('document_hidden');
  }
});

// Criterion 5: the rendered-variant review judges a document_hidden
// unknown as a coverage gap — tokens only; whether an agent applies the
// wording is unproven without a model run (leaf plan D9).
test('rendered-variant-review names document_hidden as a coverage gap', (): void => {
  const text = readFileSync(REVIEW_DOC, 'utf8');
  expect(text).toContain('document_hidden');
  expect(text).toContain('coverage gap');
});
