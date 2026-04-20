/**
 * FRONTMATTER UTILITIES
 *
 * Centralized utility for extracting and parsing YAML frontmatter.
 * Handles various line ending formats (CRCRLF, CRLF, CR, LF) and BOM.
 *
 * All hooks should import from this module instead of implementing
 * their own frontmatter extraction to ensure consistent behavior.
 */

import type { Frontmatter } from '../types';

interface YamlLoader {
  load(content: string): unknown;
}

const yaml = require('js-yaml') as YamlLoader;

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

/**
 * Extract YAML frontmatter from content.
 * Returns parsed object, or null if no frontmatter found.
 * Returns { _error: message } if frontmatter exists but has parse errors.
 */
export function extractFrontmatter(content: string): Frontmatter | null {
  const normalized = normalizeNewlines(content);
  const match = normalized.match(/^---\n([\s\S]*?)\n---/);

  if (!match) return null;

  try {
    return parseYamlObject(match[1]) as Frontmatter;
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
