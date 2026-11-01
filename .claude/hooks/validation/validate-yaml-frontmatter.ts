/**
 * YAML FRONTMATTER VALIDATOR
 *
 * Parses YAML frontmatter and validates against schema.
 * BLOCKS writes that don't match schema.
 */

import * as fs from 'fs';
import * as path from 'path';
import { load as loadYaml } from 'js-yaml';
import { resolveInClaude } from '../infrastructure/paths';
import { extractFrontmatter } from '../infrastructure/frontmatter-utils';

// Re-export extractFrontmatter for peer validators that import from this module
export { extractFrontmatter };

// Schema mapping: which files use which schema
const SCHEMA_MAP: Record<string, string> = {
  'config.md': 'config.schema.yaml',
  'SKILL.md': 'skill.schema.yaml',
  'agent.md': 'agent.schema.yaml'
};

interface SchemaFieldCondition {
  field: string;
  in: string[];
}

interface SchemaFieldRules {
  type?: string;
  values?: string[];
  pattern?: string;
  nullable?: boolean;
  min_length?: number;
  required_unless?: SchemaFieldCondition;
  required_when?: string;
  forbidden_when?: SchemaFieldCondition;
  item_fields?: Record<string, SchemaItemFieldRules>;
  [key: string]: unknown;
}

interface SchemaItemFieldRules {
  type?: string;
  values?: string[];
  required?: boolean;
  description?: string;
  format?: string;
  always_check_type?: boolean;
}

interface Schema {
  required_fields?: string[];
  fields?: Record<string, SchemaFieldRules>;
  version?: string;
  [key: string]: unknown;
}

interface FrontmatterValidationResult {
  errors: string[];
  warnings: string[];
  isLegacy: boolean;
}

interface YamlFrontmatterResult {
  allowed: boolean;
  message: string;
  fatal?: true;
}

const WORKSPACE_STATE_PATH_PATTERN = /(^|\/)\.spec\/workspaces\/[^/]+\/orchestrator\/state\.md$/;
const ROOT_STATE_PATH_PATTERN = /(^|\/)\.spec\/orchestrator\/state\.md$/;
const RESUME_STATE_PATH_PATTERN = /(^|\/)\.spec\/workspaces\/[^/]+\/orchestrator\/resume-state\.md$/;

/** Unresolved binding token: trimmed value shaped like [some-placeholder] */
const UNRESOLVED_TOKEN_PATTERN = /^\s*\[.*\]\s*$/i;

/**
 * Get schema file for a given file path
 * Supports both filename matching and path pattern matching
 */
export function getSchemaForPath(filePath: string): string | null {
  const filename = path.basename(filePath);
  const normalizedPath = filePath.replace(/\\/g, '/');

  if (filename === 'state.md') {
    if (WORKSPACE_STATE_PATH_PATTERN.test(normalizedPath)) {
      return 'state-workspace.schema.yaml';
    }

    if (ROOT_STATE_PATH_PATTERN.test(normalizedPath)) {
      return 'state-root.schema.yaml';
    }
  }

  if (RESUME_STATE_PATH_PATTERN.test(normalizedPath)) {
    return 'resume-state.schema.yaml';
  }

  if (SCHEMA_MAP[filename]) {
    return SCHEMA_MAP[filename];
  }

  // Path-based matching for blueprints
  // Match files in /blueprints/ directory, excluding _template files
  if (filePath.includes('/blueprints/') || filePath.includes('\\blueprints\\')) {
    if (!filePath.includes('_template')) {
      return 'blueprint.schema.yaml';
    }
  }

  return null;
}

/**
 * Load schema for a file path
 * Uses getSchemaForPath to support both filename and path-based matching
 */
export function loadSchema(schemaFile: string): Schema {
  const schemaPath = resolveInClaude('schemas', schemaFile);
  const content = fs.readFileSync(schemaPath, 'utf8');
  return loadYaml(content) as Schema;
}

/**
 * Get current schema version by reading from schema file
 * @param schemaFile - Schema filename
 * @returns Version string or '1.0.0' as fallback
 */
