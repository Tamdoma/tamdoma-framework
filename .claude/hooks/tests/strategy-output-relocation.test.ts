/**
 * strategy-output-relocation Test
 *
 * Leaf coverage for the strategy output relocation:
 * - the real producer template plus five contribution templates resolve to
 *   one concrete distilled path per workspace/client cell with no leftover
 *   placeholder marks.
 * - unresolved client and workspace placeholders are rejected, never
 *   resolved with a literal marker left in place.
 * - the discovery guide exposes nine strategy rows with Read, precedence
 *   plus staleness wording, and no legacy business strategy row.
 * - a repo scan finds no legacy strategy hits outside fixtures and self.
 *
 * Marker literals that a repo-wide absence grep must not self-match are
 * stored as joinable parts.
 */

import * as fs from 'fs';
import * as path from 'path';
import { expect, test } from 'bun:test';
import { readExtensionRegistry } from '../infrastructure/extension-registry';
import { draft } from '../infrastructure/handoff-resolver';
import { repoRoot } from '../infrastructure/paths';
import { getSkillInputs } from '../infrastructure/skill-registry';
import type { HandoffObject, ResolverReport } from '../types/contracts';

const REPO_ROOT: string = repoRoot();
const DISCOVERY_PATH: string = path.join(REPO_ROOT, '.claude', 'skills', '_shared', 'business-data-discovery.md');
const CLAUDE_DIR: string = path.join(REPO_ROOT, '.claude');

const WORKSPACES: string[] = ['website', 'acme'];
const CLIENTS: string[] = ['acme', 'globex-corp'];

const STRATEGY_FILES: string[] = [
  'positioning.md',
  'audience-substrate.md',
  'voice-and-narrative.md',
  'content-pillars.md',
  'journey-prescriptions.md',
  'keywords-and-reach.md',
  'conversion-and-nurture.md',
  'proof-and-trust.md',
  'SOURCE.md'
];

const OLD_SPEC_PARTS: string[] = ['.spec/shared/business/', 'strategy'];
const OLD_BUSINESS_PARTS: string[] = ['<business_data_', 'path>/', 'strategy/'];
const OLD_SPEC_HIT: string = OLD_SPEC_PARTS.join('');
const OLD_BUSINESS_HIT: string = OLD_BUSINESS_PARTS.join('');

function expectedDistilled(workspace: string, client: string): string {
  return `.spec/workspaces/${workspace}/deliverables/audit/journey-strategy/${client}/distilled/`;
}

function loadStrategyTemplates(): { producer: string; contributions: string[] } {
  const registry = readExtensionRegistry(REPO_ROOT);
  const ext = registry.extensions.find((entry) => entry.id === 'journey-strategy-buildout');
  if (!ext) {
    throw new Error('missing journey-strategy-buildout extension in registry');
  }
  const extFindings = registry.findings.filter((finding) => finding.extension_id === 'journey-strategy-buildout');
  expect(extFindings).toEqual([]);
  const distill = ext.manifest.phases.find((phase) => phase.name === 'journey-strategy-distill');
  const producer = distill?.inputs?.['strategy_output_path'];
  if (typeof producer !== 'string') {
    throw new Error('producer strategy output template is missing');
  }
  if (ext.manifest.contributions.length !== 5) {
    throw new Error(`expected five contributions, got ${ext.manifest.contributions.length}`);
  }
  const contributions: string[] = [];
  for (const contribution of ext.manifest.contributions) {
    const value = contribution.inputs?.['strategy_path'];
    if (typeof value !== 'string') {
      throw new Error(`contribution ${contribution.target_phase} strategy template is missing`);
    }
    contributions.push(value);
  }
  return { producer, contributions };
}

function draftStrategy(
  key: 'strategy_output_path' | 'strategy_path',
  template: string,
  workspace: string | undefined,
  clientSlug: string | undefined
): ResolverReport {
  return draft({
    skillName: 'test-audit-journey-strategy',
    mode: 'direct',
    ...(workspace === undefined ? {} : { workspace }),
    ...(clientSlug === undefined ? {} : { clientSlug }),
    manifest: { required: [{ key, type: 'path', description: 'strategy relocation probe' }] },
    dependencyRegistry: { input_producers: {} },
    phaseInputs: { [key]: template },
    blueprintPhases: [],
    userOverlay: {
      outputs: {
        log_path: '.spec/test/logs/strategy-relocation.md',
        deliverable_dir: '.spec/test/deliverables/'
      }
    },
    fileExists: () => true,
    loadInvariants: () => []
  });
}

function loadInformationArchitectureTemplate(): string {
  const registry = readExtensionRegistry(REPO_ROOT);
  const ext = registry.extensions.find((entry) => entry.id === 'journey-strategy-buildout');
  if (!ext) {
    throw new Error('missing journey-strategy-buildout extension in registry');
  }
  const contribution = ext.manifest.contributions.find((entry) => entry.target_phase === 'information-architecture');
  const value: unknown = contribution?.inputs?.['strategy_path'];
  if (typeof value !== 'string') {
    throw new Error('information-architecture strategy template is missing');
  }
  return value;
}

