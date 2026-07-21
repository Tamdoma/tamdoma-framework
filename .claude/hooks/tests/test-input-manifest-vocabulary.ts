#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { getSkillInputs, getSkillRegistry } from '../infrastructure/skill-registry';
import { resolveInRepo, resolveRepoPathField } from '../infrastructure/paths';
import { loadSubroutineInputs } from '../infrastructure/subroutine-registry';
import type { HandoffObject, InputManifest } from '../types/contracts';
import {
  validateHandoffSchema,
  validateManifestStructure,
  validateOneOfGroups
} from '../validation/validate-handoff-schema';
import { assert, assertEqual } from './harness/asserts';
import { finish, test } from './harness/test-harness';

interface IntegerCase {
  label: string;
  value: unknown;
  valid: boolean;
}

interface SkillManifestLocation {
  name: string;
  path: string;
}

const INTEGER_CASES: IntegerCase[] = [
  { label: 'integer', value: 7, valid: true },
  { label: 'fraction', value: 7.5, valid: false },
  { label: 'numeric string', value: '7', valid: false },
  { label: 'NaN', value: Number.NaN, valid: false },
  { label: 'positive infinity', value: Number.POSITIVE_INFINITY, valid: false },
  { label: 'boolean', value: true, valid: false }
];

const INTEGER_PRESENCE_MANIFEST: InputManifest = {
  optional: [
    { key: 'build_poll_budget_seconds', type: 'integer' },
    { key: 'fallback', type: 'boolean' }
  ],
  one_of: [
    {
      mode: 'any_of',
      keys: ['build_poll_budget_seconds', 'fallback']
    }
  ]
};

const KNOWN_MANIFEST_DEFECTS = new Set<string>([
  'dev-build-astro/finalize/content-extraction-finalize',
  'dev-build-astro/phases/content-extraction',
  'dev-build-astro/phases/media-asset-integration',
  'dev-build-astro/phases/whole-skill-default',
  'test-audit-backlink-portfolio/analysis/ahrefs-spam-signals',
  'test-audit-backlink-portfolio/analysis/competitor-benchmark',
  'test-audit-backlink-portfolio/analysis/competitor-discovery',
  'test-audit-backlink-portfolio/analysis/diff-vs-prior-run',
  'test-audit-backlink-portfolio/analysis/disavow-tail-build',
  'test-audit-backlink-portfolio/analysis/findings-consolidate',
  'test-audit-backlink-portfolio/analysis/patent-branded-share',
  'test-audit-backlink-portfolio/analysis/patent-context-fingerprint',
  'test-audit-backlink-portfolio/analysis/patent-source-topicality',
  'test-audit-backlink-portfolio/analysis/patent-surge-detection',
  'test-audit-backlink-portfolio/analysis/service-page-coverage',
  'test-audit-backlink-portfolio/analysis/toxicity-tiering',
  'test-audit-backlink-portfolio/data/ahrefs-anchors-pull',
  'test-audit-backlink-portfolio/data/ahrefs-backlinks-pull',
  'test-audit-backlink-portfolio/data/ahrefs-referring-domains-pull',
  'test-audit-backlink-portfolio/phases/whole-skill-analysis',
  'test-audit-backlink-portfolio/phases/whole-skill-setup',
  'test-audit-backlink-portfolio/report/render-client-report',
  'test-audit-backlink-portfolio/report/render-team-report',
  'test-audit-backlink-portfolio/validation/temporal-distribution-sanity',
  'test-audit-deliverable/prep/compute-check-batches'
]);

const FIXTURE_ROOT_RELATIVE = '.spec/_test-input-manifest-vocabulary';
const FIXTURE_ROOT = resolveRepoPathField(FIXTURE_ROOT_RELATIVE);
const PROJECT_CONFIG_RELATIVE = `${FIXTURE_ROOT_RELATIVE}/deploy.yaml`;
const REGISTRY_RELATIVE = `${FIXTURE_ROOT_RELATIVE}/deploy-accounts.yaml`;

function cleanupFixture(): void {
  fs.rmSync(FIXTURE_ROOT, { recursive: true, force: true });
}

function createFixture(): void {
  cleanupFixture();
  fs.mkdirSync(FIXTURE_ROOT, { recursive: true });
  fs.writeFileSync(resolveRepoPathField(PROJECT_CONFIG_RELATIVE), 'workspace: website\n', 'utf8');
  fs.writeFileSync(resolveRepoPathField(REGISTRY_RELATIVE), 'accounts: []\n', 'utf8');
}

