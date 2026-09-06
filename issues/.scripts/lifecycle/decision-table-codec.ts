#!/usr/bin/env bun

// Pure parsing and rendering: no filesystem, no process, no clock. This module is the code form of
// `consult-issue/authoring-reference.md` `## Decision Table`, so "do the two positions disagree, and
// where?" is answerable by script instead of by another paid pass.
//
// The table is the slot's own decomposition. Nothing here compares two tables, normalizes wording,
// or assumes a shared frame between the slots — row count, wording, and ordering are the author's.

export const DECISION_TABLE_HEADING = '## Decision Table';
export const DECISION_TABLE_OUTSIDE_FRAME_HEADING = '## Outside Frame';

// The load-bearing declaration form for a numbered claim, stated in `authoring-reference.md`
// `## Numbered Claims` as `### C<n> — <title>` inside `# Position`.
const CLAIM_DECLARATION_PATTERN = /^### +(C\d+) +— +\S/;

const FORK_ID_PATTERN = /^F\d+$/;
const CLAIM_ID_PATTERN = /^C\d+$/;

// The column order the render emits and the parse requires. A table is a closed list, so a column
// added or reordered is an authoring error rather than something to reconcile.
const DECISION_TABLE_COLUMNS = ['Fork', 'Decision', 'Choice', 'Why', 'Risk', 'Claims'] as const;

export type DecisionForkId = `F${number}`;
export type DecisionClaimId = `C${number}`;

export function isDecisionForkId(value: string): value is DecisionForkId {
  return FORK_ID_PATTERN.test(value);
}

function isDecisionClaimId(value: string): value is DecisionClaimId {
  return CLAIM_ID_PATTERN.test(value);
}

export interface DecisionTableRow {
  id: DecisionForkId;
  decision: string;
  choice: string;
  why: string;
  risk: string;
  claims: readonly DecisionClaimId[];
}

// `present: false` is what a pre-table position parses to. It is a typed answer, never a throw: the
// format landed after positions already existed, and every reader must be able to say "no table"
// without deciding whether the file is broken.
export type DecisionTable =
  | { present: false; rows: readonly []; outsideFrame: null }
  | {
      present: true;
      rows: readonly DecisionTableRow[];
      // Free text under `## Outside Frame`, `null` when the section is absent. Downstream treats
      // content here as an unmatched row; the codec only carries it.
      outsideFrame: string | null;
    };

export class DecisionTableError extends Error {
  readonly label: string;

  constructor(label: string, detail: string) {
    super(`Expected ${label} ${detail}`);
    this.name = 'DecisionTableError';
    this.label = label;
  }
}

function headingLevel(line: string): number {
  const match = /^(#{1,6}) +\S/.exec(line);
  return match === null ? 0 : match[1].length;
}

// A section runs from its heading to the next heading at the same level or higher, so a claim
// subheading inside `# Position` never terminates the section it sits in.
function sectionBody(lines: readonly string[], heading: string): readonly string[] | null {
  const start = lines.findIndex((line) => line.trimEnd() === heading);
  if (start === -1) return null;
  const level = headingLevel(heading);
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => headingLevel(line) > 0 && headingLevel(line) <= level);
  return end === -1 ? rest : rest.slice(0, end);
}

