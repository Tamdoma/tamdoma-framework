import { existsSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

import { assertAnatomyCompatible, assertLeaf4Coverage, buildImageModel, readJson } from '../libraries/build-image-model.mjs';

export async function loadModel(personaPath, anatomyPath, chosenDsPath, outputPath) {
  await assertRequiredInputsExist({ persona_path: personaPath, anatomy_path: anatomyPath, chosen_design_system_path: chosenDsPath, output_path: outputPath });

  const persona = await readJson(personaPath);
  const anatomy = await readJson(anatomyPath);
  const chosenDs = await readJson(chosenDsPath);
  assertChosenDesignSystemShape(chosenDs);

  const slotRules = await readJson('.claude/skills/design-bootstrap-image-slots/data/page-kind-slot-rules.json');
  const promptComponents = await readJson('.claude/skills/design-bootstrap-image-slots/data/prompt-components.json');
  const logoVersion = await readJson('.claude/shared/logo-templates/version.json');
  const backgroundVersion = await readJson('.claude/shared/background-patterns/version.json');
  const libraryVersions = {
    'logo-templates': logoVersion.version,
    'background-patterns': backgroundVersion.version
  };

  assertLeaf4Coverage(slotRules);
  assertAnatomyCompatible(slotRules, anatomy);
  await assertLibraryVersionsMatch(outputPath, libraryVersions);

  return buildImageModel({
    persona,
    anatomy,
    chosenDs,
    slotRules,
    promptComponents,
    libraryVersions
  });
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
  const missingKeys = ['persona_path', 'anatomy_path', 'chosen_design_system_path', 'output_path'].filter((key) => !Object.hasOwn(inputs, key));
  if (missingKeys.length > 0) {
    throw new Error(`HALT: MISSING_INPUT: [${missingKeys.join(', ')}]`);
  }
  await assertRequiredInputsExist(inputs);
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

async function assertRequiredInputsExist(inputs) {
  const missing = [];
  for (const [key, value] of Object.entries(inputs)) {
    if (typeof value !== 'string' || value.length === 0 || !existsSync(value)) {
      missing.push(key);
    }
  }
  if (missing.length > 0) {
    throw new Error(`HALT: MISSING_INPUT: [${missing.join(', ')}]`);
  }
  const outputStats = await stat(inputs.output_path);
  if (!outputStats.isDirectory()) {
    throw new Error('HALT: MISSING_INPUT: [output_path]');
  }
}

function assertChosenDesignSystemShape(chosenDs) {
  const requiredColorKeys = ['primary', 'secondary', 'accent', 'surface'];
  const colors = isRecord(chosenDs) && isRecord(chosenDs.tokens) && isRecord(chosenDs.tokens.colors)
    ? chosenDs.tokens.colors
    : {};
  const missingFields = [
    ...(isRecord(chosenDs) && typeof chosenDs.chosen_ds_slug === 'string' && chosenDs.chosen_ds_slug.length > 0 ? [] : ['chosen_ds_slug']),
    ...requiredColorKeys
      .filter((key) => typeof colors[key] !== 'string' || colors[key].length === 0)
      .map((key) => `tokens.colors.${key}`)
  ];

  if (missingFields.length > 0) {
    throw new Error(`HALT: DESIGN_TOKEN_SCHEMA_DRIFT: [${missingFields.join(', ')}]`);
  }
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
