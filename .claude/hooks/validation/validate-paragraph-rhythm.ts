/**
 * PARAGRAPH RHYTHM VALIDATOR
 *
 * Enforces readability rules for paragraph structure:
 * - Hard max: ~45 words per paragraph
 * - Max 3 sentences per paragraph
 * - Long sentence trigger: 21+ words - only 1 allowed per paragraph
 * - No walls of text (consecutive long paragraphs)
 *
 * Source: Rigid Content Structure Fix (2026-01-01)
 *
 * Only validates:
 * - Files in /.spec/workspaces/[workspace]/deliverables/writing/pages/
 * - Root fallback files in /.spec/writing/deliverables/pages/
 * - Markdown files (.md)
 */

import { CONTENT_PATHS, matchesContentPath, repoRelativePath } from '../infrastructure/paths';
import { removeFrontmatter } from '../infrastructure/frontmatter-utils';

interface Paragraph {
  text: string;
  wordCount: number;
  lineNumber: number;
}

interface Sentence {
  text: string;
  wordCount: number;
}

type StackingResult =
  | { violation: true; message: string; wordCounts: number[] }
  | { violation: false };

interface WallViolation {
  startLine: number | null;
  paragraphCount: number;
  message: string;
}

interface RhythmViolation {
  type: string;
  line: number | null;
  wordCount?: number;
  message: string;
}

interface RhythmResult {
  allowed: boolean;
  message: string;
  violations?: RhythmViolation[];
}

// Thresholds (from writing SKILL.md)
export const THRESHOLDS = {
  maxWordsPerParagraph: 45,
  maxSentencesPerParagraph: 3,
  longSentenceWords: 21,
  maxConsecutiveLongParagraphs: 2, // Walls of text detection
  longParagraphWords: 40 // What counts as "long" for wall detection
} as const;

const BLANK_LINE_SPLIT_PATTERN = /\n\s*\n/;
const WHITESPACE_PATTERN = /\s+/;
const SENTENCE_SPLIT_PATTERN = /(?<=[.!?])\s+/;
const HEADING_PATTERN = /^#{1,6}\s/;
const UNORDERED_LIST_PATTERN = /^[-*+]\s/;
const ORDERED_LIST_PATTERN = /^\d+\.\s/;
const TABLE_PATTERN = /^\|/;
const BLOCKQUOTE_PATTERN = /^>/;
const HORIZONTAL_RULE_PATTERN = /^---+$/;

/**
 * Check if file should be validated
 */
export function shouldValidate(filePath: string): boolean {
  if (!filePath.replace(/\\/g, '/').toLowerCase().endsWith('.md')) return false;

  const normalized = repoRelativePath(filePath).toLowerCase();
  return matchesContentPath(normalized, CONTENT_PATHS.WRITING_PAGES);
}

/**
 * Count words in a string
 */
export function countWords(text: string): number {
  return text.trim().split(WHITESPACE_PATTERN).filter(w => w.length > 0).length;
}

/**
 * Extract paragraphs from markdown content
 * Paragraphs are separated by blank lines
 * Ignores: headings, lists, tables, code blocks, frontmatter
 */
export function extractParagraphs(content: string): Paragraph[] {
  const paragraphs: Paragraph[] = [];

  const withoutFrontmatter = removeFrontmatter(content);
  const withoutCode = withoutFrontmatter.replace(/```[\s\S]*?```/g, '');
  const blocks = withoutCode.split(BLANK_LINE_SPLIT_PATTERN);

  for (const block of blocks) {
    const trimmed = block.trim();

    if (!trimmed) continue;
    if (HEADING_PATTERN.test(trimmed)) continue;
    if (UNORDERED_LIST_PATTERN.test(trimmed) || ORDERED_LIST_PATTERN.test(trimmed)) continue;
    if (TABLE_PATTERN.test(trimmed)) continue;
    // Blockquotes/callouts have their own rhythm
    if (BLOCKQUOTE_PATTERN.test(trimmed)) continue;
    if (HORIZONTAL_RULE_PATTERN.test(trimmed)) continue;

    paragraphs.push({
      text: trimmed,
      wordCount: countWords(trimmed),
      lineNumber: content.substring(0, content.indexOf(trimmed)).split('\n').length
    });
  }

  return paragraphs;
}

/**
 * Extract sentences from a paragraph
 */
export function extractSentences(text: string): Sentence[] {
  const sentences = text.split(SENTENCE_SPLIT_PATTERN);
  return sentences.map(s => ({
    text: s.trim(),
    wordCount: countWords(s)
  })).filter(s => s.text.length > 0);
}

/**
 * Check for long sentence stacking
 * Rule: Don't stack multiple 21+ word sentences in one paragraph
 */
