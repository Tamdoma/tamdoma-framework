import { existsSync, readdirSync, readFileSync, statSync, type Dirent, type Stats } from 'node:fs';
import { join, relative } from 'node:path';
import { load } from 'js-yaml';
import { extractMarkdownBody } from '../../_shared/libraries/humanizer-validator/scripts/lib/markdown-body';
import { ValidatorHalt } from '../../_shared/libraries/humanizer-validator/scripts/lib/types';

export const BELOW_TARGET_FRACTION = 0.6;

export const CONTENT_DEPTH_FLOORS: Record<string, number> = {
  'core-homepage': 840,
  'core-about': 600,
  'core-contact': 420,
  'legal-page': 0,
  'service-page': 780,
  'location-page': 780,
  'solution-page': 1200,
  'industry-page': 960,
  'resource-page': 900,
  'case-study-page': 720,
  'core-pricing': 600,
  'product-page': 480,
  'category-page': 240,
  'buying-guide': 1800,
  'comparison-page': 1500,
  'commerce-functional': 180
};

export interface Advisory {
  file: string;
  rule: 'content-depth';
  severity: 'advisory';
  actual_word_count: number;
  effective_floor: number;
  floor_source: 'target_word_count' | 'page_type_constant';
  floor_fallback_reason: 'n/a' | 'no_unit_specs_path' | 'no_spec_match' | 'null_target_word_count';
  unit_id: string | null;
  unit_type: string | null;
  evidence: string;
}

export type ContentOrigin = 'authored' | 'preserved' | 'unknown';

export interface UnitSpec {
  unit_id: string;
  unit_type: string;
  content_origin: ContentOrigin;
  output_relpath: string;
  inputs: {
    seo: {
      title: string;
      description: string;
    };
    voice: {
      vocabulary: {
        use: string[];
      };
    } | null;
    target_word_count: number | null;
  };
}

interface UnitSpecCandidate {
  unit_id?: string;
  unit_type?: string;
  content_origin?: string;
  output_relpath?: string;
  inputs?: {
    seo?: {
      title?: unknown;
      description?: unknown;
    };
    voice?: unknown;
    target_word_count?: number | null;
  };
}

interface DepthFloor {
  effective_floor: number;
  floor_source: Advisory['floor_source'];
  floor_fallback_reason: Advisory['floor_fallback_reason'];
  unit_id: string | null;
  unit_type: string | null;
  evidence_prefix: string;
}

const OUTPUT_DIRECTORY_UNIT_TYPES = new Map<string, string>([
  ['legal-pages', 'legal-page'],
  ['service-pages', 'service-page'],
  ['location-pages', 'location-page'],
  ['solution-pages', 'solution-page'],
  ['industry-pages', 'industry-page'],
  ['resource-pages', 'resource-page'],
  ['case-study-pages', 'case-study-page'],
  ['pricing-pages', 'core-pricing'],
  ['product-pages', 'product-page'],
  ['category-pages', 'category-page'],
  ['buying-guides', 'buying-guide'],
  ['comparison-pages', 'comparison-page'],
  ['commerce-functional', 'commerce-functional']
]);

export function buildSpecIndex(unitSpecsPath: string): Map<string, UnitSpec> {
  if (!existsSync(unitSpecsPath)) throw new ValidatorHalt('MISSING_INPUT', `Unit specs path not found: ${unitSpecsPath}`);
  if (!statDirectory(unitSpecsPath).isDirectory()) throw new ValidatorHalt('INVALID_UNIT_SPECS', `Unit specs path must be a directory: ${unitSpecsPath}`);
  const specFiles = readSpecEntries(unitSpecsPath)
    .filter((entry) => entry.isFile() && isUnitSpecFile(entry.name))
    .map((entry) => join(unitSpecsPath, entry.name))
    .sort();
  if (specFiles.length === 0) throw new ValidatorHalt('INVALID_UNIT_SPECS', `No unit spec YAML files found under: ${unitSpecsPath}`);
  return new Map(specFiles.map((filePath) => {
    const spec = readUnitSpec(filePath);
    return [normalizeRelpath(spec.output_relpath), spec] as const;
  }));
}

function statDirectory(unitSpecsPath: string): Stats {
  try {
    return statSync(unitSpecsPath);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new ValidatorHalt('INVALID_UNIT_SPECS', `Failed to read unit specs path: ${unitSpecsPath}: ${message}`);
  }
}

