export type ChangeKind = 'added' | 'modified' | 'deleted' | 'renamed';
export type ScriptableVerdict = 'inline-repair-eligible' | 'route-back-required' | 'ambiguous';

export interface DiffEntry {
  changeKind: ChangeKind;
  path: string;
  oldPath: string | null;
}

export interface DriftRow {
  change_kind: ChangeKind;
  path: string;
  sibling_precedent_row: string | null;
  scriptable_verdict: ScriptableVerdict;
}

export interface IndexRow {
  path: string;
  raw: string;
}

export function normalizeRepoPath(value: string): string {
  return value.trim().replace(/\\/g, '/').replace(/^\/+/, '');
}

function splitMarkdownRow(line: string): string[] {
  const trimmed = line.trim();
  const withoutLeading = trimmed.startsWith('|') ? trimmed.slice(1) : trimmed;
  const withoutTrailing = withoutLeading.endsWith('|') ? withoutLeading.slice(0, -1) : withoutLeading;
  return withoutTrailing.split('|').map((cell) => cell.trim());
}

function stripCellMarkup(value: string): string {
  return value.trim().replace(/^`|`$/g, '');
}

export function parseReferenceIndexRows(content: string): IndexRow[] {
  return content
    .split(/\r?\n/)
    .filter((line) => line.trim().startsWith('| `'))
    .map((line) => {
      const cells = splitMarkdownRow(line);
      return {
        path: normalizeRepoPath(stripCellMarkup(cells[0] || '')),
        raw: line.trim()
      };
    })
    .filter((row) => row.path !== '');
}

function parentPath(value: string): string {
  const normalized = value.replace(/\/$/, '');
  const lastSlash = normalized.lastIndexOf('/');
  return lastSlash < 0 ? '' : `${normalized.slice(0, lastSlash)}/`;
}

function findSiblingPrecedent(rows: IndexRow[], targetPath: string): IndexRow | null {
  const targetParent = parentPath(targetPath);
  const sameParentRow = rows.find((row) => row.path !== targetPath && parentPath(row.path) === targetParent);
  return sameParentRow ?? rows.find((row) => row.path === targetParent) ?? null;
}

function findCoveringDirectoryRow(rows: IndexRow[], targetPath: string): IndexRow | null {
  const targetParent = parentPath(targetPath);
  const coveringRows = rows
    .filter((row) => row.path.endsWith('/') && targetPath.startsWith(row.path))
    .sort((left, right) => right.path.length - left.path.length);
  const hasSameParentFileRows = rows.some((row) => !row.path.endsWith('/') && parentPath(row.path) === targetParent);
  return hasSameParentFileRows ? null : (coveringRows[0] ?? null);
}

function pathMatchesScope(value: string, scopes: string[]): boolean {
  return scopes.some((scope) => value.startsWith(scope));
}

function addedRow(
  entry: DiffEntry,
  currentRow: IndexRow | undefined,
  sibling: IndexRow | null,
  indexRows: IndexRow[]
): DriftRow | null {
  if (currentRow || findCoveringDirectoryRow(indexRows, entry.path)) return null;
  return {
    change_kind: entry.changeKind,
    path: entry.path,
    sibling_precedent_row: sibling?.raw ?? null,
    scriptable_verdict: sibling ? 'inline-repair-eligible' : 'route-back-required'
  };
}

function renamedIndexedRow(entry: DiffEntry, currentRow: IndexRow | undefined, sibling: IndexRow | null): DriftRow {
  return {
    change_kind: entry.changeKind,
    path: currentRow ? (entry.oldPath ?? entry.path) : entry.path,
    sibling_precedent_row: currentRow?.raw ?? sibling?.raw ?? null,
    scriptable_verdict: currentRow || sibling ? 'inline-repair-eligible' : 'route-back-required'
  };
}

function renamedRow(
  ...[entry, currentRow, oldRow, sibling, scopes]: [
    DiffEntry,
    IndexRow | undefined,
    IndexRow | undefined,
    IndexRow | null,
    string[]
  ]
): DriftRow | null {
  const movedOutOfScope =
    entry.oldPath !== null && pathMatchesScope(entry.oldPath, scopes) && !pathMatchesScope(entry.path, scopes);
  if (movedOutOfScope) {
    return oldRow
      ? {
          change_kind: entry.changeKind,
          path: entry.oldPath ?? entry.path,
          sibling_precedent_row: null,
          scriptable_verdict: 'inline-repair-eligible'
        }
      : null;
  }
  if (oldRow) return renamedIndexedRow(entry, currentRow, sibling);
  return currentRow
    ? null
    : {
        change_kind: entry.changeKind,
        path: entry.path,
        sibling_precedent_row: sibling?.raw ?? null,
        scriptable_verdict: 'ambiguous'
      };
}

export function rowForChange(
  entry: DiffEntry,
  rowsByPath: Map<string, IndexRow>,
  indexRows: IndexRow[],
  scopes: string[]
): DriftRow | null {
  const currentRow = rowsByPath.get(entry.path);
  const oldRow = entry.oldPath === null ? undefined : rowsByPath.get(entry.oldPath);
  const sibling = findSiblingPrecedent(indexRows, entry.path);
  if (entry.changeKind === 'added') return addedRow(entry, currentRow, sibling, indexRows);
  if (entry.changeKind === 'deleted') {
    return currentRow
      ? {
          change_kind: entry.changeKind,
          path: entry.path,
          sibling_precedent_row: null,
          scriptable_verdict: 'inline-repair-eligible'
        }
      : null;
  }
  return entry.changeKind === 'renamed' ? renamedRow(entry, currentRow, oldRow, sibling, scopes) : null;
}
