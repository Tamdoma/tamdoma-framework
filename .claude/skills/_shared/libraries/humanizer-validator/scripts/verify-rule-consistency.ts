#!/usr/bin/env bun

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import yaml from 'js-yaml';
import type { RuleAdapter } from './lib/types';

interface ContractMetadata {
  rule_id: string;
  severity: string;
  binds_to_pass: number;
  threshold: { state: string; per_thousand_words?: number; per_paragraph?: number };
}

interface IndexRule {
  rule_id: string;
  severity: string;
  binds_to_pass: number;
  threshold: { state: string };
}

interface IndexYaml {
  rules: IndexRule[];
}

interface ConsistencyOverrides {
  indexPath?: string;
  adapterPaths: Map<string, string>;
}

interface ExpectedDrift {
  error: string;
}

const contractRoot = '.claude/skills/_shared/libraries/humanizer-contract';
const adapterRoot = '.claude/skills/_shared/libraries/humanizer-validator/kit/rules';
const blockingRuleIds = [
  'chatbot-artifacts',
  'knowledge-cutoff',
  'em-dash',
  'banned-words',
  'formulaic-sentences',
  'promotional-tone',
  'vague-attribution',
  'hedging',
  'formatting-tells'
];

function readFrontmatter(path: string): ContractMetadata {
  const source = readFileSync(path, 'utf8');
  const block = source.split('---')[1];
  return yaml.load(block) as ContractMetadata;
}

function readAdapter(ruleId: string, overrides: ConsistencyOverrides): RuleAdapter {
  const path = overrides.adapterPaths.get(ruleId) ?? join(adapterRoot, `${ruleId}.yaml`);
  return yaml.load(readFileSync(path, 'utf8')) as RuleAdapter;
}

function readIndex(path: string): IndexYaml {
  const source = readFileSync(path, 'utf8');
  const block = source.split('```yaml')[1].split('```')[0];
  return yaml.load(block) as IndexYaml;
}

function assertConsistent(overrides: ConsistencyOverrides): void {
  const index = readIndex(overrides.indexPath ?? join(contractRoot, 'INDEX.md'));
  const ruleIds = overrides.indexPath ? index.rules.map((rule) => rule.rule_id) : blockingRuleIds;
  for (const ruleId of ruleIds) {
    const contract = readFrontmatter(join(contractRoot, 'rules', `${ruleId}.md`));
    const adapter = readAdapter(ruleId, overrides);
    const indexRule = index.rules.find((rule) => rule.rule_id === ruleId);
    if (!indexRule) throw new Error(`INDEX missing ${ruleId}`);
    if (adapter.contract_source !== `.claude/skills/_shared/libraries/humanizer-contract/rules/${ruleId}.md`) {
      throw new Error(`adapter contract_source mismatch for ${ruleId}`);
    }
    for (const surface of [adapter, indexRule]) {
      if (surface.severity !== contract.severity) throw new Error(`severity mismatch for ${ruleId}`);
      if (surface.binds_to_pass !== contract.binds_to_pass) throw new Error(`pass mismatch for ${ruleId}`);
      if (surface.threshold.state !== contract.threshold.state) throw new Error(`threshold state mismatch for ${ruleId}`);
    }
    if (adapter.threshold.per_thousand_words !== contract.threshold.per_thousand_words) {
      throw new Error(`per_thousand_words mismatch for ${ruleId}`);
    }
    if (adapter.threshold.per_paragraph !== contract.threshold.per_paragraph) {
      throw new Error(`per_paragraph mismatch for ${ruleId}`);
    }
  }
}

function readExpectedDrift(path: string): ExpectedDrift {
  return JSON.parse(readFileSync(join(path, 'expected-error.json'), 'utf8')) as ExpectedDrift;
}

function assertDriftFixture(path: string): void {
  const expected = readExpectedDrift(path);
  const indexPath = join(path, 'INDEX.md');
  const adapterPath = join(path, 'em-dash.yaml');
  const overrides: ConsistencyOverrides = {
    ...(existsSync(indexPath) ? { indexPath } : {}),
    adapterPaths: existsSync(adapterPath) ? new Map([['em-dash', adapterPath]]) : new Map()
  };

  try {
    assertConsistent(overrides);
  } catch (error) {
    if (error instanceof Error && error.message.includes(expected.error)) return;
    throw error;
  }

  throw new Error(`drift fixture ${path} did not fail with ${expected.error}`);
}

function assertDriftFixtures(): void {
  const fixtureRoot = '.claude/skills/_shared/libraries/humanizer-validator/kit/fixtures/drift';
  const required = ['index-vs-rule', 'adapter-vs-rule', 'adapter-bad-contract-source'];
  const actual = new Set(readdirSync(fixtureRoot));
  for (const fixture of required) {
    if (!actual.has(fixture)) throw new Error(`missing drift fixture ${fixture}`);
    assertDriftFixture(join(fixtureRoot, fixture));
  }
}

assertConsistent({ adapterPaths: new Map() });
assertDriftFixtures();
console.log('PASS rule consistency');
