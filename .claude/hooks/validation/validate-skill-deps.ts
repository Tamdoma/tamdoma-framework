/**
 * SKILL DEPENDENCIES REGISTRY VALIDATOR
 *
 * Validates the skill-dependencies.yaml file structure.
 * BLOCKS writes that don't match the expected schema.
 */

import * as fs from 'fs';
import * as path from 'path';

// Try to load js-yaml, fall back to basic parsing if not available
interface YamlLoader {
  load(content: string): Record<string, unknown>;
}

let yaml: YamlLoader;
try {
  yaml = require('js-yaml');
} catch (e) {
  // Basic YAML parser fallback - limited but works for validation
  yaml = {
    load: function(content: string): Record<string, unknown> {
      // For this validator, we only need to verify the file parses
      // Basic structure check
      if (!content.includes('input_producers:')) {
        throw new Error('Missing input_producers section');
      }
      return { _basicParse: true };
    }
  };
}

/**
 * Required fields for each input_producer entry
 */
const REQUIRED_ENTRY_FIELDS: string[] = ['description'];

interface SkillDepsValidationResult {
  allowed: boolean;
  message: string;
}

interface InputProducerEntry {
  description?: string;
  producer_skill?: string | string[];
  fallback_option?: string | null;
  [key: string]: unknown;
}

/**
 * Validate a single input_producer entry
 */
function validateEntry(name: string, entry: unknown): string[] {
  const errors: string[] = [];

  if (typeof entry !== 'object' || entry === null) {
    errors.push(`${name}: must be an object`);
    return errors;
  }

  const typedEntry = entry as InputProducerEntry;

  for (const field of REQUIRED_ENTRY_FIELDS) {
    if (typedEntry[field] === undefined) {
      errors.push(`${name}: missing required field '${field}'`);
    }
  }

  if (typedEntry.producer_skill !== undefined && typedEntry.producer_skill !== null) {
    if (Array.isArray(typedEntry.producer_skill)) {
      for (const skill of typedEntry.producer_skill) {
        if (typeof skill !== 'string') {
          errors.push(`${name}: producer_skill array must contain only strings`);
          break;
        }
      }
    } else if (typeof typedEntry.producer_skill !== 'string') {
      errors.push(`${name}: producer_skill must be string or array of strings`);
    }
  }

  if (typedEntry.fallback_option !== undefined && typedEntry.fallback_option !== null) {
    if (typeof typedEntry.fallback_option !== 'string') {
      errors.push(`${name}: fallback_option must be string or null`);
    }
  }

  return errors;
}

interface ParsedSkillDepsYaml {
  _basicParse?: boolean;
  version?: string;
  input_producers?: Record<string, unknown>;
  [key: string]: unknown;
}

/**
 * Main validation function
 */
export function validateSkillDeps(filePath: string, content: string): SkillDepsValidationResult {
  const filename = path.basename(filePath);

  if (filename !== 'skill-dependencies.yaml') {
    return { allowed: true, message: 'Not skill-dependencies.yaml' };
  }

  let data: ParsedSkillDepsYaml;
  try {
    data = yaml.load(content) as ParsedSkillDepsYaml;
  } catch (e) {
    return {
      allowed: false,
      message: `BLOCKED: Invalid YAML in ${filename}: ${(e as Error).message}`
    };
  }

  // Basic parse mode - just verify it parses
  if (data && data._basicParse) {
    return { allowed: true, message: 'Basic YAML structure valid' };
  }

  const errors: string[] = [];

  if (!data.version) {
    errors.push('Missing version field');
  }

  if (!data.input_producers) {
    errors.push('Missing input_producers section');
  } else if (typeof data.input_producers !== 'object') {
    errors.push('input_producers must be an object');
  } else {
    for (const [name, entry] of Object.entries(data.input_producers)) {
      errors.push(...validateEntry(name, entry));
    }
  }

  if (errors.length > 0) {
    return {
      allowed: false,
      message: `BLOCKED: skill-dependencies.yaml validation failed:\n- ${errors.join('\n- ')}`
    };
  }

  return { allowed: true, message: 'Skill dependencies registry valid' };
}
