/**
 * PLACEHOLDER VALIDATOR
 *
 * Three modes:
 * 1. Framework files (.claude/**, .temp/**): SKIP placeholder checks entirely
 * 2. Template files: BLOCK if NO placeholders found
 * 3. Deliverable files (.spec/**): BLOCK if placeholders found
 *
 * Enforcement boundary: strict on .spec/ outputs, permissive on .claude/ authoring docs.
 */

import * as path from 'path';

interface FindPlaceholderOptions {
  includeSemanticPatterns?: boolean;
  includeHtmlComments?: boolean;
  checkDeferralApproval?: boolean;
}

interface PlaceholderFindings {
  bracket: string[];
  semantic: string[];
  htmlComment: string[];
  unapprovedDeferral: string[];
}

interface PlaceholderResult {
  allowed: boolean;
  message: string;
  details?: PlaceholderFindings;
}

// Bracket-style placeholder patterns to detect
export const BRACKET_PLACEHOLDER_PATTERNS: RegExp[] = [
  /\[TODO[^\]]*\]/gi,
  /\[TBD[^\]]*\]/gi,
  /\[PLACEHOLDER[^\]]*\]/gi,
  /\[FIXME[^\]]*\]/gi,
  /\[INSERT [^\]]+\]/gi,
  /\[ADD [^\]]+\]/gi,
  /\[YYYY-MM-DD\]/g,
  /\[HH:MM\]/g,
  /\[YYYY-MM-DDTHH:MM:SSZ\]/g,
  /\[[a-z-]+\|[a-z-]+\]/gi,      // [option1|option2] choices
  /\[agent-name\]/gi,
  /\[skill-name\]/gi,
  /\[phase-name\]/gi,
  /\[filename\]/gi,
  /\[type\]/gi,
  /\[description\]/gi,
  /\[One sentence[^\]]*\]/gi,
  /\[2-3 sentences[^\]]*\]/gi,
  /\[Required [^\]]+\]/gi,
  /\[Optional[^\]]*\]/gi,
  /\[Domain-specific[^\]]*\]/gi,
  /\[First step[^\]]*\]/gi,
  /\[Second step[^\]]*\]/gi,
  /\[Continue[^\]]*\]/gi,
  /\[Expected[^\]]*\]/gi,
  /\[Section[^\]]*\]/gi,
  /\[what was[^\]]*\]/gi,
  /\[choices made[^\]]*\]/gi,
  /\[questions[^\]]*\]/gi,
  /\[Deliverable Title\]/gi,
  /\[Skill Name\]/gi,
  /\[Project Type\]/gi,
  /\[Name\]/gi,
  /\[Yes\/No\]/gi,
];

// P1: Semantic placeholder patterns - ambiguous completion language
// Source: 2025-12-17-astro-development-audit.md (lines 406-417)
// These indicate incomplete work that wasn't flagged by bracket patterns
export const SEMANTIC_PLACEHOLDER_PATTERNS: RegExp[] = [
  /\bnot yet implemented\b/gi,
  /\bfuture phase\b/gi,
  /\bwill require additional\b/gi,
  /\bneeds work:\b/gi,
  /\bsimpler than\b/gi,
  /\bto be added\b/gi,
  /\bto be completed\b/gi,
  /\bto be defined\b/gi,
  /\bto be determined\b/gi,
  /\bcoming soon\b/gi,
  /\bunder construction\b/gi,
  /\bpending implementation\b/gi,
  /\bplaceholder content\b/gi,
  /\blorem ipsum\b/gi,
  /\bdolor sit amet\b/gi,           // Common lorem ipsum continuation
];

// P2: HTML comment placeholder patterns - component-level markers
// Source: 2025-12-18-missing-mega-menus-audit.md (lines 453-467)
// These indicate planned but unimplemented components
export const HTML_COMMENT_PATTERNS: RegExp[] = [
  /<!--\s*.*Placeholder.*\s*-->/gi,   // Any comment containing "Placeholder"
  /<!--\s*Will be component\s*-->/gi, // Explicit "will be component" markers
  /<!--\s*TODO[^>]*-->/gi,
  /<!--\s*FIXME[^>]*-->/gi,
  /<!--\s*insert [^>]+ here[^>]*-->/gi,
  /<!--\s*add [^>]+ here[^>]*-->/gi,
  /<!--\s*replace with[^>]*-->/gi,
  /<!--\s*temporary[^>]*-->/gi,
  /<!--\s*needs [^>]+-->/gi,
];

