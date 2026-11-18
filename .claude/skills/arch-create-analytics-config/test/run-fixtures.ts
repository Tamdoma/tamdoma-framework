#!/usr/bin/env bun

/**
 * Consent jurisdiction fixture suite (plan D10).
 *
 * Mirrors the record-based contract landed in Wave 1:
 * - prep/load-handoff.md Steps 4-5: retired `inputs.goals` (RETIRED_INPUT) and
 *   privacy-context record loading (missing/unparseable/incomplete → MISSING_INPUT).
 * - prep/analyze-requirements.md Step 0c: record-derived base plus a presence
 *   overlay of supplied analytics_requirements on recognized keys; record-owned
 *   keys (consent.regions, providers.clarity) emit HANDOFF_CONFLICT and keep the
 *   record value.
 * - analyze-requirements.md Steps 1-2/6: container type, consent risk conditions
 *   and mode/default derivation, then the Clarity-GTM and GA4 INVALID_CONFIG
 *   halts (mirrored in the doc's computation order).
 * - decisions/clarity-decision.md: providers.clarity is always boolean from the
 *   record; Clarity on + non-GTM container → INVALID_CONFIG.
 *
 * Fixture layout per case dir under fixtures/consent-jurisdiction/<case>/:
 * - record.yaml: the privacy-context record (absent file = missing record)
 * - requirements.json: the analytics_requirements overlay (absent = none supplied)
 * - handoff-goals.json: flag file; presence means the handoff carried inputs.goals
 * - expected.json: { "halt": "<NAME>" } or the full mirror output
 *   { consent: { mode, default, regions, required }, clarity: <bool>,
 *     conflicts: [<string>], providers: { ga4, gtm, clarity }, events: [...] }
 *   compared canonically (providers/events included so presence-overlay cases
 *   like overlay-false-kept observe kept false/[] values).
 *
 * Run: bun run test:consent-jurisdiction
 */

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as yaml from 'js-yaml';

type ConsentMode = 'none' | 'simple_banner' | 'external_cmp';
type ConsentDefault = 'granted' | 'denied';

interface ConsentOutcome {
  mode: ConsentMode;
  default: ConsentDefault;
  regions: string[];
  required: boolean;
  ad_signals: boolean;
}

type Expected = { halt: string } | {
  consent: ConsentOutcome;
  clarity: boolean;
  conflicts: string[];
  providers: Record<string, unknown>;
  events: unknown[];
};

type Actual = { halt: string } | {
  consent: ConsentOutcome;
  clarity: boolean;
  conflicts: string[];
  providers: Record<string, unknown>;
  events: unknown[];
};

type RequirementsOverlay = Record<string, unknown>;

interface PrivacyContextRecord {
  territories: { operating: unknown[]; targeted: unknown[] };
  legal_jurisdiction?: unknown;
  consent_scope: { regions: string[] };
  governing_law: unknown;
  clarity: 'on' | 'off';
  advertising?: 'on' | 'off';
  source: unknown;
  confirmed_by: unknown;
  confirmed_at: unknown;
}

const testDir: string = import.meta.dir;
const fixtureRoot: string = join(testDir, 'fixtures', 'consent-jurisdiction');
const analyzeRequirementsPath: string = join(testDir, '..', 'subroutines', 'prep', 'analyze-requirements.md');
const clarityDecisionPath: string = join(testDir, '..', 'subroutines', 'decisions', 'clarity-decision.md');
const analyticsConfigTemplatePath: string = join(testDir, '..', 'kit', 'templates', 'analytics-config.yaml.j2');

const OPT_IN_REGIONS: string[] = ['eu', 'uk', 'br'];

// analyze-requirements Step 0c recognized overlay keys (record-owned keys flagged).
const RECOGNIZED_KEYS: string[] = [
  'providers.ga4', 'providers.gtm', 'providers.clarity', 'clarity.project_id',
  'consent.required', 'consent.regions', 'consent.mode', 'consent.ad_signals',
  'container.type', 'events'
];
const RECORD_OWNED_KEYS: string[] = ['consent.regions', 'providers.clarity', 'consent.ad_signals'];

