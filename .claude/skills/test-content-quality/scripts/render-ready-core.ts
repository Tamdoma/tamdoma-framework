import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from 'js-yaml';
import { extractMarkdownBody } from '../../_shared/libraries/humanizer-validator/scripts/lib/markdown-body';
import type { Violation } from '../../_shared/libraries/humanizer-validator/scripts/lib/types';

interface RenderReadyProhibitions {
  $schema: 'render-ready-prohibitions-v1';
  authoring_label_prefixes: string[];
  conventional_titles: Record<string, string[]>;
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
    ...taxonomyParticleViolations(filePath, fields, parentSlugTitleCased, prohibitions.conventional_titles[parentSlugSegment] ?? [])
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

function taxonomyParticleViolations(filePath: string, fields: RenderReadyField[], parentSlugTitleCased: string, conventionalTitles: string[]): Violation[] {
  const parentTokens = parentSlugTitleCased.split(/\s+/);
  return fields
    .filter((field) => field.kind === 'heading')
    .flatMap((field) => {
      if (conventionalTitles.includes(field.value.trim())) return [];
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