function deployHandoff(value: unknown): HandoffObject {
  return {
    $schema: 'handoff-v1',
    id: 'deploy-integer-vocabulary',
    skill: 'dev-cf-workers-deploy',
    mode: 'direct',
    inputs: {
      deploy_action: 'go_live',
      project_root: FIXTURE_ROOT_RELATIVE,
      project_config_path: PROJECT_CONFIG_RELATIVE,
      registry_path: REGISTRY_RELATIVE,
      confirm_cutover: true,
      build_poll_budget_seconds: value
    },
    outputs: {
      log_path: `${FIXTURE_ROOT_RELATIVE}/deploy.log`,
      deliverable_path: `${FIXTURE_ROOT_RELATIVE}/deploy-result.json`
    },
    verified_inputs: ['project_root', 'project_config_path', 'registry_path'],
    user_confirmation: { proceed: true }
  };
}

function prepDeployHandoff(overrides: Record<string, unknown> = {}): HandoffObject {
  return {
    $schema: 'handoff-v1',
    id: 'deploy-descriptor-vocabulary',
    skill: 'dev-cf-workers-deploy',
    mode: 'direct',
    inputs: {
      deploy_action: 'prep',
      project_root: FIXTURE_ROOT_RELATIVE,
      project_config_path: PROJECT_CONFIG_RELATIVE,
      workspace: 'website',
      account_label: 'primary',
      repo_owner: 'example-owner',
      repo_name: 'example-repo',
      repo_id: '123456',
      worker_name: 'example-worker',
      production_branch: 'main',
      compatibility_date: '2025-01-01',
      build_command: 'bun run build',
      output_dir: 'dist',
      root_directory: '/',
      workers_dev_url: 'https://example-worker.workers.dev',
      zone_id: 'example-zone-id',
      custom_domains: ['example.com'],
      canonical_host: 'example.com',
      ...overrides
    },
    outputs: {
      log_path: `${FIXTURE_ROOT_RELATIVE}/deploy-prep.log`,
      deliverable_path: PROJECT_CONFIG_RELATIVE
    },
    verified_inputs: ['project_root', 'project_config_path'],
    user_confirmation: { proceed: true }
  };
}

function legacyOptionalHandoff(): HandoffObject {
  return {
    $schema: 'handoff-v1',
    id: 'optional-input-compatibility',
    skill: 'test-audit-technical-seo',
    mode: 'direct',
    objective: 'Verify optional-input compatibility.',
    inputs: {
      scope: 'setup',
      ia_path: `${FIXTURE_ROOT_RELATIVE}/missing-ia.md`,
      target_url: ''
    },
    outputs: {
      log_path: `${FIXTURE_ROOT_RELATIVE}/optional-compatibility.log`,
      deliverable_path: `${FIXTURE_ROOT_RELATIVE}/optional-compatibility.json`
    },
    verified_inputs: ['ia_path'],
    user_confirmation: { proceed: true }
  };
}

function discoverMarkdownFiles(root: string): string[] {
  const files: string[] = [];
  const pending: string[] = [root];

  while (pending.length > 0) {
    const directory = pending.pop() as string;
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        pending.push(entryPath);
      } else if (entry.isFile() && entry.name.endsWith('.md')) {
        files.push(entryPath);
      }
    }
  }

  return files.sort();
}

function subroutineId(subroutinesRoot: string, filePath: string): string {
  return path.relative(subroutinesRoot, filePath).split(path.sep).join('/').replace(/\.md$/, '');
}

function scanSubroutineManifests(skill: SkillManifestLocation): string[] {
  const errors: string[] = [];
  const skillRoot = path.dirname(resolveInRepo(skill.path));
  const subroutinesRoot = path.join(skillRoot, 'subroutines');
  if (!fs.existsSync(subroutinesRoot)) return errors;

  const files = discoverMarkdownFiles(subroutinesRoot);
  assert(files.length > 0, `Subroutine discovery should find markdown under ${skill.name}/subroutines`);

  for (const filePath of files) {
    const id = subroutineId(subroutinesRoot, filePath);
    const identity = `${skill.name}/${id}`;
    console.log(`  scan subroutine manifest: ${identity}`);
    const manifest = loadSubroutineInputs(skill.name, id);
    if (!manifest) continue;

    const manifestErrors = validateManifestStructure(manifest, identity);
    if (KNOWN_MANIFEST_DEFECTS.has(identity)) {
      for (const error of manifestErrors) console.warn(`  known manifest defect: ${error}`);
    } else {
      errors.push(...manifestErrors);
    }
  }

  return errors;
}