function draftDistillWithExistingAndOverlay(producerTemplate: string, explicitClientSlug: string | undefined): ResolverReport {
  const manifest = getSkillInputs('test-audit-journey-strategy');
  if (!manifest) {
    throw new Error('missing test-audit-journey-strategy manifest');
  }
  const existingHandoff: HandoffObject = {
    id: 'test-existing-distill',
    inputs: { scope: 'distill', client_slug: 'acme' },
    outputs: {
      log_path: '.spec/test/logs/strategy-relocation.md',
      deliverable_dir: '.spec/test/deliverables/'
    }
  };
  return draft({
    skillName: 'test-audit-journey-strategy',
    mode: 'direct',
    workspace: 'website',
    scope: 'distill',
    ...(explicitClientSlug === undefined ? {} : { clientSlug: explicitClientSlug }),
    manifest,
    dependencyRegistry: { input_producers: {} },
    phaseInputs: { strategy_output_path: producerTemplate },
    blueprintPhases: [],
    existingHandoff,
    userOverlay: {
      inputs: { client_slug: 'globex-corp' }
    },
    fileExists: () => true,
    loadInvariants: () => []
  });
}

function draftConcreteOverlayOverTemplate(template: string, concrete: string): ResolverReport {
  return draft({
    skillName: 'test-audit-journey-strategy',
    mode: 'direct',
    workspace: 'website',
    manifest: { required: [{ key: 'strategy_path', type: 'path', description: 'strategy relocation probe' }] },
    dependencyRegistry: { input_producers: {} },
    phaseInputs: { strategy_path: template },
    blueprintPhases: [],
    userOverlay: {
      inputs: { strategy_path: concrete },
      outputs: {
        log_path: '.spec/test/logs/strategy-relocation.md',
        deliverable_dir: '.spec/test/deliverables/'
      }
    },
    fileExists: () => true,
    loadInvariants: () => []
  });
}

function expectConcrete(value: unknown, label: string): asserts value is string {
  if (typeof value !== 'string') {
    throw new Error(`${label}: expected string, got ${typeof value}`);
  }
  expect(value.includes('[')).toBe(false);
  expect(value.includes(']')).toBe(false);
  expect(value.includes('<')).toBe(false);
  expect(value.includes('>')).toBe(false);
}

function expectRejected(label: string, run: () => ResolverReport): void {
  try {
    const report = run();
    if (report.status === 'RESOLVED') {
      throw new Error(`${label}: expected rejection but got RESOLVED ${JSON.stringify(report.draft_handoff.inputs)}`);
    }
    expect(report.status === 'AMBIGUOUS' || report.status === 'MISSING').toBe(true);
    for (const field of report.resolved_fields) {
      if ((field.key === 'strategy_path' || field.key === 'strategy_output_path') && typeof field.value === 'string') {
        expect(field.value.includes('[')).toBe(false);
        expect(field.value.includes('<')).toBe(false);
      }
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('expected rejection but got RESOLVED')) {
      throw error;
    }
    return;
  }
}

test('2x2 matrix resolves real producer plus five contributions to one concrete path', () => {
  const { producer, contributions } = loadStrategyTemplates();
  for (const template of [producer, ...contributions]) {
    expect(template.includes('[workspace]')).toBe(true);
    expect(template.includes('[client_slug]')).toBe(true);
  }
  for (const workspace of WORKSPACES) {
    for (const client of CLIENTS) {
      const expected = expectedDistilled(workspace, client);
      const producerReport = draftStrategy('strategy_output_path', producer, workspace, client);
      expect(producerReport.status).toBe('RESOLVED');
      const producerValue = producerReport.draft_handoff.inputs?.['strategy_output_path'];
      expect(producerValue).toBe(expected);
      expectConcrete(producerValue, `producer ${workspace}/${client}`);
      const producerField = producerReport.resolved_fields.find((field) => field.key === 'strategy_output_path');
      expect(producerField?.value).toBe(expected);
      const producerAction = producerReport.verification_actions.find((action) => action.key === 'strategy_output_path');
      expect(producerAction?.target).toBe(expected);

      const seen: string[] = [expected];
      for (const template of contributions) {
        const report = draftStrategy('strategy_path', template, workspace, client);
        expect(report.status).toBe('RESOLVED');
        const value = report.draft_handoff.inputs?.['strategy_path'];
        expect(value).toBe(expected);
        expectConcrete(value, `contribution ${workspace}/${client}`);
        const field = report.resolved_fields.find((entry) => entry.key === 'strategy_path');
        expect(field?.value).toBe(expected);
        const action = report.verification_actions.find((entry) => entry.key === 'strategy_path');
        expect(action?.target).toBe(expected);
        if (typeof value === 'string') {
          seen.push(value);
        }
      }
      expect(new Set(seen).size).toBe(1);
    }
  }
});

