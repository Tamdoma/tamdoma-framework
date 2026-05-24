/**
 * YAML FRONTMATTER VALIDATOR
 *
 * Parses YAML frontmatter and validates against schema.
 * BLOCKS writes that don't match schema.
 */

import * as fs from 'fs';
import * as path from 'path';
import { resolveInClaude } from '../infrastructure/paths';
import { extractFrontmatter } from '../infrastructure/frontmatter-utils';

// Re-export extractFrontmatter for peer validators that import from this module
export { extractFrontmatter };

// Try to load js-yaml, fall back to basic parsing if not available
// (Used for schema loading, separate from frontmatter extraction)
let yaml: { load: (str: string) => unknown } | null = null;
try {
  yaml = require('js-yaml');
} catch (e) {
  // Basic YAML parser fallback
  yaml = {
    load: function(content: string): Record<string, unknown> {
      const result: Record<string, unknown> = {};
      const lines = content.split('\n');
      for (const line of lines) {
        const match = line.match(/^([^:]+):\s*(.*)$/);
        if (match) {
          let value: unknown = match[2].trim();
          // Handle booleans
          if (value === 'true') value = true;
          else if (value === 'false') value = false;
          // Handle null
          else if (value === 'null' || value === '') value = null;
          // Handle numbers
          else if (!isNaN(value as number) && value !== '') value = Number(value);
          // Handle quoted strings
          else if ((value as string).startsWith('"') && (value as string).endsWith('"')) {
            value = (value as string).slice(1, -1);
          }
          result[match[1].trim()] = value;
        }
      }
      return result;
    }
  };
}

// Schema mapping: which files use which schema
const SCHEMA_MAP: Record<string, string> = {
  'config.md': 'config.schema.yaml',
  'SKILL.md': 'skill.schema.yaml',
  'agent.md': 'agent.schema.yaml'
};

interface SchemaFieldRules {
  type?: string;
  values?: string[];
  pattern?: string;
  nullable?: boolean;
  min_length?: number;
  item_fields?: Record<string, SchemaItemFieldRules>;
  [key: string]: unknown;
}

interface SchemaItemFieldRules {
  type?: string;
  values?: string[];
  required?: boolean;
  description?: string;
  format?: string;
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
}

/**
 * Get schema file for a given file path
 * Supports both filename matching and path pattern matching
 */
