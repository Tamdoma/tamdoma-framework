export type RuleSeverity = 'hard-fail' | 'density-capped';
export type ParagraphKind = 'table' | 'blockquote';
export type ThresholdState = 'seeded' | 'not_applicable' | 'requires-calibration';

export interface RuleThreshold {
  state: ThresholdState;
  per_thousand_words?: number;
  per_paragraph?: number;
  max_words_per_paragraph?: number;
  long_sentence_word_threshold?: number;
  max_long_sentences_per_paragraph?: number;
}

export interface RuleAdapter {
  rule_id: string;
  family: 'humanizer' | 'paragraph-structure';
  category: string;
  severity: RuleSeverity;
  binds_to_pass: 1;
  contract_source: string;
  threshold: RuleThreshold;
  patterns?: string[];
  exempts?: ParagraphKind[];
}

export interface ExtractedBody {
  body: string;
  line_offset: number;
}

export interface SkipMarker {
  line: number;
  reason: string;
}

export interface Paragraph {
  start_line: number;
  end_line: number;
  text: string;
  sentences: string[];
  kind?: ParagraphKind;
  skip?: SkipMarker;
}

export interface Violation {
  file: string;
  line: number;
  paragraph_excerpt: string;
  rule: string;
  evidence: string;
}

export interface ValidationReport {
  status: 'pass' | 'fail';
  file: string;
  checked_rules: string[];
  skipped: SkipMarker[];
  violations: Violation[];
}

export class ValidatorHalt extends Error {
  code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'ValidatorHalt';
    this.code = code;
  }
}
