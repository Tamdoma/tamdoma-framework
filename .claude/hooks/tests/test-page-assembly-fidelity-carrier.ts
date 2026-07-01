#!/usr/bin/env bun

import * as fs from 'fs';
import { resolveInRepo } from '../infrastructure/paths';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  \u2713 ${name}`);
  } catch (e) {
    failed++;
    console.log(`  \u2717 ${name}`);
    console.log(`    Error: ${(e as Error).message}`);
  }
}

function assertContains(haystack: string, needle: string, msg: string): void {
  if (!haystack.includes(needle)) {
    throw new Error(`${msg}: expected file to contain ${JSON.stringify(needle)}`);
  }
}

function assertNotContains(haystack: string, needle: string, msg: string): void {
  if (haystack.includes(needle)) {
    throw new Error(`${msg}: expected file not to contain ${JSON.stringify(needle)}`);
  }
}

function assertPageAssemblyHasChosenVariant(blueprint: string): void {
  const start = blueprint.indexOf('  - name: development-page-assembly');
  const end = blueprint.indexOf('  - name: development-render-verify', start);
  const pageAssemblyPhase = blueprint.slice(start, end);
  assertContains(pageAssemblyPhase, '      chosen_variant_path: /.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/final.html', 'Page assembly phase must declare chosen_variant_path');
}

function readRepoFile(...segments: string[]): string {
  return fs.readFileSync(resolveInRepo(...segments), 'utf8');
}

console.log('Page Assembly Fidelity Carrier Tests');
console.log('====================================');
console.log('');

const prep = readRepoFile('.claude', 'skills', 'dev-build-astro', 'subroutines', 'prep', 'compute-batch-assignments.md');
const batch = readRepoFile('.claude', 'skills', 'dev-build-astro', 'subroutines', 'batch', 'page-assembly-batch.md');
const devBuildAstro = readRepoFile('.claude', 'skills', 'dev-build-astro', 'SKILL.md');
const pageAssembly = readRepoFile('.claude', 'skills', 'dev-build-astro', 'subroutines', 'phases', 'page-assembly.md');
const handoffSchema = readRepoFile('.claude', 'workflow', 'orchestrator', 'handoff-schema.md');
const blueprints = [
  readRepoFile('.claude', 'workspaces', 'website', 'blueprints', 'local-business-website.md'),
  readRepoFile('.claude', 'workspaces', 'website', 'blueprints', 'national-brand-website.md'),
  readRepoFile('.claude', 'workspaces', 'website', 'blueprints', 'ecommerce-website.md'),
  readRepoFile('.claude', 'workspaces', 'landing-pages', 'blueprints', 'advertising-landing-page.md')
];

test('prep contract carries HOME resolver source and CUSTOM page-mockup sources by page_id', () => {
  assertContains(prep, 'page_id', 'Prep must own page identity');
  assertContains(prep, 'When the incoming page-assembly handoff has a `canonical` `fidelity_sources` entry, carry it to the HOME page row.', 'Prep must carry HOME source from resolver');
  assertContains(prep, '/.spec/workspaces/[workspace]/deliverables/design/page-mockups/[project]/', 'Prep must name page-mockups directory');
  assertContains(prep, 'page_fidelity_sources:', 'Prep must write page_fidelity_sources carrier');
  assertContains(prep, 'HALT: PAGE_ASSEMBLY_FIDELITY_CUSTOM_UNREACHED', 'Prep must halt when CUSTOM mockup is present but unreached');
  assertContains(prep, 'HALT: PAGE_ASSEMBLY_FIDELITY_DUPLICATE_CANONICAL', 'Prep must halt on duplicate canonical page source');
});

test('batch contract feeds only the current page fidelity source into inline page assembly', () => {
  assertContains(batch, 'page_fidelity_sources = batch.page_fidelity_sources || {}', 'Batch must read page_fidelity_sources');
  assertContains(batch, 'page_fidelity_source = page_fidelity_sources[page_id]', 'Batch must select by current page_id');
  assertContains(batch, 'fidelity_sources = [page_fidelity_source]', 'Batch must pass handoff-level fidelity_sources inline');
  assertContains(batch, 'Pages without a `page_fidelity_sources` entry execute the original no-fidelity path', 'Batch must keep no-mockup path inert');
});

test('page assembly and schema prose include HOME coverage and page_id authority', () => {
  assertContains(pageAssembly, 'HOME, CUSTOM, and named-template pages', 'Page assembly gate must include HOME');
  assertContains(handoffSchema, 'page_id', 'Schema prose must document page_id');
  assertContains(handoffSchema, 'structured entries `[{path, authority, surface, page_id}]`', 'Top-level schema row must include page_id for page assembly');
  assertNotContains(handoffSchema, 'structured entries `[{path, authority, surface}]`', 'Top-level schema row must not advertise the stale page assembly shape');
  assertContains(handoffSchema, 'One canonical source per `(surface, page_id)` pair', 'Schema prose must enforce page_id canonical uniqueness');
});

test('page assembly phase declares chosen variant input on mockup-bearing blueprints', () => {
  assertContains(devBuildAstro, '- key: chosen_variant_path', 'dev-build-astro manifest must declare chosen_variant_path');
  for (const blueprint of blueprints) {
    assertContains(blueprint, '  - name: development-page-assembly', 'Blueprint must contain page assembly phase');
    assertPageAssemblyHasChosenVariant(blueprint);
  }
});

console.log('');
console.log(`Results: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
