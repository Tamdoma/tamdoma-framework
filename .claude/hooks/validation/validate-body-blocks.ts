/**
 * BODY BLOCK VALIDATOR
 *
 * Ensures each H2 section in content files has at least one body block.
 * A body block is: paragraph, bullet list, numbered list, table, or callout.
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

// Body block patterns - what counts as a body block
export const BODY_BLOCK_PATTERNS: Record<string, RegExp> = {
  // Paragraph: any line that's not a heading, list item, table row, or empty
  paragraph: /^(?!#|[-*+]|\d+\.|\||>|```|---|\s*$).+/gm,
  // Unordered list items
  unorderedList: /^[-*+]\s+.+/gm,
  // Ordered list items
  orderedList: /^\d+\.\s+.+/gm,
  // Table rows (markdown tables)
  tableRow: /^\|.+\|$/gm,
  // Callouts/blockquotes
  callout: /^>\s+.+/gm,
  // Code blocks (count as body blocks)
  codeBlock: /```[\s\S]*?```/gm
};

/**
 * Check if file should be validated
 */
export function shouldValidate(filePath: string): boolean {
  const normalized = repoRelativePath(filePath).toLowerCase();

  // Only markdown files
  if (!normalized.endsWith('.md')) return false;

  return matchesContentPath(normalized, CONTENT_PATHS.WRITING_PAGES);
}

/**
 * Extract H2 sections from markdown
 */
export function extractH2Sections(content: string): H2Section[] {
  const sections: H2Section[] = [];
  const lines = content.split('\n');
  let currentSection: string | null = null;
  let currentContent: string[] = [];

  for (const line of lines) {
    if (line.match(/^##\s+/)) {
      // Save previous section
      if (currentSection) {
        sections.push({
          heading: currentSection,
          content: currentContent.join('\n')
        });
      }
      // Start new section
      currentSection = line.replace(/^##\s+/, '').trim();
      currentContent = [];
    } else if (currentSection) {
      currentContent.push(line);
    }
  }

  // Save last section
  if (currentSection) {
    sections.push({
      heading: currentSection,
      content: currentContent.join('\n')
    });
  }

  return sections;
}

/**
 * Check if content has at least one body block
 */
export function hasBodyBlock(content: string): boolean {
  // Check for code blocks first (they span multiple lines)
  if (BODY_BLOCK_PATTERNS.codeBlock.test(content)) return true;

  // Check for other patterns
  for (const [type, pattern] of Object.entries(BODY_BLOCK_PATTERNS)) {
    if (type === 'codeBlock') continue; // Already checked
    pattern.lastIndex = 0; // Reset regex state
    if (pattern.test(content)) return true;
  }

  return false;
}

/**
 * Main validation function
 */
export function validateBodyBlocks(filePath: string, content: string): BodyBlockResult {
  // Only validate content files
  if (!shouldValidate(filePath)) {
    return { allowed: true, message: 'Not a content file - skipping body block validation' };
  }

  const sections = extractH2Sections(content);
  const emptyBlocks: string[] = [];

  for (const section of sections) {
    // Skip sections that are just metadata or navigation
    if (section.heading.toLowerCase().includes('frontmatter') ||
        section.heading.toLowerCase().includes('metadata') ||
        section.heading.toLowerCase().includes('navigation')) {
      continue;
    }

    if (!hasBodyBlock(section.content)) {
      emptyBlocks.push(section.heading);
    }
  }

  if (emptyBlocks.length > 0) {
    return {
      allowed: false,
      message: `BLOCKED: ${emptyBlocks.length} section(s) missing body blocks.\n\n` +
               `Empty sections:\n- ${emptyBlocks.join('\n- ')}\n\n` +
               `Each H2 section must have at least one body block:\n` +
               `- Paragraph (regular text)\n` +
               `- Bullet list (- or * items)\n` +
               `- Numbered list (1. 2. 3. items)\n` +
               `- Table (| row | format |)\n` +
               `- Callout (> blockquote)\n` +
               `- Code block (\`\`\`code\`\`\`)\n\n` +
               `Source: Body Block Rule (Rigid Content Structure Fix)`
    };
  }

  return {
    allowed: true,
    message: `Body block validation passed - ${sections.length} sections checked`
  };
}
