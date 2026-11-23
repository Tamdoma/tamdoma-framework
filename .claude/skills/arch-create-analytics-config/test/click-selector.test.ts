/**
 * click-selector-expansion proof (brief done-criteria 1-5).
 *
 * Red-first: written against the un-fixed serializer/verifier. The serializer
 * today writes the raw selector and no linkClick flags, and the verifier has no
 * selector compare, so the expansion and drift assertions fail before product
 * code lands.
 *
 * Exercises the real script boundary: click-selector.js exports, the
 * serialize-gtm-import.js CLI (standard and --offer-slug/--before-export
 * paths), and the verify-gtm-import.js CLI over assembled deliverable dirs.
 */

import * as fs from 'node:fs';
import { createRequire } from 'node:module';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterAll, expect, test } from 'bun:test';

interface ClickSelectorModule {
  expandClickSelector(selector: string): string;
  validateClickSelector(selector: string): void;
  ClickSelectorError: new (message: string, selector: string) => Error;
}

// Loaded lazily so a missing module fails each unit test on its own assertion
// instead of collapsing the whole file into one module-load error.
function clickSelector(): ClickSelectorModule {
  return createRequire(__filename)('../scripts/click-selector.js') as ClickSelectorModule;
}

const skillRoot = path.resolve(__dirname, '..');
const scriptsDir = path.join(skillRoot, 'scripts');
const serializerPath = path.join(scriptsDir, 'serialize-gtm-import.js');
const verifierPath = path.join(scriptsDir, 'verify-gtm-import.js');
const gtmFixtureRoot = path.join(scriptsDir, 'fixtures', 'gtm-import');
const offerFixtureRoot = path.join(scriptsDir, 'fixtures', 'offer-import');
const tempParent = fs.mkdtempSync(path.join(os.tmpdir(), 'click-selector-'));

interface GtmParameter {
  type: string;
  key: string;
  value?: string;
  list?: Array<{ type: string; map: GtmParameter[] }>;
}

interface TriggerCondition {
  type: string;
  parameter: GtmParameter[];
}

interface GtmTrigger {
  name: string;
  type: string;
  _trigger_ref?: string;
  scope?: string;
  filter?: TriggerCondition[];
  waitForTags?: GtmParameter;
  checkValidation?: GtmParameter;
  [key: string]: unknown;
}

interface GtmTag {
  name: string;
  type: string;
  parameter: GtmParameter[];
  firingTriggerId: string[];
  scope?: string;
  [key: string]: unknown;
}

interface DesiredState {
  triggers: GtmTrigger[];
  tags: GtmTag[];
  variables: Array<Record<string, unknown>>;
  [key: string]: unknown;
}

interface RunResult {
  status: number;
  stdout: string;
  stderr: string;
}

