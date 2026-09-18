#!/usr/bin/env bun

/**
 * Consent jurisdiction fixture suite (plan D6).
 *
 * Mirrors analyze-requirements Step 2 (absent-regions jurisdiction check plus
 * the consent_required risk conditions) and the Step 0c/0d derivation for
 * derived-path cases, over fixtures/consent-jurisdiction/<case>/.
 *
 * Fixture layout per case:
 * - requirements.json: the analytics_requirements object (absent file = derived path)
 * - signals/*.md: business-signal texts (absent dir = no evidence)
 * - attended: empty flag file meaning the blocking question gets answered
 * - prompt_answer: one Step 0c option label
 * - expected.json: { halt: "MISSING_INPUT" } or { consent: { mode, default, regions, required } }
 *
 * Run: bun run test:consent-jurisdiction
 */

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

type ConsentMode = 'none' | 'simple_banner' | 'external_cmp';
type ConsentDefault = 'granted' | 'denied';

interface ConsentOutcome {
  mode: ConsentMode;
  default: ConsentDefault;
  regions: string[];
  required: boolean;
}

type Expected = { halt: 'MISSING_INPUT' } | { consent: ConsentOutcome };
type Actual = { halt: string } | { consent: ConsentOutcome };

interface AnalyticsRequirements {
  providers?: Record<string, boolean | undefined>;
  consent?: { required?: boolean; regions?: string[]; mode?: string };
  ad_tags?: unknown;
}

const testDir: string = import.meta.dir;
const fixtureRoot: string = join(testDir, 'fixtures', 'consent-jurisdiction');
const analyzeRequirementsPath: string = join(testDir, '..', 'subroutines', 'prep', 'analyze-requirements.md');

const OPT_IN_REGIONS: string[] = ['eu', 'uk', 'br'];

// Step 0c response map (analyze-requirements.md); skipped/unknown fails closed.
function mapPromptAnswer(promptAnswer: string | null): { regions: string[]; required: boolean } {
  if (promptAnswer === 'Opt-in regions') return { regions: ['eu'], required: true };
  if (promptAnswer === 'California only') return { regions: ['us_ca'], required: false };
  return { regions: [], required: true };
}

// Step 0d build for derived-path cases.
function deriveRequirements(promptAnswer: string | null): AnalyticsRequirements {
  return { providers: { ga4: true, gtm: true }, consent: mapPromptAnswer(promptAnswer) };
}

const US_STATE_NAMES: string[] = [
  'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut',
  'Delaware', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa',
  'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan',
  'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada',
  'New Hampshire', 'New Jersey', 'New Mexico', 'New York', 'North Carolina',
  'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island',
  'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont',
  'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming'
];

