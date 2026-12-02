/**
 * open-event-items Test (brief criteria 1-4)
 *
 * Runs the real scripts/open-event-items.ts over synthetic final artifacts
 * under test/fixtures/open-event-items/<case>/ and asserts the literal dated
 * open-item lines land in notes.md Follow-up Required, the client-side-tracking
 * events section and the log's Handoff Notes.
 *
 * Fixture layout per case dir:
 * - deliverables/: analytics-config.yaml, gtm-desired-state.json (gtm only),
 *   client-side-tracking.md, notes.md
 * - handoff.json, log.md
 * - expected.json: { date, open_items: [event names], storefront: null | { platform } }
 *
 * Literal lines per plan D3:
 *   event item:  - **{name}** — open item: no framework builder sends this event; closes when a builder pushes it to the site dataLayer (run date {YYYY-MM-DD}).
 *   storefront:  - **storefront funnel** — open item: platform `{platform}`; owner: none established; closes with an operator-approved storefront event build (run date {YYYY-MM-DD}).
 */

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterAll, expect, test } from 'bun:test';
import {
  GTM_BUILDER_EVENTS,
  GA4_DIRECT_BUILDER_EVENTS
} from '../scripts/open-event-items';

const skillRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(skillRoot, '..', '..', '..');
const scriptPath = path.join(skillRoot, 'scripts', 'open-event-items.ts');
const fixtureRoot = path.join(skillRoot, 'test', 'fixtures', 'open-event-items');
const tempParent = fs.mkdtempSync(path.join(os.tmpdir(), 'open-event-items-'));

const START = '<!-- open-items-start -->';
const END = '<!-- open-items-end -->';

interface Expected {
  date: string;
  open_items: string[];
  storefront: null | { platform: string };
}

function expectedLine(name: string, date: string): string {
  return `- **${name}** — open item: no framework builder sends this event; closes when a builder pushes it to the site dataLayer (run date ${date}).`;
}

function expectedStorefront(platform: string, date: string): string {
  return `- **storefront funnel** — open item: platform \`${platform}\`; owner: none established; closes with an operator-approved storefront event build (run date ${date}).`;
}

function setupCase(caseName: string): { dir: string; logPath: string; expected: Expected } {
  const caseDir = path.join(fixtureRoot, caseName);
  const dir = fs.mkdtempSync(path.join(tempParent, `${caseName}-`));
  fs.cpSync(path.join(caseDir, 'deliverables'), dir, { recursive: true });
  const logPath = path.join(dir, 'log.md');
  fs.copyFileSync(path.join(caseDir, 'log.md'), logPath);
  const proc = Bun.spawnSync(
    ['bun', scriptPath, '--deliverable-dir', dir, '--handoff', path.join(caseDir, 'handoff.json'), '--log', logPath],
    { stdout: 'pipe', stderr: 'pipe' }
  );
  expect(proc.stderr.toString(), `${caseName}: script stderr`).toBe('');
  expect(proc.exitCode, `${caseName}: script must exit 0`).toBe(0);
  const expected = JSON.parse(fs.readFileSync(path.join(caseDir, 'expected.json'), 'utf8')) as Expected;
  return { dir, logPath, expected };
}

function runScript(dir: string, caseName: string, logPath: string): void {
  const proc = Bun.spawnSync(
    ['bun', scriptPath, '--deliverable-dir', dir, '--handoff', path.join(fixtureRoot, caseName, 'handoff.json'), '--log', logPath],
    { stdout: 'pipe', stderr: 'pipe' }
  );
  expect(proc.exitCode, 'rerun must exit 0').toBe(0);
}

function openLines(text: string): string[] {
  return text.split('\n').filter((line) => line.includes('— open item'));
}

function sectionText(text: string, heading: string): string {
  const lines = text.split('\n');
  const start = lines.findIndex((line) => line.trim() === heading);
  expect(start, `heading ${heading} must exist`).toBeGreaterThanOrEqual(0);
  const rest = lines.slice(start + 1);
  const next = rest.findIndex((line) => line.startsWith('## '));
  return (next === -1 ? rest : rest.slice(0, next)).join('\n');
}

function countMarkers(text: string): number {
  return text.split('\n').filter((line) => line.trim() === START).length;
}

afterAll(() => {
  fs.rmSync(tempParent, { recursive: true, force: true });
});

test('gtm signup names sign_up in all three outputs and a rerun leaves one block', () => {
  const { dir, logPath, expected } = setupCase('gtm-signup');
  const notes = fs.readFileSync(path.join(dir, 'notes.md'), 'utf8');
  const tracking = fs.readFileSync(path.join(dir, 'client-side-tracking.md'), 'utf8');
  const log = fs.readFileSync(logPath, 'utf8');
  const today = new Date().toISOString().slice(0, 10);
  for (const [name, text, heading] of [
    ['notes.md', notes, '## Follow-up Required'],
    ['client-side-tracking.md', tracking, '## DataLayer Events Required'],
    ['log.md', log, '## Handoff Notes']
  ] as const) {
    const lines = openLines(text);
    expect(lines, `${name}: exactly one open item line`).toHaveLength(1);
    expect(lines[0], `${name}: literal sign_up line`).toBe(expectedLine('sign_up', today));
    const section = sectionText(text, heading);
    expect(openLines(section), `${name}: the open item must live inside ${heading}`).toHaveLength(1);
    expect(section, `${name}: run date`).toContain(today);
  }
  expect(openLines(log)).toHaveLength(1);

  runScript(dir, 'gtm-signup', logPath);
  const notes2 = fs.readFileSync(path.join(dir, 'notes.md'), 'utf8');
  const tracking2 = fs.readFileSync(path.join(dir, 'client-side-tracking.md'), 'utf8');
  const log2 = fs.readFileSync(logPath, 'utf8');
  expect(countMarkers(notes2), 'notes.md rerun must leave one block').toBe(1);
  expect(countMarkers(tracking2), 'client-side-tracking.md rerun must leave one block').toBe(1);
  expect(countMarkers(log2), 'log.md rerun must leave one block').toBe(1);
  expect(openLines(notes2)).toHaveLength(1);
  expect(notes2, 'rerun keeps the writer Follow-up lines').toContain('Contact GTM owner to confirm container publish access.');
});

