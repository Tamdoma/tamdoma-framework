import { MIN_PROSE_CHARS } from './normalizer';
import type { MatchVerdict, MockupCorpus, SentenceReport, WriterSentence } from './types';

export function matchSentence(sentence: WriterSentence, corpus: MockupCorpus): MatchVerdict {
  if (sentence.skip !== undefined) {
    return { status: 'SKIPPED:MOCKUP_SKIP', reason: sentence.skip.reason };
  }
  if (sentence.typed !== true && sentence.normalized.length < MIN_PROSE_CHARS) {
    return { status: 'SKIPPED:BELOW_MIN_PROSE_CHARS', reason: `below MIN_PROSE_CHARS=${MIN_PROSE_CHARS}` };
  }
  if (corpus.normalized_text.includes(sentence.normalized)) {
    return { status: 'MATCHED', matched_file: corpus.file };
  }
  return { status: 'MISSING' };
}

export function sentenceReport(sentence: WriterSentence, verdict: MatchVerdict): SentenceReport {
  return {
    writer_file: sentence.file,
    line: sentence.line,
    text: sentence.text,
    status: verdict.status,
    matched_file: verdict.matched_file,
    reason: verdict.reason,
  };
}
