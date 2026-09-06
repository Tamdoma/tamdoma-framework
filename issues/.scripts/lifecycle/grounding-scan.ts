#!/usr/bin/env bun

import type { ContextPacketSection } from './context-packet-model';

// Pure parsing of the two grounding surfaces every pass meets before it reasons about the issue: the
// configured reference index, whose per-scope sections let a packet carry only the slices the issue
// touches, and the phase `plan.md`, whose recorded anchors and tensions are what a later pass
// inherits instead of reopening. No filesystem, no process, no clock.

// The index section carrying the repository's front matter — the config, the README, and the tooling
// configs that no `grounding.indexed_scopes` prefix covers. It is always included: it is small, and
// it is the section that tells a pass what the scoped sections are scoped against.
export const GROUNDING_INDEX_ROOT_SCOPE = 'repository root';

export interface GroundingAnchorRow {
  path: string;
  locator: string;
}

export interface GroundingIndexSlice {
  scopes: readonly string[];
  sections: readonly ContextPacketSection[];
}

// No slice at all, which is the instruction to read the whole configured index live. It is the
// answer whenever the generator cannot narrow honestly: nothing observable says which scopes the
// issue touches, or the index is not sectioned by the configured scopes.
const UNSLICED: GroundingIndexSlice = { scopes: [], sections: [] };

function sectionBodyLines(markdown: string, heading: string): readonly string[] {
  const lines = markdown.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trimEnd() === heading);
  if (start === -1) return [];
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => line.startsWith('## '));
  return end === -1 ? rest : rest.slice(0, end);
}

// Markdown tables are column-padded for human reading, and the index's widest row sets the width of
// every row in its section — on this repository that is over half the file. Padding carries no
// content, so a sliced row is emitted with single-space cells. The artifact's hash still names the
// live file, which is what a consumer compares against.
function collapseTableRow(line: string): string {
  const trimmed = line.trim();
  if (!trimmed.startsWith('|')) return line.trimEnd();
  return `| ${trimmed
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => (/^-+$/.test(cell.trim()) ? '---' : cell.trim()))
    .join(' | ')} |`;
}

function sectionBody(markdown: string, heading: string): string {
  return sectionBodyLines(markdown, heading).map(collapseTableRow).join('\n').trim();
}

// An index row's first cell is a backticked repo-relative path (`audit-reference-index-drift.ts`
// parses the same shape). A line that is not one — prose, a table header, a separator — is not a row
// and is never filtered out.
function indexRowPath(line: string): string | null {
  const row = /^\|\s*`([^`]+)`\s*\|/.exec(line.trim());
  return row === null ? null : row[1];
}

// A row is about a touched path when either names the other: the exact file, a directory row above
// it, or a file row under a touched directory. Prefixes match on the separator, not the character,
// so `issues/.scripts/lifecycle` never claims `issues/.scripts/lifecycle-x.ts`.
function rowMatchesTouched(rowPath: string, touchedPaths: readonly string[]): boolean {
  const under = (parent: string, child: string): boolean =>
    child.startsWith(parent.endsWith('/') ? parent : `${parent}/`);
  return touchedPaths.some((touched) => touched === rowPath || under(rowPath, touched) || under(touched, rowPath));
}

// The scope section reduced to the rows the issue's observed paths name. An unlisted path leaves the
// table structure but carries no unrelated authority row: the index-drift gate owns missing rows,
// while this packet owns the narrower promise that every attached row matches this pass.
function slicedSectionBody(markdown: string, heading: string, touchedPaths: readonly string[]): string {
  const lines = sectionBodyLines(markdown, heading).map(collapseTableRow);
  const rows = lines.filter((line) => indexRowPath(line) !== null);
  const kept = rows.filter((line) => rowMatchesTouched(indexRowPath(line) as string, touchedPaths));
  return lines
    .filter((line) => indexRowPath(line) === null || kept.includes(line))
    .join('\n')
    .trim();
}

// `## Grounding Anchors` rows are `<path> - <minimal reason it grounds>` (consult-issue `SKILL.md`
// `## Anchor Capture Format`).
const ANCHOR_ROW = /^- `?([^`\s]+)`? - (.+)$/u;

// A row leading with a repo path is an anchor and must spell the documented form. Such a row used to
// be dropped when it did not, so a plan separating path from reason with an em dash produced a
// manifest reporting grounding while carrying no anchors at all. The section also holds ordinary
// prose rows, which lead with a word rather than a path and are still ignored rather than refused.
const ANCHOR_PATH_LEAD = /^- `?[^`\s]*\/[^`\s]*`?(?:\s|$)/u;

export function parseGroundingAnchorRows(planMarkdown: string): readonly GroundingAnchorRow[] {
  return sectionBodyLines(planMarkdown, '## Grounding Anchors').flatMap((line) => {
    const trimmed = line.trim();
    const row = ANCHOR_ROW.exec(trimmed);
    if (row === null) {
      if (ANCHOR_PATH_LEAD.test(trimmed))
        throw new Error(`Expected a grounding anchor row shaped \`<path> - <reason>\`, got: ${trimmed}`);
      return [];
    }
    return [{ path: row[1], locator: row[2].trim() }];
  });
}

// `## Doc/Code Tensions` lines verbatim. A manifest carries the tensions the plan recorded, never a
// reading of them, so the rows are copied rather than interpreted.
export function parseDocCodeTensions(planMarkdown: string): readonly string[] {
  return sectionBodyLines(planMarkdown, '## Doc/Code Tensions')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

// Scopes may nest — `issues/.scripts/` beside `issues/.scripts/lifecycle/` — so an observed path
// falls under more than one configured prefix and the coarser one would attach the whole module tree
// the finer scope exists to exclude. A path therefore selects the longest configured scope it falls
// under and only that one, which makes the coarse scope the section for the files no finer scope
// claims. The choice is total and order-independent: prefixes of one path are totally ordered by
// length, so there is never a tie.
function longestMatchingScope(candidate: string, scopes: readonly string[]): string | null {
  return scopes
    .filter((scope) => candidate.startsWith(scope))
    .reduce<string | null>(
      (longest, scope) => (longest !== null && longest.length >= scope.length ? longest : scope),
      null
    );
}

// The configured index sectioned per `grounding.indexed_scopes`, reduced to the sections whose scope
// prefixes the issue's observed paths fall under. An index that does not carry a section for every
// configured scope — the shape a repository has before it is sectioned — is left whole rather than
// half-sliced, because a partial slice silently withholds rows the pass has no way to miss.
export function sliceGroundingIndex(request: {
  markdown: string;
  indexedScopes: readonly string[];
  touchedPaths: readonly string[];
}): GroundingIndexSlice {
  if (request.touchedPaths.length === 0 || request.indexedScopes.length === 0) return UNSLICED;
  const headings = [GROUNDING_INDEX_ROOT_SCOPE, ...request.indexedScopes];
  if (headings.some((scope) => sectionBody(request.markdown, `## ${scope}`).length === 0)) return UNSLICED;
  const selected = new Set(
    request.touchedPaths
      .map((candidate) => longestMatchingScope(candidate, request.indexedScopes))
      .filter((scope): scope is string => scope !== null)
  );
  const scopes = [GROUNDING_INDEX_ROOT_SCOPE, ...request.indexedScopes.filter((scope) => selected.has(scope))];
  return {
    scopes,
    sections: scopes.map((scope) => ({
      heading: `## ${scope}`,
      body: slicedSectionBody(request.markdown, `## ${scope}`, request.touchedPaths)
    }))
  };
}
