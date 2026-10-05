import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from 'js-yaml';
import { extractMarkdownBody } from '../../_shared/libraries/humanizer-validator/scripts/lib/markdown-body';
import type { Violation } from '../../_shared/libraries/humanizer-validator/scripts/lib/types';

interface RenderReadyProhibitions {
  $schema: 'render-ready-prohibitions-v1';
  authoring_label_prefixes: string[];
}

interface Frontmatter {
  route?: string;
}

interface RenderReadyField {
  kind: 'heading' | 'anchor';
  value: string;
  line: number;
}

const constantsPath = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '_shared', 'constants', 'render-ready-prohibitions.json');
const iaSkillPath = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'arch-create-ia', 'SKILL.md');

export class RenderReadyTableError extends Error {
  readonly reason: 'missing-marker' | 'missing-table' | 'malformed-table' | 'unparseable-row' | 'no-slugs';
  readonly path: string;

  constructor(reason: RenderReadyTableError['reason'], path: string, detail: string) {
    super(`${path}: ${detail}`);
    this.name = 'RenderReadyTableError';
    this.reason = reason;
    this.path = path;
  }
}

export function validateRenderReadyFields(filePath: string, contentRoot: string): Violation[] {
  const source = readFileSync(filePath, 'utf8');
  const route = extractRoute(source);
  if (route === null) return [];
  const parentSlugSegment = route.split('/').filter(Boolean)[0];
  if (!parentSlugSegment) return [];

  const prohibitions = readRenderReadyProhibitions();
  const parentSlugTitleCased = titleCaseSlugSegment(parentSlugSegment);
  const body = extractMarkdownBody(source);
  const fields = extractRenderReadyFields(body.body, body.line_offset);
  const violations = [
    ...authoringLabelViolations(filePath, fields, prohibitions.authoring_label_prefixes),
    ...taxonomyParticleViolations(filePath, fields, parentSlugSegment, parentSlugTitleCased, standardPageSlugs())
  ];
  return violations.sort((a, b) => a.line - b.line || a.rule.localeCompare(b.rule));
}

function extractRoute(source: string): string | null {
  const normalized = source.replace(/\r\n/g, '\n');
  const match = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(normalized);
  if (!match) return null;
  const frontmatter = load(match[1]) as Frontmatter;
  return frontmatter.route ?? null;
}

function readRenderReadyProhibitions(): RenderReadyProhibitions {
  return JSON.parse(readFileSync(constantsPath, 'utf8')) as RenderReadyProhibitions;
}

export function standardPageSlugs(skillPath: string = iaSkillPath): Set<string> {
  const lines = readFileSync(skillPath, 'utf8').split('\n');
  const markerIndex = lines.findIndex((line) => line.includes('**Classification rules:**'));
  if (markerIndex === -1) {
    throw new RenderReadyTableError('missing-marker', skillPath, 'no **Classification rules:** marker found');
  }
  const tableStart = markerIndex + 1 + lines.slice(markerIndex + 1).findIndex((line) => line.trim() !== '');
  if (tableStart === markerIndex || !lines[tableStart].startsWith('|')) {
    throw new RenderReadyTableError('missing-table', skillPath, 'no table follows the **Classification rules:** marker');
  }
  const tableRows: string[] = [];
  for (const line of lines.slice(tableStart)) {
    if (!line.startsWith('|')) break;
    tableRows.push(line);
  }
  const separatorCells = tableRows.length > 1 ? tableCells(tableRows[1]) : [];
  if (tableCells(tableRows[0] ?? '').length !== 2 || separatorCells.length !== 2 || !separatorCells.every((cell) => /^:?-{3,}:?$/.test(cell))) {
    throw new RenderReadyTableError('malformed-table', skillPath, `malformed header or separator row: ${tableRows[0] ?? ''} / ${tableRows[1] ?? ''}`);
  }
  const slugs = tableRows.slice(2).flatMap((row) => {
    const cells = tableCells(row);
    if (cells.length !== 2) {
      throw new RenderReadyTableError('unparseable-row', skillPath, `row has ${cells.length} cells, expected 2: ${row}`);
    }
    const [condition, pageType] = cells;
    if (pageType.includes('Named template')) return [];
    if (condition === 'When uncertain') return [];
    const listMatch = /\(([a-z0-9-]+(?:\s*,\s*[a-z0-9-]+)+)\)/.exec(condition);
    if (listMatch) return listMatch[1].split(',').map((slug) => slug.trim());
    const stripped = condition.replace(/(?:\s+Homepage|\s*pages?)$/, '');
    if (stripped !== condition && stripped !== '') return [slugify(stripped)];
    throw new RenderReadyTableError('unparseable-row', skillPath, `condition yields no slug: ${row}`);
  });
  if (slugs.length === 0) {
    throw new RenderReadyTableError('no-slugs', skillPath, 'classification table produced no slugs');
  }
  return new Set(slugs);
}

function tableCells(row: string): string[] {
  const cells = row.split('|').slice(1);
  if (cells.length > 0 && cells[cells.length - 1].trim() === '') cells.pop();
  return cells.map((cell) => cell.trim());
}

function slugify(text: string): string {
  return text.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function titleCaseSlugSegment(segment: string): string {
  return segment
    .split('-')
    .filter(Boolean)
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1).toLowerCase()}`)
    .join(' ');
}

function extractRenderReadyFields(body: string, lineOffset: number): RenderReadyField[] {
  return body.split('\n').flatMap((line, index) => {
    const fileLine = lineOffset + index;
    const headingMatch = /^(#{1,6}) (.+)$/.exec(line);
    const headingFields: RenderReadyField[] = headingMatch
      ? [{ kind: 'heading', value: headingMatch[2].trim(), line: fileLine }]
      : [];
    const anchorFields: RenderReadyField[] = Array.from(line.matchAll(/\[([^\]]+)\]\([^)]+\)/g)).map((match) => ({
      kind: 'anchor',
      value: match[1].trim(),
      line: fileLine
    }));
    return [...headingFields, ...anchorFields];
  });
}

function authoringLabelViolations(filePath: string, fields: RenderReadyField[], prefixes: string[]): Violation[] {
  return fields.flatMap((field) => {
    const prefix = prefixes.find((candidate) => field.value.trimStart().startsWith(candidate));
    return prefix
      ? [{
          file: filePath,
          line: field.line,
          paragraph_excerpt: field.value,
          rule: 'authoring-label-leak',
          evidence: prefix
        }]
      : [];
  });
}

function taxonomyParticleViolations(filePath: string, fields: RenderReadyField[], parentSlugSegment: string, parentSlugTitleCased: string, standardSlugs: Set<string>): Violation[] {
  if (standardSlugs.has(parentSlugSegment)) return [];
  const parentTokens = parentSlugTitleCased.split(/\s+/);
  return fields
    .filter((field) => field.kind === 'heading')
    .flatMap((field) => {
      const tokens = field.value.trim().split(/\s+/);
      return tokens.length > parentTokens.length && parentTokens.every((token, index) => tokens[index] === token)
        ? [{
            file: filePath,
            line: field.line,
            paragraph_excerpt: field.value,
            rule: 'taxonomy-particle-leak',
            evidence: parentSlugTitleCased
          }]
        : [];
    });
}