// load-handoff Step 5 required record keys.
const RECORD_REQUIRED_KEYS: string[] = [
  'territories.operating', 'territories.targeted', 'consent_scope.regions',
  'governing_law', 'clarity', 'source', 'confirmed_by', 'confirmed_at'
];

function canonical(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : 1));
    return '{' + entries.map(([key, entry]) => JSON.stringify(key) + ':' + canonical(entry)).join(',') + '}';
  }
  return JSON.stringify(value);
}

function getPath(source: Record<string, unknown>, dotted: string): unknown {
  let node: unknown = source;
  for (const part of dotted.split('.')) {
    if (node === null || typeof node !== 'object') return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return node;
}

function setPath(target: Record<string, unknown>, dotted: string, value: unknown): void {
  const parts = dotted.split('.');
  let node: Record<string, unknown> = target;
  for (const part of parts.slice(0, -1)) {
    const next = node[part];
    if (next === null || typeof next !== 'object' || Array.isArray(next)) {
      node[part] = {};
    }
    node = node[part] as Record<string, unknown>;
  }
  node[parts[parts.length - 1]] = value;
}

// Flatten a supplied overlay object into dotted leaf paths (key presence at leaf level).
function flattenOverlay(overlay: Record<string, unknown>, prefix: string = ''): string[] {
  const paths: string[] = [];
  for (const [key, value] of Object.entries(overlay)) {
    const dotted = prefix === '' ? key : prefix + '.' + key;
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      paths.push(...flattenOverlay(value as Record<string, unknown>, dotted));
    } else {
      paths.push(dotted);
    }
  }
  return paths;
}

