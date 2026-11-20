// APPLY-CHANGE DIFF - shared assertions for the apply-change live proof
// (plan U5/D5-D6). Both the evidence checker (check-apply-change-proof.ts)
// and the recordings replay test call assertDiffTouchesOnlyTarget: it proves
// the launched skill edited exactly one file, and that the edit stayed inside
// the handoff's declared target. diffTrees is the snapshot comparator the
// proof runner uses to build the changed-files map.
//
// Tree shape: {relpath: content} snapshots from the runner. A changed entry
// carries {before, after}; created and deleted files appear as '' on the
// absent side.

type FileDiff = Record<string, { before: string; after: string }>;
export type ApplyChangeCase = 'compositions' | 'write-content' | 'write-content-no-change';

// First-paragraph marker for the write-content fixture page
// (writing/pages/drain-cleaning.md). The paragraph is the contiguous
// non-blank run holding this sentence.
const WRITE_CONTENT_MARKER = 'Our licensed plumbers clear drains fast.';
const COMPOSITION_COMPONENT = 'comp-section-service-area-grid';

export function diffTrees(before: Record<string, string>, after: Record<string, string>): FileDiff {
  const changed: FileDiff = {};
  const paths = new Set([...Object.keys(before), ...Object.keys(after)]);
  for (const relpath of [...paths].sort()) {
    const a = before[relpath];
    const b = after[relpath];
    if (a !== b) changed[relpath] = { before: a ?? '', after: b ?? '' };
  }
  return changed;
}

// Dotted JSON paths where two parsed values differ. Arrays index as [i].
function jsonDiffPaths(a: unknown, b: unknown, base: string): string[] {
  if (a === b) return [];
  if (Array.isArray(a) && Array.isArray(b)) {
    const out: string[] = [];
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      out.push(...jsonDiffPaths(a[i], b[i], base + '[' + i + ']'));
    }
    return out;
  }
  if (
    typeof a === 'object' && a !== null && !Array.isArray(a)
    && typeof b === 'object' && b !== null && !Array.isArray(b)
  ) {
    const ao = a as Record<string, unknown>;
    const bo = b as Record<string, unknown>;
    const out: string[] = [];
    for (const key of new Set([...Object.keys(ao), ...Object.keys(bo)])) {
      const here = base === '' ? key : base + '.' + key;
      out.push(...jsonDiffPaths(ao[key], bo[key], here));
    }
    return out;
  }
  return [base];
}

function assertCompositionDiff(relpath: string, before: string, after: string): void {
  if (!relpath.endsWith('custom/homepage.json')) {
    throw new Error('compositions diff touched ' + relpath + '; expected a path ending custom/homepage.json');
  }
  let parsedBefore: unknown;
  let parsedAfter: unknown;
  try {
    parsedBefore = JSON.parse(before);
    parsedAfter = JSON.parse(after);
  } catch (error) {
    throw new Error('compositions diff is not valid JSON on both sides: ' + (error as Error).message);
  }
  const sections = (parsedBefore as { sections?: unknown }).sections;
  if (!Array.isArray(sections)) {
    throw new Error('compositions before JSON has no sections array');
  }
  const index = sections.findIndex(
    (s) => typeof s === 'object' && s !== null && (s as { component?: unknown }).component === COMPOSITION_COMPONENT,
  );
  if (index === -1) {
    throw new Error('compositions before JSON has no section with component ' + COMPOSITION_COMPONENT);
  }
  const expected = 'sections[' + index + '].variant';
  const diffs = jsonDiffPaths(parsedBefore, parsedAfter, '');
  if (diffs.length !== 1 || diffs[0] !== expected) {
    throw new Error(
      'compositions diff must change only ' + expected + '; observed ' + (diffs.length === 0 ? 'no JSON changes' : diffs.join(', ')),
    );
  }
}

// Line range of the paragraph holding the marker sentence: the contiguous
// non-blank run around the marker line.
function paragraphRange(lines: string[]): { start: number; end: number } {
  const marker = lines.findIndex((line) => line.includes(WRITE_CONTENT_MARKER));
  if (marker === -1) {
    throw new Error('write-content before text lacks the marker sentence ' + JSON.stringify(WRITE_CONTENT_MARKER));
  }
  let start = marker;
  while (start > 0 && lines[start - 1].trim() !== '') start--;
  let end = marker;
  while (end < lines.length - 1 && lines[end + 1].trim() !== '') end++;
  return { start, end };
}

function assertWriteContentDiff(relpath: string, before: string, after: string): void {
  if (!relpath.endsWith('drain-cleaning.md')) {
    throw new Error('write-content diff touched ' + relpath + '; expected a path ending drain-cleaning.md');
  }
  const beforeLines = before.split('\n');
  const afterLines = after.split('\n');
  const { start, end } = paragraphRange(beforeLines);

  // Common-line prefix/suffix framing: [prefix, len-suffix) is the changed
  // span on each side.
  let prefix = 0;
  while (prefix < beforeLines.length && prefix < afterLines.length && beforeLines[prefix] === afterLines[prefix]) {
    prefix++;
  }
  let suffix = 0;
  while (
    suffix < beforeLines.length - prefix
    && suffix < afterLines.length - prefix
    && beforeLines[beforeLines.length - 1 - suffix] === afterLines[afterLines.length - 1 - suffix]
  ) {
    suffix++;
  }
  if (prefix < start || beforeLines.length - suffix > end + 1) {
    throw new Error(
      'write-content diff escapes the first paragraph (lines ' + (start + 1) + '-' + (end + 1)
      + '): first differing line ' + (prefix + 1) + ', changed tail starts at line ' + (beforeLines.length - suffix + 1),
    );
  }
  // Same-paragraph replacement: the paragraph still exists after the edit.
  if (afterLines.length - suffix <= prefix) {
    throw new Error('write-content diff deleted the first paragraph instead of replacing it');
  }
}

// Exactly one changed path, and the change stays inside the case's declared
// target; the no-change case changes no path. Throws a descriptive error on
// any violation.
export function assertDiffTouchesOnlyTarget(caseName: ApplyChangeCase, changed: FileDiff): void {
  const paths = Object.keys(changed);
  if (caseName === 'write-content-no-change') {
    if (paths.length !== 0) throw new Error(caseName + ' diff must touch no path; observed ' + paths.join(', '));
    return;
  }
  if (paths.length !== 1) {
    throw new Error(
      caseName + ' diff must touch exactly one path; observed ' + paths.length
      + (paths.length > 0 ? ': ' + paths.join(', ') : ''),
    );
  }
  const relpath = paths[0];
  const { before, after } = changed[relpath];
  if (caseName === 'compositions') assertCompositionDiff(relpath, before, after);
  else assertWriteContentDiff(relpath, before, after);
}
