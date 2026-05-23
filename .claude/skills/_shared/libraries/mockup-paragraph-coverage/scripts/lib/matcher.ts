import { MIN_PROSE_CHARS } from './normalizer';
import type { MatchVerdict, MockupCorpus, ParagraphReport, WriterParagraph } from './types';

export function matchParagraph(paragraph: WriterParagraph, corpus: MockupCorpus): MatchVerdict {
  if (paragraph.skip !== undefined) {
    return { status: 'SKIPPED:MOCKUP_SKIP', reason: paragraph.skip.reason };
  }
  if (paragraph.normalized.length < MIN_PROSE_CHARS) {
    return { status: 'SKIPPED:BELOW_MIN_PROSE_CHARS', reason: `below MIN_PROSE_CHARS=${MIN_PROSE_CHARS}` };
  }
  if (corpus.normalized_text.includes(paragraph.normalized)) {
    return { status: 'MATCHED', matched_file: corpus.file };
  }
  return { status: 'MISSING' };
}

export function paragraphReport(paragraph: WriterParagraph, verdict: MatchVerdict): ParagraphReport {
  return {
    writer_file: paragraph.file,
    line: paragraph.line,
    text: paragraph.text,
    status: verdict.status,
    matched_file: verdict.matched_file,
    reason: verdict.reason,
  };
}