// Patterns that are acceptable if "user approved" is present
// These are checked separately to allow legitimate deferrals
export const DEFERRAL_PATTERNS_REQUIRING_APPROVAL: RegExp[] = [
  /Components Not Yet Implemented/gi,
  /Future Phase/gi,
];

// Paths that ARE templates (must have placeholders)
const TEMPLATE_PATHS: string[] = [
  '_template',
  '/templates/',
  'template.md',
  '_shared',      // Shared boilerplate files can contain placeholders
];

/**
 * Check if path is a template
 */
export function isTemplatePath(filePath: string): boolean {
  const normalized = filePath.replace(/\\/g, '/').toLowerCase();
  return TEMPLATE_PATHS.some(t => normalized.includes(t.toLowerCase()));
}

/**
 * Check if placeholder enforcement should apply to this path
 * Only enforce on .spec/ deliverable paths - framework authoring files are permissive
 */
export function shouldEnforcePlaceholders(filePath: string): boolean {
  const normalized = String(filePath).replace(/\\/g, '/');
  // Only enforce on .spec/ paths (deliverables)
  // Skip .claude/**, .temp/**, and any other framework paths
  return normalized.includes('/.spec/') || normalized.startsWith('.spec/');
}

/**
 * Find all placeholders in content
 * @param {string} content - The content to check
 * @param {Object} options - Options for detection
 * @param {boolean} options.includeSemanticPatterns - Include semantic patterns (default: true)
 * @param {boolean} options.includeHtmlComments - Include HTML comment patterns (default: true)
 * @param {boolean} options.checkDeferralApproval - Check for unapproved deferrals (default: true)
 */
export function findPlaceholders(content: string, options: FindPlaceholderOptions = {}): PlaceholderFindings {
  const {
    includeSemanticPatterns = true,
    includeHtmlComments = true,
    checkDeferralApproval = true
  } = options;

  const found: PlaceholderFindings = {
    bracket: [],
    semantic: [],
    htmlComment: [],
    unapprovedDeferral: []
  };

  // Always check bracket patterns
  for (const pattern of BRACKET_PLACEHOLDER_PATTERNS) {
    const matches = content.match(pattern) || [];
    matches.forEach(m => found.bracket.push(m));
  }

  // P1: Check semantic patterns (ambiguous completion language)
  if (includeSemanticPatterns) {
    for (const pattern of SEMANTIC_PLACEHOLDER_PATTERNS) {
      const matches = content.match(pattern) || [];
      matches.forEach(m => found.semantic.push(m));
    }
  }

  // P2: Check HTML comment patterns (component-level placeholders)
  if (includeHtmlComments) {
    for (const pattern of HTML_COMMENT_PATTERNS) {
      const matches = content.match(pattern) || [];
      matches.forEach(m => found.htmlComment.push(m));
    }
  }

  // Check for deferral patterns that require "user approved"
  // Source: 2025-12-18-missing-mega-menus-audit.md (lines 463-467)
  if (checkDeferralApproval) {
    const hasUserApproval = /user approved/i.test(content);
    if (!hasUserApproval) {
      for (const pattern of DEFERRAL_PATTERNS_REQUIRING_APPROVAL) {
        const matches = content.match(pattern) || [];
        matches.forEach(m => found.unapprovedDeferral.push(m));
      }
    }
  }

  // Deduplicate each category
  found.bracket = [...new Set(found.bracket)];
  found.semantic = [...new Set(found.semantic)];
  found.htmlComment = [...new Set(found.htmlComment)];
  found.unapprovedDeferral = [...new Set(found.unapprovedDeferral)];

  return found;
}

