import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractMarkdownBody } from '../../_shared/libraries/humanizer-validator/scripts/lib/markdown-body';
import type { Violation } from '../../_shared/libraries/humanizer-validator/scripts/lib/types';

interface RenderReadyProhibitions {
  $schema: 'render-ready-prohibitions-v1';
  authoring_label_prefixes: string[];
}

interface RenderReadyField {
  kind: 'heading' | 'anchor';
  value: string;
  line: number;
}

const constantsPath = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '_shared', 'constants', 'render-ready-prohibitions.json');

export function validateRenderReadyFields(filePath: string): Violation[] {
  const source = readFileSync(filePath, 'utf8');
  const prohibitions = readRenderReadyProhibitions();
  const body = extractMarkdownBody(source);
  const fields = extractRenderReadyFields(body.body, body.line_offset);
  return authoringLabelViolations(filePath, fields, prohibitions.authoring_label_prefixes).sort((a, b) => a.line - b.line);
}

function readRenderReadyProhibitions(): RenderReadyProhibitions {
  return JSON.parse(readFileSync(constantsPath, 'utf8')) as RenderReadyProhibitions;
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
