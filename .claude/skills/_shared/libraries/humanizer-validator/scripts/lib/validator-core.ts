import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractMarkdownBody } from './markdown-body';
import { splitParagraphs } from './paragraph-splitter';
import { loadRules } from './rule-loader';
import { runRules } from './rule-runner';
import type { ValidationReport } from './types';

const libraryRoot = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const ruleDirectory = join(libraryRoot, 'kit', 'rules');

export function validateMarkdownFile(file: string, selectedRuleIds: string[] = []): ValidationReport {
  const source = readFileSync(file, 'utf8');
  const body = extractMarkdownBody(source);
  const split = splitParagraphs(body.body, body.line_offset, file);
  const rules = loadRules(ruleDirectory, selectedRuleIds);
  return runRules(file, split.paragraphs, split.violations, split.skipped, rules);
}

export function validatorRuleDirectory(): string {
  return ruleDirectory;
}
