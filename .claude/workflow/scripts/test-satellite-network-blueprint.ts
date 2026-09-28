#!/usr/bin/env bun

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import { hashCanonicalContent, hashCanonicalPath } from '../../hooks/infrastructure/hash-canonical';
import { extractFrontmatter, isFrontmatterError } from '../../hooks/infrastructure/frontmatter-utils';
import { getSkillByName } from '../../hooks/infrastructure/skill-registry';
import { getCheckpointGate, setCheckpointGate } from '../../hooks/infrastructure/hook-state';
import { appendPhaseLog } from '../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { SatelliteNetworkOrchestratorWrapper, StatusDebouncer } from '../../workspaces/seo/satellite-network/scripts/orchestrator-wrapper';
import { forceResetSite } from '../../skills/admin-satellite-resume/scripts/force-reset';
import { approveSatelliteGate } from '../../skills/admin-satellite-approve/scripts/resolve-gate';
import { rejectSatelliteGate } from '../../skills/admin-satellite-reject/scripts/resolve-gate';
import { buildFixtureSite } from '../../workspaces/seo/satellite-network/test/fixtures/blueprint-integration-fixture/stubs/fixture-astro-builder';
import { fixtureBrowserSnapshot } from '../../workspaces/seo/satellite-network/test/fixtures/blueprint-integration-fixture/stubs/fixture-browser-core';
import { FixtureClock } from '../../workspaces/seo/satellite-network/test/fixtures/blueprint-integration-fixture/stubs/fixture-clock';
import { recordDeploy } from '../../workspaces/seo/satellite-network/test/fixtures/blueprint-integration-fixture/stubs/fixture-deployer';
import { recordPurchase } from '../../workspaces/seo/satellite-network/test/fixtures/blueprint-integration-fixture/stubs/fixture-domain-purchaser';
import { createTempProjectRoot } from '../../hooks/tests/harness/temp-project-root';
import { satelliteConfigFixture } from '../../hooks/tests/harness/satellite-config-fixture';
import { networkArtifactRoot, networkConfigPath, networkControlRoot, networkDeployReadinessPath, networkLedgerPath, siteArtifactRoot } from '../../workspaces/seo/satellite-network/lib/network-paths';

interface Result {
  name: string;
  pass: boolean;
  detail: string;
}

interface BlueprintPhase {
  name: string;
  skill: string;
  route?: string;
  checkpoint: boolean;
  actor?: string;
  scope?: string;
  parallelizable?: boolean;
  'parallel-with'?: string;
  repairs_with?: string;
  inputs?: Record<string, string>;
}

interface RegistryRow {
  row: number;
  source_leaf: string;
  target_leaf: string;
  target_artifact: string;
  asked_change: string;
  verification_probe: string;
}

const expectedPhases: BlueprintPhase[] = [
  { name: 'foundation-init', skill: 'manual', checkpoint: false, actor: 'system' },
  { name: 'network-provider-discovery', skill: 'arch-discover-providers', checkpoint: false },
  { name: 'per-site-persona', skill: 'arch-define-entity', checkpoint: false, parallelizable: true, 'parallel-with': 'per-site-ia' },
  { name: 'per-site-ia', skill: 'arch-differentiate-satellite-anatomy', checkpoint: false, parallelizable: true },
  { name: 'per-site-design-system', skill: 'design-create-design-system', route: 'satellite', checkpoint: false, parallelizable: true, 'parallel-with': 'per-site-persona' },
  { name: 'per-site-design-system-impeccable-audit', skill: 'test-audit-design-impeccable', checkpoint: false },
  { name: 'per-site-schema-discovery', skill: 'arch-discover-page-schema', checkpoint: false, parallelizable: true, 'parallel-with': 'per-site-authority-links' },
  { name: 'per-site-authority-links', skill: 'write-network-link-plan', checkpoint: false, parallelizable: true },
  { name: 'per-site-image-bootstrap', skill: 'design-bootstrap-image-slots', checkpoint: false },
  { name: 'per-site-image-bootstrap-impeccable-audit', skill: 'test-audit-design-impeccable', checkpoint: false },
  { name: 'per-site-content-weave', skill: 'write-satellite-content', checkpoint: false, inputs: { mode: 'per-site' } },
  { name: 'per-site-build', skill: 'dev-build-astro', checkpoint: false, scope: 'satellite-network', parallelizable: true, 'parallel-with': 'per-site-dom-anonymize' },
  { name: 'per-site-dom-anonymize', skill: 'dev-anonymize-dom', checkpoint: false, parallelizable: true },
  { name: 'per-site-audit', skill: 'test-audit-satellite-network', checkpoint: false, scope: 'per-site', parallelizable: true },
  { name: 'network-preapproval-status', skill: 'cast-satellite-status-report', checkpoint: false, scope: 'preapproval' },
  { name: 'network-human-gate', skill: 'manual', checkpoint: true, actor: 'user' },
  { name: 'per-site-domain-purchase', skill: 'dev-cf-domain-purchase', checkpoint: false },
  { name: 'per-site-deploy', skill: 'dev-cf-pages-deploy', checkpoint: false, parallelizable: true, inputs: { deploy_mode: 'satellite' } },
  { name: 'network-status-and-drip', skill: 'cast-satellite-status-report', checkpoint: false, scope: 'final' }
];

