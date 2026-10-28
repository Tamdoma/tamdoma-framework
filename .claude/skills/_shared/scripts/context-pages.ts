// Paged context delivery: one build split into PAGE_COUNT pages, each at most PAGE_SIZE
// JavaScript string.length characters, ending in a fingerprint line naming the full build.
// This module is the only copy of the page constants and the fingerprint format; the CLI,
// the handoff validator and peer leaves (delivery-live-check, batch-size-fit) import it.
import { createHash } from 'node:crypto';

export const PAGE_SIZE = 28000;
export const PAGE_COUNT = 10;

export const EXPECTED_WORKER_PAGE_LINES = 10;

// The fingerprint line is the page's last line and counts inside PAGE_SIZE. Longest form:
// '<!-- tamdoma-context page 10 of 10 length=4294967295 sha256=<64 hex> -->' is 52 fixed
// chars + 2 page digits + 10 length digits + 64 hex chars = 128, plus the newline that
// separates it from the body: 129. The body budget is PAGE_SIZE - 129. (Page numbers past
// 99 or lengths past 10 digits would exceed the reserve; the fit check refuses at 10
// pages long before either is reachable.)
export const PAGE_USABLE = PAGE_SIZE - 129;

export const FINGERPRINT_PATTERN = /^<!-- tamdoma-context page \d+ of \d+ length=\d+ sha256=[0-9a-f]{64} -->$/;

export const fingerprintLine = (pageNo: number, fullLength: number, sha256: string): string =>
  `<!-- tamdoma-context page ${pageNo} of ${PAGE_COUNT} length=${fullLength} sha256=${sha256} -->`;

// A page is the body slice plus the fingerprint line as its last line, joined by a newline
// owned by the format (an empty page is the fingerprint line alone). The body therefore
// always ends exactly where the slice ends; removing the page's last line restores it.
export const pageBody = (page: string): string => {
  const i = page.lastIndexOf('\n');
  return i < 0 ? '' : page.slice(0, i);
};

export type PageCut =
  | { status: 'ok'; bodies: string[] }
  | { status: 'fail'; reason: 'line-over-page'; lineIndex: number; lineLength: number };

// Splits text at the last line break at or under PAGE_USABLE from the page start. A cut
// newline must end its run (the next character is not a line break), so no body after the
// first starts with a newline the host would strip (#457); a candidate inside a run is
// skipped for the last earlier newline that does end its run. The body slice owns its
// terminating line break, so consecutive slices concatenate back to the input with no gap,
// overlap or reorder. A line that cannot start a page (no eligible break at or under the
// budget) reports line-over-page at that line, its length measured through the end of the
// following newline run, instead of being hard-cut.
export const pageBodies = (text: string): PageCut => {
  const bodies: string[] = [];
  let start = 0;
  while (start < text.length) {
    const end = Math.min(start + PAGE_USABLE, text.length);
    if (end === text.length) {
      bodies.push(text.slice(start));
      break;
    }
    let nl = text.lastIndexOf('\n', end - 1);
    while (nl >= start && text[nl + 1] === '\n') nl = text.lastIndexOf('\n', nl - 1);
    if (nl < start) {
      const next = text.indexOf('\n', start);
      let lineEnd = text.length;
      if (next >= 0) {
        lineEnd = next + 1;
        while (text[lineEnd] === '\n') lineEnd++;
      }
      return { status: 'fail', reason: 'line-over-page', lineIndex: bodies.length, lineLength: lineEnd - start };
    }
    bodies.push(text.slice(start, nl + 1));
    start = nl + 1;
  }
  return { status: 'ok', bodies };
};

const lowerBoundPages = (length: number): number => Math.max(1, Math.ceil(length / PAGE_USABLE));

export type PaginateResult =
  | { status: 'ok'; pages: string[] }
  | { status: 'fail'; reason: 'line-over-page'; lineIndex: number; lineLength: number };

// pages[i] is page i+1. Short builds are padded with fingerprint-only pages so a page past
// the end contains only its fingerprint line; a build over PAGE_COUNT pages returns all of
// its pages (fit checking is checkFit's job, not the walker's).
export const paginate = (text: string): PaginateResult => {
  const cut = pageBodies(text);
  if (cut.status === 'fail') return cut;
  const sha256 = createHash('sha256').update(text, 'utf8').digest('hex');
  const pages = cut.bodies.map((body, i) =>
    body + '\n' + fingerprintLine(i + 1, text.length, sha256)
  );
  while (pages.length < PAGE_COUNT) {
    pages.push(fingerprintLine(pages.length + 1, text.length, sha256));
  }
  return { status: 'ok', pages };
};

export const FIT_REASONS = ['handoff-over-limit', 'line-over-page', 'context-over-limit'] as const;
export type FitReason = (typeof FIT_REASONS)[number];

export type FitCheck = {
  skill: string;
  route?: string | null;
  batch?: string | null;
  handoffText: string;
  text: string;
};

// A refusal-ready failure: reason word, the lane it ran under (exactly one of route/batch)
// and the numbers the refusal line reports. size is the offending length in JavaScript
// string.length characters (handoff length, line length, or build length).
export type FitFailure = {
  reason: FitReason;
  skill: string;
  route: string | null;
  batch: string | null;
  size: number;
  pagesNeeded: number;
};

// Fit check over the built context, failures in fixed order: the raw handoff text over the
// whole budget, then any single line over PAGE_USABLE, then the build needing more pages
// than PAGE_COUNT. pages_needed is always reported, real on a clean walk and the
// lower-bound estimate when a long line stops the walk early.
export const checkFit = (check: FitCheck): FitFailure[] => {
  const lane = { skill: check.skill, route: check.route ?? null, batch: check.batch ?? null };
  const cut = pageBodies(check.text);
  const pagesNeeded = cut.status === 'ok' ? cut.bodies.length : lowerBoundPages(check.text.length);
  const failures: FitFailure[] = [];
  if (check.handoffText.length > PAGE_COUNT * PAGE_SIZE) {
    failures.push({ ...lane, reason: 'handoff-over-limit', size: check.handoffText.length, pagesNeeded });
  }
  if (cut.status === 'fail') {
    failures.push({ ...lane, reason: 'line-over-page', size: cut.lineLength, pagesNeeded });
  }
  if (pagesNeeded > PAGE_COUNT) {
    failures.push({ ...lane, reason: 'context-over-limit', size: check.text.length, pagesNeeded });
  }
  return failures;
};

// One structured stderr line; the CLI prefixes 'inject-context:'.
export const formatRefusal = (failure: FitFailure): string =>
  `reason=${failure.reason} skill=${failure.skill} ${failure.batch != null ? `batch=${failure.batch}` : `route=${failure.route ?? ''}`} size=${failure.size} pages_needed=${failure.pagesNeeded} max_pages=${PAGE_COUNT}`;
