#!/usr/bin/env bun

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import yaml from 'js-yaml';

type Verdict = 'PASS' | 'FAIL';
type SourceTier = 'consensus' | 'ia_gap' | 'opportunity' | 'ia_extraction';
type HaltCode = 'SOURCE_MAP_MISSING' | 'UNBACKED_SECTION' | 'INVALID_SOURCE_TIER' | 'UNADDRESSED_CONSENSUS_SECTION';

interface ExpectedScenario {
  name: string;
  path: string;
  expect: Verdict;
  codes: HaltCode[];
  assert_hook_parse?: boolean;
}

interface ExpectedFile {
  scenarios: ExpectedScenario[];
}

interface Manifest {
  templates: Array<{
    template_type: string;
    wireframe_stem: string;
    status: 'pending' | 'in_progress' | 'complete' | 'failed';
  }>;
}

interface KeyedSection {
  name: string;
  section_key: string;
}

interface ResearchTemplate {
  consensus_sections: KeyedSection[];
  ia_gaps: KeyedSection[];
  opportunity_sections: KeyedSection[];
}

interface ResearchArtifact {
  templates: Record<string, ResearchTemplate>;
}

interface IaSectionsArtifact {
  templates: Record<string, { sections: KeyedSection[] }>;
}

interface SidecarSection {
  id: string;
  source_tier: string;
  source_name: string;
}

interface OmissionWaiver {
  section_id: string;
  source_tier: string;
  source_name: string;
  reason: string;
  template: string;
}

interface SourceMapSidecar {
  sections: SidecarSection[];
  omission_waivers: OmissionWaiver[];
}

interface GateResult {
  verdict: Verdict;
  codes: HaltCode[];
  details: string[];
}

interface FixtureResult {
  name: string;
  status: 'pass' | 'fail';
  message: string;
}

const fixtureRoot = '.claude/skills/arch-create-wireframe/test/section-traceability';
const sourceTiers = new Set<string>(['consensus', 'ia_gap', 'opportunity', 'ia_extraction']);

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T;
}

function readYaml<T>(path: string): T {
  return yaml.load(readFileSync(path, 'utf8')) as T;
}

function addCode(result: GateResult, code: HaltCode, detail: string): void {
  if (!result.codes.includes(code)) result.codes.push(code);
  result.details.push(`${code}: ${detail}`);
}

function sectionIdsFromMarkdown(path: string): string[] {
  const content = readFileSync(path, 'utf8');
  const sectionsMatch = content.match(/## Sections[^\n]*\n([\s\S]*?)(?=\n## |$)/i);
  if (!sectionsMatch) return [];
  return Array.from(sectionsMatch[1].matchAll(/^\s*(\d+)[.)]\s+(.+)$/gm))
    .map((match) => match[2].trim());
}

function assertHookParse(path: string): void {
  const content = readFileSync(path, 'utf8');
  const sectionsMatch = content.match(/## Sections[^\n]*\n([\s\S]*?)(?=\n## |$)/i);
  if (!sectionsMatch) throw new Error(`${path} missing ## Sections block`);
  const numberedItems = Array.from(sectionsMatch[1].matchAll(/^\s*(\d+)[.)]\s+(.+)$/gm));
  if (numberedItems.length === 0) throw new Error(`${path} has no numbered section items`);
  for (let index = 0; index < numberedItems.length; index++) {
    const expectedNumber = index + 1;
    const actualNumber = Number.parseInt(numberedItems[index][1], 10);
    const sectionId = numberedItems[index][2].trim();
    if (actualNumber !== expectedNumber) throw new Error(`${path} expected section ${expectedNumber}, got ${actualNumber}`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(sectionId)) throw new Error(`${path} invalid section id ${sectionId}`);
  }
}

function keyedSet(sections: KeyedSection[]): Set<string> {
  return new Set(sections.map((section) => section.section_key));
}

function sourceKeys(templateType: string, tier: SourceTier, research: ResearchArtifact, iaSections: IaSectionsArtifact): Set<string> {
  if (tier === 'consensus') return keyedSet(research.templates[templateType].consensus_sections);
  if (tier === 'ia_gap') return keyedSet(research.templates[templateType].ia_gaps);
  if (tier === 'opportunity') return keyedSet(research.templates[templateType].opportunity_sections);
  return keyedSet(iaSections.templates[templateType].sections);
}

function hasConsensusWaiver(sidecar: SourceMapSidecar, templateType: string, sectionKey: string): boolean {
  return sidecar.omission_waivers.some((waiver) =>
    waiver.template === templateType
    && waiver.source_tier === 'consensus'
    && waiver.source_name === sectionKey
    && waiver.section_id.trim().length > 0
    && waiver.reason.trim().length > 0
  );
}

