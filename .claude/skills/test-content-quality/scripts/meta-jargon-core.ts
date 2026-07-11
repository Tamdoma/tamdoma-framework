import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractMarkdownBody } from '../../_shared/libraries/humanizer-validator/scripts/lib/markdown-body';
import { ValidatorHalt, type Violation } from '../../_shared/libraries/humanizer-validator/scripts/lib/types';
import { resolveMatchedUnitSpec, type UnitSpec } from './content-depth-core';

interface MetaJargonProhibitions {
  $schema: 'meta-jargon-prohibitions-v1';
  prohibited_terms: string[];
}

const constantsPath = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '_shared', 'constants', 'meta-jargon-prohibitions.json');
const expectedConstantsShape = '$schema meta-jargon-prohibitions-v1 and a non-empty prohibited_terms array of unique non-empty strings';

export function validateMetaJargon(filePath: string, contentRoot: string, specIndex: Map<string, UnitSpec>): Violation[] {
  const { outputRelpath, spec } = resolveMatchedUnitSpec(filePath, contentRoot, specIndex);
  const prohibitions = readMetaJargonProhibitions();
  const exemptions = new Set((spec.inputs.voice?.vocabulary.use ?? []).map(normalizeTerm));
  const terms = prohibitions.prohibited_terms.filter((term) => !exemptions.has(normalizeTerm(term)));
  const body = extractMarkdownBody(readFileSync(filePath, 'utf8'));
  return terms.flatMap((term) => [
    ...bodyViolations(filePath, body.body, body.line_offset, term, spec, outputRelpath),
    ...specSurfaceViolations(filePath, spec.inputs.seo.title, 'inputs.seo.title', term, spec, outputRelpath),
    ...specSurfaceViolations(filePath, spec.inputs.seo.description, 'inputs.seo.description', term, spec, outputRelpath)
  ]);
}

function readMetaJargonProhibitions(): MetaJargonProhibitions {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(constantsPath, 'utf8'));
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new ValidatorHalt('INVALID_CONSTANTS', `Invalid constants at ${constantsPath}; expected ${expectedConstantsShape}: ${error.message}`);
  }
  if (!isMetaJargonProhibitions(parsed)) {
    throw new ValidatorHalt('INVALID_CONSTANTS', `Invalid constants at ${constantsPath}; expected ${expectedConstantsShape}`);
  }
  return parsed;
}

function isMetaJargonProhibitions(value: unknown): value is MetaJargonProhibitions {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const candidate = value as { $schema?: unknown; prohibited_terms?: unknown };
  if (candidate.$schema !== 'meta-jargon-prohibitions-v1' || !Array.isArray(candidate.prohibited_terms) || candidate.prohibited_terms.length === 0) return false;
  if (!candidate.prohibited_terms.every((term) => typeof term === 'string' && term.trim().length > 0)) return false;
  const normalized = candidate.prohibited_terms.map((term) => normalizeTerm(term as string));
  return new Set(normalized).size === normalized.length;
}

function bodyViolations(filePath: string, body: string, lineOffset: number, term: string, spec: UnitSpec, outputRelpath: string): Violation[] {
  const pattern = termPattern(term);
  const lines = body.split('\n');
  const index = lines.findIndex((line) => pattern.test(projectVisibleLinkText(line)));
  if (index === -1) return [];
  return [{
    file: filePath,
    line: lineOffset + index,
    paragraph_excerpt: lines[index],
    rule: 'meta-jargon',
    evidence: evidence(term, 'body', spec, outputRelpath)
  }];
}

function specSurfaceViolations(filePath: string, value: string, surface: 'inputs.seo.title' | 'inputs.seo.description', term: string, spec: UnitSpec, outputRelpath: string): Violation[] {
  if (!termPattern(term).test(value)) return [];
  return [{
    file: filePath,
    line: 0,
    paragraph_excerpt: value,
    rule: 'meta-jargon',
    evidence: evidence(term, surface, spec, outputRelpath)
  }];
}

function evidence(term: string, surface: 'body' | 'inputs.seo.title' | 'inputs.seo.description', spec: UnitSpec, outputRelpath: string): string {
  return `prohibited term ${term}; surface ${surface}; unit_id ${spec.unit_id}; output_relpath ${outputRelpath}; contract: write-content/kit/contracts.md#audience-language-contract`;
}

function termPattern(term: string): RegExp {
  const literal = term.trim().split(/\s+/u).map(escapeRegExp).join('\\s+');
  return new RegExp(`(?<![\\p{L}\\p{N}])${literal}(?![\\p{L}\\p{N}])`, 'iu');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeTerm(value: string): string {
  return value.trim().replace(/\s+/gu, ' ').toLowerCase();
}

function projectVisibleLinkText(line: string): string {
  let projected = '';
  let cursor = 0;
  while (cursor < line.length) {
    if (line[cursor] !== ']' || line[cursor + 1] !== '(') {
      projected += line[cursor];
      cursor += 1;
      continue;
    }
    const destinationEnd = findLinkDestinationEnd(line, cursor + 1);
    if (destinationEnd === -1) {
      projected += line[cursor];
      cursor += 1;
      continue;
    }
    projected += ']';
    cursor = destinationEnd + 1;
  }
  return projected;
}

function findLinkDestinationEnd(line: string, openingParenthesis: number): number {
  let depth = 1;
  let inAngleDestination = false;
  for (let index = openingParenthesis + 1; index < line.length; index += 1) {
    const char = line[index];
    if (char === '\\') {
      index += 1;
      continue;
    }
    if (char === '<' && depth === 1) {
      inAngleDestination = true;
      continue;
    }
    if (char === '>' && inAngleDestination) {
      inAngleDestination = false;
      continue;
    }
    if (inAngleDestination) continue;
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (depth === 0) return index;
  }
  return -1;
}