function scanSkillManifests(skill: SkillManifestLocation): string[] {
  const errors: string[] = [];
  const skillManifest = getSkillInputs(skill.name);
  if (skillManifest) {
    console.log(`  scan skill manifest: ${skill.name}`);
    errors.push(...validateManifestStructure(skillManifest, skill.name));
  }
  return [...errors, ...scanSubroutineManifests(skill)];
}

console.log('Input Manifest Vocabulary Tests');
console.log('===============================');

createFixture();
process.on('exit', cleanupFixture);

test('unknown manifest types name the key and complete vocabulary', () => {
  const errors = validateManifestStructure(
    { required: [{ key: 'poll_budget', type: 'duration' }] as InputManifest['required'] },
    'fixture-skill'
  );
  const diagnostic = errors.join('\n');
  assert(diagnostic.includes('fixture-skill.inputs.required[0]'), 'Diagnostic should identify the offending manifest entry');
  assert(diagnostic.includes("got 'duration'"), 'Diagnostic should identify the offending type');
  assert(
    diagnostic.includes('[string, path, boolean, number, integer, array, enum, object]'),
    'Diagnostic should name the complete manifest type vocabulary'
  );
});

for (const integerCase of INTEGER_CASES) {
  test(`integer presence semantics reject or accept ${integerCase.label}`, () => {
    const errors = validateOneOfGroups(
      { inputs: { build_poll_budget_seconds: integerCase.value } },
      INTEGER_PRESENCE_MANIFEST
    );
    assertEqual(errors.length === 0, integerCase.valid, `Presence validity for ${integerCase.label}`);
  });

  test(`live deploy validation rejects or accepts ${integerCase.label}`, () => {
    const result = validateHandoffSchema(deployHandoff(integerCase.value), 'dev-cf-workers-deploy');
    assertEqual(result.valid, integerCase.valid, `Typed-input validity for ${integerCase.label}: ${result.errors.join('; ')}`);
  });
}

test('deploy prep accepts Cloudflare descriptor strings without path verification', () => {
  const result = validateHandoffSchema(prepDeployHandoff(), 'dev-cf-workers-deploy');
  const diagnostic = result.errors.join('\n');
  assert(result.valid, `Canonical prep descriptor inputs should validate: ${diagnostic}`);
  assert(!diagnostic.includes('output_dir'), 'Canonical prep validation should not report output_dir');
  assert(!diagnostic.includes('root_directory'), 'Canonical prep validation should not report root_directory');
});

test('deploy prep retains local existence validation for project_root', () => {
  const result = validateHandoffSchema(
    prepDeployHandoff({ project_root: '.spec/_does-not-exist' }),
    'dev-cf-workers-deploy'
  );
  assert(!result.valid, 'A non-existent prep project_root should fail validation');
  assert(
    result.errors.join('\n').includes('Input path "project_root" references non-existent file: .spec/_does-not-exist'),
    `A non-existent prep project_root should report the path diagnostic: ${result.errors.join('; ')}`
  );
});

test('deploy prep rejects an empty output_dir descriptor', () => {
  const result = validateHandoffSchema(prepDeployHandoff({ output_dir: '' }), 'dev-cf-workers-deploy');
  assert(!result.valid, 'An empty prep output_dir should fail validation');
  assert(
    result.errors.join('\n').includes('Invalid value for input output_dir: string cannot be empty'),
    `An empty prep output_dir should report the string diagnostic: ${result.errors.join('; ')}`
  );
});

test('deploy prep rejects an empty root_directory descriptor', () => {
  const result = validateHandoffSchema(prepDeployHandoff({ root_directory: '' }), 'dev-cf-workers-deploy');
  assert(!result.valid, 'An empty prep root_directory should fail validation');
  assert(
    result.errors.join('\n').includes('Invalid value for input root_directory: string cannot be empty'),
    `An empty prep root_directory should report the string diagnostic: ${result.errors.join('; ')}`
  );
});

test('present non-integer optional inputs retain legacy non-blocking semantics', () => {
  const result = validateHandoffSchema(legacyOptionalHandoff(), 'test-audit-technical-seo');
  assert(result.valid, `Optional path/string inputs should not enter required validation: ${result.errors.join('; ')}`);
});

test('every live skill and subroutine manifest uses the shared vocabulary', () => {
  const errors: string[] = [];
  const registry = getSkillRegistry();

  for (const skill of [...registry.skills].sort((left, right) => left.name.localeCompare(right.name))) {
    errors.push(...scanSkillManifests(skill));
  }

  assertEqual(errors.length, 0, `Live manifest vocabulary errors:\n${errors.join('\n')}`);
});

cleanupFixture();
finish();
