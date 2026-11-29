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
  const pair = labelBodyPair(sentence.normalized);
  if (pair !== undefined && corpus.normalized_text.includes(pair[0]) && corpus.normalized_text.includes(pair[1])) {
    return { status: 'MATCHED', matched_file: corpus.file };
  }
  return { status: 'MISSING' };
}

// A value shaped "label: body" renders as two elements in some components;
// the pair is derived from the normalized sentence so writer markup never
// hides the split, and both sides must render.
function labelBodyPair(normalized: string): [string, string] | undefined {
  const first = normalized.indexOf(': ');
  if (first === -1 || normalized.indexOf(': ', first + 1) !== -1) return undefined;
  const label = normalized.slice(0, first).trim();
  const body = normalized.slice(first + 2).trim();
  if (label.length === 0 || body.length === 0) return undefined;
  if (label.length > 80 || /[.!?]/.test(label)) return undefined;
  return [label, body];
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
