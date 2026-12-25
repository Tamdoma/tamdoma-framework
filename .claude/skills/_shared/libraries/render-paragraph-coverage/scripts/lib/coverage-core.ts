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
    return [page.file_path, { corpus, corpusWords: pageWordStream(corpus.normalized_text) }] as const;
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

function matchParagraph(paragraph: WriterParagraph, corpus: MockupCorpus, corpusWords: PageWordStream): MatchVerdict {
  if (paragraph.tableRow === true) return matchTableRow(paragraph, corpus, corpusWords);
  const verdict = matchSentence(paragraph, corpus);
  if (verdict.status !== 'MISSING') return verdict;
  const words = wordStream(paragraph.normalized);
  const wordCount = paragraph.normalized.split(/\s+/).filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
  const letterCount = words.replace(/[^\p{L}\p{N}]/gu, '').length;
  return wordCount >= 2 && letterCount >= MIN_PROSE_CHARS && corpusWords.words.includes(words)
    ? { status: 'MATCHED', matched_file: corpus.file }
    : verdict;
}

interface PageWordStream {
  words: string;
  numberInteriors: ReadonlySet<number>;
}

// Punctuation can join digits (5:30), but whitespace separates numbers.
// Unicode regex matches and indexOf both report UTF-16 offsets.
function pageWordStream(text: string): PageWordStream {
  let words = '';
  const numberInteriors = new Set<number>();
  for (const token of text.split(/\s+/)) {
    const part = wordStream(token);
    for (const match of part.matchAll(/(?<=[\p{N}.,])[\p{N}.,]/gu)) {
      numberInteriors.add(words.length + match.index);
    }
    words += part;
  }
  return { words, numberInteriors };
}

function matchTableRow(paragraph: WriterParagraph, corpus: MockupCorpus, page: PageWordStream): MatchVerdict {
  const rowWords = wordStream(paragraph.normalized);
  if (!/[\p{L}\p{N}]/u.test(rowWords)) return matchSentence(paragraph, corpus);
  let from = 0;
  for (;;) {
    const at = page.words.indexOf(rowWords, from);
    if (at === -1) return { status: 'MISSING' };
    if (!page.numberInteriors.has(at) && !page.numberInteriors.has(at + rowWords.length)) {
      return { status: 'MATCHED', matched_file: corpus.file };
    }
    from = at + 1;
  }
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
