/**
 * declined-import Test (brief 2, criterion 6)
 *
 * Exercises the subroutines/apply/declined-import.md step in code: rebuilds
 * gtm-desired-state.json from a fixture analytics-config.yaml through the
 * documented goal-to-gtm mapping subset (form_submission) plus
 * generate-desired-state Steps 2-5, runs the real serialize-gtm-import.js,
 * then verify-gtm-import.js on the temp deliverable dir.
 */

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterAll, expect, test } from 'bun:test';
import { load } from 'js-yaml';

const skillRoot = path.resolve(__dirname, '..');
const serializerPath = path.join(skillRoot, 'scripts', 'serialize-gtm-import.js');
const verifierPath = path.join(skillRoot, 'scripts', 'verify-gtm-import.js');
const fixtureRoot = path.join(skillRoot, 'test', 'fixtures', 'declined-import');
const tempParent = fs.mkdtempSync(path.join(os.tmpdir(), 'declined-import-'));

interface GoalDef {
  goal_type: string;
  name?: string;
  thank_you_path?: string;
  is_conversion?: boolean;
}

interface AnalyticsConfig {
  container?: { type?: string };
  analytics?: { clarity?: { enabled?: boolean; project_id?: string } };
  clarity?: { enabled?: boolean; project_id?: string };
  goals?: GoalDef[];
}

interface BranchArtifact {
  existing_targets: {
    gtm_container_public_id: string | null;
    ga4_measurement_id: string | null;
  };
}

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
  filter?: TriggerCondition[];
}

interface GtmTag {
  name: string;
  type: string;
  parameter: GtmParameter[];
  firingTriggerId: string[];
  tagFiringOption?: string;
  consentSettings?: { consentStatus: string; consentType: string[] };
  _notes?: Record<string, unknown>;
}

interface GtmVariable {
  name: string;
  type: string;
  parameter: GtmParameter[];
}

interface DesiredState {
  $schema: string;
  generated: string;
  project_slug: string;
  mode: string;
  measurement_id: string | null;
  triggers: GtmTrigger[];
  tags: GtmTag[];
  variables: GtmVariable[];
  conversions: string[];
  _metadata: {
    goals_processed: number;
    clarity_enabled: boolean;
    trigger_refs: Record<string, { name: string; index: number }>;
    import_requirements: {
      applicable: boolean;
      clarity_enabled: boolean;
      clarity_project_id?: string;
      public_id: string | null;
    };
  };
}

interface ImportResource {
  name: string;
  type: string;
  parameter?: GtmParameter[];
}

interface ImportContainerVersion {
  container: { publicId?: string };
  tag: ImportResource[];
  trigger: ImportResource[];
  variable: ImportResource[];
}

interface GtmImportEnvelope {
  exportFormatVersion?: number;
  containerVersion: ImportContainerVersion;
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
  const dir = fs.mkdtempSync(path.join(tempParent, name));
  return dir;
}

