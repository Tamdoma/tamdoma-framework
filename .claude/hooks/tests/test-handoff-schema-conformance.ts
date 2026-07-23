#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import Ajv2020, { type ValidateFunction } from 'ajv/dist/2020';
import { resetWorkspaceCache, resolveInRepo, resolveRepoPathField, rootSpecPath } from '../infrastructure/paths';
import type { HandoffObject } from '../types/contracts';
import { validateHandoffSchema } from '../validation/validate-handoff-schema';
import { assert, assertDeepEqual, assertEqual } from './harness/asserts';
import { backupFile, restoreFile, writeActiveWorkspaceState, type BackupHandle } from './harness/state-fixtures';
import { finish, test } from './harness/test-harness';

type JsonObject = Record<string, unknown>;

interface FixtureDefinition {
  skill: string;
  handoff: HandoffObject;
  invalidInputs: (inputs: Record<string, unknown>) => Record<string, unknown>;
  hookRejectsMutation: boolean;
}

const FIXTURE_ROOT_RELATIVE = '.spec/_test-handoff-schema-conformance';
const FIXTURE_ROOT = resolveRepoPathField(FIXTURE_ROOT_RELATIVE);
const ARTIFACT_ROOT_RELATIVE = 'website/_test-handoff-schema-conformance';
const ARTIFACT_ROOT = resolveInRepo(ARTIFACT_ROOT_RELATIVE);
const ROOT_STATE_PATH = rootSpecPath('orchestrator', 'state.md');
const ROOT_STATE_BACKUP = path.join(FIXTURE_ROOT, 'root-state.backup.md');
const CLOUDFLARE_DEPLOY_SCHEMA_PATH = '.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json';
let rootStateBackup: BackupHandle | null = null;

const LEGACY_STRICT_ROOT_SCHEMA: JsonObject = {
  type: 'object',
  additionalProperties: false,
  required: ['$schema', 'inputs'],
  properties: {
    $schema: { const: 'handoff-v1' },
    inputs: { type: 'object' }
  }
};

function canonicalHandoff(
  skill: string,
  inputs: Record<string, unknown>,
  additions: Partial<HandoffObject> = {}
): HandoffObject {
  return {
    $schema: 'handoff-v1',
    id: `2026-07-16T00-00-00Z__${skill}`,
    skill,
    mode: 'direct',
    objective: `Validate the ${skill} handoff boundary.`,
    inputs,
    outputs: {
      log_path: `${FIXTURE_ROOT_RELATIVE}/${skill}.log`,
      deliverable_path: `${FIXTURE_ROOT_RELATIVE}/${skill}.json`
    },
    user_confirmation: { proceed: true },
    ...additions
  };
}

function canonicalCloudflarePrepHandoff(): HandoffObject {
  return canonicalHandoff(
    'dev-cf-workers-deploy',
    {
      deploy_action: 'prep',
      project_root: ARTIFACT_ROOT_RELATIVE,
      project_config_path: `${FIXTURE_ROOT_RELATIVE}/deploy.yaml`,
      workspace: 'website',
      account_label: 'primary',
      repo_owner: 'tamdoma',
      repo_name: 'fixture-site',
      repo_id: '987654',
      worker_name: 'fixture-site',
      production_branch: 'main',
      compatibility_date: '2026-06-11',
      build_command: 'bun run build',
      output_dir: './dist',
      root_directory: '/',
      workers_dev_url: 'https://fixture-site.tamdoma.workers.dev/',
      zone_id: 'zone-1',
      custom_domains: ['www.example.test'],
      canonical_host: 'www.example.test'
    },
    { verified_inputs: ['project_root', 'project_config_path'] }
  );
}

const FIXTURES: Record<string, FixtureDefinition> = {
  '.claude/skills/cast-draft-changelog/data/handoff.schema.json': {
    skill: 'cast-draft-changelog',
    handoff: canonicalHandoff('cast-draft-changelog', {
      workspace_root: '.',
      proof_source: { type: 'git-workspace' }
    }),
    invalidInputs: (inputs) => ({
      ...inputs,
      proof_source: { type: 'provided-file-list', files: [] }
    }),
    hookRejectsMutation: false
  },
  '.claude/skills/dev-anonymize-dom/schemas/handoff.schema.json': {
    skill: 'dev-anonymize-dom',
    handoff: canonicalHandoff(
      'dev-anonymize-dom',
      {
        dist_path: `${ARTIFACT_ROOT_RELATIVE}/dist`,
        site_seed: 'site-seed',
        network_config_path: `${FIXTURE_ROOT_RELATIVE}/network-config.json`
      },
      { verified_inputs: ['dist_path', 'network_config_path'] }
    ),
    invalidInputs: (inputs) => ({ ...inputs, site_seed: '' }),
    hookRejectsMutation: true
  },
  '.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json': {
    skill: 'dev-cf-workers-deploy',
    handoff: canonicalHandoff(
      'dev-cf-workers-deploy',
      {
        deploy_action: 'go_live',
        project_root: ARTIFACT_ROOT_RELATIVE,
        project_config_path: `${FIXTURE_ROOT_RELATIVE}/deploy.yaml`,
        registry_path: `${FIXTURE_ROOT_RELATIVE}/deploy-accounts.yaml`,
        confirm_cutover: true
      },
      { verified_inputs: ['project_root', 'project_config_path', 'registry_path'] }
    ),
    invalidInputs: (inputs) => ({ ...inputs, confirm_cutover: 'yes' }),
    hookRejectsMutation: true
  },
  '.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json': {
    skill: 'dev-lens-connector',
    handoff: canonicalHandoff(
      'dev-lens-connector',
      { project_name: 'Example Project', mockup_host: 'mockups.example.test' },
      { subroutines: ['connectors/provision'] }
    ),
    invalidInputs: (inputs) => ({ ...inputs, project_name: '' }),
    hookRejectsMutation: true
  }
};