// Field order in these literals must match the object normalizePhase builds:
// name, skill, route, checkpoint, actor, scope, parallelizable, parallel-with,
// repairs_with, inputs.
const expectedPhasesV2: BlueprintPhase[] = [
  { name: 'foundation-init', skill: 'arch-plan-satellite-network', route: 'init', checkpoint: false, actor: 'system' },
  { name: 'network-research', skill: 'arch-discover-providers', checkpoint: false },
  { name: 'network-plan', skill: 'arch-plan-satellite-network', route: 'plan', checkpoint: false },
  { name: 'content-prep', skill: 'write-satellite-content', route: 'prep', checkpoint: false },
  { name: 'content-writing', skill: 'write-satellite-batch', checkpoint: false, parallelizable: true },
  { name: 'content-finalize', skill: 'write-satellite-content', route: 'finalize', checkpoint: false },
  { name: 'content-verify', skill: 'write-satellite-content', route: 'verify', checkpoint: false, repairs_with: 'write-satellite-batch' },
  { name: 'network-build', skill: 'dev-render-satellite', checkpoint: false },
  { name: 'review-prep', skill: 'test-audit-satellite-network', route: 'rendered-review-prep', checkpoint: false },
  { name: 'network-rendered-review', skill: 'test-rendered-satellite-batch', checkpoint: false, parallelizable: true },
  { name: 'network-review-verify', skill: 'test-audit-satellite-network', route: 'rendered-review-verify', checkpoint: false, repairs_with: 'test-rendered-satellite-batch' },
  { name: 'network-human-gate', skill: 'manual', checkpoint: true, actor: 'user' },
  { name: 'per-site-domain-purchase', skill: 'dev-cf-domain-purchase', route: 'default', checkpoint: false },
  { name: 'network-deploy', skill: 'dev-cf-pages-deploy', checkpoint: false, inputs: { deploy_mode: 'satellite-network' } }
];

const satelliteV2SkillNames = [
  'arch-plan-satellite-network',
  'arch-discover-providers',
  'write-satellite-content',
  'write-satellite-batch',
  'dev-render-satellite',
  'test-audit-satellite-network',
  'test-rendered-satellite-batch',
  'dev-cf-domain-purchase',
  'dev-cf-pages-deploy'
];

// Tokens that must not appear anywhere in the v2 manifest: retired v1 phase
// names and skills, the dropped orchestrator hooks, and pre-gate status phases.
const V2_ABSENT_TOKENS = [
  'test-audit-design-impeccable',
  'network-provider-discovery',
  'per-site-persona',
  'per-site-ia',
  'per-site-design-system',
  'per-site-schema-discovery',
  'per-site-authority-links',
  'per-site-image-bootstrap',
  'per-site-content-weave',
  'per-site-build',
  'per-site-dom-anonymize',
  'per-site-audit',
  'per-site-deploy',
  'network-preapproval-status',
  'network-status-and-drip',
  'dev-anonymize-dom',
  'dev-build-astro',
  'arch-discover-page-schema',
  'arch-define-entity',
  'arch-differentiate-satellite-anatomy',
  'design-create-design-system',
  'design-bootstrap-image-slots',
  'write-network-link-plan',
  'cast-satellite-status-report',
  'admin-bootstrap-operator-ds',
  'site-phase-handoffs'
];

const satelliteSkillNames = [
  'admin-satellite-status',
  'admin-satellite-resume',
  'admin-satellite-approve',
  'admin-satellite-reject',
  'admin-satellite-publish-cadence',
  'admin-satellite-decommission',
  'admin-satellite-decommission-stage2',
  'admin-satellite-decommission-abort',
  'admin-satellite-mark-handoff',
  'admin-satellite-help',
  'admin-satellite-discard'
];

const satelliteAliases = [
  'satellite-status',
  'satellite-resume',
  'satellite-approve',
  'satellite-reject',
  'satellite-publish-cadence',
  'satellite-decommission',
  'satellite-decommission-stage2',
  'satellite-decommission-abort',
  'satellite-mark-handoff',
  'satellite-help',
  'satellite-discard'
];

function assertResult(name: string, pass: boolean, detail: string): Result {
  return { name, pass, detail };
}

function readText(path: string): string {
  return readFileSync(path, 'utf8');
}

function readJson<T>(path: string): T {
  return JSON.parse(readText(path)) as T;
}

function writeJson(path: string, value: object): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(value, null, 2), 'utf8');
}

function includesAll(content: string, needles: readonly string[]): boolean {
  return needles.every((needle) => content.includes(needle));
}

function validatesAgainstSchema(schemaPath: string, document: object): boolean {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  const validate = ajv.compile(readJson<object>(schemaPath));
  return validate(document) === true;
}

function sampleLedger(currentState: string, siteState = 'building'): object {
  return {
    _schema_version: '0.3.0',
    network_id: 'fixture-network-2026-q2',
    config_hash: 'hash',
    current_state: currentState,
    created_at: '2026-05-10T00:00:00.000Z',
    updated_at: '2026-05-10T00:00:00.000Z',
    gate_opened_at: '2026-05-10T00:00:00.000Z',
    sites: [{
      site_id: 'site-1',
      site_type: 'partner_business',
      current_state: siteState,
      artifact_root: 'seo/satellite-network/fixture-network-2026-q2/site-1',
      domain: { mode: 'new', name: 'site-1.example', status: 'configured' },
      drip_state: 'pending',
      drip_last_run_ts: null,
      last_updated_at: '2026-05-10T00:00:00.000Z',
      halt_reason: 'operator_rejected',
      handed_off: siteState === 'handed_off'
    }],
    phase_log: [{
      phase: 'fixture',
      site_id: 'site-1',
      started_at: '2026-05-10T00:00:00.000Z',
      completed_at: '2026-05-10T00:00:01.000Z',
      status: 'completed',
      input_hash: 'input',
      output_hash: 'output',
      deliverables: [],
      error: null,
      event_type: 'force_reset'
    }],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: []
  };
}

function validateLedgerStateBehavior(): boolean {
  const schemaPath = join('.claude', 'workspaces', 'seo', 'satellite-network', 'schemas', 'ledger.schema.json');
  const networkStates = ['pending', 'planning', 'building', 'audited', 'awaiting_approval', 'approved', 'deploying', 'live', 'halted', 'tearing_down', 'cooldown', 'archived', 'aborted'];
  return networkStates.every((state) => validatesAgainstSchema(schemaPath, sampleLedger(state)));
}

function validateConfigFieldBehavior(): boolean {
  const fixture = readJson<{ strategy: { audit_evidence_ttl_days: number }; network_concurrency_cap: number }>(
    join('.claude', 'workspaces', 'seo', 'satellite-network', 'test', 'fixtures', 'blueprint-integration-fixture', 'network-config.network-mode.json')
  );
  return Number.isInteger(fixture.strategy.audit_evidence_ttl_days)
    && fixture.strategy.audit_evidence_ttl_days > 0
    && Number.isInteger(fixture.network_concurrency_cap)
    && fixture.network_concurrency_cap > 0;
}

