// The IA tree parser: rows of the `## Page Hierarchy` tree in ia.md, and the page identity the stamp copies from each
// row into page-plan.yaml (stamp-page-plan.ts, check-page-plan.ts).
import { routeKey } from '../../_shared/scripts/route-key';

export type IaRow = { name: string; route: string; type: string; pageType: string; keyword: string; prefix: string };
export type PageIdentity = { name: string; type: string; page_type: string; keyword: string; tree_parent?: string };

export class IaTreeError extends Error {
  constructor(detail: string) {
    super(`IA_TREE_INVALID: ${detail}; write the tree under ## Page Hierarchy as arch-create-ia/kit/contracts.md Site Tree Format Specification says`);
  }
}

// Rows are '[tree-chars][emoji] Name | /url/ | TYPE | pageType | "kw"' inside the '## Page Hierarchy' section only.
export function parseIaRows(text: string): IaRow[] {
  if (/^## Page Inventory\s*$/m.test(text)) throw new IaTreeError('ia.md holds a flat ## Page Inventory list, which is refused');
  const parts = text.split(/^## Page Hierarchy\s*$/m);
  if (parts.length < 2) throw new IaTreeError('ia.md has no ## Page Hierarchy heading');
  const rows: IaRow[] = [];
  const seen = new Set<string>();
  for (const line of parts[1]!.split(/^## /m)[0]!.split('\n')) {
    if (!line.includes('|')) continue;
    const prefix = line.match(/^[\s│├└─-]*/)![0];
    const fields = line.slice(prefix.length).split('|').map((field: string) => field.trim());
    if (!(fields[1] ?? '').startsWith('/')) continue;
    // Legend/format rows repeat the column syntax (e.g. 'Line format: Page Name | /url/ | TYPE | ...').
    if (fields[1] === '/url/') continue;
    const route = fields[1]!;
    if (fields.length < 5) throw new IaTreeError(`${route}: the ## Page Hierarchy row has ${fields.length} cells, not Name | /url/ | TYPE | pageType | keyword`);
    if (prefix !== '' && !/[├└]/.test(prefix)) throw new IaTreeError(`${route}: the ## Page Hierarchy row prefix "${prefix}" has no ├ or └ branch`);
    if (prefix !== '' && !rows.some((row: IaRow) => row.prefix.length < prefix.length)) throw new IaTreeError(`${route}: the nested ## Page Hierarchy row has no parent row above it`);
    const key = `${route} ${fields[2]}`;
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push({ name: fields[0]!.replace(/^\p{Extended_Pictographic}\u{FE0F}?\s*/u, '').trim(), route, type: fields[2]!, pageType: fields[3]!, keyword: fields[4]!, prefix });
  }
  return rows;
}

// Keyed by routeKey(route); the first row of a route wins. tree_parent is the route of the nearest row above with a
// shorter prefix, as the tree writes it, and is absent on a root row.
export function pageIdentities(rows: readonly IaRow[]): Map<string, PageIdentity> {
  const identities = new Map<string, PageIdentity>();
  rows.forEach((row: IaRow, index: number) => {
    if (identities.has(routeKey(row.route))) return;
    const parent = rows.slice(0, index).findLast((above: IaRow) => above.prefix.length < row.prefix.length);
    const identity: PageIdentity = { name: row.name, type: row.type, page_type: row.pageType, keyword: row.keyword.replace(/^"(.*)"$/, '$1') };
    identities.set(routeKey(row.route), row.prefix === '' ? identity : { ...identity, tree_parent: parent!.route });
  });
  return identities;
}