test('missing client slug placeholder is rejected', () => {
  const { producer, contributions } = loadStrategyTemplates();
  expectRejected('producer missing client', () => draftStrategy('strategy_output_path', producer, 'website', undefined));
  expectRejected('contribution missing client', () => draftStrategy('strategy_path', contributions[0], 'website', undefined));
});

test('angle client slug placeholder is rejected', () => {
  const { producer, contributions } = loadStrategyTemplates();
  const producerAngle = producer.replace('[client_slug]', '<client_slug>');
  const contributionAngle = contributions[0].replace('[client_slug]', '<client_slug>');
  expectRejected('producer angle client', () => draftStrategy('strategy_output_path', producerAngle, 'website', 'acme'));
  expectRejected('contribution angle client', () => draftStrategy('strategy_path', contributionAngle, 'website', 'acme'));
});

test('missing workspace placeholder is rejected', () => {
  const { producer, contributions } = loadStrategyTemplates();
  expectRejected('producer missing workspace', () => draftStrategy('strategy_output_path', producer, undefined, 'acme'));
  expectRejected('contribution missing workspace', () => draftStrategy('strategy_path', contributions[0], undefined, 'acme'));
});

test('discovery guide exposes nine strategy rows with precedence and staleness', () => {
  const content = fs.readFileSync(DISCOVERY_PATH, 'utf8');
  const lines = content.split('\n');
  const strategyRows = lines.filter((line) => line.includes('<strategy_path>/') && line.includes('Read'));
  expect(strategyRows.length).toBe(9);
  for (const file of STRATEGY_FILES) {
    const needle = `<strategy_path>/${file}`;
    expect(content.includes(needle)).toBe(true);
    const matching = lines.filter((line) => line.includes(needle));
    expect(matching.length > 0).toBe(true);
    expect(matching.some((line) => line.includes('Read'))).toBe(true);
  }
  expect(content.includes('When `strategy_path` exists')).toBe(true);
  expect(content.includes('authoritative for positioning')).toBe(true);
  expect(content.includes('older than the raw business folders')).toBe(true);
  expect(content.includes('surface the staleness')).toBe(true);
  expect(content.includes('<strategy_path>/SOURCE.md')).toBe(true);
  expect(content.includes(OLD_BUSINESS_HIT)).toBe(false);
});

test('repo scan finds no legacy strategy hits outside fixtures and self', { timeout: 120000 }, () => {
  const hits: string[] = [];
  function walk(dir: string): void {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      const rel = path.relative(REPO_ROOT, full).replace(/\\/g, '/');
      if (rel === '.claude/hooks/tests/strategy-output-relocation.test.ts') {
        continue;
      }
      if (rel === '.claude/hooks/tests/fixtures' || rel.startsWith('.claude/hooks/tests/fixtures/')) {
        continue;
      }
      if (entry.isDirectory() && entry.name !== 'node_modules') {
        walk(full);
      } else if (entry.isFile()) {
        let fileContent: string;
        try {
          fileContent = fs.readFileSync(full, 'utf8');
        } catch {
          continue;
        }
        if (fileContent.includes(OLD_SPEC_HIT) || fileContent.includes(OLD_BUSINESS_HIT)) {
          hits.push(rel);
        }
      }
    }
  }
  walk(CLAUDE_DIR);
  expect(hits).toEqual([]);
});

test('existing handoff client wins over overlay for strategy binding (F1)', () => {
  const { producer } = loadStrategyTemplates();
  const report: ResolverReport = draftDistillWithExistingAndOverlay(producer, undefined);
  expect(report.status).toBe('RESOLVED');
  const expected: string = expectedDistilled('website', 'acme');
  expect(report.draft_handoff.inputs?.['client_slug']).toBe('acme');
  expect(report.draft_handoff.inputs?.['strategy_output_path']).toBe(expected);
  const clientField = report.resolved_fields.find((field) => field.key === 'client_slug');
  expect(clientField?.value).toBe('acme');
  expect(clientField?.source).toBe('existing_handoff');
  let threw = false;
  try {
    draftDistillWithExistingAndOverlay(producer, 'globex-corp');
  } catch (error) {
    threw = true;
    expect((error as Error).message.includes('STRATEGY_BINDING_CONFLICT')).toBe(true);
  }
  expect(threw).toBe(true);
});

test('concrete overlay overrides contribution template without client (F2)', () => {
  const template: string = loadInformationArchitectureTemplate();
  expect(template.includes('[workspace]')).toBe(true);
  expect(template.includes('[client_slug]')).toBe(true);
  const concrete: string = expectedDistilled('website', 'acme');
  const report: ResolverReport = draftConcreteOverlayOverTemplate(template, concrete);
  expect(report.status).toBe('RESOLVED');
  const value: unknown = report.draft_handoff.inputs?.['strategy_path'];
  expect(value).toBe(concrete);
  expectConcrete(value, 'concrete overlay F2');
});
