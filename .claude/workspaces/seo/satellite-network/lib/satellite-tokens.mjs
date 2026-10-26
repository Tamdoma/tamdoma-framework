import { readFileSync } from 'node:fs';

import Ajv2020 from 'ajv/dist/2020';
import yaml from 'js-yaml';

const schemaPath = '.claude/workspaces/seo/satellite-network/schemas/satellite-tokens.schema.json';
const schema = JSON.parse(readFileSync(schemaPath, 'utf8'));
const ajv = new Ajv2020({ allErrors: true, strict: false });
const validate = ajv.compile(schema);

export function loadSatelliteTokens(yamlText, sourcePath) {
  const tokens = parseTokens(yamlText, sourcePath);
  validateTokens(tokens, sourcePath);
  return projectTokens(tokens);
}

function parseTokens(yamlText, sourcePath) {
  try {
    return yaml.load(yamlText);
  } catch (error) {
    if (error instanceof yaml.YAMLException) {
      throw schemaDrift(sourcePath, [`yaml: ${error.reason}`]);
    }
    throw error;
  }
}

function validateTokens(tokens, sourcePath) {
  if (validate(tokens)) return;
  const findings = validate.errors.map((error) => `${error.instancePath || '/'} ${error.message}`);
  throw schemaDrift(sourcePath, findings);
}

function projectTokens(tokens) {
  const scheme = tokens.meta.theme_mode === 'dark' ? 'dark' : 'light';
  return {
    name: tokens.meta.name,
    colors: {
      primary: tokens.primitive.colors.brand.primary['500'],
      secondary: tokens.primitive.colors.brand.secondary['500'],
      accent: tokens.primitive.colors.brand.accent['500'],
      surface: tokens.semantic.colors[scheme].surface.base
    }
  };
}

function schemaDrift(sourcePath, findings) {
  return new Error(`HALT: SATELLITE_TOKEN_SCHEMA_DRIFT: ${sourcePath}: [${findings.join(', ')}]`);
}
