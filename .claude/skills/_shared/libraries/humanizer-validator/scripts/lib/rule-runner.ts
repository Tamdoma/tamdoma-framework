import type { Paragraph, RuleAdapter, ValidationReport, Violation } from './types';

export function runRules(file: string, paragraphs: Paragraph[], skippedViolations: Violation[], skipped: ValidationReport['skipped'], rules: RuleAdapter[]): ValidationReport {
  const violations = [
    ...skippedViolations,
    ...rules.flatMap((rule) => {
      const evaluated = paragraphs.filter((paragraph) => !paragraph.skip && !(paragraph.kind && rule.exempts?.includes(paragraph.kind)));
      return runPatternRule(file, evaluated, rule);
    })
  ].sort((left, right) => left.line - right.line || left.rule.localeCompare(right.rule));
  return {
    status: violations.length === 0 ? 'pass' : 'fail',
    file,
    checked_rules: rules.map((rule) => rule.rule_id),
    skipped,
    violations
  };
}

function runPatternRule(file: string, paragraphs: Paragraph[], rule: RuleAdapter): Violation[] {
  const patterns = rule.patterns ?? [];
  const matchesByParagraph = paragraphs.map((paragraph) => matchesForParagraph(file, paragraph, rule.rule_id, patterns));
  const allMatches = matchesByParagraph.flat();
  if (rule.severity === 'hard-fail') return allMatches;
  const totalWords = paragraphs.reduce((count, paragraph) => count + wordCount(paragraph.text), 0);
  const perThousandLimit = rule.threshold.per_thousand_words ?? Number.POSITIVE_INFINITY;
  const fileDensity = totalWords === 0 ? 0 : allMatches.length / totalWords * 1000;
  const perParagraphLimit = rule.threshold.per_paragraph ?? Number.POSITIVE_INFINITY;
  const paragraphViolations = matchesByParagraph.flatMap((matches) => (matches.length > perParagraphLimit ? matches : []));
  return fileDensity > perThousandLimit ? allMatches : paragraphViolations;
}

function matchesForParagraph(file: string, paragraph: Paragraph, rule: string, patterns: string[]): Violation[] {
  const lowerText = paragraph.text.toLowerCase();
  return patterns
    .filter((pattern) => lowerText.includes(pattern.toLowerCase()))
    .map((pattern) => ({
      file,
      line: paragraph.start_line,
      paragraph_excerpt: excerpt(paragraph.text),
      rule,
      evidence: pattern
    }));
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter((word) => /[A-Za-z0-9]/.test(word)).length;
}

export function excerpt(text: string): string {
  return text.split(/\s+/).slice(0, 12).join(' ');
}