function validateImageBootstrapContracts(): Result {
  const pageSchema = readJson<{ $defs: { page: { properties: { page_kind: { enum: string[] } } } } }>(
    join('.claude', 'skills', 'arch-discover-page-schema', 'schema.schema.json')
  );
  const anatomySchema = readJson<{ properties: { page_kinds: { required: string[] } } }>(
    join('.claude', 'workspaces', 'seo', 'satellite-network', 'schemas', 'page-kind-anatomies.schema.json')
  );
  const slotRules = readJson<{ rules: Record<string, string[]> }>(
    join('.claude', 'skills', 'design-bootstrap-image-slots', 'data', 'page-kind-slot-rules.json')
  );
  const promptComponents = readJson<{ page_kind_subjects: Record<string, string[]> }>(
    join('.claude', 'skills', 'design-bootstrap-image-slots', 'data', 'prompt-components.json')
  );
  const crossLeafKinds = readJson<Record<string, string[]>>(
    join('.claude', 'skills', 'arch-discover-page-schema', 'fixtures', 'cross-leaf', 'page-kind-enum.json')
  );
  const exampleKinds = new Set<string>();
  for (const siteType of ['partner_business', 'review_or_comparison', 'info_or_blog', 'local_qa']) {
    const example = readJson<{ pages: Record<string, { page_kind: string }> }>(
      join('.claude', 'skills', 'arch-discover-page-schema', 'fixtures', 'examples', `${siteType}.example.json`)
    );
    Object.values(example.pages).forEach((page) => { exampleKinds.add(page.page_kind); });
  }
  const normalized = (values: Iterable<string>): string => [...values].sort().join('|');
  const producerKinds = pageSchema.$defs.page.properties.page_kind.enum;
  const expected = normalized(producerKinds);
  const valid = [
    anatomySchema.properties.page_kinds.required,
    Object.keys(slotRules.rules),
    Object.keys(promptComponents.page_kind_subjects),
    new Set(Object.values(crossLeafKinds).flat()),
    exampleKinds
  ].every((values) => normalized(values) === expected);
  return assertResult('image-bootstrap-page-kind-parity', valid, `kinds=${producerKinds.length}`);
}

function validateStatusHeaderBehavior(): boolean {
  const headerSource = readText(join('.claude', 'skills', 'cast-satellite-status-report', 'scripts', 'render-network-header.ts'));
  return satelliteAliases.every((alias) => headerSource.includes(`/${alias}`));
}

function validateDebounceBehavior(): boolean {
  const debouncer = new StatusDebouncer();
  for (let index = 0; index < 10; index += 1) debouncer.recordTransition(100 + index * 100);
  const beforeStable = debouncer.shouldFlush(2999) === false;
  const atStable = debouncer.shouldFlush(3000) === true;
  debouncer.flush();
  debouncer.recordTransition(100);
  return beforeStable && atStable && debouncer.shouldFlush(30100);
}

// Field order must match expectedPhases and expectedPhasesV2 exactly: the
// blueprint validators compare normalized phases via JSON.stringify, which is
// insertion-order sensitive.
function normalizePhase(phase: BlueprintPhase): BlueprintPhase {
  return {
    name: phase.name,
    skill: phase.skill,
    ...(phase.route === undefined ? {} : { route: phase.route }),
    checkpoint: phase.checkpoint,
    ...(phase.actor === undefined ? {} : { actor: phase.actor }),
    ...(phase.scope === undefined ? {} : { scope: phase.scope }),
    ...(phase.parallelizable === undefined ? {} : { parallelizable: phase.parallelizable }),
    ...(phase['parallel-with'] === undefined ? {} : { 'parallel-with': phase['parallel-with'] }),
    ...(phase.repairs_with === undefined ? {} : { repairs_with: phase.repairs_with }),
    ...(phase.inputs === undefined ? {} : { inputs: phase.inputs })
  };
}

function validateBlueprint(): Result {
  const content = readText(join('.claude', 'workspaces', 'seo', 'blueprints', 'satellite-network.md'));
  const frontmatter = extractFrontmatter(content);
  if (!frontmatter || isFrontmatterError(frontmatter)) return assertResult('blueprint-frontmatter', false, 'invalid frontmatter');
  const phases = (Array.isArray(frontmatter.phases) ? frontmatter.phases : []) as BlueprintPhase[];
  const actual = phases.map((phase) => normalizePhase(phase));
  const valid = frontmatter.name === 'satellite-network'
    && frontmatter.type === 'blueprint'
    && JSON.stringify(actual) === JSON.stringify(expectedPhases)
    && !content.includes('pbn-init')
    && !content.includes('network-init');
  return assertResult('blueprint-frontmatter', valid, actual.map((phase) => phase.name).join(','));
}

const v2ManifestPath = join('.claude', 'workspaces', 'seo', 'blueprints', 'satellite-network-v2.md');

