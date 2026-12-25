import { writeJsonReport } from '../../../report-emitter';
import { extractMockupCorpus } from '../../../mockup-paragraph-coverage/scripts/lib/mockup-extractor';
import { matchSentence, sentenceReport } from '../../../mockup-paragraph-coverage/scripts/lib/matcher';
import { MIN_PROSE_CHARS } from '../../../mockup-paragraph-coverage/scripts/lib/normalizer';
import type { MatchVerdict, MockupCorpus } from '../../../mockup-paragraph-coverage/scripts/lib/types';
import { extractDataFiles } from './data-extractor';
import { readCoverageContext } from './handoff';
import { enumerateHtmlPages } from './html-files';
import { pairDataFilesToRoutes } from './route-pairing';
import type { ParagraphReport, RenderCoverageReport, RouteReport, WriterParagraph } from './types';

export function runCoverage(testVerifyHandoffPath: string): RenderCoverageReport {
  const context = readCoverageContext(testVerifyHandoffPath);
  const pages = enumerateHtmlPages(context.dist_path);
  const { dataFiles, skippedFiles } = extractDataFiles(context.project_path, context.composition_maps_path);
  const pairs = pairDataFilesToRoutes(dataFiles, pages, context.project_path);

  const corpora = new Map(pages.map((page) => {
    const corpus = extractMockupCorpus(page.file_path);
    return [page.file_path, { corpus, corpusWords: wordStream(corpus.normalized_text) }] as const;
  }));
  const reports: RouteReport[] = dataFiles.map((dataFile) => {
    const page = pairs.get(dataFile) as (typeof pages)[number];
    const entry = corpora.get(page.file_path);
    if (entry === undefined) {
      throw new Error(`no corpus extracted for ${page.file_path}`);
    }
    const { corpus, corpusWords } = entry;
    const paragraphs: ParagraphReport[] = dataFile.paragraphs.map((paragraph) =>
      sentenceReport(paragraph, matchParagraph(paragraph, corpus, corpusWords)),
    );
    const missingCount = paragraphs.filter((paragraph) => paragraph.status === 'MISSING').length;
    const unclassified = dataFile.unclassified;
    return {
      route: page.route,
      data_file: dataFile.file,
      status: missingCount > 0 || unclassified.length > 0 ? 'fail' : 'pass',
      missing_count: missingCount,
      paragraphs,
      unclassified,
    };
  });

  const failedRoutes = reports.filter((report) => report.status === 'fail').map((report) => report.route);
  const report: RenderCoverageReport = {
    status: failedRoutes.length === 0 ? 'pass' : 'fail',
    checked_routes: reports.map((routeReport) => routeReport.route),
    failed_routes: failedRoutes,
    skipped_files: skippedFiles,
    skipped: reports.flatMap((routeReport) => routeReport.paragraphs.filter((paragraph) => paragraph.status.startsWith('SKIPPED:'))),
    unclassified: reports.flatMap((routeReport) => routeReport.unclassified),
    reports,
  };
  writeJsonReport(report, `${context.log_path}.render-coverage.json`, context.log_path);
  return report;
}

function matchParagraph(paragraph: WriterParagraph, corpus: MockupCorpus, corpusWords: string): MatchVerdict {
  if (paragraph.tableRow === true) return matchTableRow(paragraph, corpus);
  const verdict = matchSentence(paragraph, corpus);
  if (verdict.status !== 'MISSING') return verdict;
  const words = wordStream(paragraph.normalized);
  const wordCount = paragraph.normalized.split(/\s+/).filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
  const letterCount = words.replace(/[^\p{L}\p{N}]/gu, '').length;
  return wordCount >= 2 && letterCount >= MIN_PROSE_CHARS && corpusWords.includes(words)
    ? { status: 'MATCHED', matched_file: corpus.file }
    : verdict;
}

// A table row is one unit: its letters and digits must follow each other
// on the page in `wordStream` order, with only punctuation between them,
// so a label and a price swapped between rows never match. Its first and
// last number must be whole on the page: a neighbouring number character
// counts as part of that number unless whitespace (the page text's element
// boundary) sits between them, so `$5` never matches inside `$50`, `5.50`
// or `5:30`. No minimum length applies. A row with no letter or digit
// keeps the sentence matcher's path.
function matchTableRow(paragraph: WriterParagraph, corpus: MockupCorpus): MatchVerdict {
  const rowWords = wordStream(paragraph.normalized);
  if (!/[\p{L}\p{N}]/u.test(rowWords)) return matchSentence(paragraph, corpus);
  const { words: pageWords, spacedBefore } = rowWordsStream(corpus.normalized_text);
  const startsNumber = isRowNumberChar(rowWords.charAt(0));
  const endsNumber = isRowNumberChar(rowWords.charAt(rowWords.length - 1));
  let from = 0;
  for (;;) {
    const at = pageWords.indexOf(rowWords, from);
    if (at === -1) return { status: 'MISSING' };
    const end = at + rowWords.length;
    const startWhole =
      !startsNumber || at === 0 || !isRowNumberChar(pageWords.charAt(at - 1)) || spacedBefore[at] === true;
    const endWhole =
      !endsNumber ||
      end >= pageWords.length ||
      !isRowNumberChar(pageWords.charAt(end)) ||
      spacedBefore[end] === true;
    if (startWhole && endWhole) return { status: 'MATCHED', matched_file: corpus.file };
    from = at + 1;
  }
}

function isRowNumberChar(char: string): boolean {
  return /[\p{N},.]/u.test(char);
}

// The `wordStream` character class over the page text, keeping one flag per
// kept character: whether whitespace sits between it and the previous kept
// character. Punctuation alone never sets the flag, so digits joined by
// `:` or `-` stay one number while a block boundary separates numbers.
function rowWordsStream(text: string): { words: string; spacedBefore: boolean[] } {
  const chars = [...text];
  const kept: string[] = [];
  const spacedBefore: boolean[] = [];
  let spaced = false;
  chars.forEach((char, index) => {
    const flankedMark =
      (char === '.' || char === ',') &&
      index > 0 &&
      /\d/.test(chars[index - 1] as string) &&
      index + 1 < chars.length &&
      /\d/.test(chars[index + 1] as string);
    if (/[\p{L}\p{N}]/u.test(char) || flankedMark) {
      kept.push(char);
      spacedBefore.push(spaced);
      spaced = false;
      return;
    }
    if (/\s/u.test(char)) spaced = true;
  });
  return { words: kept.join(''), spacedBefore };
}

// Markup splits one data line across elements and redraws its punctuation
// (list bullets, quote markers, "Lead." shown as <strong>Lead</strong>, table
// pipes as cells), so the letters and digits in reading order decide presence
// for values of two or more words; a dropped or reordered word still misses,
// and short values keep the exact match so "$50" never matches inside "14250".
// A "." or "," flanked by digits survives the strip so "25,5" never matches
// the rescaled "255".
function wordStream(text: string): string {
  return text
    .replace(/(?<!\d)[.,]|[.,](?!\d)/g, '')
    .replace(/[^\p{L}\p{N}.,]+/gu, '');
}
