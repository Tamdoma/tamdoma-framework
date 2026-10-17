import { MIN_PROSE_CHARS, normalizeText } from './normalizer';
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
  if (sentence.pair !== undefined && pairMatches(sentence.pair, corpus)) {
    return { status: 'MATCHED', matched_file: corpus.file };
  }
  return { status: 'MISSING' };
}

function pairMatches(pair: [string, string], corpus: MockupCorpus): boolean {
  const label = normalizeText(pair[0]);
  const body = normalizeText(pair[1]);
  if (label.length === 0 || body.length === 0) return false;
  return corpus.normalized_text.includes(label) && corpus.normalized_text.includes(body);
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