test('ga4-direct bound and unbound click goals', () => {
  const { dir, expected } = setupCase('ga4-direct');
  const notes = fs.readFileSync(path.join(dir, 'notes.md'), 'utf8');
  const today = new Date().toISOString().slice(0, 10);
  const lines = openLines(notes).sort();
  const want = [...expected.open_items].sort().map((name) => expectedLine(name, today));
  expect(lines).toEqual(want);
  // sign_up is bound by the on: click custom_events row; email_click's on: submit row binds nothing.
  expect(notes).not.toContain('**sign_up**');
});

test('ga4-direct reports an unbound cta_click goal', () => {
  const { dir } = setupCase('ga4-direct');
  const notes = fs.readFileSync(path.join(dir, 'notes.md'), 'utf8');
  const today = new Date().toISOString().slice(0, 10);
  expect(openLines(notes)).toContain(expectedLine('cta_click', today));
});

test('ga4-direct documents a configured click event without a matching goal', () => {
  const { dir } = setupCase('ga4-direct');
  const tracking = fs.readFileSync(path.join(dir, 'client-side-tracking.md'), 'utf8');
  expect(tracking).toContain('| `brochure_click` | tracking.custom_events | click binding a[download] |');
  expect(openLines(tracking).join('\n')).not.toContain('**brochure_click**');
});

test('gtm cta_click customEvent yields no open item', () => {
  const { dir } = setupCase('gtm-cta-click');
  const notes = fs.readFileSync(path.join(dir, 'notes.md'), 'utf8');
  expect(openLines(notes), 'cta_click is a builder event and opens no item').toHaveLength(0);
});

test('builder constants are sent by their container component', () => {
  const gtmDoc = fs.readFileSync(path.join(repoRoot, '.claude/skills/dev-build-astro/subroutines/analytics/gtm.md'), 'utf8');
  const ga4Doc = fs.readFileSync(path.join(repoRoot, '.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md'), 'utf8');
  // ga4-direct documents generate_lead as emitted by kit/status-lead.js, the shipped emitter.
  const seedCode = fs.readFileSync(path.join(repoRoot, '.claude/skills/dev-build-astro/kit/status-lead.js'), 'utf8');
  for (const event of GTM_BUILDER_EVENTS) {
    expect(
      gtmDoc.includes(`event: '${event}'`),
      `gtm.md Analytics.astro must push event '${event}' for it to hold a builder constant`
    ).toBe(true);
  }
  // An emission literal only: `gtag('event', '{e}'` or `event: '{e}'` in the
  // component or its documented seed, plus gtag('config') for page_view. A
  // quoted or backticked name reference is not a sender (see the `cta_click`
  // conditional in the component).
  const emits = (text: string, event: string): boolean =>
    text.includes(`gtag('event', '${event}'`) || text.includes(`event: '${event}'`);
  const sendsGa4 = (event: string): boolean =>
    emits(ga4Doc, event) || emits(seedCode, event) || (event === 'page_view' && ga4Doc.includes("gtag('config'"));
  for (const event of GA4_DIRECT_BUILDER_EVENTS) {
    expect(sendsGa4(event), `ga4-direct.md component or its named seed must emit '${event}' for it to hold a builder constant`).toBe(true);
  }
});

test('ga4-direct opens an unbound sign_up goal', () => {
  const { dir, expected } = setupCase('ga4-direct-unbound');
  const notes = fs.readFileSync(path.join(dir, 'notes.md'), 'utf8');
  const today = new Date().toISOString().slice(0, 10);
  const lines = openLines(notes).sort();
  const want = [...expected.open_items].sort().map((name) => expectedLine(name, today));
  expect(lines, 'sign_up with no on: click binding is an open item').toEqual(want);
  expect(lines).toContain(expectedLine('sign_up', today));
});

test('storefront item fires only on a supplied ecommerce_platform', () => {
  const ecom = setupCase('gtm-signup-ecommerce');
  const today = new Date().toISOString().slice(0, 10);
  const ecomNotes = fs.readFileSync(path.join(ecom.dir, 'notes.md'), 'utf8');
  const ecomLines = openLines(ecomNotes).sort();
  expect(ecomLines).toEqual([
    expectedStorefront('magento', today),
    expectedLine('sign_up', today)
  ].sort());

  const plain = setupCase('gtm-signup');
  const plainNotes = fs.readFileSync(path.join(plain.dir, 'notes.md'), 'utf8');
  expect(plainNotes, 'absent ecommerce_platform key yields no storefront item').not.toContain('storefront funnel');
});