// goal-to-gtm subset: the fixtures carry only form_submission goals, so this
// mirrors just that branch plus the baseline all-pages trigger and config tag.
function mapGoals(goals: GoalDef[], measurementId: string | null): {
  triggers: GtmTrigger[];
  tags: GtmTag[];
  conversions: string[];
  variables: GtmVariable[];
} {
  const goalTriggers: GtmTrigger[] = [];
  const tags: GtmTag[] = [{
    name: 'GA4 - Config',
    type: 'dest_ga',
    parameter: [{ type: 'template', key: 'destinationId', value: measurementId ?? '' }],
    firingTriggerId: ['__TRIGGER_REF__all_pages__']
  }];
  const conversions: string[] = [];
  const variables: GtmVariable[] = [];
  let hasFormSubmission = false;
  goals.forEach((goal, goalIndex) => {
    if (goal.goal_type !== 'form_submission') throw new Error('fixture subset supports form_submission only');
    hasFormSubmission = true;
    const thankYouPattern = `^${(goal.thank_you_path ?? '/thank-you').replace(/\/$/, '')}/?$`;
    goalTriggers.push({
      name: `Dom Ready - Thank You - ${goal.name}`,
      type: 'domReady',
      filter: [
        {
          type: 'matchRegex',
          parameter: [
            { type: 'template', key: 'arg0', value: '{{Page Path}}' },
            { type: 'template', key: 'arg1', value: thankYouPattern }
          ]
        },
        {
          type: 'contains',
          parameter: [
            { type: 'template', key: 'arg0', value: '{{Page URL}}' },
            { type: 'template', key: 'arg1', value: 'form=' }
          ]
        }
      ],
      _trigger_ref: `goal_${goalIndex}`
    });
    tags.push({
      name: 'GA4 - generate_lead',
      type: 'gaawe',
      parameter: [
        { type: 'template', key: 'measurementIdOverride', value: measurementId ?? '' },
        { type: 'template', key: 'eventName', value: 'generate_lead' },
        {
          type: 'list',
          key: 'eventSettingsTable',
          list: [
            {
              type: 'map',
              map: [
                { type: 'template', key: 'parameter', value: 'form_name' },
                { type: 'template', key: 'parameterValue', value: '{{dlv - form_name}}' }
              ]
            },
            {
              type: 'map',
              map: [
                { type: 'template', key: 'parameter', value: 'form_location' },
                { type: 'template', key: 'parameterValue', value: '{{dlv - form_location}}' }
              ]
            }
          ]
        }
      ],
      firingTriggerId: [`__TRIGGER_REF__goal_${goalIndex}__`],
      tagFiringOption: 'oncePerEvent'
    });
    if (goal.is_conversion ?? true) conversions.push('generate_lead');
  });
  if (hasFormSubmission) {
    variables.push(
      {
        name: 'dlv - form_name',
        type: 'v',
        parameter: [
          { type: 'integer', key: 'dataLayerVersion', value: '2' },
          { type: 'boolean', key: 'setDefaultValue', value: 'false' },
          { type: 'template', key: 'name', value: 'form_name' }
        ]
      },
      {
        name: 'dlv - form_location',
        type: 'v',
        parameter: [
          { type: 'integer', key: 'dataLayerVersion', value: '2' },
          { type: 'boolean', key: 'setDefaultValue', value: 'false' },
          { type: 'template', key: 'name', value: 'form_location' }
        ]
      }
    );
  }
  const triggers: GtmTrigger[] = [...goalTriggers, { name: 'Pageview - All Pages', type: 'pageview', _trigger_ref: 'all_pages' }];
  return { triggers, tags, conversions, variables };
}

// declined-import Steps 2-5: Clarity tag (generate-desired-state Step 2), the
// assembled desired-state object (Steps 3-5) with declined GTM
// import_requirements.
function buildDesiredState(config: AnalyticsConfig, branch: BranchArtifact): DesiredState {
  const clarityEnabled = config.analytics?.clarity?.enabled ?? config.clarity?.enabled ?? false;
  const clarityProjectId = config.analytics?.clarity?.project_id ?? config.clarity?.project_id;
  const goals = config.goals ?? [];
  const mapped = mapGoals(goals, branch.existing_targets.ga4_measurement_id);
  const tags = [...mapped.tags];
  if (clarityEnabled) {
    tags.push(JSON.parse(fs.readFileSync(path.join(skillRoot, 'kit', 'gtm-templates', 'clarity-tag.json'), 'utf8')) as GtmTag);
  }
  const triggerRefs: Record<string, { name: string; index: number }> = {};
  mapped.triggers.forEach((trigger, index) => {
    triggerRefs[trigger._trigger_ref ?? `goal_${index}`] = { name: trigger.name, index };
  });
  for (const tag of tags) {
    for (const triggerId of tag.firingTriggerId) {
      const match = /^__TRIGGER_REF__(.+)__$/.exec(triggerId);
      if (match && !(match[1] in triggerRefs)) {
        throw new Error(`INVALID_TRIGGER_REF: tag ${tag.name} references ${match[1]}`);
      }
    }
  }
  return {
    $schema: 'gtm-desired-state-v1',
    generated: '2026-08-07T00:00:00Z',
    project_slug: 'fixture-declined-import',
    mode: 'apply',
    measurement_id: branch.existing_targets.ga4_measurement_id,
    triggers: mapped.triggers,
    tags,
    variables: mapped.variables,
    conversions: mapped.conversions,
    _metadata: {
      goals_processed: goals.length,
      clarity_enabled: clarityEnabled,
      trigger_refs: triggerRefs,
      import_requirements: {
        applicable: true,
        clarity_enabled: clarityEnabled,
        ...(clarityEnabled ? { clarity_project_id: clarityProjectId } : {}),
        public_id: branch.existing_targets.gtm_container_public_id
      }
    }
  };
}

