/**
 * FRONTMATTER UTILITIES
 *
 * Centralized utility for extracting and parsing YAML frontmatter.
 * Handles various line ending formats (CRCRLF, CRLF, CR, LF) and BOM.
 *
 * All hooks should import from this module instead of implementing
 * their own frontmatter extraction to ensure consistent behavior.
 */

import * as yaml from 'js-yaml';
import type { Frontmatter } from '../types';

export interface FrontmatterSplit {
  frontmatter: string;
  body: string;
}

/**
 * Normalize line endings to LF for consistent parsing.
 * Handles: UTF-8 BOM, CRCRLF, CRLF, CR, LF
 */
export function normalizeNewlines(text: string): string {
  return String(text)
    .replace(/^\uFEFF/, '')       // Strip UTF-8 BOM (must be first)
    .replace(/\r\r\n/g, '\n')     // CRCRLF -> LF (must come before CRLF)
    .replace(/\r\n/g, '\n')       // CRLF -> LF
    .replace(/\r/g, '\n');        // CR -> LF
}

export function splitFrontmatter(content: string): FrontmatterSplit | null {
  const normalized = normalizeNewlines(content);
  const match = normalized.match(/^---\n([\s\S]*?)\n---/);
  return match
    ? { frontmatter: match[1], body: normalized.slice(match[0].length) }
    : null;
}

export function rewriteFrontmatter(
  content: string,
  transform: (frontmatter: string) => string
): string | null {
  const split = splitFrontmatter(content);
  return split
    ? `---\n${transform(split.frontmatter)}\n---${split.body}`
    : null;
}

export function removeFrontmatter(content: string): string {
  const normalized = normalizeNewlines(content);
  const split = splitFrontmatter(normalized);
  return split
    ? split.body.replace(/^\n/, '')
    : normalized;
}

/**
 * Extract YAML frontmatter from content.
 * Returns parsed object, or null if no frontmatter found.
 * Returns { _error: message } if frontmatter exists but has parse errors.
 */
export function extractFrontmatter(content: string): Frontmatter | null {
  const split = splitFrontmatter(content);
  if (!split) return null;

  try {
    return parseYamlObject(split.frontmatter) as Frontmatter;
  } catch (e) {
    return { _error: (e as Error).message };
  }
}

export function isFrontmatterError(fm: Frontmatter | null): fm is Frontmatter & { _error: string } {
  return fm !== null && typeof fm._error === 'string';
}

export function parseYamlObject(content: string): Record<string, unknown> {
  const parsed = yaml.load(content);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Expected YAML object frontmatter');
  }
  return parsed as Record<string, unknown>;
}

// The `batch.parent` skill name a batch skill's SKILL.md declares, or null.
export function batchParentFromContent(content: string): string | null {
  const frontmatter = extractFrontmatter(content);
  if (!frontmatter || isFrontmatterError(frontmatter)) return null;
  const batch = frontmatter.batch;
  if (typeof batch !== 'object' || batch === null || Array.isArray(batch)) return null;
  const parent = (batch as Record<string, unknown>).parent;
  return typeof parent === 'string' && parent.trim() !== '' ? parent : null;
}
