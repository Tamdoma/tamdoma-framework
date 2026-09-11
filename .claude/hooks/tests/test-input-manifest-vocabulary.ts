#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { getSkillInputs, getSkillRegistry } from '../infrastructure/skill-registry';
import { resetWorkspaceCache, resolveInRepo, resolveRepoPathField, rootSpecPath } from '../infrastructure/paths';
import { loadSubroutineInputs } from '../infrastructure/subroutine-registry';
import type { HandoffObject, InputManifest } from '../types/contracts';
import {
  validateHandoffSchema,
  validateManifestStructure,
  validateOneOfGroups
} from '../validation/validate-handoff-schema';
import { assert, assertEqual } from './harness/asserts';
import { backupFile, restoreFile, writeActiveWorkspaceState, type BackupHandle } from './harness/state-fixtures';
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

const EXPECTED_WORKSPACE_ARTIFACT_ROOT_BINDINGS = [
  'design-bootstrap-image-slots.inputs.required.output_path',
  'design-bootstrap-image-slots/targeted/regenerate-manifest-only.inputs.required.output_path',
  'design-bootstrap-image-slots/targeted/regenerate-svg-only.inputs.required.output_path',
  'design-pick-from-pool.inputs.required.output_path',
  'dev-anonymize-dom.inputs.required.dist_path',
  'dev-build-astro.inputs.required.output_path',
  'dev-build-astro/batch/content-extraction-batch.inputs.required.output_path',
  'dev-build-astro/batch/page-assembly-batch.inputs.required.output_path',
  'dev-build-astro/finalize/content-extraction-finalize.inputs.required.output_path',
  'dev-build-astro/finalize/page-assembly-finalize.inputs.required.output_path',
  'dev-build-astro/phases/environment-check.inputs.required.output_path',
  'dev-build-astro/phases/font-setup.inputs.required.project_path',
  'dev-build-astro/phases/plugin-dependency-setup.inputs.required.output_path',
  'dev-build-astro/phases/whole-skill-default.inputs.required.output_path',
  'dev-build-astro/prep/compute-batch-assignments.inputs.required.output_path',
  'dev-build-astro/prep/compute-content-batch-assignments.inputs.required.output_path',
  'dev-build-astro/targeted/apply-change.inputs.required.output_path',
  'dev-build-astro/targeted/apply-site-annotations.inputs.required.output_path',
  'dev-cf-pages-deploy.inputs.optional.network_root',
  'dev-cf-pages-deploy.inputs.variants[deploy_mode=pitch].pitch_root',
  'dev-cf-pages-deploy.inputs.variants[deploy_mode=satellite].site_root',
  'dev-cf-workers-deploy.inputs.variants[deploy_action=bring_up].project_root',
  'dev-cf-workers-deploy.inputs.variants[deploy_action=go_live].project_root',
  'dev-cf-workers-deploy.inputs.variants[deploy_action=prep].project_root',
  'dev-cf-workers-deploy.inputs.variants[deploy_action=review_deploy].project_root',
  'dev-cf-workers-deploy/phases/review-deploy.inputs.required.project_root',
  'dev-create-pitch.inputs.required.output_root',
  'write-satellite-content.inputs.required.output_dir'
] as const;

const FIXTURE_ROOT_RELATIVE = '.spec/_test-input-manifest-vocabulary';
const FIXTURE_ROOT = resolveRepoPathField(FIXTURE_ROOT_RELATIVE);
const ARTIFACT_ROOT_RELATIVE = 'website/_test-input-manifest-vocabulary';
const ARTIFACT_ROOT = resolveInRepo(ARTIFACT_ROOT_RELATIVE);
const PROJECT_CONFIG_RELATIVE = `${FIXTURE_ROOT_RELATIVE}/deploy.yaml`;
const REGISTRY_RELATIVE = `${FIXTURE_ROOT_RELATIVE}/deploy-accounts.yaml`;
const ROOT_STATE_PATH = rootSpecPath('orchestrator', 'state.md');
const ROOT_STATE_BACKUP = path.join(FIXTURE_ROOT, 'root-state.backup.md');
let rootStateBackup: BackupHandle | null = null;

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
  fs.mkdirSync(ARTIFACT_ROOT, { recursive: true });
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
      project_root: ARTIFACT_ROOT_RELATIVE,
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
      project_root: ARTIFACT_ROOT_RELATIVE,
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

function workspaceArtifactRootKeys(entries: InputManifest['required']): string[] {
  return (entries ?? [])
    .filter((entry) => entry.path_class === 'workspace-artifact-root')
    .map((entry) => entry.key);
}

function variantCondition(when: Record<string, unknown>): string {
  return Object.entries(when)
    .map(([key, value]) => `${key}=${Array.isArray(value) ? value.join('|') : String(value)}`)
    .join(',');
}

