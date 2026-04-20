/**
 * SECTION LIST VALIDATOR
 *
 * Validates that wireframe files follow the simplified section-list format:
 * - Has "## Sections" heading with numbered list
 * - Each section ID is valid kebab-case
 * - Section IDs are numbered sequentially
 *
 * Replaces the former Section Skeleton Contract validator.
 * Preserves export signature for hooks/index.ts compatibility.
 *
 * Only validates:
 * - Files in /.spec/workspaces/[workspace]/deliverables/architecture/wireframes/
 * - Root fallback files in /.spec/architecture/deliverables/wireframes/
 * - Markdown files (.md)
 * - Excludes _wireframe-notes.md and template files
 */

import * as path from 'path';
import { CONTENT_PATHS, matchesContentPath, repoRelativePath } from '../infrastructure/paths';

interface SectionOrderItem {
  number: number;
  name: string;
}

interface ContractViolation {
  type: string;
  severity: 'high' | 'medium' | 'low';
  message: string;
}

interface ContractResult {
  allowed: boolean;
  message: string;
  violations?: ContractViolation[];
}

// Files to exclude from validation
export const EXCLUDED_FILES: string[] = [
  '_wireframe-notes.md',
  '_section-research.yaml',
  '_template',
  'template.md'
];

/**
 * Check if file should be validated
 */
export function shouldValidate(filePath: string): boolean {
  const normalized = repoRelativePath(filePath).toLowerCase();
  const fileName = path.basename(normalized);

  // Only markdown files
  if (!normalized.endsWith('.md')) return false;

  // Exclude specific files
  if (EXCLUDED_FILES.some(ex => fileName.includes(ex.toLowerCase()))) return false;

  return matchesContentPath(normalized, CONTENT_PATHS.ARCHITECTURE_WIREFRAMES);
}

/**
 * Validate kebab-case section ID format
 */
export function isValidSectionId(id: string): boolean {
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(id);
}

/**
 * Extract section list items from ## Sections heading
 */
export function extractSectionOrder(content: string): SectionOrderItem[] | null {
  const sectionsMatch = content.match(/## Sections[^\n]*\n([\s\S]*?)(?=\n## |$)/i);
  if (!sectionsMatch) return null;

  const sectionsBlock = sectionsMatch[1];
  const items: SectionOrderItem[] = [];
  const numberedItems = sectionsBlock.matchAll(/^\s*(\d+)[.)]\s+(.+)$/gm);

  for (const match of numberedItems) {
    items.push({
      number: parseInt(match[1], 10),
      name: match[2].trim()
    });
  }

  return items;
}

/**
 * Main validation function — preserves export signature for hooks/index.ts
 */
export function validateSectionContract(filePath: string, content: string): ContractResult {
  // Only validate wireframe files
  if (!shouldValidate(filePath)) {
    return { allowed: true, message: 'Not a wireframe file - skipping section list validation' };
  }

  const violations: ContractViolation[] = [];

  // Check for Sections heading
  const hasSections = /## Sections/i.test(content);
  if (!hasSections) {
    violations.push({
      type: 'missing-sections',
      severity: 'high',
      message: 'Missing "## Sections" heading with numbered list'
    });
  }

  // Extract and validate section list
  const sectionList = extractSectionOrder(content);
  if (hasSections && (!sectionList || sectionList.length === 0)) {
    violations.push({
      type: 'empty-sections',
      severity: 'high',
      message: 'Sections heading exists but has no numbered items (e.g., "1. hero")'
    });
  }

  // Validate section IDs and numbering
  if (sectionList && sectionList.length > 0) {
    for (let i = 0; i < sectionList.length; i++) {
      const expected = i + 1;
      const actual = sectionList[i].number;
      if (actual !== expected) {
        violations.push({
          type: 'numbering-gap',
          severity: 'medium',
          message: `Section numbering gap: expected ${expected}, found ${actual} for "${sectionList[i].name}"`
        });
        break;
      }

      // Validate kebab-case ID format
      if (!isValidSectionId(sectionList[i].name)) {
        violations.push({
          type: 'invalid-section-id',
          severity: 'high',
          message: `Section "${sectionList[i].name}" is not valid kebab-case (expected format: lowercase-hyphen-separated, e.g., "hero", "service-intro", "faq")`
        });
      }
    }
  }

  // Generate result
  if (violations.length > 0) {
    const highCount = violations.filter(v => v.severity === 'high').length;
    const mediumCount = violations.filter(v => v.severity === 'medium').length;
    const lowCount = violations.filter(v => v.severity === 'low').length;

    let message = `BLOCKED: ${violations.length} wireframe format violation(s).\n`;
    message += `(${highCount} high, ${mediumCount} medium, ${lowCount} low)\n\n`;

    const highViolations = violations.filter(v => v.severity === 'high');
    const mediumViolations = violations.filter(v => v.severity === 'medium');

    if (highViolations.length > 0) {
      message += `HIGH severity:\n`;
      message += highViolations.map(v => `- ${v.message}`).join('\n');
      message += '\n\n';
    }

    if (mediumViolations.length > 0) {
      message += `MEDIUM severity:\n`;
      message += mediumViolations.map(v => `- ${v.message}`).join('\n');
      message += '\n\n';
    }

    message += `Expected format:\n`;
    message += `\`\`\`markdown\n`;
    message += `## Sections\n\n`;
    message += `1. hero\n`;
    message += `2. service-intro\n`;
    message += `3. benefits\n`;
    message += `4. faq\n`;
    message += `5. cta-banner\n`;
    message += `\`\`\`\n\n`;
    message += `Source: Simplified Wireframe Section List Format`;

    const shouldBlock = highCount > 0;

    return {
      allowed: !shouldBlock,
      message,
      violations
    };
  }

  return {
    allowed: true,
    message: `Section list validation passed - ${sectionList?.length || 0} sections with valid kebab-case IDs`
  };
}
