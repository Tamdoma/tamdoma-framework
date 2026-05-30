import type { Paragraph, RuleAdapter, ValidationReport, Violation } from './types';

export function runRules(file: string, paragraphs: Paragraph[], skippedViolations: Violation[], skipped: ValidationReport['skipped'], rules: RuleAdapter[]): ValidationReport {
  const evaluatedParagraphs = paragraphs.filter((paragraph) => !paragraph.skip);
  const violations = [
    ...skippedViolations,
    ...rules.flatMap((rule) => rule.rule_id === 'paragraph-structure'
      ? runParagraphStructure(file, evaluatedParagraphs, rule)
      : runPatternRule(file, evaluatedParagraphs, rule))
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
  const allMatches = paragraphs.flatMap((paragraph) => matchesForParagraph(file, paragraph, rule.rule_id, patterns));
  if (rule.severity === 'hard-fail') return allMatches;
  const totalWords = paragraphs.reduce((count, paragraph) => count + wordCount(paragraph.text), 0);
  const perThousandLimit = rule.threshold.per_thousand_words ?? Number.POSITIVE_INFINITY;
  const fileDensity = totalWords === 0 ? 0 : allMatches.length / totalWords * 1000;
  const fileExceeded = fileDensity > perThousandLimit;
  const paragraphViolations = paragraphs.flatMap((paragraph) => {
    const paragraphMatches = matchesForParagraph(file, paragraph, rule.rule_id, patterns);
    return paragraphMatches.length > (rule.threshold.per_paragraph ?? Number.POSITIVE_INFINITY)
      ? paragraphMatches
      : [];
  });
  return fileExceeded ? allMatches : paragraphViolations;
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

function runParagraphStructure(file: string, paragraphs: Paragraph[], rule: RuleAdapter): Violation[] {
  const maxWords = rule.threshold.max_words_per_paragraph ?? 45;
  const longSentenceWords = rule.threshold.long_sentence_word_threshold ?? 21;
  const maxLongSentences = rule.threshold.max_long_sentences_per_paragraph ?? 1;
  return paragraphs.flatMap((paragraph) => {
    if (paragraph.kind === 'table') return [];
    const violations: Violation[] = [];
    const count = wordCount(paragraph.text);
    const longSentences = paragraph.sentences.filter((sentence) => wordCount(sentence) >= longSentenceWords);
    if (count > maxWords) {
      violations.push({
        file,
        line: paragraph.start_line,
        paragraph_excerpt: excerpt(paragraph.text),
        rule: rule.rule_id,
        evidence: `paragraph_too_long:${count}`
      });
    }
    if (longSentences.length > maxLongSentences) {
      violations.push({
        file,
        line: paragraph.start_line,
        paragraph_excerpt: excerpt(paragraph.text),
        rule: rule.rule_id,
        evidence: `long_sentence_cluster:${longSentences.length}`
      });
    }
    if (paragraph.sentences.length > 3) {
      violations.push({
        file,
        line: paragraph.start_line,
        paragraph_excerpt: excerpt(paragraph.text),
        rule: rule.rule_id,
        evidence: `too_many_sentences:${paragraph.sentences.length}`
      });
    }
    return violations;
  });
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter((word) => /[A-Za-z0-9]/.test(word)).length;
}

export function excerpt(text: string): string {
  return text.split(/\s+/).slice(0, 12).join(' ');
}