// load-handoff Step 5: load and validate the record. Returns the record or a halt.
function loadRecord(caseDir: string): PrivacyContextRecord | { halt: 'MISSING_INPUT' } {
  const recordPath: string = join(caseDir, 'record.yaml');
  if (!existsSync(recordPath)) return { halt: 'MISSING_INPUT' };
  let parsed: unknown;
  try {
    parsed = yaml.load(readFileSync(recordPath, 'utf8'));
  } catch {
    return { halt: 'MISSING_INPUT' };
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return { halt: 'MISSING_INPUT' };
  const record = parsed as Record<string, unknown>;
  for (const key of RECORD_REQUIRED_KEYS) {
    if (getPath(record, key) === undefined) return { halt: 'MISSING_INPUT' };
  }
  const regions: unknown = getPath(record, 'consent_scope.regions');
  if (!Array.isArray(regions)) return { halt: 'MISSING_INPUT' };
  if (record.clarity !== 'on' && record.clarity !== 'off') return { halt: 'MISSING_INPUT' };
  if (record.advertising !== undefined && record.advertising !== 'on' && record.advertising !== 'off') return { halt: 'MISSING_INPUT' };
  return record as unknown as PrivacyContextRecord;
}

// analyze-requirements Step 0c: record-derived base plus presence overlay.
function buildEffectiveRequirements(
  record: PrivacyContextRecord,
  overlay: RequirementsOverlay | null
): { requirements: Record<string, unknown>; conflicts: string[] } {
  const requirements: Record<string, unknown> = {
    providers: {
      ga4: true,
      gtm: true,
      clarity: record.clarity === 'on'
    },
    consent: {
      regions: record.consent_scope.regions,
      ad_signals: record.advertising === 'on'
    },
    spa_mode: false
  };
  const conflicts: string[] = [];

  if (overlay !== null) {
    for (const key of flattenOverlay(overlay)) {
      if (!RECOGNIZED_KEYS.includes(key)) continue; // unrecognized keys are logged and dropped
      const overlayValue: unknown = getPath(overlay, key);
      const recordValue: unknown = getPath(requirements, key);
      if (RECORD_OWNED_KEYS.includes(key) && canonical(overlayValue) !== canonical(recordValue)) {
        conflicts.push(
          'HANDOFF_CONFLICT: ' + key + ': handoff=' + JSON.stringify(overlayValue)
          + ' record=' + JSON.stringify(recordValue) + ' (record wins)'
        );
        continue; // record value wins; do not apply
      }
      setPath(requirements, key, overlayValue); // presence check: explicit false and [] are kept
    }
  }
  return { requirements, conflicts };
}

// analyze-requirements Step 2 + Step 6, followed by clarity-decision.md.
function runMirror(caseDir: string): Actual {
  // load-handoff Step 4: retired goals input halts before record processing.
  if (existsSync(join(caseDir, 'handoff-goals.json'))) return { halt: 'RETIRED_INPUT' };

  const loaded = loadRecord(caseDir);
  if ('halt' in loaded) return { halt: loaded.halt };
  const record: PrivacyContextRecord = loaded;

  const requirementsPath: string = join(caseDir, 'requirements.json');
  const overlay: RequirementsOverlay | null = existsSync(requirementsPath)
    ? (JSON.parse(readFileSync(requirementsPath, 'utf8')) as RequirementsOverlay)
    : null;

  const { requirements, conflicts } = buildEffectiveRequirements(record, overlay);

  const providers = requirements.providers as Record<string, unknown>;
  const consent = requirements.consent as Record<string, unknown>;
  const container = requirements.container as Record<string, unknown> | undefined;

  // Step 1: container type.
  const containerType: string = container?.type === 'ga4-direct' ? 'ga4-direct' : 'gtm';

  // Step 2: consent computation (providers.clarity resolved ahead of it).
  const regions: string[] = consent.regions as string[];
  const hasOptInRegion: boolean = regions.some((region) => OPT_IN_REGIONS.includes(region));
  const regionsApplyToAll: boolean = regions.length === 0;
  const clarityRisk: boolean = providers.clarity === true;
  const adSignalsRisk: boolean = consent.ad_signals === true;
  const adTagRisk: boolean = Boolean(requirements.ad_tags)
    || Object.entries(providers).some(([key, value]) => !['ga4', 'gtm', 'clarity'].includes(key) && Boolean(value));
  const required: boolean = Boolean(consent.required)
    || regionsApplyToAll || hasOptInRegion || clarityRisk || adSignalsRisk || adTagRisk;

  const explicitMode: unknown = consent.mode;
  let mode: ConsentMode;
  if (required && explicitMode === 'none') return { halt: 'INVALID_CONFIG' };
  else if (required && explicitMode === 'external_cmp') mode = 'external_cmp';
  else if (required) mode = 'simple_banner';
  else if (explicitMode === 'simple_banner' || explicitMode === 'external_cmp' || explicitMode === 'none') mode = explicitMode;
  else mode = 'none';
  const consentDefault: ConsentDefault = (mode === 'simple_banner' || mode === 'external_cmp') ? 'denied' : 'granted';

  // Step 6 + clarity-decision.md Step 2: Clarity requires GTM.
  const clarityEnabled: boolean = providers.clarity === true;
  if (clarityEnabled && containerType !== 'gtm') return { halt: 'INVALID_CONFIG' };

  // Step 6: GA4 is required.
  if (providers.ga4 === false) return { halt: 'INVALID_CONFIG' };

  return {
    consent: { mode, default: consentDefault, regions, required, ad_signals: consent.ad_signals === true },
    clarity: clarityEnabled,
    conflicts,
    providers: { ga4: providers.ga4, gtm: providers.gtm, clarity: providers.clarity },
    events: (requirements.events ?? []) as unknown[]
  };
}

function runCase(caseName: string): boolean {
  const caseDir: string = join(fixtureRoot, caseName);
  const expected: Expected = JSON.parse(readFileSync(join(caseDir, 'expected.json'), 'utf8')) as Expected;
  const actual: Actual = runMirror(caseDir);
  if (canonical(actual) === canonical(expected)) {
    console.log('[PASS] ' + caseName);
    return true;
  }
  console.error('fixture ' + caseName + ' expected ' + JSON.stringify(expected) + ' got ' + JSON.stringify(actual));
  return false;
}

// Template render guard: a config rendered from analytics-config.yaml.j2 must
// carry privacy.consent.ad_signals as a boolean. Placeholders are substituted
// with plain scalars; the rendered document must stay parseable YAML.
function checkTemplateRender(): boolean {
  let template: string = readFileSync(analyticsConfigTemplatePath, 'utf8');
  template = template.replace(/\{consent_ad_signals\}/g, 'true');
  // Block placeholders own their own line; substitute indented values so the
  // rendered document stays parseable.
  template = template.replace(/\{goals_yaml\}/g, '  - goal_type: x');
  template = template.replace(/\{csp_contributions_yaml\}/g, '    - x');
  template = template.replace(/\{custom_events_yaml\}/g, '[]');
  template = template.replace(/\{[a-z0-9_]+\}/g, 'x');
  let rendered: unknown;
  try {
    rendered = yaml.load(template);
  } catch (error) {
    console.error('template-render: analytics-config.yaml.j2 renders unparseable YAML: ' + String(error));
    return false;
  }
  const consent: unknown = (rendered as Record<string, unknown> | null)?.privacy
    ? (rendered as Record<string, unknown>).privacy
    : undefined;
  const adSignals: unknown = (consent as Record<string, unknown> | undefined)?.consent !== undefined
    ? (consent as Record<string, Record<string, unknown>>).consent.ad_signals
    : undefined;
  if (adSignals !== true) {
    console.error('template-render: analytics-config.yaml.j2 does not render privacy.consent.ad_signals as a boolean');
    return false;
  }
  console.log('[PASS] template-render (privacy.consent.ad_signals emitted as boolean)');
  return true;
}

// Doc-marker guard: the record-based contract is documented and the prompt-era
// machinery is gone.
const REQUIRED_ANALYZE_MARKERS: string[] = ['privacy-context', 'consent_scope', 'HANDOFF_CONFLICT', 'RETIRED_INPUT', 'ad_signals'];
const FORBIDDEN_ANALYZE_MARKERS: string[] = [
  'AskUserQuestion',
  'info.md', 'audience.md', 'segments.md' // signals-inference sources removed with the prompt path
];

function checkDocMarkers(): boolean {
  let ok = true;
  const analyze: string = readFileSync(analyzeRequirementsPath, 'utf8');
  const missing: string[] = REQUIRED_ANALYZE_MARKERS.filter((marker) => !analyze.includes(marker));
  if (missing.length > 0) {
    console.error('doc-drift: analyze-requirements.md missing markers: ' + missing.join(', '));
    ok = false;
  }
  const present: string[] = FORBIDDEN_ANALYZE_MARKERS.filter((marker) => analyze.includes(marker));
  if (present.length > 0) {
    console.error('doc-drift: analyze-requirements.md still contains removed prompt/signals markers: ' + present.join(', '));
    ok = false;
  }
  const clarityDecision: string = readFileSync(clarityDecisionPath, 'utf8');
  if (clarityDecision.includes('AskUserQuestion')) {
    console.error('doc-drift: clarity-decision.md still contains AskUserQuestion');
    ok = false;
  }
  if (ok) {
    console.log('[PASS] doc-markers (analyze-requirements.md record contract, no AskUserQuestion)');
  }
  return ok;
}

const CASES: string[] = [
  'record-us-opt-out',
  'record-eu-opt-in',
  'record-global-empty-regions',
  'record-clarity-on-us',
  'record-clarity-on-ga4-direct',
  'record-clarity-off-credentials',
  'missing-record',
  'missing-consent-scope',
  'goals-input-retired',
  'overlay-conflict-record-wins',
  'overlay-false-kept',
  'record-advertising-on',
  'record-advertising-off',
  'record-advertising-absent',
  'record-advertising-invalid',
  'overlay-ad-signals-conflict',
  'advertising-on-mode-none-invalid'
];

let failures = 0;
for (const caseName of CASES) {
  if (!runCase(caseName)) failures += 1;
}
if (!checkDocMarkers()) failures += 1;
if (!checkTemplateRender()) failures += 1;
if (failures > 0) {
  console.error('consent-jurisdiction fixtures: ' + failures + ' failure(s)');
  process.exit(1);
}
console.log('[PASS] consent jurisdiction fixtures verified');