/**
 * Get all placeholders as a flat array (backward compatibility)
 */
export function getAllPlaceholders(content: string, options: FindPlaceholderOptions = {}): string[] {
  const found = findPlaceholders(content, options);
  return [...found.bracket, ...found.semantic, ...found.htmlComment, ...found.unapprovedDeferral];
}

/**
 * Main validation function
 */
export function validatePlaceholders(filePath: string, content: string): PlaceholderResult {
  // Short-circuit for framework authoring files (non-.spec/ paths)
  // Only enforce placeholder checks on deliverables
  if (!shouldEnforcePlaceholders(filePath)) {
    return { allowed: true, message: 'Placeholder checks skipped for framework files' };
  }

  const isTemplate = isTemplatePath(filePath);

  // For templates, only check bracket placeholders (they SHOULD have them)
  // For non-templates, check all patterns
  const found = findPlaceholders(content, {
    includeSemanticPatterns: !isTemplate,
    includeHtmlComments: !isTemplate,
    checkDeferralApproval: !isTemplate
  });

  const bracketCount = found.bracket.length;
  const semanticCount = found.semantic.length;
  const htmlCommentCount = found.htmlComment.length;
  const deferralCount = found.unapprovedDeferral.length;
  const totalCount = bracketCount + semanticCount + htmlCommentCount + deferralCount;

  if (isTemplate) {
    // Template files MUST have bracket placeholders
    if (bracketCount === 0) {
      return {
        allowed: false,
        message: `BLOCKED: Template files must contain placeholders.\n` +
                 `Add [BRACKETED] placeholders to show what should be replaced.\n` +
                 `Example: [skill-name], [description], [TODO: explain]`
      };
    }
    return {
      allowed: true,
      message: `Template file with ${bracketCount} placeholders - OK`
    };
  } else {
    // Non-template files must NOT have any placeholder patterns
    if (totalCount > 0) {
      let message = `BLOCKED: Found ${totalCount} placeholder(s):\n`;

      if (bracketCount > 0) {
        message += `\nBracketed placeholders (${bracketCount}):\n`;
        message += `- ${found.bracket.slice(0, 3).join('\n- ')}`;
        if (bracketCount > 3) message += `\n- ... and ${bracketCount - 3} more`;
      }

      // P1: Semantic placeholder detection
      if (semanticCount > 0) {
        message += `\n\nIncomplete content markers (${semanticCount}):\n`;
        message += `- ${found.semantic.slice(0, 3).join('\n- ')}`;
        if (semanticCount > 3) message += `\n- ... and ${semanticCount - 3} more`;
        message += `\n\n⚠️  Phrases like "not yet implemented", "coming soon", "to be added" indicate incomplete work.`;
        message += `\n   Source: 2025-12-17-astro-development-audit.md`;
      }

      // P2: HTML comment placeholder detection
      if (htmlCommentCount > 0) {
        message += `\n\nHTML comment placeholders (${htmlCommentCount}):\n`;
        message += `- ${found.htmlComment.slice(0, 3).join('\n- ')}`;
        if (htmlCommentCount > 3) message += `\n- ... and ${htmlCommentCount - 3} more`;
        message += `\n\n⚠️  HTML comments like "<!-- Will be component -->" indicate unimplemented parts.`;
        message += `\n   Source: 2025-12-18-missing-mega-menus-audit.md`;
      }

      // Unapproved deferral detection
      if (deferralCount > 0) {
        message += `\n\nUnapproved feature deferrals (${deferralCount}):\n`;
        message += `- ${found.unapprovedDeferral.slice(0, 3).join('\n- ')}`;
        if (deferralCount > 3) message += `\n- ... and ${deferralCount - 3} more`;
        message += `\n\n⚠️  Deferral language like "Components Not Yet Implemented" requires "user approved" annotation.`;
        message += `\n   To allow: Add "user approved" near the deferral statement.`;
      }

      message += `\n\nAll content must be complete before writing deliverables.`;

      return {
        allowed: false,
        message,
        details: found
      };
    }
    return { allowed: true, message: 'No placeholders found - OK' };
  }
}
