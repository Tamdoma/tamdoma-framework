#!/usr/bin/env bun

// The two-inspector overlap estimator (W5). Pure: no filesystem, no process, no clock, and no import
// of any other capability — the lifecycle's merge-verdict write is its one consumer, so anything
// this module reached into would be a cycle.
//
// Both inspectors review the same change independently. Read as a capture–recapture experiment, the
// overlap between their two finding sets estimates how many defects neither of them saw: if two
// independent readers of the same diff barely agree on what is wrong with it, the population they
// sampled from is much larger than what they caught. The estimate is advisory (U2): it is recorded
// as a trend signal on every settled cycle, routes nothing, and has no path that turns an open
// finding into a merge.

export const CHECK_OVERLAP_VERDICTS = ['sufficient', 'insufficient'] as const;

export type CheckOverlapVerdict = (typeof CHECK_OVERLAP_VERDICTS)[number];

// The scale the recorded verdict is rendered against: the two inspectors agreeing on at least half
// of the smaller finding set reads as `sufficient`. The lifecycle always passes this constant; a
// caller passing `0` gets the disabled-gate verdict, which the pure module keeps for its own tests.
export const CHECK_OVERLAP_DEFAULT_FLOOR = 0.5;

// Line references within this many lines of each other are the same neighbourhood. A finding cites a
// line, a repair moves it, and a second reader cites the moved one; a band is what makes those the
// same location without pretending the two numbers were equal.
const LINE_BAND_SIZE = 20;

const CODE_SPAN_PATTERN = /`([^`]+)`/g;

const NESTED_PATH_PATTERN = /^[\w.@-]+(?:\/[\w.@-]+)+$/;

const ROOT_FILE_PATTERN =
  /^(?:Makefile|Dockerfile|LICENSE|\.gitignore|bun\.lock|[\w.@-]+\.(?:c|cc|cpp|cjs|cts|css|csv|go|h|hpp|html|java|js|json|jsx|md|mjs|mts|py|rs|sh|sql|swift|toml|ts|tsx|txt|yaml|yml))$/i;

const PATH_WITH_LINE_PATTERN = /^([\w.@/-]+):(\d+)$/;

const SYMBOL_PATTERN = /^[A-Za-z_$][\w$.]*(\(\))?$/;

const CHECKLIST_ITEM_PATTERN = /^\s*-\s+\[[ xX]\]\s+(.*)$/;

export type CheckOverlapAnchor =
  | { kind: 'file'; path: string }
  | { kind: 'symbol'; path: string; symbol: string }
  | { kind: 'band'; path: string; band: number };

export interface CheckOverlapFinding {
  // The checklist item's own text, kept so a report can name what matched.
  text: string;
  anchors: readonly CheckOverlapAnchor[];
}

export interface CheckOverlapEstimate {
  slotFindings: { a: number; b: number };
  matched: number;
  // The union of the two sets: what the cycle actually found.
  found: number;
  // Lincoln–Petersen over the two inspectors. `null` when the two sets share nothing at all, which
  // the estimator reads as unbounded rather than as a number.
  estimatedTotal: number | null;
  estimatedRemaining: number | null;
  overlapRatio: number;
  floor: number;
  verdict: CheckOverlapVerdict;
  reason: string;
}

function anchorKey(anchor: CheckOverlapAnchor): string {
  if (anchor.kind === 'file') return anchor.path;
  return anchor.kind === 'symbol' ? `${anchor.path}#${anchor.symbol}` : `${anchor.path}@${anchor.band}`;
}

// A whole-file anchor matches any anchor in that file: one reader naming the file and another naming
// a symbol inside it are looking at the same place, and treating them as different would inflate the
// estimate exactly where the two agree.
function anchorsMatch(left: CheckOverlapAnchor, right: CheckOverlapAnchor): boolean {
  if (left.path !== right.path) return false;
  if (left.kind === 'file' || right.kind === 'file') return true;
  // Adjacent bands count as the same neighbourhood, so two readers citing lines either side of a band
  // edge are not recorded as disagreeing about where the defect is.
  if (left.kind === 'band' && right.kind === 'band') return Math.abs(left.band - right.band) <= 1;
  return anchorKey(left) === anchorKey(right);
}

export function findingsMatch(left: CheckOverlapFinding, right: CheckOverlapFinding): boolean {
  return left.anchors.some((anchor) => right.anchors.some((candidate) => anchorsMatch(anchor, candidate)));
}

// Anchors come only from code spans: a path in prose is a mention, a path in backticks is a citation,
// and the review format asks for the latter. A symbol span attaches to every path the same item
// names, because a finding names the file it is about and the symbol inside it.
export function findingAnchors(text: string): readonly CheckOverlapAnchor[] {
  const spans = [...text.matchAll(CODE_SPAN_PATTERN)].map((match) => match[1].trim());
  const bands = spans.flatMap((span): readonly CheckOverlapAnchor[] => {
    const withLine = PATH_WITH_LINE_PATTERN.exec(span);
    return withLine === null || !isRepositoryPath(withLine[1])
      ? []
      : [{ kind: 'band', path: withLine[1], band: Math.floor((Number(withLine[2]) - 1) / LINE_BAND_SIZE) }];
  });
  const paths = spans.filter(isRepositoryPath);
  const symbols = spans.filter((span) => !isRepositoryPath(span) && SYMBOL_PATTERN.test(span));
  const symbolAnchors = paths.flatMap((path) =>
    symbols.map((symbol): CheckOverlapAnchor => ({ kind: 'symbol', path, symbol: symbol.replace(/\(\)$/, '') }))
  );
  const anchored = new Set([...bands, ...symbolAnchors].map((anchor) => anchor.path));
  const fileAnchors = paths
    .filter((path) => !anchored.has(path))
    .map((path): CheckOverlapAnchor => ({ kind: 'file', path }));
  return dedupeAnchors([...bands, ...symbolAnchors, ...fileAnchors]);
}