function runNode(scriptPath: string, args: string[]): RunResult {
  const proc = Bun.spawnSync(['node', scriptPath, ...args], { stdout: 'pipe', stderr: 'pipe' });
  return { status: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

function tempDir(name: string): string {
  return fs.mkdtempSync(path.join(tempParent, `${name}-`));
}

function requireTrigger(triggers: GtmTrigger[], name: string): GtmTrigger {
  const trigger = triggers.find((entry) => entry.name === name);
  if (!trigger) throw new Error(`trigger ${name} missing`);
  return trigger;
}

function setSelectorArg1(trigger: GtmTrigger, value: string): void {
  for (const condition of trigger.filter ?? []) {
    if (condition.type !== 'cssSelector' && condition.type !== 'CSS_SELECTOR') continue;
    const arg1 = condition.parameter.find((param) => param.key === 'arg1');
    if (arg1) arg1.value = value;
  }
}

function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

function writeJson(filePath: string, value: unknown): void {
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`);
}

function serialize(desiredPath: string, outputPath: string, offer?: { slug: string; beforePath: string }): RunResult {
  const args = ['--desired-state', desiredPath, '--output', outputPath];
  if (offer) args.push('--offer-slug', offer.slug, '--before-export', offer.beforePath);
  return runNode(serializerPath, args);
}

function arg1Of(trigger: GtmTrigger | undefined): string | undefined {
  const condition = trigger?.filter?.find((entry) => entry.type === 'CSS_SELECTOR');
  return condition?.parameter.find((param) => param.key === 'arg1')?.value;
}

const MAPS_INTENT = 'a[href*="maps.google"], a[href*="google.com/maps"]';
const MAPS_EXPANDED = 'a[href*="maps.google"], a[href*="google.com/maps"], a[href*="maps.google"] *, a[href*="google.com/maps"] *';

function mapsClickTrigger(name: string, ref: string, extra?: Partial<GtmTrigger>): GtmTrigger {
  return {
    name,
    type: 'click',
    filter: [
      {
        type: 'cssSelector',
        parameter: [
          { type: 'template', key: 'arg0', value: '{{Click Element}}' },
          { type: 'template', key: 'arg1', value: MAPS_INTENT }
        ]
      }
    ],
    _trigger_ref: ref,
    ...extra
  };
}

// goal-to-gtm Step 2c shape: a standard event tag bound to the click trigger.
function ctaTag(triggerRef: string): GtmTag {
  return {
    name: 'GA4 - cta_click',
    type: 'gaawe',
    parameter: [
      { type: 'template', key: 'measurementIdOverride', value: 'G-TEST123456' },
      { type: 'template', key: 'eventName', value: 'cta_click' }
    ],
    firingTriggerId: [`__TRIGGER_REF__${triggerRef}__`]
  };
}

function structuralDesired(): DesiredState {
  return readJson<DesiredState>(path.join(gtmFixtureRoot, 'structural-pass', 'gtm-desired-state.json'));
}

afterAll(() => {
  fs.rmSync(tempParent, { recursive: true, force: true });
});

// --- criterion 2: per-branch expansion, partner dedup, refusal cases -------

test('expandClickSelector expands each real branch with a descendant partner', () => {
  const { expandClickSelector } = clickSelector();
  expect(expandClickSelector('a[href*="maps.google"]')).toBe('a[href*="maps.google"], a[href*="maps.google"] *');
  expect(expandClickSelector(MAPS_INTENT)).toBe(MAPS_EXPANDED);
  // a comma inside :is(...) is one branch, not two
  expect(expandClickSelector('a:is(.x, .y) > span')).toBe('a:is(.x, .y) > span, a:is(.x, .y) > span *');
  // a comma inside a quoted attribute value is one branch
  expect(expandClickSelector('a[href*="maps,google"]')).toBe('a[href*="maps,google"], a[href*="maps,google"] *');
});

test('expandClickSelector dedups partners and is idempotent', () => {
  const { expandClickSelector } = clickSelector();
  // partner already listed -> no extra branch
  expect(expandClickSelector('a, a *')).toBe('a, a *');
  // a branch that is another branch's partner gains none itself
  expect(expandClickSelector('a *')).toBe('a *, a * *');
  // an already expanded selector comes back unchanged
  expect(expandClickSelector(MAPS_EXPANDED)).toBe(MAPS_EXPANDED);
});

test('expandClickSelector and validateClickSelector refuse broken selectors', () => {
  const { expandClickSelector, validateClickSelector, ClickSelectorError } = clickSelector();
  for (const bad of ['', 'a,', 'a,,b', 'a >', 'a[']) {
    expect(() => expandClickSelector(bad), JSON.stringify(bad)).toThrowError(ClickSelectorError);
    expect(() => validateClickSelector(bad), JSON.stringify(bad)).toThrowError(ClickSelectorError);
  }
  const error = catchError(() => expandClickSelector('a,,b'));
  expect(error.selector).toBe('a,,b');
});

function catchError(fn: () => unknown): { selector?: string } {
  try {
    fn();
  } catch (error) {
    return error as { selector?: string };
  }
  throw new Error('expected throw');
}

// --- criterion 1 + 3: standard serializer path ----------------------------

test('standard import expands the click selector and sets Just Links flags false', () => {
  const desired = structuralDesired();
  desired.triggers.push(mapsClickTrigger('Click - Maps', 'goal_maps'));
  desired.tags.push(ctaTag('goal_maps'));
  const dir = tempDir('standard');
  const desiredPath = path.join(dir, 'gtm-desired-state.json');
  const outputPath = path.join(dir, 'gtm-container-import.json');
  writeJson(desiredPath, desired);
  const result = serialize(desiredPath, outputPath);
  expect(result.status).toBe(0);
  const emitted = readJson<{ containerVersion: { trigger: GtmTrigger[] } }>(outputPath);
  const click = emitted.containerVersion.trigger.find((trigger) => trigger.name === 'Click - Maps');
  expect(click?.type).toBe('CLICK');
  expect(arg1Of(click)).toBe(MAPS_EXPANDED);
  const link = emitted.containerVersion.trigger.find((trigger) => trigger.name === 'Link Click - Phone Call');
  expect(link?.type).toBe('LINK_CLICK');
  // criterion 3: linkClick selector untouched, flags forced false
  expect(arg1Of(link)).toBe('a[href^="tel:"]');
  expect(link?.waitForTags).toEqual({ type: 'BOOLEAN', value: 'false' });
  expect(link?.checkValidation).toEqual({ type: 'BOOLEAN', value: 'false' });
  // page-view conditions untouched
  const pageview = emitted.containerVersion.trigger.find((trigger) => trigger.name === 'Dom Ready - Thank You - Contact Form');
  const pagePath = pageview?.filter?.find((entry) => entry.type === 'MATCH_REGEX');
  expect(pagePath?.parameter.find((param) => param.key === 'arg1')?.value).toBe('^/thank-you/?$');
});

// --- criterion 1: offer serializer path ------------------------------------

test('offer import expands the click selector on the emitted trigger', () => {
  const desired = readJson<DesiredState>(path.join(offerFixtureRoot, 'serialize-first-offer-empty', 'gtm-desired-state.json'));
  desired.triggers.push(mapsClickTrigger('Click - Maps - offer-a', 'offer_a_maps', {
    filter: [
      {
        type: 'matchRegex',
        parameter: [
          { type: 'template', key: 'arg0', value: '{{Page Path}}' },
          { type: 'template', key: 'arg1', value: '^/offer-a(/|$)' }
        ]
      },
      {
        type: 'cssSelector',
        parameter: [
          { type: 'template', key: 'arg0', value: '{{Click Element}}' },
          { type: 'template', key: 'arg1', value: MAPS_INTENT }
        ]
      }
    ],
    scope: 'offer'
  }));
  const tag = ctaTag('offer_a_maps');
  tag.name = 'GA4 - cta_click - offer-a';
  tag.parameter.push({
    type: 'list',
    key: 'eventSettingsTable',
    list: [
      { type: 'map', map: [
        { type: 'template', key: 'parameter', value: 'offer_slug' },
        { type: 'template', key: 'parameterValue', value: 'offer-a' }
      ] },
      { type: 'map', map: [
        { type: 'template', key: 'parameter', value: 'variant' },
        { type: 'template', key: 'parameterValue', value: '{{dlv - variant}}' }
      ] }
    ]
  });
  tag.scope = 'offer';
  desired.tags.push(tag);
  const dir = tempDir('offer');
  const desiredPath = path.join(dir, 'gtm-desired-state.json');
  const outputPath = path.join(dir, 'gtm-container-import.json');
  writeJson(desiredPath, desired);
  const beforePath = path.join(offerFixtureRoot, 'serialize-first-offer-empty', 'gtm-export-before.json');
  const result = serialize(desiredPath, outputPath, { slug: 'offer-a', beforePath });
  expect(result.status).toBe(0);
  const emitted = readJson<{ containerVersion: { trigger: GtmTrigger[] } }>(outputPath);
  const click = emitted.containerVersion.trigger.find((trigger) => trigger.name === 'Click - Maps - offer-a');
  expect(arg1Of(click)).toBe(MAPS_EXPANDED);
});

// --- criterion 2: invalid selector stops serialization, no file ------------

test('a selector that does not parse stops serialization and writes no import', () => {
  const desired = structuralDesired();
  const broken = mapsClickTrigger('Click - Broken', 'goal_broken');
  desired.triggers.push(broken);
  desired.tags.push(ctaTag('goal_broken'));
  setSelectorArg1(requireTrigger(desired.triggers, 'Click - Broken'), 'a,,b');
  const dir = tempDir('broken');
  const desiredPath = path.join(dir, 'gtm-desired-state.json');
  const outputPath = path.join(dir, 'gtm-container-import.json');
  writeJson(desiredPath, desired);
  const result = serialize(desiredPath, outputPath);
  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain('CLICK_SELECTOR_INVALID');
  expect(result.stderr).toContain('Click - Broken');
  expect(result.stderr).toContain('a,,b');
  expect(fs.existsSync(outputPath)).toBe(false);
});

// --- criterion 4: verifier passes expanded, reports drift ------------------

test('comments do not hide empty selector branches or dangling combinators', () => {
  const results = ['a, /* comment */', 'a > /* comment */'].map((selector) => {
    const desired = structuralDesired();
    desired.triggers.push(mapsClickTrigger('Click - Broken', 'goal_broken'));
    setSelectorArg1(requireTrigger(desired.triggers, 'Click - Broken'), selector);
    const dir = tempDir('comment-broken');
    const desiredPath = path.join(dir, 'gtm-desired-state.json');
    const outputPath = path.join(dir, 'gtm-container-import.json');
    writeJson(desiredPath, desired);
    const result = serialize(desiredPath, outputPath);
    return { selector, result, importExists: fs.existsSync(outputPath) };
  });
  expect(results.map(({ result, importExists }) => ({ status: result.status, importExists }))).toEqual([
    { status: 1, importExists: false },
    { status: 1, importExists: false }
  ]);
  for (const { selector, result } of results) {
    expect(result.stderr).toContain('CLICK_SELECTOR_INVALID');
    expect(result.stderr).toContain('Click - Broken');
    expect(result.stderr).toContain(selector);
  }
});

function buildStandardDeliverable(): string {
  const dir = tempDir('verify-standard');
  const fixtureDir = path.join(gtmFixtureRoot, 'structural-pass');
  fs.copyFileSync(path.join(fixtureDir, 'analytics-apply-branch.json'), path.join(dir, 'analytics-apply-branch.json'));
  fs.copyFileSync(path.join(fixtureDir, 'analytics-config.yaml'), path.join(dir, 'analytics-config.yaml'));
  const desired = structuralDesired();
  desired.triggers.push(mapsClickTrigger('Click - Maps', 'goal_maps'));
  desired.tags.push(ctaTag('goal_maps'));
  const desiredPath = path.join(dir, 'gtm-desired-state.json');
  const outputPath = path.join(dir, 'gtm-container-import.json');
  writeJson(desiredPath, desired);
  expect(serialize(desiredPath, outputPath).status).toBe(0);
  const emitted = readJson<{ containerVersion: { trigger: GtmTrigger[] } }>(outputPath);
  // the "correctly serialized" claim: the import holds the expanded selector
  expect(arg1Of(requireTrigger(emitted.containerVersion.trigger, 'Click - Maps'))).toBe(MAPS_EXPANDED);
  return dir;
}

test('verify-gtm-import passes a correctly expanded standard import and reports drift', () => {
  const dir = buildStandardDeliverable();
  const importPath = path.join(dir, 'gtm-container-import.json');
  const pass = runNode(verifierPath, ['--deliverable-dir', dir]);
  expect(pass.status).toBe(0);
  // drift 1: import still carries the raw intent selector
  const drifted = readJson<{ containerVersion: { trigger: GtmTrigger[] } }>(importPath);
  setSelectorArg1(requireTrigger(drifted.containerVersion.trigger, 'Click - Maps'), MAPS_INTENT);
  writeJson(importPath, drifted);
  const drift = runNode(verifierPath, ['--deliverable-dir', dir]);
  expect(drift.status).toBe(1);
  expect(drift.stderr).toContain('Click - Maps');
  // drift 2: import carries a different selector entirely
  setSelectorArg1(requireTrigger(drifted.containerVersion.trigger, 'Click - Maps'), 'button.other');
  writeJson(importPath, drifted);
  const drift2 = runNode(verifierPath, ['--deliverable-dir', dir]);
  expect(drift2.status).toBe(1);
});

function buildOfferDeliverable(): string {
  const dir = tempDir('verify-offer');
  const gateDir = path.join(offerFixtureRoot, 'gate-clean-pass');
  for (const name of ['analytics-apply-branch.json', 'analytics-config.yaml']) {
    fs.copyFileSync(path.join(gateDir, name), path.join(dir, name));
  }
  const desired = readJson<DesiredState>(path.join(gateDir, 'gtm-desired-state.json'));
  desired.triggers.push(mapsClickTrigger('Click - Maps - offer-a', 'offer_a_maps', {
    filter: [
      {
        type: 'matchRegex',
        parameter: [
          { type: 'template', key: 'arg0', value: '{{Page Path}}' },
          { type: 'template', key: 'arg1', value: '^/offer-a(/|$)' }
        ]
      },
      {
        type: 'cssSelector',
        parameter: [
          { type: 'template', key: 'arg0', value: '{{Click Element}}' },
          { type: 'template', key: 'arg1', value: MAPS_INTENT }
        ]
      }
    ],
    scope: 'offer'
  }));
  const tag = ctaTag('offer_a_maps');
  tag.name = 'GA4 - cta_click - offer-a';
  tag.parameter.push({
    type: 'list',
    key: 'eventSettingsTable',
    list: [
      { type: 'map', map: [
        { type: 'template', key: 'parameter', value: 'offer_slug' },
        { type: 'template', key: 'parameterValue', value: 'offer-a' }
      ] },
      { type: 'map', map: [
        { type: 'template', key: 'parameter', value: 'variant' },
        { type: 'template', key: 'parameterValue', value: '{{dlv - variant}}' }
      ] }
    ]
  });
  tag.scope = 'offer';
  desired.tags.push(tag);
  const desiredPath = path.join(dir, 'gtm-desired-state.json');
  const outputPath = path.join(dir, 'gtm-container-import.json');
  writeJson(desiredPath, desired);
  const beforePath = path.join(offerFixtureRoot, 'serialize-first-offer-empty', 'gtm-export-before.json');
  expect(serialize(desiredPath, outputPath, { slug: 'offer-a', beforePath }).status).toBe(0);
  const emitted = readJson<{ containerVersion: { trigger: GtmTrigger[] } }>(outputPath);
  expect(arg1Of(requireTrigger(emitted.containerVersion.trigger, 'Click - Maps - offer-a'))).toBe(MAPS_EXPANDED);
  return dir;
}

test('verify-gtm-import passes a correctly expanded offer import and reports drift', () => {
  const dir = buildOfferDeliverable();
  const importPath = path.join(dir, 'gtm-container-import.json');
  const pass = runNode(verifierPath, ['--deliverable-dir', dir]);
  expect(pass.status).toBe(0);
  const drifted = readJson<{ containerVersion: { trigger: GtmTrigger[] } }>(importPath);
  setSelectorArg1(requireTrigger(drifted.containerVersion.trigger, 'Click - Maps - offer-a'), 'a[href*="other.example"]');
  writeJson(importPath, drifted);
  const drift = runNode(verifierPath, ['--deliverable-dir', dir]);
  expect(drift.status).toBe(1);
  expect(drift.stderr).toContain('Click - Maps - offer-a');
});

// --- one shared function ----------------------------------------------------

test('serializer and verifier both consume scripts/click-selector.js', () => {
  expect(fs.readFileSync(serializerPath, 'utf8')).toContain("require('./click-selector.js')");
  expect(fs.readFileSync(verifierPath, 'utf8')).toContain("require('./click-selector.js')");
});

// --- criterion 5: mapping templates -----------------------------------------

test('Just Links templates set waitForTags and checkValidation false and note expansion', () => {
  const docs = [
    path.join(skillRoot, 'libraries', 'goal-event-mapping.md'),
    path.join(skillRoot, '..', '_shared', 'subroutines', 'mapping', 'goal-to-gtm.md')
  ];
  for (const docPath of docs) {
    const source = fs.readFileSync(docPath, 'utf8');
    for (const flag of ['waitForTags', 'checkValidation']) {
      const flagPattern = new RegExp(`"${flag}"[^}]{0,120}"value"\\s*:\\s*"false"`);
      expect(flagPattern.test(source), `${docPath} Just Links template must set ${flag} false`).toBe(true);
    }
    expect(/serializer expands/i.test(source), `${docPath} must state serializer expansion`).toBe(true);
  }
});
