/**
 * SKILL NAMING CONVENTION VALIDATOR
 *
 * Validates that skill names follow the category prefix naming convention:
 * Pattern: <prefix>-<verb>-<object>[-<qualifier>]
 *
 * Valid Prefixes (category-based):
 * - admin: Administration (user-only skills)
 * - arch: Architecture
 * - cast: Broadcasting
 * - design: Design
 * - dev: Development
 * - improve: Improvement
 * - meta: Meta (framework skills)
 * - test: Testing
 * - write: Writing
 *
 * Controlled Vocabulary for Verbs:
 * - Creation verbs: create, build, design, write, draft
 * - Analysis verbs: audit, review, analyze
 * - Testing verbs: test, validate, verify
 * - Operation verbs: deploy, publish, broadcast, sync, optimize, update
 * - Admin verbs: clear, verify, project, resume, schema, fetchmerge, contribute, correction
 *
 * Mode: WARN-FIRST (advisory only, does not block)
 *
 * @module validation/skill-naming
 */

interface SkillNameValidResult {
  valid: true;
  excepted?: boolean;
  prefix?: string;
  action?: string;
  rest?: string;
  message: string | null;
}

interface SkillNameInvalidResult {
  valid: false;
  prefix?: string;
  action?: string;
  rest?: string;
  message: string;
}

type SkillNameResult = SkillNameValidResult | SkillNameInvalidResult;

interface SkillNamingResult {
  allowed: true;
  warning?: string;
}

// Valid category prefixes
export const VALID_PREFIXES: Set<string> = new Set([
  'admin',
  'arch',
  'cast',
  'design',
  'dev',
  'improve',
  'meta',
  'test',
  'write'
]);

// Controlled vocabulary for verb-first naming
export const ALLOWED_VERBS: Set<string> = new Set([
  // Creation
  'create',
  'build',
  'design',
  'write',
  'draft',
  // Analysis
  'audit',
  'review',
  'analyze',
  // Testing
  'test',
  'validate',
  'verify',
  // Operations
  'deploy',
  'publish',
  'broadcast',
  'sync',
  'optimize',
  'update',
  'distill',
  // Admin-specific
  'clear',
  'project',
  'resume',
  'schema',
  'fetchmerge',
  'contribute',
  'correction',
  'pre',  // for pre-update-check
]);

// Exception list for legacy or special-case skills
export const EXCEPTION_LIST: Set<string> = new Set([
  // Add legacy skills here if needed during migration
]);

// Pattern for valid skill names: <prefix>-<action>[-<object>][-<qualifier>]
// More flexible than verb-first to accommodate admin skills like "admin-project-status"
export const SKILL_NAME_PATTERN: RegExp = /^(admin|arch|cast|design|dev|improve|meta|test|write)-([a-z0-9]+)(?:-([a-z0-9-]+))?$/;

/**
 * Extract skill name from YAML frontmatter
 * @param {string} content - File content
 * @returns {string|null} - Skill name or null
 */
export function extractSkillName(content: string): string | null {
  // Match name: field in YAML frontmatter
  const frontmatterMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!frontmatterMatch) return null;

  const nameMatch = frontmatterMatch[1].match(/^name:\s*([^\s\n]+)/m);
  return nameMatch ? nameMatch[1].trim() : null;
}

/**
 * Check if a skill name has a valid category prefix
 * @param {string} skillName - The skill name to check
 * @returns {boolean}
 */
export function hasValidPrefix(skillName: string): boolean {
  const prefixMatch = skillName.match(/^([a-z]+)-/);
  return !!(prefixMatch && VALID_PREFIXES.has(prefixMatch[1]));
}

/**
 * Validate a skill name against the naming convention
 * @param {string} skillName - The skill name to validate
 * @returns {object} - { valid, prefix, verb, object, qualifier, message }
 */
export function validateSkillName(skillName: string): SkillNameResult {
  // Check exception list first
  if (EXCEPTION_LIST.has(skillName)) {
    return {
      valid: true,
      excepted: true,
      message: `Skill ${skillName} is in exception list`
    };
  }

  // Parse the skill name
  const match = skillName.match(SKILL_NAME_PATTERN);
  if (!match) {
    return {
      valid: false,
      message: `Skill name "${skillName}" does not match pattern: <prefix>-<action>[-<object>][-<qualifier>]. Valid prefixes: ${Array.from(VALID_PREFIXES).join(', ')}`
    };
  }

  const [, prefix, action, rest] = match;

  // Prefix is guaranteed valid by regex, but double-check
  if (!VALID_PREFIXES.has(prefix)) {
    return {
      valid: false,
      prefix,
      message: `Invalid prefix "${prefix}". Allowed: ${Array.from(VALID_PREFIXES).join(', ')}`
    };
  }

  // For non-admin skills, validate verb is in controlled vocabulary
  // Admin skills have more flexibility (project-status, verify-checksums, etc.)
  if (prefix !== 'admin' && !ALLOWED_VERBS.has(action)) {
    return {
      valid: false,
      prefix,
      action,
      rest,
      message: `Action "${action}" not in controlled vocabulary. Allowed: ${Array.from(ALLOWED_VERBS).join(', ')}`
    };
  }

  return {
    valid: true,
    prefix,
    action,
    rest,
    message: null
  };
}

/**
 * Validate skill naming in a SKILL.md file
 *
 * @param {string} filePath - Path to the file being written
 * @param {string} content - Content being written
 * @returns {object} - { allowed: true, warning?: string }
 *
 * Note: This validator is ADVISORY ONLY (warn-first mode).
 * It always returns allowed: true but may include a warning.
 */
export function validateSkillNaming(filePath: string, content: string): SkillNamingResult {
  // Only validate SKILL.md files
  if (!filePath.includes('SKILL.md')) {
    return { allowed: true };
  }

  // Extract skill name from frontmatter
  const skillName = extractSkillName(content);
  if (!skillName) {
    return { allowed: true }; // Can't validate without name
  }

  // Skip skills without a valid prefix (external/custom skills)
  if (!hasValidPrefix(skillName)) {
    return { allowed: true };
  }

  // Validate the name
  const result = validateSkillName(skillName);

  if (!result.valid) {
    // WARN-FIRST: Always allow, but include warning
    return {
      allowed: true,
      warning: `[tamdoma][WARN][skill-naming] ${result.message}. See .claude/docs/naming-convention.md`
    };
  }

  return { allowed: true };
}

/**
 * Suggest a compliant name for a non-compliant skill name
 * @param {string} skillName - The non-compliant skill name
 * @returns {string|null} - Suggested compliant name or null
 */
export function suggestCompliantName(skillName: string): string | null {
  // No legacy transformations - all skills should use [prefix]-[name] format
  return null;
}