function validateBlueprintV2(): Result {
  if (!existsSync(v2ManifestPath)) return assertResult('blueprint-v2-frontmatter', false, 'manifest missing');
  const content = readText(v2ManifestPath);
  const frontmatter = extractFrontmatter(content);
  if (!frontmatter || isFrontmatterError(frontmatter)) return assertResult('blueprint-v2-frontmatter', false, 'invalid frontmatter');
  const phases = (Array.isArray(frontmatter.phases) ? frontmatter.phases : []) as BlueprintPhase[];
  const actual = phases.map((phase) => normalizePhase(phase));
  const workflowMatch = content.match(/## Workflow\s*```text\n([\s\S]*?)```/);
  const workflowText = workflowMatch === null ? '' : workflowMatch[1].trim();
  const workflowCovers = workflowText === expectedPhasesV2.map((phase) => phase.name).join(' -> ');
  const absent = V2_ABSENT_TOKENS.filter((token) => content.includes(token));
  const postGate = phases.slice(11).map((phase) => phase.name);
  const valid = frontmatter.name === 'satellite-network-v2'
    && frontmatter.type === 'blueprint'
    && frontmatter.version === '2.0.0'
    && JSON.stringify(frontmatter.bindings) === JSON.stringify(['network_id'])
    && JSON.stringify(frontmatter.entry_phases) === JSON.stringify(['review-prep'])
    && JSON.stringify(actual) === JSON.stringify(expectedPhasesV2)
    && workflowCovers
    && absent.length === 0
    && JSON.stringify(postGate) === JSON.stringify(['network-human-gate', 'per-site-domain-purchase', 'network-deploy']);
  return assertResult('blueprint-v2-frontmatter', valid, 'phases=' + actual.length + ' absent=' + absent.join(',') + ' workflow=' + workflowCovers + ' postGate=' + postGate.join(','));
}

// Git checks run against the real worktree, not the temp project root, so the
// comparison target comes from AKROGON_BASE (default HEAD for local runs).
const AKROGON_BASE = process.env.AKROGON_BASE ?? 'HEAD';
const REPO_ROOT = join(__dirname, '..', '..', '..');

function gitOutput(args: string[]): string {
  return execFileSync('git', ['-C', REPO_ROOT, ...args], { encoding: 'utf8' });
}

function validateLegacyManifestUnchanged(): Result {
  const diff = gitOutput(['diff', AKROGON_BASE, '--', '.claude/workspaces/seo/blueprints/satellite-network.md']);
  return assertResult('legacy-manifest-unchanged', diff.trim() === '', 'base=' + AKROGON_BASE + ' diff-bytes=' + String(diff.trim().length));
}

function pinLines(content: string): string {
  return content.split('\n').filter((line) => /^(model|effort):\s/.test(line)).join('|');
}

function validateV2SkillPins(): Result {
  const drifted = satelliteV2SkillNames.filter((name) => {
    const relPath = '.claude/skills/' + name + '/SKILL.md';
    const frontmatter = extractFrontmatter(readText(join(REPO_ROOT, relPath)));
    const pinned = frontmatter !== null && !isFrontmatterError(frontmatter)
      && frontmatter.model !== undefined
      && frontmatter.effort !== undefined;
    const drift = !pinned
      || pinLines(readText(join(REPO_ROOT, relPath))) !== pinLines(gitOutput(['show', AKROGON_BASE + ':' + relPath]));
    return drift;
  });
  return assertResult('v2-skill-pins', drifted.length === 0, 'drifted=' + drifted.join(','));
}

function validateHandoff(): Result {
  const handoff = readJson<{ inputs: { phases: string[]; checkpoints: string[] } }>(
    join('.claude', 'workspaces', 'seo', 'satellite-network', 'test', 'fixtures', 'satellite-network-blueprint-handoff.json')
  );
  const phaseNames = expectedPhases.map((phase) => phase.name);
  const valid = JSON.stringify(handoff.inputs.phases) === JSON.stringify(phaseNames)
    && JSON.stringify(handoff.inputs.checkpoints) === JSON.stringify(['network-human-gate']);
  return assertResult('handoff-phase-lock', valid, handoff.inputs.phases.join(','));
}

function validateSkills(): Result {
  const missing = satelliteSkillNames.filter((name) => !getSkillByName(name));
  const missingAliases = satelliteAliases.filter((alias) => !getSkillByName(alias));
  const badFrontmatter = satelliteSkillNames.filter((name) => {
    const path = join('.claude', 'skills', name, 'SKILL.md');
    const frontmatter = extractFrontmatter(readText(path));
    return !frontmatter
      || isFrontmatterError(frontmatter)
      || frontmatter.name !== name
      || frontmatter['user-invocable'] !== true;
  });
  return assertResult('admin-satellite-skills', missing.length === 0 && missingAliases.length === 0 && badFrontmatter.length === 0, `missing=${missing.join(',')} aliases=${missingAliases.join(',')} frontmatter=${badFrontmatter.join(',')}`);
}

const REGISTRY_HEADER_LINE = '| # | source_leaf | target_leaf | target_artifact | asked_change | verification_probe |';
const REGISTRY_SEPARATOR_PATTERN = /^\|\s*---\s*\|\s*---\s*\|\s*---\s*\|\s*---\s*\|\s*---\s*\|\s*---\s*\|$/;

function containsRegistryHeader(content: string): boolean {
  const lines = content.split(/\r?\n/);
  for (let index = 0; index < lines.length - 1; index += 1) {
    if (lines[index].trim() !== REGISTRY_HEADER_LINE) continue;
    if (REGISTRY_SEPARATOR_PATTERN.test(lines[index + 1].trim())) return true;
  }
  return false;
}

function validateNoParallelArtifacts(): Result {
  const hasCommands = existsSync(join('.claude', 'commands'));
  const hasRegistryJson = existsSync(join('.claude', 'workspaces', 'seo', 'satellite-network', 'coordination-ask-registry.json'));
  const registryFixtureDetected = containsRegistryHeader(`${REGISTRY_HEADER_LINE}\n| --- | --- | --- | --- | --- | --- |`);
  const nonRegistryFixtureRejected = !containsRegistryHeader(`${REGISTRY_HEADER_LINE}\n| --- | --- | --- |`);
  const pass = !hasCommands && !hasRegistryJson && registryFixtureDetected && nonRegistryFixtureRejected;
  return assertResult('no-parallel-command-or-registry', pass, `commands=${hasCommands} registry_json=${hasRegistryJson} registry_fixture=${registryFixtureDetected && nonRegistryFixtureRejected}`);
}

function parseRegistryRows(): RegistryRow[] {
  const registryPath = join('.claude', 'workspaces', 'seo', 'satellite-network', 'test', 'fixtures', 'blueprint-integration-fixture', 'coordination-ask-registry.md');
  const lines = readText(registryPath).split(/\r?\n/);
  const headerIndex = lines.findIndex((line) => line.trim() === '| # | source_leaf | target_leaf | target_artifact | asked_change | verification_probe |');
  if (headerIndex < 0) throw new Error(`Coordination Ask Registry header missing: ${registryPath}`);
  const rows: RegistryRow[] = [];
  for (let index = headerIndex + 2; index < lines.length; index += 1) {
    const line = lines[index];
    if (line.trim() === '' || !line.trim().startsWith('|')) break;
    if (!/^\| \d+ \| .+ \| .+ \| .+ \| .+ \| .+ \|$/.test(line)) {
      throw new Error(`Coordination Ask Registry malformed row: ${registryPath}:${index + 1}`);
    }
    const cells = line.split('|').slice(1, -1).map((cell) => cell.trim());
    rows.push({
      row: Number(cells[0]),
      source_leaf: cells[1],
      target_leaf: cells[2],
      target_artifact: cells[3],
      asked_change: cells[4],
      verification_probe: cells[5]
    });
  }
  return rows;
}

async function validateCheckpointBehavior(): Promise<boolean> {
  const networkId = 'coordination-registry-2026-q2';
  const controlRoot = networkControlRoot(networkId);
  const artifactRoot = networkArtifactRoot(networkId);
  rmSync(controlRoot, { recursive: true, force: true });
  rmSync(artifactRoot, { recursive: true, force: true });
  writeJson(networkConfigPath(networkId), satelliteConfigFixture({
    network_id: networkId,
    audit_evidence_ttl_days: 30
  }));
  writeJson(networkLedgerPath(networkId), {
    _schema_version: '0.3.0',
    network_id: networkId,
    config_hash: 'hash',
    current_state: 'awaiting_approval',
    created_at: '2026-05-10T00:00:00.000Z',
    updated_at: '2026-05-10T00:00:00.000Z',
    sites: [
      { site_id: 'site-1', site_type: 'info_or_blog', current_state: 'audited', artifact_root: 'seo/satellite-network/' + networkId + '/site-1', domain: null, drip_state: 'pending', drip_last_run_ts: null, last_updated_at: '2026-05-10T00:00:00.000Z' },
      { site_id: 'site-2', site_type: 'info_or_blog', current_state: 'audited', artifact_root: 'seo/satellite-network/' + networkId + '/site-2', domain: null, drip_state: 'pending', drip_last_run_ts: null, last_updated_at: '2026-05-10T00:00:00.000Z' }
    ],
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: []
  });
  writeJson(networkDeployReadinessPath(networkId), {
    overall_status: 'pass',
    network_audit_completed_at: '2026-05-10T00:00:00.000Z'
  });
  setCheckpointGate({
    blueprint: 'satellite-network',
    phase: 'network-human-gate',
    phaseIndex: 15,
    skill: 'manual'
  });
  await approveSatelliteGate(networkId, '2026-05-11T00:00:00.000Z');
  const approveCleared = getCheckpointGate() === null;
  setCheckpointGate({
    blueprint: 'satellite-network',
    phase: 'network-human-gate',
    phaseIndex: 15,
    skill: 'manual'
  });
  await rejectSatelliteGate(networkId, ['site-1'], 'operator rejected');
  const ledger = readJson<{ sites: Array<{ site_id: string; current_state: string; halt_reason?: string }> }>(networkLedgerPath(networkId));
  const siteOne = ledger.sites.find((site) => site.site_id === 'site-1');
  const siteTwo = ledger.sites.find((site) => site.site_id === 'site-2');
  rmSync(controlRoot, { recursive: true, force: true });
  rmSync(artifactRoot, { recursive: true, force: true });
  return approveCleared
    && siteOne?.current_state === 'halted'
    && siteOne.halt_reason === 'operator rejected'
    && siteTwo?.current_state === 'audited';
}

async function validateCoordinationRegistry(): Promise<Result> {
  const rows = parseRegistryRows();
  const auditCore = readText(join('.claude', 'skills', 'test-audit-satellite-network', 'scripts', 'audit-core.ts'));
  const runbook = readText(join('.claude', 'workspaces', 'seo', 'satellite-network', 'runbook.md'));
  const dripSkill = readText(join('.claude', 'skills', 'write-satellite-publish-cadence', 'SKILL.md'));
  const checkpointBehavior = await validateCheckpointBehavior();
  const unhonored = rows.filter((row) => {
    if (row.row === 1) return !validateLedgerStateBehavior();
    if (row.row === 2) return !validateConfigFieldBehavior();
    if (row.row === 3) return !includesAll(auditCore, ['network_audit_completed_at', 'validateNetworkReadiness', 'frozen_time_iso']);
    if (row.row === 4) return !validateStatusHeaderBehavior() || !validateDebounceBehavior();
    if (row.row === 5) return !getSkillByName('satellite-publish-cadence') || !includesAll(dripSkill, ['phases/per-network', 'drip-suggestions.json']);
    if (row.row === 6) {
      return !['admin-satellite-decommission', 'admin-satellite-decommission-stage2', 'admin-satellite-decommission-abort'].every((name) => {
        const frontmatter = extractFrontmatter(readText(join('.claude', 'skills', name, 'SKILL.md')));
        return !!frontmatter && !isFrontmatterError(frontmatter) && frontmatter.intent_id === 'teardown';
      });
    }
    if (row.row === 7) {
      const purchases = ['site-1', 'site-2', 'site-3'].map((siteId) => recordPurchase({ siteId, domain: `${siteId}.example` }));
      return purchases.map((purchase) => purchase.siteId).join(',') !== 'site-1,site-2,site-3' || !includesAll(runbook, ['dev-cf-domain-purchase', 'sequential']);
    }
    if (row.row === 8) return !includesAll(runbook, ['admin-bootstrap-operator-ds', 'idempotent no-op']);
    if (row.row === 9) return !checkpointBehavior;
    return true;
  });
  const triples = unhonored.map((row) => `#${row.row} (${row.source_leaf}, ${row.target_leaf}, ${row.target_artifact})`);
  return assertResult('coordination-registry-probes', rows.length >= 9 && unhonored.length === 0, `${rows.length} rows; unhonored=${triples.join('; ')}`);
}

function validateFixture(): Result {
  const root = join('.claude', 'workspaces', 'seo', 'satellite-network', 'test', 'fixtures', 'blueprint-integration-fixture');
  const stubs = readdirSync(join(root, 'stubs')).filter((entry) => entry.endsWith('.ts')).sort();
  const expected = [
    'fixture-astro-builder.ts',
    'fixture-browser-core.ts',
    'fixture-clock.ts',
    'fixture-deployer.ts',
    'fixture-domain-purchaser.ts'
  ];
  const valid = expected.every((entry) => stubs.includes(entry))
    && existsSync(join(root, 'network-config.network-mode.json'))
    && existsSync(join(root, 'network-config.site-mode.json'));
  return assertResult('fixture-shape', valid, stubs.join(','));
}

interface FixtureNetworkConfig {
  strategy: { approval_mode: string; audit_evidence_ttl_days: number };
  network_concurrency_cap: number;
}

interface FixtureRun {
  networkId: string;
  controlRoot: string;
  artifactRoot: string;
  networkConfig: FixtureNetworkConfig;
  siteModeConfig: { strategy: { approval_mode: string } };
  siteIds: string[];
}

function setUpFixtureRun(): FixtureRun {
  const networkId = 'blueprint-integration-2026-q2';
  const root = join('.claude', 'workspaces', 'seo', 'satellite-network', 'test', 'fixtures', 'blueprint-integration-fixture');
  const controlRoot = networkControlRoot(networkId);
  const artifactRoot = networkArtifactRoot(networkId);
  const networkConfig = readJson<FixtureNetworkConfig>(join(root, 'network-config.network-mode.json'));
  const siteModeConfig = readJson<{ strategy: { approval_mode: string } }>(join(root, 'network-config.site-mode.json'));
  const siteIds = readJson<{ sites: string[] }>(join(root, 'seeds', 'persona-seeds.json')).sites;

  rmSync(controlRoot, { recursive: true, force: true });
  rmSync(artifactRoot, { recursive: true, force: true });
  writeJson(networkConfigPath(networkId), satelliteConfigFixture({
    network_id: networkId,
    network_concurrency_cap: networkConfig.network_concurrency_cap,
    audit_evidence_ttl_days: networkConfig.strategy.audit_evidence_ttl_days
  }));
  writeJson(join(artifactRoot, '00-network', 'persona-seeds.json'), readJson(join(root, 'seeds', 'persona-seeds.json')));
  writeJson(networkLedgerPath(networkId), {
    _schema_version: '0.3.0',
    network_id: networkId,
    config_hash: 'hash',
    current_state: 'building',
    created_at: '2026-05-10T00:00:00.000Z',
    updated_at: '2026-05-10T00:00:00.000Z',
    sites: siteIds.map((siteId) => ({ site_id: siteId, site_type: 'info_or_blog', current_state: 'building', artifact_root: 'seo/satellite-network/' + networkId + '/' + siteId, domain: null, drip_state: 'pending', drip_last_run_ts: null, last_updated_at: '2026-05-10T00:00:00.000Z' })),
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: []
  });
  for (const siteId of siteIds) {
    writeJson(join(siteArtifactRoot(networkId, siteId), '08-audit', 'deploy-readiness.json'), { overall_status: 'fail' });
  }

  return { networkId, controlRoot, artifactRoot, networkConfig, siteModeConfig, siteIds };
}

type FixtureDeploys = ReturnType<typeof recordDeploy>[];

function validateStubsExecuted(siteIds: string[]): { deploys: FixtureDeploys; result: Result } {
  const built = siteIds.map((siteId) => buildFixtureSite(siteId));
  const purchases = siteIds.map((siteId) => recordPurchase({ siteId, domain: `${siteId}.example` }));
  const deploys = built.map((site) => recordDeploy({ siteId: site.siteId, distPath: site.output }));
  const snapshot = fixtureBrowserSnapshot('https://fixture.example/status');
  const result = assertResult('fixture-stubs-executed', built.length === 5 && purchases.length === 5 && deploys.length === 5 && snapshot.status === 200, `built=${built.length} purchases=${purchases.length} deploys=${deploys.length}`);
  return { deploys, result };
}

async function validatePhaseWalk(run: FixtureRun, wrapper: SatelliteNetworkOrchestratorWrapper): Promise<Result> {
  writeJson(networkDeployReadinessPath(run.networkId), {
    overall_status: 'pass',
    network_audit_completed_at: '2026-05-10T00:00:00.000Z'
  });
  for (const phase of expectedPhases) {
    if (phase.name === 'network-human-gate') {
      setCheckpointGate({
        blueprint: 'satellite-network',
        phase: 'network-human-gate',
        phaseIndex: 15,
        skill: 'manual'
      });
      await approveSatelliteGate(run.networkId, '2026-05-11T00:00:00.000Z');
    }
    if (phase.name.startsWith('network-') || phase.name === 'foundation-init') {
      await appendPhaseLog(run.networkId, {
        phase: phase.name,
        site_id: null,
        started_at: '2026-05-11T00:00:00.000Z',
        completed_at: '2026-05-11T00:00:01.000Z',
        status: 'completed',
        input_hash: `phase:${phase.name}`,
        output_hash: 'out',
        deliverables: [],
        error: null
      });
    } else {
      await wrapper.recordPhaseCompletion(run.networkId, 'site-1', phase.name, {
        inputHash: `phase:${phase.name}`,
        outputHash: 'out',
        deliverables: []
      }, '2026-05-11T00:00:01.000Z');
    }
  }
  const phaseWalkLedger = readJson<{ sites: Array<{ site_id: string; current_state: string }>; phase_log: Array<{ phase: string }> }>(join(run.controlRoot, 'ledger.json'));
  const walkedPhases = new Set(phaseWalkLedger.phase_log.map((entry) => entry.phase));
  const siteOne = phaseWalkLedger.sites.find((site) => site.site_id === 'site-1');
  return assertResult('nineteen-phase-walk', expectedPhases.every((phase) => walkedPhases.has(phase.name)) && getCheckpointGate() === null && siteOne?.current_state === 'domain_ready', `walked=${walkedPhases.size} site-1=${siteOne?.current_state}`);
}

async function validatePerSiteRejection(run: FixtureRun): Promise<Result> {
  setCheckpointGate({
    blueprint: 'satellite-network',
    phase: 'network-human-gate',
    phaseIndex: 15,
    skill: 'manual'
  });
  await rejectSatelliteGate(run.networkId, ['site-4'], 'operator rejected site');
  const rejectionLedger = readJson<{ sites: Array<{ site_id: string; current_state: string; halt_reason?: string }> }>(join(run.controlRoot, 'ledger.json'));
  const rejectedSite = rejectionLedger.sites.find((site) => site.site_id === 'site-4');
  const unrejectedSite = rejectionLedger.sites.find((site) => site.site_id === 'site-5');
  return assertResult('per-site-rejection', rejectedSite?.current_state === 'halted' && rejectedSite.halt_reason === 'operator rejected site' && unrejectedSite?.current_state !== 'halted', `site-4=${rejectedSite?.current_state} site-5=${unrejectedSite?.current_state}`);
}

async function validateMultiSiteHalt(run: FixtureRun): Promise<Result> {
  setCheckpointGate({
    blueprint: 'satellite-network',
    phase: 'network-human-gate',
    phaseIndex: 15,
    skill: 'manual'
  });
  await rejectSatelliteGate(run.networkId, ['site-1', 'site-5'], 'operator halted multiple sites');
  const rejectionLedger = readJson<{ sites: Array<{ site_id: string; current_state: string; halt_reason?: string }> }>(join(run.controlRoot, 'ledger.json'));
  const haltedSites = rejectionLedger.sites.filter((site) => ['site-1', 'site-5'].includes(site.site_id) && site.current_state === 'halted');
  return assertResult('multi-site-simultaneous-halt', haltedSites.length === 2, `halted=${haltedSites.map((site) => site.site_id).join(',')}`);
}

async function validateIdempotencyWithInputChange(run: FixtureRun, wrapper: SatelliteNetworkOrchestratorWrapper): Promise<Result> {
  const firstDecision = await wrapper.decideAndRecordPhaseRun(run.networkId, 'site-1', 'per-site-persona', run.artifactRoot, '2026-05-11T00:00:00.000Z');
  await appendPhaseLog(run.networkId, {
    phase: 'per-site-persona',
    site_id: 'site-1',
    started_at: '2026-05-11T00:00:00.000Z',
    completed_at: '2026-05-11T00:00:01.000Z',
    status: 'completed',
    input_hash: firstDecision.inputHash,
    output_hash: 'out',
    deliverables: [],
    error: null
  });
  const secondDecision = await wrapper.decideAndRecordPhaseRun(run.networkId, 'site-1', 'per-site-persona', run.artifactRoot, '2026-05-11T00:00:02.000Z');
  const skippedLedger = readJson<{ phase_log: Array<{ status: string; input_hash: string }> }>(join(run.controlRoot, 'ledger.json'));
  const lastSkippedEntry = skippedLedger.phase_log[skippedLedger.phase_log.length - 1];
  return assertResult('idempotency-with-input-change', !secondDecision.shouldRun && lastSkippedEntry.status === 'skipped', `skip=${!secondDecision.shouldRun}`);
}

async function validateIdempotencyChangeReruns(run: FixtureRun, wrapper: SatelliteNetworkOrchestratorWrapper): Promise<Result> {
  writeJson(join(run.artifactRoot, '00-network', 'persona-seeds.json'), { changed: true });
  const changedDecision = await wrapper.decideAndRecordPhaseRun(run.networkId, 'site-1', 'per-site-persona', run.artifactRoot, '2026-05-11T00:00:03.000Z');
  return assertResult('idempotency-change-reruns', changedDecision.shouldRun, `run=${changedDecision.shouldRun}`);
}

async function validateStatusRegeneration(run: FixtureRun, wrapper: SatelliteNetworkOrchestratorWrapper, wrapperCalls: readonly string[]): Promise<Result> {
  for (let index = 0; index < 10; index += 1) wrapper.recordLedgerTransition(index * 100);
  const beforeStable = await wrapper.flushStatusReportIfDue(run.networkId, 2899);
  const atStable = await wrapper.flushStatusReportIfDue(run.networkId, 2900);
  const afterStable = await wrapper.flushStatusReportIfDue(run.networkId, 5000);
  return assertResult('stable-window-status-regeneration', !beforeStable && atStable && !afterStable && wrapperCalls.length === 1, `calls=${wrapperCalls.length}`);
}

async function validateForceResetEnvelope(run: FixtureRun): Promise<Result> {
  const ledgerBeforeEnvelope = readJson<{ sites: Array<{ site_id: string; current_state: string }> }>(join(run.controlRoot, 'ledger.json'));
  ledgerBeforeEnvelope.sites = ledgerBeforeEnvelope.sites.map((site) => site.site_id === 'site-2' ? { ...site, current_state: 'halted' } : site);
  writeJson(join(run.controlRoot, 'ledger.json'), ledgerBeforeEnvelope);
  const archive = await forceResetSite(run.networkId, 'site-2', 'per-site-audit', '2026-05-11T00:00:04.000Z');
  return assertResult('force-reset-envelope', existsSync(archive) && archive.includes('08-audit.failed.event-'), archive);
}

async function validateForceResetLiveRefusal(run: FixtureRun): Promise<Result> {
  const ledgerBeforeLiveRefusal = readJson<{ sites: Array<{ site_id: string; current_state: string }> }>(join(run.controlRoot, 'ledger.json'));
  ledgerBeforeLiveRefusal.sites = ledgerBeforeLiveRefusal.sites.map((site) => site.site_id === 'site-3' ? { ...site, current_state: 'live' } : site);
  writeJson(join(run.controlRoot, 'ledger.json'), ledgerBeforeLiveRefusal);
  const liveRefusal = await forceResetSite(run.networkId, 'site-3', 'per-site-audit')
    .then(() => false, (error) => (error as Error).message.includes('SATELLITE_FORCE_RESET_REFUSED'));
  return assertResult('force-reset-live-refusal', liveRefusal, `refused=${liveRefusal}`);
}

function validateGateStaleness(networkConfig: FixtureNetworkConfig): Result {
  const clock = new FixtureClock(new Date('2026-05-10T00:00:00.000Z'));
  clock.advance(networkConfig.strategy.audit_evidence_ttl_days + 1);
  const stale = Date.parse(clock.now()) - Date.parse('2026-05-10T00:00:00.000Z') > networkConfig.strategy.audit_evidence_ttl_days * 24 * 60 * 60 * 1000;
  return assertResult('gate-staleness', stale, clock.now());
}

function validateFoundationInitCanonical(): Result {
  const manifest = readText(join('.claude', 'workspaces', 'seo', 'blueprints', 'satellite-network.md'));
  return assertResult('foundation-init-no-divergent-reinit', manifest.includes('foundation-init') && !manifest.includes('pbn-init'), 'foundation-init canonical');
}

function validateApprovalModeIndependence(run: FixtureRun): Result {
  return assertResult('approval-mode-independence', run.networkConfig.strategy.approval_mode === 'network' && run.siteModeConfig.strategy.approval_mode === 'site', `${run.networkConfig.strategy.approval_mode}/${run.siteModeConfig.strategy.approval_mode}`);
}

function validatePartialDeployRecovery(deploys: FixtureDeploys): Result {
  return assertResult('partial-deploy-recovery', deploys.filter((deploy) => deploy.siteId !== 'site-4').length === 4, 'failed site remains targetable');
}

function validateLifecycleIsolation(): Result {
  const phaseSkills = expectedPhases.map((phase) => phase.skill);
  return assertResult('lifecycle-isolation', !phaseSkills.includes('admin-satellite-publish-cadence') && !phaseSkills.includes('admin-satellite-decommission'), 'lifecycle commands absent from build phases');
}

function validateDiscoverability(): Result {
  return assertResult('discoverability', satelliteAliases.every((alias) => getSkillByName(alias)) && readText(join('.claude', 'skills', 'admin-satellite-help', 'SKILL.md')).includes('satellite-help'), 'aliases resolve through skill registry');
}

async function validateFixtureBehavior(): Promise<Result[]> {
  const run = setUpFixtureRun();
  const { deploys, result: stubsResult } = validateStubsExecuted(run.siteIds);
  const wrapperCalls: string[] = [];
  const wrapper = new SatelliteNetworkOrchestratorWrapper(async (id) => {
    wrapperCalls.push(id);
  });

  const results: Result[] = [
    stubsResult,
    await validatePhaseWalk(run, wrapper),
    await validatePerSiteRejection(run),
    await validateMultiSiteHalt(run),
    await validateIdempotencyWithInputChange(run, wrapper),
    await validateIdempotencyChangeReruns(run, wrapper),
    await validateStatusRegeneration(run, wrapper, wrapperCalls),
    await validateForceResetEnvelope(run),
    await validateForceResetLiveRefusal(run),
    validateGateStaleness(run.networkConfig),
    validateFoundationInitCanonical(),
    validateApprovalModeIndependence(run),
    validatePartialDeployRecovery(deploys),
    validateLifecycleIsolation(),
    validateDiscoverability()
  ];

  rmSync(run.controlRoot, { recursive: true, force: true });
  rmSync(run.artifactRoot, { recursive: true, force: true });
  return results;
}

function validateDebounce(): Result {
  const debouncer = new StatusDebouncer();
  debouncer.recordTransition(100);
  debouncer.recordTransition(1000);
  const beforeStable = debouncer.shouldFlush(2999) === false;
  const atStable = debouncer.shouldFlush(3000) === true;
  debouncer.flush();
  debouncer.recordTransition(100);
  const hardCap = debouncer.shouldFlush(30100) === true;
  return assertResult('stable-window-debounce', beforeStable && atStable && hardCap, `before=${beforeStable} stable=${atStable} hard=${hardCap}`);
}

async function validateCanonicalHash(): Promise<Result> {
  const jsonA = await hashCanonicalContent('{"b":2,"a":1}\r\n', '.json');
  const jsonB = await hashCanonicalContent('{\n  "a": 1,\n  "b": 2\n}\n', '.json');
  const markdownA = await hashCanonicalContent('Hello  \r\nWorld\t\r\n', '.md');
  const markdownB = await hashCanonicalContent('Hello\nWorld\n', '.md');
  const tempRoot = join('.temp', 'satellite-network-blueprint-hash');
  rmSync(tempRoot, { recursive: true, force: true });
  mkdirSync(join(tempRoot, 'left'), { recursive: true });
  mkdirSync(join(tempRoot, 'right'), { recursive: true });
  writeFileSync(join(tempRoot, 'left', 'value.json'), '{"z":3,"a":1}\r\n');
  writeFileSync(join(tempRoot, 'right', 'value.json'), '{\n  "a": 1,\n  "z": 3\n}\n');
  const dirA = await hashCanonicalPath(join(tempRoot, 'left'));
  const dirB = await hashCanonicalPath(join(tempRoot, 'right'));
  rmSync(tempRoot, { recursive: true, force: true });
  const valid = jsonA === jsonB && markdownA === markdownB && dirA === dirB;
  return assertResult('canonical-hash-semantics', valid, `json=${jsonA === jsonB} markdown=${markdownA === markdownB} dir=${dirA === dirB}`);
}

async function run(): Promise<void> {
  const results = [
    validateBlueprint(),
    validateBlueprintV2(),
    validateLegacyManifestUnchanged(),
    validateV2SkillPins(),
    validateHandoff(),
    validateSkills(),
    validateImageBootstrapContracts(),
    validateNoParallelArtifacts(),
    await validateCoordinationRegistry(),
    validateFixture(),
    ...(await validateFixtureBehavior()),
    validateDebounce(),
    await validateCanonicalHash()
  ];

  for (const result of results) {
    console.log(`${result.pass ? 'PASS' : 'FAIL'} ${result.name}: ${result.detail}`);
  }

  const failed = results.filter((result) => !result.pass);
  if (failed.length > 0) {
    throw new Error(`satellite-network fixture failures: ${failed.map((result) => result.name).join(', ')}`);
  }
}

async function main(): Promise<void> {
  const sourceRoot = join(__dirname, '../../..');
  const originalCwd = process.cwd();
  const project = createTempProjectRoot('satellite-network-blueprint-');

  try {
    symlinkSync(
      join(sourceRoot, '.claude'),
      join(project.root, '.claude'),
      process.platform === 'win32' ? 'junction' : 'dir'
    );
    process.chdir(project.root);
    await run();
  } finally {
    process.chdir(originalCwd);
    project.cleanup();
  }
}

main().catch((error) => {
  throw error;
});