function readSpecEntries(unitSpecsPath: string): Array<Dirent<string>> {
  try {
    return readdirSync(unitSpecsPath, { withFileTypes: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new ValidatorHalt('INVALID_UNIT_SPECS', `Failed to read unit specs path: ${unitSpecsPath}: ${message}`);
  }
}

export function validateContentDepth(filePath: string, contentRoot: string, specIndex: Map<string, UnitSpec>, unitSpecsPath?: string): Advisory[] {
  const outputRelpath = normalizeRelpath(relative(contentRoot, filePath));
  const spec = specIndex.get(outputRelpath) ?? null;
  const floor = resolveDepthFloor(outputRelpath, spec, unitSpecsPath);
  if (floor === null) return [];

  const actualWordCount = countBodyWords(filePath);
  if (actualWordCount >= floor.effective_floor) return [];

  return [{
    file: filePath,
    rule: 'content-depth',
    severity: 'advisory',
    actual_word_count: actualWordCount,
    effective_floor: floor.effective_floor,
    floor_source: floor.floor_source,
    floor_fallback_reason: floor.floor_fallback_reason,
    unit_id: floor.unit_id,
    unit_type: floor.unit_type,
    evidence: `${floor.evidence_prefix}; output_relpath: ${outputRelpath}; actual words ${actualWordCount} below floor ${floor.effective_floor}`
  }];
}

export function resolveMatchedUnitSpec(filePath: string, contentRoot: string, specIndex: Map<string, UnitSpec>): { outputRelpath: string; spec: UnitSpec } {
  const outputRelpath = normalizeRelpath(relative(contentRoot, filePath));
  const spec = specIndex.get(outputRelpath) ?? null;
  if (spec === null) throw new ValidatorHalt('INVALID_UNIT_SPECS', `No unit spec matched output_relpath: ${outputRelpath}`);
  return { outputRelpath, spec };
}

function readUnitSpec(filePath: string): UnitSpec {
  const parsed = parseUnitSpecYaml(filePath);
  if (typeof parsed.unit_id !== 'string') throw new ValidatorHalt('INVALID_UNIT_SPECS', `Unit spec missing string unit_id: ${filePath}`);
  if (typeof parsed.unit_type !== 'string') throw new ValidatorHalt('INVALID_UNIT_SPECS', `Unit spec missing string unit_type: ${filePath}`);
  if (typeof parsed.output_relpath !== 'string') throw new ValidatorHalt('INVALID_UNIT_SPECS', `Unit spec missing string output_relpath: ${filePath}`);
  if (!parsed.inputs) throw new ValidatorHalt('INVALID_UNIT_SPECS', `Unit spec missing inputs object: ${filePath}`);
  if (typeof parsed.inputs.seo !== 'object' || parsed.inputs.seo === null) throw new ValidatorHalt('INVALID_UNIT_SPECS', `Unit spec missing inputs.seo object: ${filePath}`);
  if (typeof parsed.inputs.seo.title !== 'string') throw new ValidatorHalt('INVALID_UNIT_SPECS', `Unit spec missing string inputs.seo.title: ${filePath}`);
  if (typeof parsed.inputs.seo.description !== 'string') throw new ValidatorHalt('INVALID_UNIT_SPECS', `Unit spec missing string inputs.seo.description: ${filePath}`);
  const targetWordCount = parsed.inputs.target_word_count;
  if (targetWordCount !== null && typeof targetWordCount !== 'number') {
    throw new ValidatorHalt('INVALID_UNIT_SPECS', `Unit spec target_word_count must be number or null: ${filePath}`);
  }
  return {
    unit_id: parsed.unit_id,
    unit_type: parsed.unit_type,
    content_origin: parseContentOrigin(parsed.content_origin, filePath),
    output_relpath: parsed.output_relpath,
    inputs: {
      seo: {
        title: parsed.inputs.seo.title,
        description: parsed.inputs.seo.description
      },
      voice: parseVoice(parsed.inputs.voice, filePath),
      target_word_count: targetWordCount
    }
  };
}

function parseVoice(value: unknown, filePath: string): UnitSpec['inputs']['voice'] {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'object' || Array.isArray(value)) {
    throw new ValidatorHalt('INVALID_UNIT_SPECS', `Unit spec inputs.voice must be an object or null: ${filePath}`);
  }
  const vocabulary = (value as { vocabulary?: unknown }).vocabulary;
  if (vocabulary === undefined) return { vocabulary: { use: [] } };
  if (typeof vocabulary !== 'object' || vocabulary === null || Array.isArray(vocabulary)) {
    throw new ValidatorHalt('INVALID_UNIT_SPECS', `Unit spec inputs.voice.vocabulary must be an object: ${filePath}`);
  }
  const use = (vocabulary as { use?: unknown }).use;
  if (!Array.isArray(use) || !use.every((entry) => typeof entry === 'string')) {
    throw new ValidatorHalt('INVALID_UNIT_SPECS', `Unit spec inputs.voice.vocabulary.use must be an array of strings: ${filePath}`);
  }
  return { vocabulary: { use } };
}

function parseContentOrigin(value: string | undefined, filePath: string): ContentOrigin {
  if (value === undefined) return 'unknown';
  if (value === 'authored' || value === 'preserved') return value;
  throw new ValidatorHalt('INVALID_UNIT_SPECS', `Unit spec content_origin must be authored or preserved: ${filePath}`);
}

function parseUnitSpecYaml(filePath: string): UnitSpecCandidate {
  try {
    const parsed = load(readFileSync(filePath, 'utf8')) as UnitSpecCandidate | null;
    if (parsed === null || typeof parsed !== 'object') throw new ValidatorHalt('INVALID_UNIT_SPECS', `Unit spec YAML must be an object: ${filePath}`);
    return parsed;
  } catch (error) {
    if (error instanceof ValidatorHalt) throw error;
    const message = error instanceof Error ? error.message : String(error);
    throw new ValidatorHalt('INVALID_UNIT_SPECS', `Failed to parse unit spec YAML: ${filePath}: ${message}`);
  }
}

function resolveDepthFloor(outputRelpath: string, spec: UnitSpec | null, unitSpecsPath?: string): DepthFloor | null {
  if (spec && typeof spec.inputs.target_word_count === 'number') {
    return {
      effective_floor: Math.ceil(BELOW_TARGET_FRACTION * spec.inputs.target_word_count),
      floor_source: 'target_word_count',
      floor_fallback_reason: 'n/a',
      unit_id: spec.unit_id,
      unit_type: spec.unit_type,
      evidence_prefix: `target_word_count ${spec.inputs.target_word_count} at ${BELOW_TARGET_FRACTION} floor`
    };
  }

  const inferredUnitType = spec?.unit_type ?? inferUnitType(outputRelpath);
  if (inferredUnitType === null || !hasDepthFloor(inferredUnitType)) return null;

  const floorFallbackReason = fallbackReason(spec, unitSpecsPath);
  return {
    effective_floor: CONTENT_DEPTH_FLOORS[inferredUnitType],
    floor_source: 'page_type_constant',
    floor_fallback_reason: floorFallbackReason,
    unit_id: spec?.unit_id ?? null,
    unit_type: spec?.unit_type ?? null,
    evidence_prefix: evidencePrefix(floorFallbackReason, inferredUnitType)
  };
}

function fallbackReason(spec: UnitSpec | null, unitSpecsPath?: string): Advisory['floor_fallback_reason'] {
  if (!unitSpecsPath) return 'no_unit_specs_path';
  if (spec === null) return 'no_spec_match';
  return 'null_target_word_count';
}

function evidencePrefix(reason: Advisory['floor_fallback_reason'], inferredUnitType: string): string {
  if (reason === 'no_unit_specs_path') return `unit_specs_path omitted; constant floor for ${inferredUnitType}`;
  if (reason === 'no_spec_match') return `no unit spec matched; constant floor for inferred ${inferredUnitType}`;
  return `target_word_count null; constant floor for ${inferredUnitType}`;
}

function countBodyWords(filePath: string): number {
  const source = readFileSync(filePath, 'utf8');
  const body = extractMarkdownBody(source).body.trim();
  return body.length === 0 ? 0 : body.split(/\s+/).length;
}

function inferUnitType(outputRelpath: string): string | null {
  const [directory, filename] = outputRelpath.split('/');
  const stem = filename?.replace(/\.md$/, '') ?? '';
  if (directory === 'core-pages') return inferCoreUnitType(stem);
  return OUTPUT_DIRECTORY_UNIT_TYPES.get(directory) ?? null;
}

function inferCoreUnitType(stem: string): string | null {
  if (stem === 'home' || stem === 'homepage' || stem === 'index') return 'core-homepage';
  if (stem === 'about') return 'core-about';
  if (stem === 'contact') return 'core-contact';
  if (stem === 'pricing') return 'core-pricing';
  if (stem === 'privacy' || stem === 'terms') return 'legal-page';
  return null;
}

function hasDepthFloor(unitType: string): boolean {
  return Object.prototype.hasOwnProperty.call(CONTENT_DEPTH_FLOORS, unitType) && CONTENT_DEPTH_FLOORS[unitType] > 0;
}

function isUnitSpecFile(filename: string): boolean {
  return filename.endsWith('.yaml') && filename !== 'internal-links.yaml' && !filename.startsWith('_');
}

export function normalizeRelpath(path: string): string {
  return path.replace(/\\/g, '/');
}
