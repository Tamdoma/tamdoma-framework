#!/usr/bin/env bun

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import yaml from 'js-yaml';

type Verdict = 'PASS' | 'FAIL';
type SourceTier = 'consensus' | 'ia_gap' | 'opportunity' | 'ia_extraction';
type HaltCode = 'SOURCE_MAP_MISSING' | 'UNBACKED_SECTION' | 'INVALID_SOURCE_TIER' | 'UNADDRESSED_CONSENSUS_SECTION';

interface ManifestUnit {
  unit_id: string;
  unit_type: string;
  path: string;
  template_type: string;
  wireframe_stem: string;
  status: 'pending' | 'in_progress' | 'complete' | 'failed';
}

interface Manifest {
  units: ManifestUnit[];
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

const sourceTiers = new Set<string>(['consensus', 'ia_gap', 'opportunity', 'ia_extraction']);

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

function runGate(manifestPath: string, outputDir: string, researchPath: string, iaPath: string): GateResult {
  const result: GateResult = { verdict: 'PASS', codes: [], details: [] };
  const manifest = readYaml<Manifest>(manifestPath);
  const units = manifest?.units;
  if (!Array.isArray(units)) throw new Error(`${manifestPath} missing required 'units' array`);
  const research = readYaml<ResearchArtifact>(researchPath);
  const iaSections = readYaml<IaSectionsArtifact>(iaPath);
  const completedUnits = units.filter((entry) => entry.status === 'complete');

  for (const unit of completedUnits) {
    const sidecarPath = join(outputDir, '_section-source-map', `${unit.wireframe_stem}.yaml`);
    if (!existsSync(sidecarPath)) {
      addCode(result, 'SOURCE_MAP_MISSING', `${unit.template_type}/${unit.wireframe_stem} missing sidecar`);
      continue;
    }

    const publicPath = join(outputDir, 'wireframes', `${unit.wireframe_stem}.md`);
    const publicSections = sectionIdsFromMarkdown(publicPath);
    const publicSectionSet = new Set(publicSections);
    const sidecar = readYaml<SourceMapSidecar>(sidecarPath);
    const sidecarRecords = new Map(sidecar.sections.map((section) => [section.id, section]));
    let unitHasBlockingFailure = false;

    for (const sectionId of publicSections) {
      if (!sidecarRecords.has(sectionId)) {
        unitHasBlockingFailure = true;
        addCode(result, 'UNBACKED_SECTION', `${unit.template_type}/${unit.wireframe_stem}.${sectionId} missing sidecar record`);
      }
    }

    for (const record of sidecar.sections) {
      if (!publicSectionSet.has(record.id)) {
        unitHasBlockingFailure = true;
        addCode(result, 'UNBACKED_SECTION', `${unit.template_type}/${unit.wireframe_stem}.${record.id} absent from public markdown`);
      }
      if (!sourceTiers.has(record.source_tier)) {
        unitHasBlockingFailure = true;
        addCode(result, 'INVALID_SOURCE_TIER', `${unit.template_type}/${unit.wireframe_stem}.${record.id} uses ${record.source_tier}`);
        continue;
      }
      const tier = record.source_tier as SourceTier;
      if (!sourceKeys(unit.template_type, tier, research, iaSections).has(record.source_name)) {
        unitHasBlockingFailure = true;
        addCode(result, 'UNBACKED_SECTION', `${unit.template_type}/${unit.wireframe_stem}.${record.id} source_name ${record.source_name} unresolved`);
      }
    }

    if (unitHasBlockingFailure) continue;

    const coveredConsensusKeys = new Set(sidecar.sections
      .filter((record) => record.source_tier === 'consensus' && publicSectionSet.has(record.id))
      .map((record) => record.source_name));

    for (const consensusSection of research.templates[unit.template_type].consensus_sections) {
      if (!coveredConsensusKeys.has(consensusSection.section_key) && !hasConsensusWaiver(sidecar, unit.template_type, consensusSection.section_key)) {
        addCode(result, 'UNADDRESSED_CONSENSUS_SECTION', `${unit.template_type}/${unit.wireframe_stem}.${consensusSection.section_key} missing waiver`);
      }
    }
  }

  result.verdict = result.codes.length === 0 ? 'PASS' : 'FAIL';
  return result;
}

const usage = 'usage: verify-section-traceability.ts --manifest <path> --output <dir> --research <path> --ia <path> [--json]';

function parseArgs(argv: string[]): { flags: Record<string, string>; json: boolean } {
  const flags: Record<string, string> = {};
  let json = false;
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (arg === '--json') {
      json = true;
      continue;
    }
    if (!arg.startsWith('--')) throw new Error(`unexpected argument: ${arg}`);
    const value = argv[index + 1];
    if (value === undefined) throw new Error(`missing value for ${arg}`);
    flags[arg.slice(2)] = value;
    index++;
  }
  return { flags, json };
}

if (import.meta.main) {
  let parsed: { flags: Record<string, string>; json: boolean };
  try {
    parsed = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    console.error(usage);
    process.exit(2);
  }
  for (const flag of ['manifest', 'output', 'research', 'ia']) {
    if (parsed.flags[flag] === undefined) {
      console.error(`missing required flag --${flag}`);
      console.error(usage);
      process.exit(2);
    }
  }
  let result: GateResult;
  try {
    result = runGate(parsed.flags.manifest, parsed.flags.output, parsed.flags.research, parsed.flags.ia);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(2);
  }
  if (parsed.json) {
    console.log(JSON.stringify({ verdict: result.verdict, codes: result.codes, details: result.details }));
  } else if (result.verdict === 'PASS') {
    console.log('[PASS] section traceability verified');
  } else {
    for (const detail of result.details) console.log(`[FAIL] ${detail}`);
  }
  process.exit(result.verdict === 'PASS' ? 0 : 1);
}
