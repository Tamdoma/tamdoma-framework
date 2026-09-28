import { existsSync, readFileSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';

import { loadSatelliteTokens } from '../../../workspaces/seo/satellite-network/lib/satellite-tokens.mjs';
import { planImageSlots } from '../../arch-plan-satellite-network/scripts/slot-planner.ts';
import { buildImageModel, readJson } from '../libraries/build-image-model.mjs';

const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const validatePersona = ajv.compile(readSchema('.claude/skills/arch-define-entity/data/persona.schema.json'));
const validatePageSchema = ajv.compile(readSchema('.claude/skills/arch-discover-page-schema/schema.schema.json'));
const validateSlotPlan = ajv.compile(readSchema('.claude/skills/design-bootstrap-image-slots/schemas/slot-plan.schema.json'));

export async function loadModel(inputs) {
  await assertInputContract(inputs);

  const persona = await readJson(inputs.persona_path);
  assertSchema(validatePersona, persona, 'PERSONA_SCHEMA_DRIFT');
  const pageSchema = await readJson(inputs.page_schema_path);
  assertSchema(validatePageSchema, pageSchema, 'PAGE_SCHEMA_DRIFT');
  const designTokens = loadSatelliteTokens(await readFile(inputs.design_tokens_path, 'utf8'), inputs.design_tokens_path);

  const slotPlan = inputs.svg_only === true ? { pages: [] } : await loadSlotPlan(inputs, persona, pageSchema);

  const promptComponents = await readJson('.claude/skills/design-bootstrap-image-slots/data/prompt-components.json');
  const logoVersion = await readJson('.claude/shared/logo-templates/version.json');
  const backgroundVersion = await readJson('.claude/shared/background-patterns/version.json');
  const libraryVersions = {
    'logo-templates': logoVersion.version,
    'background-patterns': backgroundVersion.version
  };

  await assertLibraryVersionsMatch(inputs.output_path, libraryVersions);

  return buildImageModel({
    persona,
    pageSchema,
    designTokens,
    geography: inputs.geography,
    slotPlan,
    promptComponents,
    libraryVersions
  });
}

export function imageBootstrapInputsFromArgs(args) {
  const [persona_path, page_schema_path, design_tokens_path, geography, output_path] = args;
  return { persona_path, page_schema_path, design_tokens_path, geography, output_path };
}

export async function readExistingManifest(path) {
  return JSON.parse(await readFile(path, 'utf8'));
}

export async function loadHandoff(handoffPath) {
  const handoff = await readHandoffJson(handoffPath);
  if (!isRecord(handoff) || handoff.$schema !== 'handoff-v1' || !isRecord(handoff.inputs)) {
    throw new Error('HALT: INVALID_HANDOFF: expected $schema handoff-v1');
  }
  if (Object.hasOwn(handoff, 'subroutines') && !Array.isArray(handoff.subroutines)) {
    throw new Error('HALT: INVALID_HANDOFF: subroutines must be an array');
  }
  const inputs = handoff.inputs;
  const requiredKeys = ['persona_path', 'page_schema_path', 'design_tokens_path', 'geography', 'output_path'];
  const missingKeys = requiredKeys.filter((key) => !Object.hasOwn(inputs, key));
  if (missingKeys.length > 0) {
    throw new Error(`HALT: MISSING_INPUT: [${missingKeys.join(', ')}]`);
  }
  await assertInputContract(inputs);
  return {
    inputs,
    subroutines: handoff.subroutines ?? []
  };
}

async function readHandoffJson(handoffPath) {
  if (typeof handoffPath !== 'string' || handoffPath.length === 0 || !existsSync(handoffPath)) {
    throw new Error('HALT: INVALID_HANDOFF: handoff file not found');
  }
  const handoffText = await readFile(handoffPath, 'utf8');
  try {
    return JSON.parse(handoffText);
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error('HALT: INVALID_HANDOFF: handoff JSON is malformed');
    }
    throw error;
  }
}

async function loadSlotPlan(inputs, persona, pageSchema) {
  const planPath = slotPlanPath(inputs);
  if (!existsSync(planPath)) {
    return planImageSlots({ persona, pageSchema, geography: inputs.geography });
  }
  const slotPlan = await readJson(planPath);
  assertSchema(validateSlotPlan, slotPlan, 'SLOT_PLAN_SCHEMA_DRIFT');
  const drifted = [
    slotPlan.site_id === pageSchema.site_id ? null : 'site_id',
    slotPlan.persona_id === persona.persona_id ? null : 'persona_id'
  ].filter((key) => key !== null);
  if (drifted.length > 0) {
    throw new Error(`HALT: SLOT_PLAN_DRIFT: [${drifted.join(', ')}]`);
  }
  return slotPlan;
}

function slotPlanPath(inputs) {
  return path.join(inputs.output_path, '06-images', 'slot-plan.json');
}

async function assertInputContract(inputs) {
  const pathInputs = ['persona_path', 'page_schema_path', 'design_tokens_path', 'output_path'];
  const missing = pathInputs.filter((key) => typeof inputs[key] !== 'string' || inputs[key].length === 0 || !existsSync(inputs[key]));
  if (typeof inputs.geography !== 'string' || inputs.geography.trim().length === 0) missing.push('geography');
  if (missing.length > 0) {
    throw new Error(`HALT: MISSING_INPUT: [${missing.join(', ')}]`);
  }
  const outputStats = await stat(inputs.output_path);
  if (!outputStats.isDirectory()) {
    throw new Error('HALT: MISSING_INPUT: [output_path]');
  }
}

function assertSchema(validate, value, haltCode) {
  if (validate(value)) return;
  const findings = validate.errors.map((error) => `${error.instancePath || '/'} ${error.message}`);
  throw new Error(`HALT: ${haltCode}: [${findings.join(', ')}]`);
}

function readSchema(schemaPath) {
  return JSON.parse(readFileSync(schemaPath, 'utf8'));
}

async function assertLibraryVersionsMatch(outputPath, libraryVersions) {
  const manifestPath = path.join(outputPath, '06-images', 'image-manifest.json');
  if (existsSync(manifestPath)) {
    const manifest = await readExistingManifest(manifestPath);
    const mismatches = Object.entries(libraryVersions)
      .filter(([key, value]) => !isRecord(manifest._library_version) || manifest._library_version[key] !== value)
      .map(([key]) => key);
    if (mismatches.length > 0) {
      throw new Error(`HALT: LIBRARY_VERSION_MISMATCH: [${mismatches.join(', ')}]`);
    }
  }
}

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