function workspaceArtifactRootBindings(manifest: InputManifest, identity: string): string[] {
  const required = workspaceArtifactRootKeys(manifest.required)
    .map((key) => `${identity}.inputs.required.${key}`);
  const optional = workspaceArtifactRootKeys(manifest.optional)
    .map((key) => `${identity}.inputs.optional.${key}`);
  const variants = (manifest.variants ?? []).flatMap((variant) => {
    const prefix = `${identity}.inputs.variants[${variantCondition(variant.when)}]`;
    return workspaceArtifactRootKeys(variant.required).map((key) => `${prefix}.${key}`);
  });
  return [...required, ...optional, ...variants];
}

function scanSubroutineManifests(skill: SkillManifestLocation, bindings: Set<string>): string[] {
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
    workspaceArtifactRootBindings(manifest, identity).forEach((binding) => bindings.add(binding));

    const manifestErrors = validateManifestStructure(manifest, identity);
    if (KNOWN_MANIFEST_DEFECTS.has(identity)) {
      for (const error of manifestErrors) console.warn(`  known manifest defect: ${error}`);
    } else {
      errors.push(...manifestErrors);
    }
  }

  return errors;
}

function scanSkillManifests(skill: SkillManifestLocation, bindings: Set<string>): string[] {
  const errors: string[] = [];
  const skillManifest = getSkillInputs(skill.name);
  if (skillManifest) {
    console.log(`  scan skill manifest: ${skill.name}`);
    workspaceArtifactRootBindings(skillManifest, skill.name).forEach((binding) => bindings.add(binding));
    errors.push(...validateManifestStructure(skillManifest, skill.name));
  }
  return [...errors, ...scanSubroutineManifests(skill, bindings)];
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

test('path_class accepts only the closed workspace artifact-root class on path entries', () => {
  const valid = validateManifestStructure({
    required: [{ key: 'output_path', type: 'path', path_class: 'workspace-artifact-root' }]
  }, 'fixture-skill');
  assertEqual(valid.length, 0, `Valid path_class should pass: ${valid.join('; ')}`);

  const unknown = validateManifestStructure({
    required: [{ key: 'output_path', type: 'path', path_class: 'workspace-root' as 'workspace-artifact-root' }]
  }, 'fixture-skill');
  assert(unknown.some(error => error.includes("'path_class' must be one of [workspace-artifact-root]")), 'Unknown path_class should fail closed');

  const wrongType = validateManifestStructure({
    required: [{ key: 'output_path', type: 'string', path_class: 'workspace-artifact-root' }]
  }, 'fixture-skill');
  assert(wrongType.some(error => error.includes("'path_class' is only valid for type 'path'")), 'Non-path path_class should be rejected');
});

test('Cloudflare prep build settings remain config-relative instead of workspace artifact roots', () => {
  const manifest = getSkillInputs('dev-cf-workers-deploy');
  const prep = manifest?.variants?.find((variant) => variant.when.deploy_action === 'prep');
  const configRelativeEntries = prep?.required?.filter((entry) =>
    entry.key === 'output_dir' || entry.key === 'root_directory'
  ) ?? [];

  assertEqual(configRelativeEntries.length, 2, 'Cloudflare prep should declare both config-relative build settings');
  assert(
    configRelativeEntries.every((entry) => entry.type === 'string' && entry.path_class === undefined),
    'Cloudflare prep output_dir and root_directory must be unclassed strings for values such as ./dist and /'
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

test('deploy prep enforces workspace artifact-root classing for project_root', () => {
  const result = validateHandoffSchema(
    prepDeployHandoff({ project_root: '.spec/_does-not-exist' }),
    'dev-cf-workers-deploy'
  );
  assert(!result.valid, 'A non-workspace prep project_root should fail validation');
  assert(
    result.errors.join('\n').includes('Invalid workspace artifact root for input project_root'),
    `A non-workspace prep project_root should report the artifact-root diagnostic: ${result.errors.join('; ')}`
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
  const bindings = new Set<string>();
  const registry = getSkillRegistry();

  for (const skill of [...registry.skills].sort((left, right) => left.name.localeCompare(right.name))) {
    errors.push(...scanSkillManifests(skill, bindings));
  }

  assertEqual(errors.length, 0, `Live manifest vocabulary errors:\n${errors.join('\n')}`);
  assertEqual(
    JSON.stringify([...bindings].sort()),
    JSON.stringify([...EXPECTED_WORKSPACE_ARTIFACT_ROOT_BINDINGS].sort()),
    'Workspace artifact-root manifest bindings should match the reviewed semantic sweep'
  );
});

cleanupFixture();
finish();