function getSchemaVersion(schemaFile: string): string {
  try {
    const schemaPath = resolveInClaude('schemas', schemaFile);
    const content = fs.readFileSync(schemaPath, 'utf8');
    const schema = loadYaml(content) as Schema;
    return schema.version || '1.0.0';
  } catch {
    return '1.0.0';
  }
}

/**
 * Compare semantic versions
 * Returns: -1 if v1 < v2, 0 if equal, 1 if v1 > v2
 */
function compareVersions(v1: string | undefined, v2: string): number {
  if (!v1) return -1; // No version = oldest
  if (!v2) return 1;

  const parts1 = v1.split('.').map(Number);
  const parts2 = v2.split('.').map(Number);

  for (let i = 0; i < 3; i++) {
    const p1 = parts1[i] || 0;
    const p2 = parts2[i] || 0;
    if (p1 < p2) return -1;
    if (p1 > p2) return 1;
  }
  return 0;
}

function isValidDateTime(value: unknown): boolean {
  if (value instanceof Date) {
    return !Number.isNaN(value.getTime());
  }
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

/**
 * Validate frontmatter against schema
 * Returns { errors: [], warnings: [], isLegacy: boolean }
 */
function validateFrontmatter(
  frontmatter: Record<string, unknown>,
  schema: Schema,
  schemaFile: string
): FrontmatterValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const docVersion = frontmatter._schema_version as string | undefined;
  const currentVersion = getSchemaVersion(schemaFile);
  const isResumeState = schemaFile === 'resume-state.schema.yaml';
  const resumeStateVersions = schema.fields?._schema_version?.values || [];
  if (isResumeState && (docVersion === undefined || !resumeStateVersions.includes(docVersion))) {
    errors.push(
      docVersion === undefined
        ? 'Missing required field: _schema_version'
        : `_schema_version: must be one of [${resumeStateVersions.join(', ')}], got "${docVersion}"`
    );
    return { errors, warnings, isLegacy: false };
  }
  const isLegacy = !isResumeState && compareVersions(docVersion, currentVersion) < 0;

  const phaseFields: Record<string, SchemaItemFieldRules> | undefined = schema.fields?.phases?.item_fields;
  if (phaseFields && Array.isArray(frontmatter.phases)) {
    for (const [index, phase] of frontmatter.phases.entries()) {
      if (!phase || typeof phase !== 'object') continue;
      for (const itemKey of Object.keys(phase)) {
        if (!Object.hasOwn(phaseFields, itemKey)) {
          errors.push(`phases[${index}].${itemKey}: unknown phase field`);
        } else {
          const itemRules = phaseFields[itemKey];
          if (itemRules?.always_check_type === true && itemRules.type === 'string' && typeof phase[itemKey] !== 'string') {
            errors.push(`phases[${index}].${itemKey}: must be a string`);
          }
        }
      }
    }
  }

  // Compatibility mode for older schema versions: new requirements are not enforced
  if (isLegacy) {
    warnings.push(`[COMPATIBILITY] Document uses schema v${docVersion || 'unknown'}, current is v${currentVersion}`);
    warnings.push(`Your file works but may be missing new features.`);
    return { errors, warnings, isLegacy: true };
  }

  for (const field of schema.required_fields || []) {
    // decisions_register arrives in resume-state 1.2.0; artifacts declaring an
    // earlier accepted version stay valid without it.
    const exemptPreRegisterResumeField =
      isResumeState && field === 'decisions_register' && compareVersions(docVersion, '1.2.0') < 0;

    if (!exemptPreRegisterResumeField && frontmatter[field] === undefined) {
      errors.push(`Missing required field: ${field}`);
    }

    const requiredValue = frontmatter[field];
    if (typeof requiredValue === 'string' && UNRESOLVED_TOKEN_PATTERN.test(requiredValue)) {
      errors.push(`${field}: unresolved binding token ${JSON.stringify(requiredValue)}`);
    }
  }

  for (const [field, rules] of Object.entries(schema.fields || {})) {
    const value = frontmatter[field];

    const requiredUnless = rules.required_unless;
    if (
      (value === undefined || value === null) &&
      requiredUnless &&
      typeof requiredUnless.field === 'string' &&
      Array.isArray(requiredUnless.in)
    ) {
      const refValue = frontmatter[requiredUnless.field];
      if (!requiredUnless.in.includes(refValue as string)) {
        const refDisplay = refValue === undefined || refValue === null ? 'absent' : String(refValue);
        errors.push(`Missing required field: ${field} (${requiredUnless.field}: "${refDisplay}")`);
      }
    }

    const requiredWhen = rules.required_when;
    if (typeof requiredWhen === 'string') {
      const pair = requiredWhen.split('==');
      if (pair.length === 2) {
        const conditionField = pair[0].trim();
        const conditionValue = pair[1].trim();
        if (
          conditionField !== '' &&
          conditionValue !== '' &&
          String(frontmatter[conditionField]) === conditionValue &&
          (typeof value !== 'string' || value.trim() === '' || UNRESOLVED_TOKEN_PATTERN.test(value))
        ) {
          errors.push(`${field}: required when ${conditionField} is "${conditionValue}", got ${JSON.stringify(value)}`);
        }
      }
    }

    const forbiddenWhen = rules.forbidden_when;
    if (
      value !== undefined &&
      forbiddenWhen &&
      typeof forbiddenWhen.field === 'string' &&
      Array.isArray(forbiddenWhen.in)
    ) {
      const refValue = frontmatter[forbiddenWhen.field];
      if (forbiddenWhen.in.includes(refValue as string)) {
        errors.push(`${field}: must be absent when ${forbiddenWhen.field} is "${String(refValue)}"`);
      }
    }

    if (rules.nullable && (value === null || value === undefined)) {
      continue;
    }

    if (rules.type === 'enum' && rules.values) {
      if (!rules.values.includes(value as string)) {
        errors.push(`${field}: must be one of [${rules.values.join(', ')}], got "${value}"`);
      }
    }

    if (rules.pattern && value) {
      const regex = new RegExp(rules.pattern);
      if (!regex.test(String(value))) {
        errors.push(`${field}: doesn't match pattern ${rules.pattern}`);
      }
    }

    if (rules.type === 'boolean' && typeof value !== 'boolean') {
      errors.push(`${field}: must be true or false`);
    }

    if (rules.type === 'string' && value !== undefined && value !== null && typeof value !== 'string') {
      errors.push(`${field}: must be a string`);
    }

    if (rules.type === 'object' && value !== undefined && value !== null) {
      if (typeof value !== 'object' || Array.isArray(value)) {
        errors.push(`${field}: must be an object`);
      }
    }

    if ((rules.type === 'datetime' || rules.type === 'date') && value !== undefined && value !== null && !isValidDateTime(value)) {
      errors.push(`${field}: must be a valid ${rules.type}`);
    }

    if (rules.min_length && typeof value === 'string' && value.length < rules.min_length) {
      errors.push(`${field}: must be at least ${rules.min_length} characters`);
    }

    // Check array item_fields (nested validation for phases[] etc.)
    if (rules.type === 'array' && rules.item_fields && Array.isArray(value)) {
      const itemFields = rules.item_fields;
      for (let i = 0; i < (value as unknown[]).length; i++) {
        const item = (value as Record<string, unknown>[])[i];
        if (!item || typeof item !== 'object') continue;

        for (const [itemField, itemRules] of Object.entries(itemFields)) {
          const itemValue = item[itemField];

          // Skip optional fields that are absent
          if (itemRules.required === false && (itemValue === undefined || itemValue === null)) {
            continue;
          }

          // Required field missing (required is default when not explicitly false)
          if (itemRules.required !== false && (itemValue === undefined || itemValue === null)) {
            errors.push(`${field}[${i}].${itemField}: required field is missing`);
            continue;
          }

          if (itemRules.type === 'enum' && itemRules.values && itemValue !== undefined && itemValue !== null) {
            if (!itemRules.values.includes(itemValue as string)) {
              errors.push(`${field}[${i}].${itemField}: must be one of [${itemRules.values.join(', ')}], got "${itemValue}"`);
            }
          }

          if (itemRules.type === 'string' && itemValue !== undefined && itemValue !== null) {
            if (typeof itemValue !== 'string') {
              errors.push(`${field}[${i}].${itemField}: must be a string`);
            }
          }

          if (itemRules.type === 'boolean' && itemValue !== undefined && itemValue !== null) {
            if (typeof itemValue !== 'boolean') {
              errors.push(`${field}[${i}].${itemField}: must be true or false, got "${itemValue}"`);
            }
          }

          if (itemRules.type === 'object' && itemValue !== undefined && itemValue !== null) {
            if (typeof itemValue !== 'object' || Array.isArray(itemValue)) {
              errors.push(`${field}[${i}].${itemField}: must be an object`);
            }
          }

          if (itemRules.type === 'datetime' && itemValue !== undefined && itemValue !== null) {
            if (!isValidDateTime(itemValue)) {
              errors.push(`${field}[${i}].${itemField}: must be a valid datetime`);
            }
          }
        }
      }

      // Cross-item referential integrity for parallel-with
      if (itemFields['parallel-with']) {
        const allNames = new Set((value as Record<string, unknown>[]).map(item => item?.name as string).filter(Boolean));
        for (let i = 0; i < (value as unknown[]).length; i++) {
          const item = (value as Record<string, unknown>[])[i];
          if (!item || typeof item !== 'object') continue;
          const pwValue = item['parallel-with'] as string | undefined;
          if (pwValue && !allNames.has(pwValue)) {
            errors.push(`${field}[${i}].parallel-with: references unknown phase "${pwValue}"`);
          }
        }
      }
    }
  }

  // Cross-field referential integrity for project_binding (blueprint schema only)
  if (schemaFile === 'blueprint.schema.yaml') {
    const projectBinding = frontmatter.project_binding;
    if (typeof projectBinding === 'string') {
      const bindings = frontmatter.bindings;
      if (!Array.isArray(bindings) || !bindings.includes(projectBinding)) {
        errors.push(`project_binding: "${projectBinding}" must name a declared binding`);
      }
    }
  }

  return { errors, warnings, isLegacy: false };
}

