import { ISSUE_SLUG_PATTERN } from './issue-state-fields-codec';
import { markdownCells, markdownTableHeader, sectionsOf } from './markdown-sections';

export interface IndexedDependency {
  readonly leaf: string;
  readonly stage: 'serial' | 'barrier';
}

export interface IndexedLeaf {
  readonly category: string;
  readonly categoryOrder: number;
  readonly order: number;
  readonly slug: string;
  readonly path: string;
  readonly dependencies: readonly IndexedDependency[];
}

export type GroupedIndexRead =
  | { readonly status: 'found'; readonly leaves: readonly IndexedLeaf[] }
  | { readonly status: 'invalid'; readonly reasons: readonly string[] };

class IndexSyntaxError extends Error {}

function requireIndex(condition: boolean, file: string, detail: string): asserts condition {
  if (!condition) throw new IndexSyntaxError(`${file}: ${detail}`);
}

function parseRow(cells: readonly string[], category: string, categoryOrder: number, file: string): IndexedLeaf {
  requireIndex(cells.length === 3, file, `expected Order|Leaf|File in ${category}: ${JSON.stringify(cells)}`);
  const [orderText, slug, rawPath] = cells;
  const target: RegExpExecArray | null = /^`([^`]+)`$/.exec(rawPath);
  requireIndex(
    /^[1-9][0-9]*$/.test(orderText) && Number.isSafeInteger(Number(orderText)),
    file,
    `invalid order ${orderText}`
  );
  requireIndex(ISSUE_SLUG_PATTERN.test(slug), file, `invalid leaf slug ${slug}`);
  requireIndex(target !== null, file, `File must be backticked: ${rawPath}`);
  const parts: readonly string[] = target[1].split('/');
  requireIndex(
    parts.length === 3 &&
      parts[0] === category &&
      ISSUE_SLUG_PATTERN.test(parts[1]) &&
      !/^[0-9]+[ps]-/.test(parts[1]) &&
      parts[2] === 'brief.md',
    file,
    `expected ${category}/<leaf-directory>/brief.md without execution markers: ${target[1]}`
  );
  return { category, categoryOrder, order: Number(orderText), slug, path: target[1], dependencies: [] };
}

function categoryLeaves(body: string, category: string, categoryOrder: number, file: string): readonly IndexedLeaf[] {
  const lines: readonly string[] = body.split(/\r?\n/);
  const start: number = lines.findIndex((line) => markdownCells(line) !== undefined);
  requireIndex(
    start >= 0 &&
      start + 1 < lines.length &&
      markdownTableHeader(lines[start], lines[start + 1], ['Order', 'Leaf', 'File']),
    file,
    `missing Order|Leaf|File table in ${category}`
  );
  const rows: IndexedLeaf[] = [];
  for (const line of lines.slice(start + 2)) {
    const cells: readonly string[] | undefined = markdownCells(line);
    if (cells !== undefined) rows.push(parseRow(cells, category, categoryOrder, file));
  }
  requireIndex(rows.length > 0, file, `empty category ${category}`);
  requireIndex(new Set(rows.map((leaf) => leaf.order)).size === rows.length, file, `duplicate order in ${category}`);
  return rows.toSorted((left, right) => left.order - right.order);
}

function indexDependencies(text: string, leaves: readonly IndexedLeaf[], file: string): readonly IndexedLeaf[] {
  const edges: { readonly dependent: string; readonly leaf: string; readonly stage: 'serial' | 'barrier' }[] = [];
  const names: ReadonlySet<string> = new Set(leaves.map((leaf) => leaf.slug));
  for (const line of text.split(/\r?\n/).filter((entry) => entry.includes('depends_on'))) {
    const match: RegExpExecArray | null = /^- ([a-z0-9-]+) depends_on ([a-z0-9-]+) \((serial|barrier)\)$/.exec(
      line.trim()
    );
    requireIndex(match !== null, file, `invalid dependency line ${line}`);
    const [, dependent, leaf, stage] = match;
    requireIndex(names.has(dependent) && names.has(leaf) && dependent !== leaf, file, `invalid dependency ${line}`);
    requireIndex(
      leaves.findIndex((entry) => entry.slug === leaf) < leaves.findIndex((entry) => entry.slug === dependent),
      file,
      `dependency must precede its dependent in global leaf order: ${line}`
    );
    requireIndex(
      !edges.some((edge) => edge.dependent === dependent && edge.leaf === leaf),
      file,
      `duplicate dependency ${line}`
    );
    edges.push({ dependent, leaf, stage: stage as 'serial' | 'barrier' });
  }
  return leaves.map((leaf) => ({
    ...leaf,
    dependencies: edges
      .filter((edge) => edge.dependent === leaf.slug)
      .map((edge) => ({ leaf: edge.leaf, stage: edge.stage }))
  }));
}

export function readGroupedIssueIndex(text: string, file: string): GroupedIndexRead {
  try {
    const categories = sectionsOf(text, 3);
    requireIndex(categories.length > 0, file, 'no categories');
    const names: readonly string[] = categories.map((section) => section.heading.slice(4));
    requireIndex(
      names.every((name) => /^[0-9]{2}-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) && new Set(names).size === names.length,
      file,
      `invalid or duplicate categories ${JSON.stringify(names)}`
    );
    const leaves: readonly IndexedLeaf[] = categories.flatMap((section, index) =>
      categoryLeaves(section.body, names[index], index + 1, file)
    );
    requireIndex(new Set(leaves.map((leaf) => leaf.slug)).size === leaves.length, file, 'duplicate leaf membership');
    requireIndex(new Set(leaves.map((leaf) => leaf.path)).size === leaves.length, file, 'duplicate leaf path');
    return { status: 'found', leaves: indexDependencies(text, leaves, file) };
  } catch (error) {
    if (!(error instanceof IndexSyntaxError)) throw error;
    return { status: 'invalid', reasons: [error.message] };
  }
}