function runGate(root: string, assertHookParser: boolean): GateResult {
  const result: GateResult = { verdict: 'PASS', codes: [], details: [] };
  const manifest = readYaml<Manifest>(join(root, 'manifest.yaml'));
  const research = readYaml<ResearchArtifact>(join(root, '_section-research.yaml'));
  const iaSections = readYaml<IaSectionsArtifact>(join(root, 'ia-sections.yaml'));
  const completedTemplates = manifest.templates.filter((entry) => entry.status === 'complete');

  for (const template of completedTemplates) {
    const sidecarPath = join(root, '_section-source-map', `${template.wireframe_stem}.yaml`);
    if (!existsSync(sidecarPath)) {
      addCode(result, 'SOURCE_MAP_MISSING', `${template.template_type}/${template.wireframe_stem} missing sidecar`);
      continue;
    }

    const publicPath = join(root, 'wireframes', `${template.wireframe_stem}.md`);
    if (assertHookParser) assertHookParse(publicPath);

    const publicSections = sectionIdsFromMarkdown(publicPath);
    const publicSectionSet = new Set(publicSections);
    const sidecar = readYaml<SourceMapSidecar>(sidecarPath);
    const sidecarRecords = new Map(sidecar.sections.map((section) => [section.id, section]));
    let templateHasBlockingFailure = false;

    for (const sectionId of publicSections) {
      if (!sidecarRecords.has(sectionId)) {
        templateHasBlockingFailure = true;
        addCode(result, 'UNBACKED_SECTION', `${template.template_type}/${template.wireframe_stem}.${sectionId} missing sidecar record`);
      }
    }

    for (const record of sidecar.sections) {
      if (!publicSectionSet.has(record.id)) {
        templateHasBlockingFailure = true;
        addCode(result, 'UNBACKED_SECTION', `${template.template_type}/${template.wireframe_stem}.${record.id} absent from public markdown`);
      }
      if (!sourceTiers.has(record.source_tier)) {
        templateHasBlockingFailure = true;
        addCode(result, 'INVALID_SOURCE_TIER', `${template.template_type}/${template.wireframe_stem}.${record.id} uses ${record.source_tier}`);
        continue;
      }
      const tier = record.source_tier as SourceTier;
      if (!sourceKeys(template.template_type, tier, research, iaSections).has(record.source_name)) {
        templateHasBlockingFailure = true;
        addCode(result, 'UNBACKED_SECTION', `${template.template_type}/${template.wireframe_stem}.${record.id} source_name ${record.source_name} unresolved`);
      }
    }

    if (templateHasBlockingFailure) continue;

    const coveredConsensusKeys = new Set(sidecar.sections
      .filter((record) => record.source_tier === 'consensus' && publicSectionSet.has(record.id))
      .map((record) => record.source_name));

    for (const consensusSection of research.templates[template.template_type].consensus_sections) {
      if (!coveredConsensusKeys.has(consensusSection.section_key) && !hasConsensusWaiver(sidecar, template.template_type, consensusSection.section_key)) {
        addCode(result, 'UNADDRESSED_CONSENSUS_SECTION', `${template.template_type}/${template.wireframe_stem}.${consensusSection.section_key} missing waiver`);
      }
    }
  }

  result.verdict = result.codes.length === 0 ? 'PASS' : 'FAIL';
  return result;
}

function sameCodes(actual: HaltCode[], expected: HaltCode[]): boolean {
  return JSON.stringify([...actual].sort()) === JSON.stringify([...expected].sort());
}

function runScenario(fixtureName: string, fixturePath: string, scenario: ExpectedScenario): FixtureResult {
  const scenarioRoot = join(fixturePath, scenario.path);
  const result = runGate(scenarioRoot, scenario.assert_hook_parse === true);
  const ok = result.verdict === scenario.expect && sameCodes(result.codes, scenario.codes);
  return {
    name: `${fixtureName}/${scenario.name}`,
    status: ok ? 'pass' : 'fail',
    message: ok ? '' : `expected ${scenario.expect} ${scenario.codes.join(',')}; got ${result.verdict} ${result.codes.join(',')} ${result.details.join('; ')}`
  };
}

function fixtureDirectories(): string[] {
  return readdirSync(fixtureRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => join(fixtureRoot, entry.name))
    .filter((path) => existsSync(join(path, 'expected.json')))
    .sort();
}

const results = fixtureDirectories().flatMap((fixturePath) => {
  const expected = readJson<ExpectedFile>(join(fixturePath, 'expected.json'));
  return expected.scenarios.map((scenario) => runScenario(basename(fixturePath), fixturePath, scenario));
});

const failed = results.filter((result) => result.status === 'fail');
for (const result of results) console.log(`${result.status.toUpperCase()} ${result.name}${result.message.length === 0 ? '' : ` - ${result.message}`}`);
if (failed.length > 0) throw new Error(`section traceability fixture failures: ${failed.map((result) => result.name).join(', ')}`);

console.log('[PASS] section traceability fixtures verified');