const US_INDICATORS_CI: string[] = ['USA', 'United States', 'America', ...US_STATE_NAMES];
const NON_US_INDICATORS_CI: string[] = [
  'EU', 'Europe', 'UK', 'United Kingdom', 'Brazil', 'GDPR', 'LGPD',
  'Canada', 'international', 'global', 'worldwide'
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsWord(haystack: string, needle: string, caseSensitive: boolean): boolean {
  return new RegExp('\\b' + escapeRegExp(needle) + '\\b', caseSensitive ? '' : 'i').test(haystack);
}

// Plan implementation note: US indicators present AND non-US indicators
// absent; no signals at all is not US-only. "US" matches uppercase only so
// the English pronoun "us" is not treated as a jurisdiction signal.
function classifySignals(signalTexts: string[]): boolean {
  const combined: string = signalTexts.join('\n');
  if (combined.trim() === '') return false;
  const hasUs: boolean = containsWord(combined, 'US', true)
    || US_INDICATORS_CI.some((needle) => containsWord(combined, needle, false));
  if (!hasUs) return false;
  return !NON_US_INDICATORS_CI.some((needle) => containsWord(combined, needle, false));
}

// D2 rule: absent regions resolves via signals, else the Step 0c question.
function jurisdictionCheck(
  signalTexts: string[],
  attended: boolean,
  promptAnswer: string | null
): { halt: 'MISSING_INPUT' } | { regions: string[]; required: boolean } {
  if (classifySignals(signalTexts)) return { regions: ['us'], required: false };
  if (!attended) return { halt: 'MISSING_INPUT' };
  return mapPromptAnswer(promptAnswer);
}

// D2/D3 rule: jurisdiction check plus clarity/ad-tag risk conditions and the
// existing mode/default derivation.
function step2(
  requirements: AnalyticsRequirements,
  signalTexts: string[],
  attended: boolean,
  promptAnswer: string | null
): Actual {
  let regions: string[];
  let baseRequired: boolean;
  const explicitMode: string | undefined = requirements.consent?.mode;
  if (requirements.consent?.regions === undefined) {
    const checked = jurisdictionCheck(signalTexts, attended, promptAnswer);
    if ('halt' in checked) return checked;
    regions = checked.regions;
    baseRequired = (requirements.consent?.required ?? false) || checked.required;
  } else {
    regions = requirements.consent.regions;
    baseRequired = requirements.consent.required ?? false;
  }
  const hasOptInRegion: boolean = regions.some((region) => OPT_IN_REGIONS.includes(region));
  const regionsApplyToAll: boolean = regions.length === 0;
  const clarityRisk: boolean = requirements.providers?.['clarity'] === true;
  const adTagRisk: boolean = Boolean(requirements.ad_tags)
    || Object.entries(requirements.providers ?? {})
      .some(([key, value]) => !['ga4', 'gtm', 'clarity'].includes(key) && Boolean(value));
  const required: boolean = baseRequired || regionsApplyToAll || hasOptInRegion || clarityRisk || adTagRisk;
  let mode: ConsentMode;
  if (required && explicitMode === 'none') return { halt: 'INVALID_CONFIG' };
  else if (required && explicitMode === 'external_cmp') mode = 'external_cmp';
  else if (required) mode = 'simple_banner';
  else if (explicitMode === 'simple_banner' || explicitMode === 'external_cmp' || explicitMode === 'none') mode = explicitMode;
  else mode = 'none';
  const consentDefault: ConsentDefault = mode === 'none' ? 'granted' : 'denied';
  return { consent: { mode, default: consentDefault, regions, required } };
}

interface FixtureInput {
  requirements: AnalyticsRequirements | null;
  signals: string[];
  attended: boolean;
  promptAnswer: string | null;
  expected: Expected;
}

function loadFixture(caseName: string): FixtureInput {
  const dir: string = join(fixtureRoot, caseName);
  const requirementsPath: string = join(dir, 'requirements.json');
  const requirements: AnalyticsRequirements | null = existsSync(requirementsPath)
    ? (JSON.parse(readFileSync(requirementsPath, 'utf8')) as AnalyticsRequirements)
    : null;
  const signalsDir: string = join(dir, 'signals');
  const signals: string[] = existsSync(signalsDir)
    ? readdirSync(signalsDir).filter((file) => file.endsWith('.md')).sort()
      .map((file) => readFileSync(join(signalsDir, file), 'utf8'))
    : [];
  const attended: boolean = existsSync(join(dir, 'attended'));
  const promptPath: string = join(dir, 'prompt_answer');
  const promptAnswer: string | null = existsSync(promptPath) ? readFileSync(promptPath, 'utf8').trim() : null;
  const expected: Expected = JSON.parse(readFileSync(join(dir, 'expected.json'), 'utf8')) as Expected;
  return { requirements, signals, attended, promptAnswer, expected };
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : 1));
    return '{' + entries.map(([key, entry]) => JSON.stringify(key) + ':' + canonical(entry)).join(',') + '}';
  }
  return JSON.stringify(value);
}

function runCase(caseName: string): boolean {
  const fixture: FixtureInput = loadFixture(caseName);
  const requirements: AnalyticsRequirements = fixture.requirements
    ?? deriveRequirements(fixture.attended ? fixture.promptAnswer : null);
  const actual: Actual = step2(requirements, fixture.signals, fixture.attended, fixture.promptAnswer);
  if (canonical(actual) === canonical(fixture.expected)) {
    console.log('[PASS] ' + caseName);
    return true;
  }
  console.error('fixture ' + caseName + ' expected ' + JSON.stringify(fixture.expected) + ' got ' + JSON.stringify(actual));
  return false;
}

const DOC_MARKERS: string[] = ['MISSING_INPUT', '[us]', 'info.md', 'audience.md', 'segments.md'];

function checkDocMarkers(): boolean {
  const source: string = readFileSync(analyzeRequirementsPath, 'utf8');
  const missing: string[] = DOC_MARKERS.filter((marker) => !source.includes(marker));
  if (missing.length > 0) {
    console.error('doc-drift: analyze-requirements.md missing markers: ' + missing.join(', '));
    return false;
  }
  console.log('[PASS] doc-markers (analyze-requirements.md jurisdiction check)');
  return true;
}

const CASES: string[] = [
  'supplied-absent-regions-eu-signals',
  'supplied-absent-regions-us-only',
  'supplied-empty-regions',
  'supplied-us-clarity',
  'supplied-absent-regions-attended-optin',
  'supplied-absent-regions-us-only-required-true',
  'derived-california-only',
  'derived-no-answer'
];

let failures = 0;
for (const caseName of CASES) {
  if (!runCase(caseName)) failures += 1;
}
if (!checkDocMarkers()) failures += 1;
if (failures > 0) {
  console.error('consent-jurisdiction fixtures: ' + failures + ' failure(s)');
  process.exit(1);
}
console.log('[PASS] consent jurisdiction fixtures verified');