function getSchemaForPath(filePath: string): string | null {
  const filename = path.basename(filePath);
  const normalizedPath = filePath.replace(/\\/g, '/');

  if (filename === 'state.md') {
    if (/(^|\/)\.spec\/workspaces\/[^/]+\/orchestrator\/state\.md$/.test(normalizedPath)) {
      return 'state-workspace.schema.yaml';
    }

    if (/(^|\/)\.spec\/orchestrator\/state\.md$/.test(normalizedPath)) {
      return 'state-root.schema.yaml';
    }
  }

  if (/(^|\/)\.spec\/workspaces\/[^/]+\/orchestrator\/resume-state\.md$/.test(normalizedPath)) {
    return 'resume-state.schema.yaml';
  }

  // Check filename-based mapping first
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
function loadSchema(filePath: string): Schema | null {
  const schemaFile = getSchemaForPath(filePath);
  if (!schemaFile) return null;

  const schemaPath = resolveInClaude('schemas', schemaFile);
  try {
    const content = fs.readFileSync(schemaPath, 'utf8');
    return yaml!.load(content) as Schema;
  } catch (e) {
    return null;
  }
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
    const schema = yaml!.load(content) as Schema;
    return schema.version || '1.0.0';
  } catch (e) {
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

  // Check document schema version
  const docVersion = frontmatter._schema_version as string | undefined;
  const currentVersion = getSchemaVersion(schemaFile);
  if (schemaFile === 'resume-state.schema.yaml' && docVersion !== currentVersion) {
    errors.push(
      docVersion === undefined
        ? 'Missing required field: _schema_version'
        : `_schema_version: must be "${currentVersion}", got "${docVersion}"`
    );
    return { errors, warnings, isLegacy: false };
  }
  const isLegacy = compareVersions(docVersion, currentVersion) < 0;

  // If document is from older schema version, use compatibility mode
  if (isLegacy) {
    warnings.push(`[COMPATIBILITY] Document uses schema v${docVersion || 'unknown'}, current is v${currentVersion}`);
    warnings.push(`Your file works but may be missing new features.`);
    // In compatibility mode, we don't enforce new requirements
    // Just do basic validation
    return { errors: [], warnings, isLegacy: true };
  }

  // Check required fields
  for (const field of schema.required_fields || []) {
    if (frontmatter[field] === undefined) {
      errors.push(`Missing required field: ${field}`);
    }
  }

  // Check field rules
  for (const [field, rules] of Object.entries(schema.fields || {})) {
    const value = frontmatter[field];

    // Skip if nullable and null/undefined
    if (rules.nullable && (value === null || value === undefined)) {
      continue;
    }

    // Check enum values
    if (rules.type === 'enum' && rules.values) {
      if (!rules.values.includes(value as string)) {
        errors.push(`${field}: must be one of [${rules.values.join(', ')}], got "${value}"`);
      }
    }

    // Check patterns
    if (rules.pattern && value) {
      const regex = new RegExp(rules.pattern);
      if (!regex.test(String(value))) {
        errors.push(`${field}: doesn't match pattern ${rules.pattern}`);
      }
    }

    // Check boolean
    if (rules.type === 'boolean' && typeof value !== 'boolean') {
      errors.push(`${field}: must be true or false`);
    }

    // Check string
    if (rules.type === 'string' && value !== undefined && value !== null && typeof value !== 'string') {
      errors.push(`${field}: must be a string`);
    }

    // Check object
    if (rules.type === 'object' && value !== undefined && value !== null) {
      if (typeof value !== 'object' || Array.isArray(value)) {
        errors.push(`${field}: must be an object`);
      }
    }

    // Check datetime
    if (rules.type === 'datetime' && value !== undefined && value !== null && !isValidDateTime(value)) {
      errors.push(`${field}: must be a valid datetime`);
    }

    // Check min_length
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
          const itemValue = item[itemField === 'parallel-with' ? 'parallel-with' : itemField];

          // Skip optional fields that are absent
          if (itemRules.required === false && (itemValue === undefined || itemValue === null)) {
            continue;
          }

          // Required field missing (required is default when not explicitly false)
          if (itemRules.required !== false && (itemValue === undefined || itemValue === null)) {
            errors.push(`${field}[${i}].${itemField}: required field is missing`);
            continue;
          }

          // Check enum values on item fields
          if (itemRules.type === 'enum' && itemRules.values && itemValue !== undefined && itemValue !== null) {
            if (!itemRules.values.includes(itemValue as string)) {
              errors.push(`${field}[${i}].${itemField}: must be one of [${itemRules.values.join(', ')}], got "${itemValue}"`);
            }
          }

          // Check string on item fields
          if (itemRules.type === 'string' && itemValue !== undefined && itemValue !== null) {
            if (typeof itemValue !== 'string') {
              errors.push(`${field}[${i}].${itemField}: must be a string`);
            }
          }

          // Check boolean on item fields
          if (itemRules.type === 'boolean' && itemValue !== undefined && itemValue !== null) {
            if (typeof itemValue !== 'boolean') {
              errors.push(`${field}[${i}].${itemField}: must be true or false, got "${itemValue}"`);
            }
          }

          // Check object on item fields
          if (itemRules.type === 'object' && itemValue !== undefined && itemValue !== null) {
            if (typeof itemValue !== 'object' || Array.isArray(itemValue)) {
              errors.push(`${field}[${i}].${itemField}: must be an object`);
            }
          }

          // Check datetime on item fields
          if (itemRules.type === 'datetime' && itemValue !== undefined && itemValue !== null) {
            if (!isValidDateTime(itemValue)) {
              errors.push(`${field}[${i}].${itemField}: must be a valid datetime`);
            }
          }
        }
      }

      // Cross-item referential integrity for parallel-with
      if (rules.item_fields && (rules.item_fields as Record<string, unknown>)['parallel-with']) {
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

  return { errors, warnings, isLegacy: false };
}

/**
 * Main validation function
 */
export function validateYamlFrontmatter(filePath: string, content: string): YamlFrontmatterResult {
  const filename = path.basename(filePath);
  const schemaFile = getSchemaForPath(filePath);
  const schema = loadSchema(filePath);

  // No schema for this file type - allow
  if (!schema) {
    return { allowed: true, message: 'No schema defined for this file type' };
  }

  // Extract frontmatter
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

  // Validate against schema (with compatibility mode support)
  const { errors, warnings, isLegacy } = validateFrontmatter(
    frontmatter as Record<string, unknown>,
    schema,
    schemaFile!
  );

  // If legacy document, allow with warnings
  if (isLegacy && warnings.length > 0) {
    return {
      allowed: true,
      message: warnings.join('\n')
    };
  }

  // If current document has errors, block
  if (errors.length > 0) {
    return {
      allowed: false,
      message: `BLOCKED: Frontmatter validation failed:\n- ${errors.join('\n- ')}`
    };
  }

  return { allowed: true, message: 'Frontmatter valid' };
}