function isRepositoryPath(span: string): boolean {
  return NESTED_PATH_PATTERN.test(span) || ROOT_FILE_PATTERN.test(span);
}

function dedupeAnchors(anchors: readonly CheckOverlapAnchor[]): readonly CheckOverlapAnchor[] {
  const seen = new Set<string>();
  return anchors.filter((anchor) => {
    const key = anchorKey(anchor);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function headingLevel(line: string): number {
  const match = /^(#{1,6}) +\S/.exec(line);
  return match === null ? 0 : match[1].length;
}

function sectionLines(lines: readonly string[], heading: string): readonly string[] {
  const start = lines.findIndex((line) => line.trimEnd() === heading);
  if (start === -1) return [];
  const level = headingLevel(heading);
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => headingLevel(line) > 0 && headingLevel(line) <= level);
  return end === -1 ? rest : rest.slice(0, end);
}

// One finding per top-level `#### Fix Checklist` item; its indented sub-steps are part of that
// item's text, because a sub-step is a step of the same finding rather than a finding of its own.
// Checked and unchecked items both count: the cycle's findings are what the two inspectors saw, and
// a repair having answered one does not unsee it.
export function parseSlotFindings(planMarkdown: string, slot: 'a' | 'b'): readonly CheckOverlapFinding[] {
  const addendum = sectionLines(planMarkdown.split(/\r?\n/), '## Review Addendum');
  const subsection = sectionLines(addendum, `### Review - ${slot.toUpperCase()}`);
  const checklist = sectionLines(subsection, '#### Fix Checklist');
  return checklist
    .reduce<CheckOverlapFinding[]>((findings, line) => {
      const item = CHECKLIST_ITEM_PATTERN.exec(line);
      if (item === null) return findings;
      const indented = /^\s/.test(line);
      const previous = findings[findings.length - 1];
      if (!indented || previous === undefined) return [...findings, { text: item[1], anchors: [] }];
      return [...findings.slice(0, -1), { ...previous, text: `${previous.text}\n${item[1]}` }];
    }, [])
    .map((finding) => ({ ...finding, anchors: findingAnchors(finding.text) }));
}

// Greedy pairing in slot-A order: each of slot A's findings claims at most one of slot B's. A finding
// pairing with two of the peer's would count one agreement twice and read as more overlap than the
// two inspectors actually had.
export function matchFindings(
  a: readonly CheckOverlapFinding[],
  b: readonly CheckOverlapFinding[]
): readonly (readonly [CheckOverlapFinding, CheckOverlapFinding])[] {
  const claimed = new Set<number>();
  return a.flatMap((left) => {
    const index = b.findIndex((right, position) => !claimed.has(position) && findingsMatch(left, right));
    if (index === -1) return [];
    claimed.add(index);
    return [[left, b[index]] as const];
  });
}

function estimateVerdict(
  estimate: Omit<CheckOverlapEstimate, 'verdict' | 'reason'>
): Pick<CheckOverlapEstimate, 'verdict' | 'reason'> {
  if (estimate.floor <= 0) return { verdict: 'sufficient', reason: 'the overlap gate is disabled by configuration' };
  // Neither inspector found anything: there is no sample to estimate from, and a check with no
  // findings at all is not evidence that the two inspectors read different diffs.
  if (estimate.slotFindings.a === 0 && estimate.slotFindings.b === 0)
    return { verdict: 'sufficient', reason: 'neither inspector recorded a finding in this cycle' };
  if (estimate.estimatedTotal === null)
    return {
      verdict: 'insufficient',
      reason: `the two inspectors' ${estimate.found} findings do not overlap at all, so the remaining population is unbounded`
    };
  if (estimate.overlapRatio < estimate.floor)
    return {
      verdict: 'insufficient',
      reason: `overlap ${estimate.overlapRatio.toFixed(2)} is below the configured floor ${estimate.floor.toFixed(2)}`
    };
  return (estimate.estimatedRemaining ?? 0) > estimate.found
    ? {
        verdict: 'insufficient',
        reason: `an estimated ${estimate.estimatedRemaining} defects remain against ${estimate.found} found`
      }
    : {
        verdict: 'sufficient',
        reason: `overlap ${estimate.overlapRatio.toFixed(2)} at floor ${estimate.floor.toFixed(2)}`
      };
}

export function estimateCheckOverlap(request: {
  a: readonly CheckOverlapFinding[];
  b: readonly CheckOverlapFinding[];
  floor: number;
}): CheckOverlapEstimate {
  const matched = matchFindings(request.a, request.b).length;
  const slotFindings = { a: request.a.length, b: request.b.length };
  const found = slotFindings.a + slotFindings.b - matched;
  const estimatedTotal = matched === 0 ? null : Math.round((slotFindings.a * slotFindings.b) / matched);
  const smaller = Math.min(slotFindings.a, slotFindings.b);
  const partial = {
    slotFindings,
    matched,
    found,
    estimatedTotal,
    estimatedRemaining: estimatedTotal === null ? null : Math.max(0, estimatedTotal - found),
    overlapRatio: smaller === 0 ? 0 : matched / smaller,
    floor: request.floor
  };
  return { ...partial, ...estimateVerdict(partial) };
}
