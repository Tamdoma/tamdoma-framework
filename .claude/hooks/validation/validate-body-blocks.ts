/**
 * BODY BLOCK VALIDATOR
 *
 * Ensures each H2 section in content files is not blank.
 * A section is blank only when nothing sits between its heading and the
 * next heading of the same or higher level. Any non-whitespace line counts
 * as content: text, list, table, image, HTML, a horizontal rule, or a
 * lower-level subsection.
 *
 * Source: Rigid Content Structure Fix (2026-01-01)
 *
 * Only validates:
 * - Workspace runtime files in /.spec/workspaces/[workspace]/deliverables/writing/pages/
 * - Root fallback files in /.spec/writing/deliverables/pages/
 * - Markdown files (.md)
 */

import { CONTENT_PATHS, matchesContentPath, repoRelativePath } from '../infrastructure/paths';

interface H2Section {
  heading: string;
  content: string;
}

interface BodyBlockResult {
  allowed: boolean;
  message: string;
}

const SECTION_BOUNDARY_PATTERN = /^#{1,2}\s+/;
const H2_HEADING_PATTERN = /^##\s+/;

/**
 * Check if file should be validated
 */
export function shouldValidate(filePath: string): boolean {
  const normalized = repoRelativePath(filePath).toLowerCase();

  if (!normalized.endsWith('.md')) return false;

  return matchesContentPath(normalized, CONTENT_PATHS.WRITING_PAGES);
}

/**
 * Extract H2 sections from markdown. A section ends at the next heading of
 * the same or higher level (H1 or H2); lower-level headings stay content.
 */
export function extractH2Sections(content: string): H2Section[] {
  const sections: H2Section[] = [];
  const lines = content.split('\n');
  let currentSection: string | null = null;
  let currentContent: string[] = [];

  for (const line of lines) {
    if (SECTION_BOUNDARY_PATTERN.test(line)) {
      if (currentSection) {
        sections.push({
          heading: currentSection,
          content: currentContent.join('\n')
        });
        currentSection = null;
        currentContent = [];
      }
      if (H2_HEADING_PATTERN.test(line)) {
        currentSection = line.replace(H2_HEADING_PATTERN, '').trim();
      }
    } else if (currentSection) {
      currentContent.push(line);
    }
  }

  if (currentSection) {
    sections.push({
      heading: currentSection,
      content: currentContent.join('\n')
    });
  }

  return sections;
}

/**
 * A section has content when at least one line is not whitespace
 */
function hasContent(content: string): boolean {
  return content.split('\n').some((line) => line.trim().length > 0);
}

/**
 * Main validation function
 */
export function validateBodyBlocks(filePath: string, content: string): BodyBlockResult {
  if (!shouldValidate(filePath)) {
    return { allowed: true, message: 'Not a content file - skipping body block validation' };
  }

  const sections = extractH2Sections(content);
  const blankSections: string[] = [];

  for (const section of sections) {
    if (!hasContent(section.content)) {
      blankSections.push(section.heading);
    }
  }

  if (blankSections.length > 0) {
    return {
      allowed: false,
      message: `BLOCKED: ${blankSections.length} blank section(s) found.\n\n` +
               `Blank sections:\n- ${blankSections.join('\n- ')}\n\n` +
               `An H2 section is blank only when nothing sits between its heading and\n` +
               `the next heading of the same or higher level. Any non-whitespace line\n` +
               `counts as content, including a subsection.\n\n` +
               `Source: Body Block Rule (Rigid Content Structure Fix)`
    };
  }

  return {
    allowed: true,
    message: `Body block validation passed - ${sections.length} sections checked`
  };
}