export function checkLongSentenceStacking(paragraph: Paragraph): StackingResult {
  const sentences = extractSentences(paragraph.text);
  const longSentences = sentences.filter(s => s.wordCount >= THRESHOLDS.longSentenceWords);

  if (longSentences.length > 1) {
    return {
      violation: true,
      message: `Paragraph at line ~${paragraph.lineNumber} has ${longSentences.length} long sentences (21+ words each) stacked together`,
      wordCounts: longSentences.map(s => s.wordCount)
    };
  }

  return { violation: false };
}

/**
 * Check for walls of text (consecutive long paragraphs)
 */
export function checkWallsOfText(paragraphs: Paragraph[]): WallViolation[] {
  const violations: WallViolation[] = [];
  let consecutiveLong = 0;
  let wallStartLine: number | null = null;

  for (const para of paragraphs) {
    if (para.wordCount >= THRESHOLDS.longParagraphWords) {
      if (consecutiveLong === 0) wallStartLine = para.lineNumber;
      consecutiveLong++;

      if (consecutiveLong >= THRESHOLDS.maxConsecutiveLongParagraphs) {
        violations.push({
          startLine: wallStartLine,
          paragraphCount: consecutiveLong,
          message: `Wall of text detected: ${consecutiveLong} consecutive long paragraphs starting at line ~${wallStartLine}`
        });
      }
    } else {
      consecutiveLong = 0;
      wallStartLine = null;
    }
  }

  return violations;
}

/**
 * Main validation function
 */
export function validateParagraphRhythm(filePath: string, content: string): RhythmResult {
  if (!shouldValidate(filePath)) {
    return { allowed: true, message: 'Not a content file - skipping rhythm validation' };
  }

  const paragraphs = extractParagraphs(content);
  const violations: RhythmViolation[] = [];

  for (const para of paragraphs) {
    if (para.wordCount > THRESHOLDS.maxWordsPerParagraph) {
      violations.push({
        type: 'max-words',
        line: para.lineNumber,
        wordCount: para.wordCount,
        message: `Paragraph at line ~${para.lineNumber} exceeds ${THRESHOLDS.maxWordsPerParagraph} words (has ${para.wordCount})`
      });
    }

    const sentences = extractSentences(para.text);
    if (sentences.length > THRESHOLDS.maxSentencesPerParagraph) {
      violations.push({
        type: 'max-sentences',
        line: para.lineNumber,
        message: `Paragraph at line ~${para.lineNumber} exceeds ${THRESHOLDS.maxSentencesPerParagraph} sentences (has ${sentences.length})`
      });
    }

    const stackingResult = checkLongSentenceStacking(para);
    if (stackingResult.violation) {
      violations.push({
        type: 'sentence-stacking',
        line: para.lineNumber,
        message: stackingResult.message
      });
    }
  }

  const wallViolations = checkWallsOfText(paragraphs);
  for (const wall of wallViolations) {
    violations.push({
      type: 'wall-of-text',
      line: wall.startLine,
      message: wall.message
    });
  }

  if (violations.length > 0) {
    let message = `BLOCKED: ${violations.length} paragraph rhythm violation(s).\n\n`;

    const maxWordViolations = violations.filter(v => v.type === 'max-words');
    const stackingViolations = violations.filter(v => v.type === 'sentence-stacking');
    const wallViolationsList = violations.filter(v => v.type === 'wall-of-text');

    if (maxWordViolations.length > 0) {
      message += `Paragraphs exceeding ${THRESHOLDS.maxWordsPerParagraph} words:\n`;
      message += maxWordViolations.map(v => `- Line ~${v.line}: ${v.wordCount} words`).join('\n');
      message += '\n\n';
    }

    const sentenceViolations = violations.filter(v => v.type === 'max-sentences');
    if (sentenceViolations.length > 0) {
      message += `Paragraphs exceeding ${THRESHOLDS.maxSentencesPerParagraph} sentences:\n`;
      message += sentenceViolations.map(v => `- ${v.message}`).join('\n');
      message += '\n\n';
    }

    if (stackingViolations.length > 0) {
      message += `Long sentence stacking (multiple 21+ word sentences):\n`;
      message += stackingViolations.map(v => `- ${v.message}`).join('\n');
      message += '\n\n';
    }

    if (wallViolationsList.length > 0) {
      message += `Walls of text (${THRESHOLDS.maxConsecutiveLongParagraphs}+ consecutive long paragraphs):\n`;
      message += wallViolationsList.map(v => `- ${v.message}`).join('\n');
      message += '\n\n';
    }

    message += `Fix by:\n`;
    message += `- Breaking long paragraphs into smaller ones\n`;
    message += `- Splitting long sentences or putting them in separate paragraphs\n`;
    message += `- Using lists for 3+ items instead of prose\n`;
    message += `- Adding breathing room between dense content\n\n`;
    message += `Source: Paragraph Rhythm Rules (Rigid Content Structure Fix)`;

    return { allowed: false, message, violations };
  }

  return {
    allowed: true,
    message: `Paragraph rhythm validation passed - ${paragraphs.length} paragraphs checked`
  };
}
