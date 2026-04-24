#!/usr/bin/env bun
/**
 * Skill Dependencies Generator
 *
 * Generates skill-dependencies.yaml from the canonical skill registry contract
 * surface and preserves manual dependency metadata on regeneration.
 */

import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { getSkillContract, getSkillRegistry, invalidateCache } from '../../hooks/infrastructure/skill-registry';
import type { SkillContract } from '../../hooks/types/contracts';

const OUTPUT_PATH: string = path.join(process.cwd(), '.claude', 'workflow', 'skill-dependencies.yaml');

interface ExistingProducerEntry {
  producer_skill?: string;
  output_path_pattern?: string | null;
  format?: string;
  description?: string;
  fallback_option?: string;
  fallback_description?: string;
  prerequisite?: string;
  note?: string;
  canonical_paths?: string[];
  shared_business_mode?: string;
  resolver_skip?: boolean;
  [key: string]: unknown;
}

interface ExistingDeps {
  schema_version?: number;
  version?: string;
  last_updated?: string;
  input_producers?: Record<string, ExistingProducerEntry>;
  [key: string]: unknown;
}

function loadExistingDeps(): ExistingDeps {
  try {
    if (!fs.existsSync(OUTPUT_PATH)) return {};

    const content = fs.readFileSync(OUTPUT_PATH, 'utf8');
    const yamlContent = content.replace(/^#[^\n]*\n/gm, '');
    return (yaml.load(yamlContent) as ExistingDeps) || {};
  } catch (e) {
    console.error(`Error loading existing deps: ${(e as Error).message}`);
    return {};
  }
}

function generateYaml(contracts: SkillContract[], existingDeps: ExistingDeps): string {
  const output: Record<string, unknown> = {
    schema_version: existingDeps.schema_version || 2,
    version: existingDeps.version || '1.0.0',
    last_updated: new Date().toISOString().split('T')[0]
  };

  const existingProducers = existingDeps.input_producers || {};
  const inputProducers: Record<string, Record<string, unknown>> = {};

  for (const contract of contracts) {
    for (const produce of contract.produces || []) {
      if (!produce.key) continue;

      inputProducers[produce.key] = {
        producer_skill: contract.name,
        output_path_pattern: produce.output_path_pattern || null
      };

      if (produce.format) inputProducers[produce.key].format = produce.format;
      if (produce.description) inputProducers[produce.key].description = produce.description;

      const existing = existingProducers[produce.key];
      if (existing) {
        if (!produce.description && existing.description) inputProducers[produce.key].description = existing.description;
        if (existing.fallback_option) inputProducers[produce.key].fallback_option = existing.fallback_option;
        if (existing.fallback_description) inputProducers[produce.key].fallback_description = existing.fallback_description;
        if (existing.prerequisite) inputProducers[produce.key].prerequisite = existing.prerequisite;
        if (existing.note) inputProducers[produce.key].note = existing.note;
        if (existing.canonical_paths) inputProducers[produce.key].canonical_paths = existing.canonical_paths;
        if (existing.shared_business_mode) inputProducers[produce.key].shared_business_mode = existing.shared_business_mode;
        if (existing.resolver_skip) inputProducers[produce.key].resolver_skip = existing.resolver_skip;
      }
    }
  }

  for (const [key, entry] of Object.entries(existingProducers)) {
    if (!inputProducers[key]) {
      inputProducers[key] = entry;
    }
  }

  output.input_producers = inputProducers;

  return yaml.dump(output, {
    lineWidth: 120,
    noRefs: true,
    sortKeys: (a: string, b: string) => {
      const order = ['schema_version', 'version', 'last_updated', 'input_producers'];
      const indexA = order.indexOf(a);
      const indexB = order.indexOf(b);
      if (indexA !== -1 && indexB !== -1) return indexA - indexB;
      if (indexA !== -1) return -1;
      if (indexB !== -1) return 1;
      return a.localeCompare(b);
    }
  });
}

function collectSkillContracts(): { registry: ReturnType<typeof getSkillRegistry>; contracts: SkillContract[] } {
  invalidateCache();
  const registry = getSkillRegistry();
  const contracts = registry.skills
    .map(skill => getSkillContract(skill.name))
    .filter((contract): contract is SkillContract => contract !== null);

  return { registry, contracts };
}

function main(): void {
  console.log('Skill Dependencies Generator');
  console.log('============================');
  console.log('');

  const { registry, contracts } = collectSkillContracts();
  console.log(`Found ${registry.skills.length} registered skills`);

  const producesCount = contracts.reduce((count, contract) => {
    return count + (contract.produces?.filter(produce => Boolean(produce.key)).length || 0);
  }, 0);
  console.log(`Found ${producesCount} produces entries`);

  const existingDeps = loadExistingDeps();
  const existingCount = Object.keys(existingDeps.input_producers || {}).length;
  console.log(`Existing dependencies: ${existingCount}`);

  const header = `# GENERATED FILE - DO NOT EDIT MANUALLY
# Generated by: .claude/workflow/scripts/generate-skill-deps.ts
# Run: bun run generate:deps
#
# This file maps handoff.inputs keys to their producer skills.
# Manual fields (description, fallback_option, prerequisite, note, canonical_paths,
# shared_business_mode, resolver_skip) are preserved on regeneration.

`;

  const yamlContent = generateYaml(contracts, existingDeps);
  const finalContent = header + yamlContent;

  fs.writeFileSync(OUTPUT_PATH, finalContent);
  console.log('');
  console.log(`Generated ${OUTPUT_PATH}`);

  const parsed = yaml.load(yamlContent) as ExistingDeps;
  const finalCount = parsed.input_producers ? Object.keys(parsed.input_producers).length : 0;
  console.log(`Total entries: ${finalCount}`);
}

if (require.main === module) {
  main();
}

export { collectSkillContracts, generateYaml, loadExistingDeps };