function cleanupFixture(): void {
  if (rootStateBackup) {
    restoreFile(rootStateBackup);
    rootStateBackup = null;
    resetWorkspaceCache();
  }
  fs.rmSync(FIXTURE_ROOT, { recursive: true, force: true });
  fs.rmSync(ARTIFACT_ROOT, { recursive: true, force: true });
}

function createFixture(): void {
  cleanupFixture();
  fs.mkdirSync(FIXTURE_ROOT, { recursive: true });
  rootStateBackup = backupFile(ROOT_STATE_PATH, ROOT_STATE_BACKUP);
  writeActiveWorkspaceState(ROOT_STATE_PATH, 'website');
  fs.mkdirSync(path.join(FIXTURE_ROOT, 'dist'), { recursive: true });
  fs.mkdirSync(path.join(ARTIFACT_ROOT, 'dist'), { recursive: true });
  fs.writeFileSync(path.join(FIXTURE_ROOT, 'network-config.json'), '{}\n', 'utf8');
  fs.writeFileSync(path.join(FIXTURE_ROOT, 'deploy.yaml'), 'workspace: website\n', 'utf8');
  fs.writeFileSync(path.join(FIXTURE_ROOT, 'deploy-accounts.yaml'), 'accounts: []\n', 'utf8');
}

function discoverSchemaPaths(): string[] {
  const root = resolveInRepo('.claude/skills');
  const pending: string[] = [root];
  const found: string[] = [];

  while (pending.length > 0) {
    const directory = pending.pop() as string;
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        pending.push(entryPath);
      } else if (entry.isFile() && /handoff.*\.schema\.json$/.test(entry.name)) {
        found.push(path.relative(resolveInRepo('.'), entryPath).split(path.sep).join('/'));
      }
    }
  }

  return found.sort();
}

function loadSchema(schemaPath: string): JsonObject {
  return JSON.parse(fs.readFileSync(resolveInRepo(schemaPath), 'utf8')) as JsonObject;
}

function schemaProperties(schema: JsonObject, schemaPath: string): JsonObject {
  assert(
    typeof schema.properties === 'object' && schema.properties !== null && !Array.isArray(schema.properties),
    `${schemaPath} root properties must be an object`
  );
  return schema.properties as JsonObject;
}

function assertInputOnlyRoot(schema: JsonObject, schemaPath: string): void {
  assertDeepEqual(schema.required, ['inputs'], `${schemaPath} root required must contain only inputs`);
  assertDeepEqual(Object.keys(schemaProperties(schema, schemaPath)), ['inputs'], `${schemaPath} root properties must contain only inputs`);
  assert(!Object.hasOwn(schema, 'additionalProperties') || schema.additionalProperties === true, `${schemaPath} root additionalProperties must be omitted or true`);
  assert(!Object.hasOwn(schema, 'unevaluatedProperties') || schema.unevaluatedProperties === true, `${schemaPath} root unevaluatedProperties must be omitted or true`);
}

function assertNoRootApplicators(schema: JsonObject, schemaPath: string): void {
  const applicators = ['allOf', 'anyOf', 'oneOf', 'if', 'then', 'else', 'not', 'dependentSchemas'];
  const present = applicators.filter((key) => Object.hasOwn(schema, key));
  assertEqual(present.length, 0, `${schemaPath} non-Lens root applicators: ${present.join(', ')}`);
}

