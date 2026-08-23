import type { BoardPushRecord, BoardRow } from './board-model';
import { boardRecord } from './board-model';

const HEADERS: readonly [string, string, string] = ['Issue', 'Phase', 'Next step'];
const CHANGED_MARKER = '*';

// The next-step cell carries the live detail the operator reads first: who is working, what the
// row is queued behind, and any evidence anomaly. Keeping them in one cell is what makes a
// seven-row board scannable in a terminal instead of a horizontally scrolling wall.
export function boardNextStepCell(row: BoardRow): string {
  const suffix = [row.slots, row.queue, row.anomaly].filter((part) => part.length > 0).join('; ');
  const step = row.nextStep.length === 0 ? '-' : row.nextStep;
  return suffix.length === 0 ? step : `${step} - ${suffix}`;
}

function changedKeys(previous: readonly BoardPushRecord[], rows: readonly BoardRow[]): ReadonlySet<string> {
  const byKey = new Map(previous.map((record) => [record.target_key, record]));
  const currentKeys = new Set(rows.map((row) => row.targetKey));
  return new Set(
    [
      ...previous.filter((record) => !currentKeys.has(record.target_key)).map((record) => record.target_key),
      rows
        .filter((row) => {
          const before = byKey.get(row.targetKey);
          if (before === undefined) return true;
          const now = boardRecord(row);
          return RECORD_FIELDS.some((field) => before[field] !== now[field]);
        })
        .map((row) => row.targetKey)
    ].flat()
  );
}

export function boardChangedCount(previous: readonly BoardPushRecord[], rows: readonly BoardRow[]): number {
  return changedKeys(previous, rows).size;
}

const RECORD_FIELDS: readonly (keyof BoardPushRecord)[] = ['anomaly', 'next_step', 'phase', 'queue', 'slots'];

function cells(row: BoardRow, changed: boolean): readonly [string, string, string] {
  return [`${changed ? CHANGED_MARKER : ''}${row.label}`, row.phase, boardNextStepCell(row)];
}

function widths(table: readonly (readonly [string, string, string])[]): readonly [number, number, number] {
  const column = (index: 0 | 1 | 2): number => Math.max(...table.map((line) => line[index].length));
  return [column(0), column(1), column(2)];
}

function line(values: readonly [string, string, string], sizes: readonly [number, number, number]): string {
  return `| ${values[0].padEnd(sizes[0])} | ${values[1].padEnd(sizes[1])} | ${values[2].padEnd(sizes[2])} |`;
}

// The whole operator-facing artifact: one header line naming freshness, then the table. Rows that
// moved since the previously rendered board are marked so the table is scanned, not re-read.
export function renderBoard(header: string, rows: readonly BoardRow[], previous: readonly BoardPushRecord[]): string {
  if (rows.length === 0) return `${header}\n\nNo active targets.\n`;
  const changed = changedKeys(previous, rows);
  const body = [...rows]
    .sort((left, right) => Number(right.wallOwner) - Number(left.wallOwner) || left.label.localeCompare(right.label))
    .map((row) => cells(row, changed.has(row.targetKey)));
  const sizes = widths([HEADERS, ...body]);
  const separator = line(['-'.repeat(sizes[0]), '-'.repeat(sizes[1]), '-'.repeat(sizes[2])], sizes);
  return [`${header}`, '', line(HEADERS, sizes), separator, ...body.map((values) => line(values, sizes)), ''].join(
    '\n'
  );
}

export function boardHeader(observedAt: string, commit: string, changedCount: number): string {
  return `Board (fresh-read ${observedAt}, ${commit}) - ${changedCount} row(s) changed since the last board:`;
}