function tableCells(line: string): readonly string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function isDivider(cells: readonly string[]): boolean {
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

export function declaredClaimIds(markdown: string): readonly DecisionClaimId[] {
  const position = sectionBody(markdown.split(/\r?\n/), '# Position') ?? [];
  return position.flatMap((line) => {
    const match = CLAIM_DECLARATION_PATTERN.exec(line);
    return match === null || !isDecisionClaimId(match[1]) ? [] : [match[1]];
  });
}

export interface DecisionClaim {
  id: DecisionClaimId;
  heading: string;
  body: string;
}

// `## Position Shape` closes `# Position` with the author's own `Weakest premise:` line, and it is a
// line rather than a heading, so it falls inside the last claim's span unless the extractor stops at
// it. It is the author's nomination of its own weakest point, not the content of whichever claim
// happens to be written last, and the peer reads these bodies as the claims they are attributed to.
const POSITION_CLOSING_PATTERN = /^ *Weakest premise:/;

// The claim bodies a scoped round is allowed to read out of the peer's position: one `### C<n>`
// subsection each, in the file's own order, and nothing that surrounds them. A cited claim the file
// does not declare yields no section rather than an error — the table's own parse is where an
// unresolvable citation is refused.
export function extractDeclaredClaims(markdown: string, ids: readonly DecisionClaimId[]): readonly DecisionClaim[] {
  const position = sectionBody(markdown.split(/\r?\n/), '# Position') ?? [];
  const closing = position.findIndex((line) => POSITION_CLOSING_PATTERN.test(line));
  const bodyEnd = closing === -1 ? position.length : closing;
  const starts = position.flatMap((line, index) => {
    const match = CLAIM_DECLARATION_PATTERN.exec(line);
    return match === null || !isDecisionClaimId(match[1]) ? [] : [{ id: match[1], heading: line.trimEnd(), index }];
  });
  return starts
    .filter((start) => ids.includes(start.id))
    .map((start) => {
      const next = starts.find((candidate) => candidate.index > start.index);
      return {
        id: start.id,
        heading: start.heading,
        body: position
          .slice(start.index + 1, Math.min(next === undefined ? position.length : next.index, bodyEnd))
          .join('\n')
          .replace(/\s+$/, '')
      };
    });
}

function parseRow(cells: readonly string[], label: string, claimIds: ReadonlySet<DecisionClaimId>): DecisionTableRow {
  if (cells.length !== DECISION_TABLE_COLUMNS.length)
    throw new DecisionTableError(
      label,
      `to carry the columns ${DECISION_TABLE_COLUMNS.join(', ')}, got ${cells.join(' | ')}`
    );
  const [id, decision, choice, why, risk, claims] = cells;
  if (!isDecisionForkId(id)) throw new DecisionTableError(label, `to open each row with a fork id F<n>, got ${id}`);
  DECISION_TABLE_COLUMNS.slice(1, 5).forEach((column, index) => {
    if ([decision, choice, why, risk][index].length === 0)
      throw new DecisionTableError(label, `row ${id} to state a non-empty ${column}`);
  });
  const claimList = claims
    .split(',')
    .map((claim) => claim.trim())
    .filter((claim) => claim.length > 0);
  if (claimList.length === 0) throw new DecisionTableError(label, `row ${id} to cite at least one claim id`);
  const parsedClaims = claimList.map((claim): DecisionClaimId => {
    if (!isDecisionClaimId(claim))
      throw new DecisionTableError(label, `row ${id} to cite claim ids as C<n>, got ${claim}`);
    if (!claimIds.has(claim))
      throw new DecisionTableError(label, `row ${id} claim ${claim} to resolve against a claim this file declares`);
    return claim;
  });
  return { id, decision, choice, why, risk, claims: parsedClaims };
}

function parseTableRows(
  body: readonly string[],
  label: string,
  claimIds: ReadonlySet<DecisionClaimId>
): readonly DecisionTableRow[] {
  const tableLines = body.filter((line) => line.trim().length > 0);
  const header = tableLines[0];
  if (
    header === undefined ||
    !header.trim().startsWith('|') ||
    tableCells(header).join('|') !== DECISION_TABLE_COLUMNS.join('|')
  )
    throw new DecisionTableError(
      label,
      `to begin ${DECISION_TABLE_HEADING} with the exact ${DECISION_TABLE_COLUMNS.join(', ')} header`
    );
  const divider = tableLines[1];
  if (divider === undefined || !divider.trim().startsWith('|'))
    throw new DecisionTableError(label, `to place a markdown divider below the ${DECISION_TABLE_HEADING} header`);
  const dividerCells = tableCells(divider);
  if (dividerCells.length !== DECISION_TABLE_COLUMNS.length || !isDivider(dividerCells))
    throw new DecisionTableError(
      label,
      `to place a six-column markdown divider below the ${DECISION_TABLE_HEADING} header`
    );
  return tableLines.slice(2).map((line, index) => {
    if (!line.trim().startsWith('|'))
      throw new DecisionTableError(label, `to contain only table rows under ${DECISION_TABLE_HEADING}, got ${line}`);
    const row = parseRow(tableCells(line), label, claimIds);
    const expectedId: DecisionForkId = `F${index + 1}`;
    if (row.id !== expectedId)
      throw new DecisionTableError(
        label,
        `to number fork rows contiguously from F1, expected ${expectedId}, got ${row.id}`
      );
    return row;
  });
}

// One pass over the position: the table, its outside frame, and the claim ids both are validated
// against. `label` names the file in every error, because a codec failure is always a repair
// instruction for one authored artifact.
export function parseDecisionTable(markdown: string, label: string): DecisionTable {
  const lines = markdown.split(/\r?\n/);
  const body = sectionBody(lines, DECISION_TABLE_HEADING);
  const outside = sectionBody(lines, DECISION_TABLE_OUTSIDE_FRAME_HEADING);
  const outsideFrame = outside === null ? null : outside.join('\n').replace(/^\s+|\s+$/g, '');
  if (body === null) {
    if (outsideFrame !== null)
      throw new DecisionTableError(
        label,
        `to carry ${DECISION_TABLE_HEADING} whenever it carries ${DECISION_TABLE_OUTSIDE_FRAME_HEADING}`
      );
    return { present: false, rows: [], outsideFrame: null };
  }
  const claimIds = new Set(declaredClaimIds(markdown));
  const rows = parseTableRows(body, label, claimIds);
  // An empty table is legal exactly when the position says why in `## Outside Frame`: a position that
  // decided nothing it can frame still has to say so, and silence is indistinguishable from a
  // forgotten section.
  if (rows.length === 0 && (outsideFrame === null || outsideFrame.length === 0))
    throw new DecisionTableError(
      label,
      `an empty ${DECISION_TABLE_HEADING} to carry ${DECISION_TABLE_OUTSIDE_FRAME_HEADING} prose`
    );
  return { present: true, rows, outsideFrame };
}

// Deterministic render: the same table renders byte-identically however it was parsed, which is what
// lets a consumer compare tables instead of prose.
export function renderDecisionTable(table: DecisionTable): string {
  if (!table.present) return '';
  return [
    DECISION_TABLE_HEADING,
    '',
    `| ${DECISION_TABLE_COLUMNS.join(' | ')} |`,
    `| ${DECISION_TABLE_COLUMNS.map(() => '---').join(' | ')} |`,
    ...table.rows.map(
      (row) => `| ${[row.id, row.decision, row.choice, row.why, row.risk, row.claims.join(', ')].join(' | ')} |`
    ),
    ...(table.outsideFrame === null ? [] : ['', DECISION_TABLE_OUTSIDE_FRAME_HEADING, '', table.outsideFrame]),
    ''
  ].join('\n');
}