/**
 * Main validation function
 */
export function validateYamlFrontmatter(
  filePath: string,
  content: string,
  schemaLoader: (schemaFile: string) => Schema = loadSchema
): YamlFrontmatterResult {
  const filename = path.basename(filePath);
  const schemaFile = getSchemaForPath(filePath);
  if (!schemaFile) {
    return { allowed: true, message: 'No schema defined for this file type' };
  }
  let schema: Schema;
  try {
    schema = schemaLoader(schemaFile);
  } catch (error) {
    return {
      allowed: false,
      fatal: true,
      message: `[tamdoma][BLOCK][yaml-schema-load] Failed to load mapped schema ${schemaFile} for ${filePath}: ${(error as Error).message}`
    };
  }

  const frontmatter = extractFrontmatter(content);

  if (!frontmatter) {
    return {
      allowed: false,
      message: `BLOCKED: ${filename} requires YAML frontmatter between --- markers`
    };
  }

  if (frontmatter._error) {
    return {
      allowed: false,
      message: `BLOCKED: Invalid YAML in frontmatter: ${frontmatter._error}`
    };
  }

  const { errors, warnings, isLegacy } = validateFrontmatter(
    frontmatter as Record<string, unknown>,
    schema,
    schemaFile
  );

  if (errors.length > 0) {
    return {
      allowed: false,
      message: `BLOCKED: Frontmatter validation failed:\n- ${errors.join('\n- ')}`
    };
  }

  // Legacy documents are allowed with compatibility warnings
  if (isLegacy && warnings.length > 0) {
    return {
      allowed: true,
      message: warnings.join('\n')
    };
  }

  return { allowed: true, message: 'Frontmatter valid' };
}