// The documented step: copy the fixture pair into a temp deliverable dir,
// rebuild gtm-desired-state.json, then run the real serializer.
function runStep(fixtureName: string): { dir: string; serialize: RunResult } {
  const dir = tempDir(fixtureName + '-');
  const fixtureDir = path.join(fixtureRoot, fixtureName);
  fs.copyFileSync(path.join(fixtureDir, 'analytics-config.yaml'), path.join(dir, 'analytics-config.yaml'));
  fs.copyFileSync(path.join(fixtureDir, 'analytics-apply-branch.json'), path.join(dir, 'analytics-apply-branch.json'));
  const config = load(fs.readFileSync(path.join(dir, 'analytics-config.yaml'), 'utf8')) as AnalyticsConfig;
  const branch = JSON.parse(fs.readFileSync(path.join(dir, 'analytics-apply-branch.json'), 'utf8')) as BranchArtifact;
  const desiredPath = path.join(dir, 'gtm-desired-state.json');
  fs.writeFileSync(desiredPath, `${JSON.stringify(buildDesiredState(config, branch), null, 2)}\n`);
  const importPath = path.join(dir, 'gtm-container-import.json');
  fs.rmSync(importPath, { force: true });
  const serialize = runNode(serializerPath, ['--desired-state', desiredPath, '--output', importPath]);
  return { dir, serialize };
}

function readImport(dir: string): { raw: string; parsed: GtmImportEnvelope } {
  const raw = fs.readFileSync(path.join(dir, 'gtm-container-import.json'), 'utf8');
  return { raw, parsed: JSON.parse(raw) as GtmImportEnvelope };
}

afterAll(() => {
  fs.rmSync(tempParent, { recursive: true, force: true });
});

