/**
 * Validation Profile System
 *
 * Allows tuning validation strictness without code changes.
 * Three profiles:
 *   - strict: All quality checks block
 *   - balanced: Safety blocks, quality warns (default)
 *   - fast: Only safety blocks, quality disabled
 */

import * as fs from 'fs';
import { rootSpecPath } from './paths';

type Severity = 'BLOCK' | 'WARN' | 'NOTICE' | 'OFF';
type ValidatorCategory = 'safety' | 'quality' | 'unknown';

interface ProfileDef {
  description: string;
  validators: Record<string, Severity>;
}

interface CachedProfile extends ProfileDef {
  name: string;
}

const PROFILES: Record<string, ProfileDef> = {
  strict: {
    description: 'All quality checks block',
    validators: {
      'spec-path': 'BLOCK',
      'state-transition': 'BLOCK',
      'handoff-schema': 'BLOCK',
      'library-injection': 'BLOCK',
      'skill-invocation': 'BLOCK',
      'phase-sequence': 'BLOCK',
      'parallel-execution': 'BLOCK',
      'placeholders': 'BLOCK',
      'body-blocks': 'BLOCK',
      'paragraph-rhythm': 'BLOCK',
      'section-contract': 'BLOCK',
      'yaml-frontmatter': 'BLOCK',
      'broadcaster': 'BLOCK',
      'log-size': 'BLOCK'
    }
  },

  balanced: {
    description: 'Safety blocks, quality warns (default)',
    validators: {
      'spec-path': 'BLOCK',
      'state-transition': 'BLOCK',
      'handoff-schema': 'BLOCK',
      'library-injection': 'BLOCK',
      'skill-invocation': 'BLOCK',
      'phase-sequence': 'BLOCK',
      'parallel-execution': 'BLOCK',
      'placeholders': 'BLOCK',
      'body-blocks': 'WARN',
      'paragraph-rhythm': 'WARN',
      'section-contract': 'WARN',
      'yaml-frontmatter': 'WARN',
      'broadcaster': 'WARN',
      'log-size': 'WARN'
    }
  },

  fast: {
    description: 'Only safety blocks, quality disabled',
    validators: {
      'spec-path': 'BLOCK',
      'state-transition': 'BLOCK',
      'handoff-schema': 'BLOCK',
      'library-injection': 'BLOCK',
      'skill-invocation': 'BLOCK',
      'phase-sequence': 'BLOCK',
      'parallel-execution': 'BLOCK',
      'placeholders': 'WARN',
      'body-blocks': 'OFF',
      'paragraph-rhythm': 'OFF',
      'section-contract': 'OFF',
      'yaml-frontmatter': 'NOTICE',
      'broadcaster': 'OFF',
      'log-size': 'NOTICE'
    }
  }
};

const VALIDATOR_CATEGORIES: Record<string, ValidatorCategory> = {
  'spec-path': 'safety',
  'state-transition': 'safety',
  'handoff-schema': 'safety',
  'library-injection': 'safety',
  'skill-invocation': 'safety',
  'phase-sequence': 'safety',
  'parallel-execution': 'safety',
  'placeholders': 'quality',
  'body-blocks': 'quality',
  'paragraph-rhythm': 'quality',
  'section-contract': 'quality',
  'yaml-frontmatter': 'quality',
  'broadcaster': 'quality',
  'log-size': 'quality'
};

let cachedProfile: CachedProfile | null = null;
let lastProfileCheck = 0;
const PROFILE_CACHE_TTL = 5000;

function getProfileName(): string {
  if (process.env.TAMDOMA_VALIDATION_PROFILE) {
    const envProfile = process.env.TAMDOMA_VALIDATION_PROFILE.toLowerCase();
    if (PROFILES[envProfile]) {
      return envProfile;
    }
  }

  try {
    const configPath = rootSpecPath('config.md');
    if (fs.existsSync(configPath)) {
      const content = fs.readFileSync(configPath, 'utf8');
      const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/);
      if (frontmatterMatch) {
        const yamlContent = frontmatterMatch[1];
        const profileMatch = yamlContent.match(/validation_profile:\s*(\w+)/);
        if (profileMatch && PROFILES[profileMatch[1].toLowerCase()]) {
          return profileMatch[1].toLowerCase();
        }
      }
    }
  } catch {
    // Ignore config read errors
  }

  return 'balanced';
}

export function getProfile(bypassCache = false): CachedProfile {
  const now = Date.now();

  if (!bypassCache && cachedProfile && (now - lastProfileCheck) < PROFILE_CACHE_TTL) {
    return cachedProfile;
  }

  const profileName = getProfileName();
  cachedProfile = {
    name: profileName,
    ...PROFILES[profileName]
  };
  lastProfileCheck = now;

  return cachedProfile;
}

export function getSeverity(validatorId: string): Severity {
  const profile = getProfile();
  return (profile.validators[validatorId] as Severity) || 'OFF';
}

export function shouldBlock(validatorId: string): boolean {
  return getSeverity(validatorId) === 'BLOCK';
}

export function shouldWarn(validatorId: string): boolean {
  const severity = getSeverity(validatorId);
  return severity === 'WARN' || severity === 'NOTICE';
}

export function isEnabled(validatorId: string): boolean {
  return getSeverity(validatorId) !== 'OFF';
}

export function getCategory(validatorId: string): ValidatorCategory {
  return VALIDATOR_CATEGORIES[validatorId] || 'unknown';
}

export function invalidateCache(): void {
  cachedProfile = null;
  lastProfileCheck = 0;
}

export function getAllProfiles(): Record<string, ProfileDef> {
  return { ...PROFILES };
}

export { PROFILES, VALIDATOR_CATEGORIES };

// CLI mode
if (require.main === module) {
  const profile = getProfile();
  console.log('Validation Profile System');
  console.log('=========================');
  console.log(`Current profile: ${profile.name}`);
  console.log(`Description: ${profile.description}`);
  console.log('');
  console.log('Validator severities:');
  for (const [validator, severity] of Object.entries(profile.validators)) {
    const category = getCategory(validator);
    console.log(`  ${validator}: ${severity} (${category})`);
  }
}