function assertLensApplicators(schema: JsonObject, schemaPath: string): void {
  assert(Array.isArray(schema.allOf), `${schemaPath} root allOf must be an array`);
  assertEqual(schema.allOf.length, 7, `${schemaPath} must retain seven conditional branches`);

  for (const [index, rawBranch] of schema.allOf.entries()) {
    const branch = rawBranch as JsonObject;
    assertDeepEqual(Object.keys(branch), ['if', 'then'], `${schemaPath} allOf[${index}] may contain only if/then`);
    const condition = branch.if as JsonObject;
    assertDeepEqual(Object.keys(condition), ['required', 'properties'], `${schemaPath} allOf[${index}].if may contain only required/properties`);
    const conditionProperties = condition.properties as JsonObject;
    assertDeepEqual(condition.required, ['subroutines'], `${schemaPath} allOf[${index}].if must require subroutines`);
    assertDeepEqual(Object.keys(conditionProperties), ['subroutines'], `${schemaPath} allOf[${index}].if must select through subroutines`);
    const consequence = branch.then as JsonObject;
    assertDeepEqual(Object.keys(consequence), ['properties'], `${schemaPath} allOf[${index}].then may constrain only properties`);
    assertDeepEqual(Object.keys(consequence.properties as JsonObject), ['inputs'], `${schemaPath} allOf[${index}].then may constrain only inputs`);
    assert(!Object.hasOwn(branch, 'else'), `${schemaPath} allOf[${index}] must not declare else`);
  }
}

function mutatedHandoff(fixture: FixtureDefinition): HandoffObject {
  return {
    ...fixture.handoff,
    inputs: fixture.invalidInputs(fixture.handoff.inputs || {})
  };
}

console.log('Handoff Schema Conformance Tests');
console.log('================================');

createFixture();
process.on('exit', cleanupFixture);

const discoveredPaths = discoverSchemaPaths();
const fixturePaths = Object.keys(FIXTURES).sort();
const ajv = new Ajv2020({ allErrors: true, strict: false, unicodeRegExp: false });
const validators = new Map<string, ValidateFunction>();

test('schema discovery and fixture map are bidirectionally complete', () => {
  assertDeepEqual(
    fixturePaths,
    discoveredPaths,
    `Discovered handoff schemas changed; add a fixture or rename the non-handoff artifact. Discovered: ${discoveredPaths.join(', ')}`
  );
});

test('input-only roots may declare explicit openness', () => {
  assertInputOnlyRoot({
    required: ['inputs'],
    properties: { inputs: {} },
    additionalProperties: true,
    unevaluatedProperties: true
  }, 'explicit-open-root');
});

for (const schemaPath of discoveredPaths) {
  const schema = loadSchema(schemaPath);
  const fixture = FIXTURES[schemaPath];
  const validate = ajv.compile(schema);
  validators.set(schemaPath, validate);

  test(`${schemaPath} has an input-only root`, () => {
    assertInputOnlyRoot(schema, schemaPath);
    if (fixture.skill === 'dev-lens-connector') {
      assertLensApplicators(schema, schemaPath);
    } else {
      assertNoRootApplicators(schema, schemaPath);
    }
  });

  test(`${fixture.skill} canonical direct handoff passes live hook then local schema`, () => {
    const hookResult = validateHandoffSchema(fixture.handoff, fixture.skill);
    assert(hookResult.valid, `${fixture.skill} live hook rejected canonical handoff: ${hookResult.errors.join('; ')}`);
    assert(validate(fixture.handoff), `${fixture.skill} local schema rejected canonical handoff: ${ajv.errorsText(validate.errors)}`);
  });

  test(`${fixture.skill} local schema rejects malformed owned inputs`, () => {
    const invalid = mutatedHandoff(fixture);
    if (fixture.hookRejectsMutation) {
      const hookResult = validateHandoffSchema(invalid, fixture.skill);
      assert(!hookResult.valid, `${fixture.skill} live hook accepted malformed inputs`);
    }
    assert(!validate(invalid), `${fixture.skill} local schema accepted malformed inputs`);
  });
}

test('observed legacy strict root rejects a canonical envelope', () => {
  const validateLegacy = ajv.compile(LEGACY_STRICT_ROOT_SCHEMA);
  assert(!validateLegacy(FIXTURES[fixturePaths[0]].handoff), 'Legacy strict-root schema should reject canonical envelope fields');
});

test('Cloudflare prep config-relative build settings pass the live hook and local schema', () => {
  const handoff = canonicalCloudflarePrepHandoff();
  const hookResult = validateHandoffSchema(handoff, 'dev-cf-workers-deploy');
  const validate = validators.get(CLOUDFLARE_DEPLOY_SCHEMA_PATH) as ValidateFunction;

  assert(hookResult.valid, `Cloudflare prep live hook rejected ./dist or / config: ${hookResult.errors.join('; ')}`);
  assert(validate(handoff), `Cloudflare prep local schema rejected canonical config: ${ajv.errorsText(validate.errors)}`);
});

assertEqual(validators.size, discoveredPaths.length, 'One shared Ajv instance should compile every discovered schema');
cleanupFixture();
finish();