// F4 reproduction: the import file the declined route hands to the operator
// must carry the skill's signature on the emitted Google Ads tags, so a later
// API apply does not read the operator-imported tags as foreign and the
// unsigned-duplicate instruction can be followed.
test('the serialized import signs the emitted Google Ads tags', () => {
  const { dir, serialize } = runStep('clarity-disabled');
  expect(serialize.status).toBe(0);
  const desired = JSON.parse(fs.readFileSync(path.join(dir, 'gtm-desired-state.json'), 'utf8')) as DesiredState;
  const stripNotes = (resource: GtmTag): GtmTag => {
    const copy = { ...resource } as Record<string, unknown>;
    delete copy._notes;
    return copy as unknown as GtmTag;
  };
  const configTemplate = JSON.parse(fs.readFileSync(path.join(skillRoot, 'kit', 'gtm-templates', 'google-ads-config-tag.json'), 'utf8')) as GtmTag & { _notes?: unknown };
  const linkerTemplate = JSON.parse(fs.readFileSync(path.join(skillRoot, 'kit', 'gtm-templates', 'google-ads-linker-tag.json'), 'utf8')) as GtmTag & { _notes?: unknown };
  const awctRaw = fs.readFileSync(path.join(skillRoot, 'kit', 'gtm-templates', 'google-ads-conversion-tag.json'), 'utf8');
  const adsTags: GtmTag[] = [];
  const configTag = stripNotes(configTemplate);
  (configTag.parameter[0] as { value: string }).value = 'AW-000000000';
  adsTags.push(configTag);
  adsTags.push(stripNotes(linkerTemplate));
  for (const [eventName, label] of [['generate_lead', 'abc123']] as const) {
    const gaawe = desired.tags.find((tag) => tag.type === 'gaawe' && tag.parameter.some((parameter) => parameter.key === 'eventName' && parameter.value === eventName));
    if (!gaawe) throw new Error(`no gaawe for ${eventName}`);
    const awct = stripNotes(JSON.parse(awctRaw.replaceAll('__EVENT_NAME__', eventName).replaceAll('__CONVERSION_ID_DIGITS__', '000000000').replaceAll('__CONVERSION_LABEL__', label)) as GtmTag);
    awct.firingTriggerId = [...gaawe.firingTriggerId];
    adsTags.push(awct);
  }
  desired.tags.push(...adsTags);
  const desiredPath = path.join(dir, 'gtm-desired-state.json');
  fs.writeFileSync(desiredPath, `${JSON.stringify(desired, null, 2)}\n`);
  const importPath = path.join(dir, 'gtm-container-import.json');
  fs.rmSync(importPath, { force: true });
  const rerun = runNode(serializerPath, ['--desired-state', desiredPath, '--output', importPath]);
  expect(rerun.status).toBe(0);
  const verify = runNode(verifierPath, ['--deliverable-dir', dir]);
  expect(verify.status).toBe(0);
  const parsed = JSON.parse(fs.readFileSync(importPath, 'utf8')) as GtmImportEnvelope & { containerVersion: { tag: Array<{ name: string; type: string; notes?: string }> } };
  const adsTypes = new Set(['dest_aw', 'awct', 'gclidw']);
  const emitted = parsed.containerVersion.tag.filter((tag) => adsTypes.has(tag.type));
  expect(emitted.length).toBeGreaterThanOrEqual(3);
  for (const tag of emitted) {
    expect(tag.notes, `import tag ${tag.name} must carry the skill signature so the API apply owns it`).toBe('Created by arch-create-analytics-config');
  }
});

test('declined gtm import serializes and verifies (clarity disabled)', () => {
  const { dir, serialize } = runStep('clarity-disabled');
  expect(serialize.status).toBe(0);
  const verify = runNode(verifierPath, ['--deliverable-dir', dir]);
  expect(verify.status).toBe(0);
  const { raw, parsed } = readImport(dir);
  expect(parsed.exportFormatVersion).toBe(2);
  expect(parsed.containerVersion.container.publicId).toBe('GTM-TEST1234');
  const measurementValues = parsed.containerVersion.tag
    .flatMap((tag) => tag.parameter ?? [])
    .filter((parameter) => parameter.key === 'destinationId' || parameter.key === 'measurementIdOverride')
    .map((parameter) => parameter.value);
  expect(measurementValues).toContain('G-TEST5678');
  expect(raw).not.toContain('__PENDING');
});

test('declined gtm import keeps the populated clarity tag and constant', () => {
  const { dir, serialize } = runStep('clarity-enabled');
  expect(serialize.status).toBe(0);
  const verify = runNode(verifierPath, ['--deliverable-dir', dir]);
  expect(verify.status).toBe(0);
  const { raw, parsed } = readImport(dir);
  expect(parsed.exportFormatVersion).toBe(2);
  expect(parsed.containerVersion.container.publicId).toBe('GTM-TEST1234');
  const clarityTag = parsed.containerVersion.tag.find((tag) => tag.name === 'Clarity - Session Recording');
  expect(clarityTag).toBeDefined();
  const clarityVariable = parsed.containerVersion.variable.find((variable) => variable.name === 'const - Clarity Project ID');
  const clarityValue = clarityVariable?.parameter?.find((parameter) => parameter.key === 'value')?.value;
  expect(clarityValue).toBe('clarityproj456');
  expect(raw).not.toContain('__PENDING');
});

test('missing ga4_measurement_id halts with MISSING_IMPORT_INPUT and no output', () => {
  const { dir, serialize } = runStep('missing-measurement');
  expect(serialize.status).not.toBe(0);
  expect(serialize.stderr).toContain('MISSING_IMPORT_INPUT');
  expect(serialize.stderr).toContain('measurement_id');
  expect(fs.existsSync(path.join(dir, 'gtm-container-import.json'))).toBe(false);
});
