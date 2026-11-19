// Stamps each page-plan.yaml entry with its identity from the ia.md `## Page Hierarchy` tree: name, type, page_type,
// keyword and tree_parent (non-root rows only), written right after route, and on a geo_area or geo_service entry the
// `borrows` route it borrows its read and stem from (borrowOf in ia-plan.ts, from the phrases offices), written after the
// identity. Every other key keeps its order; stamped keys already in the plan are replaced, and `borrows` is dropped from
// any other entry.
//
// Usage: bun stamp-page-plan.ts --ia <ia.md> --plan <page-plan.yaml> --phrases <phrases.yaml>
// Exit 0 printing `STAMPED <n> entries <plan>`. Exit 1 with `stamp-page-plan: <CODE>: <detail>` when the tree does not
// parse (IA_TREE_INVALID), the plan does not parse (PAGE_PLAN_INVALID), a plan route has no tree row
// (STAMP_ROUTE_UNKNOWN) or a borrowing entry has no lender (BORROW_UNKNOWN). Exit 2 on bad usage.
import { readFileSync } from 'fs';
import { type Yaml } from '../../admin-add-business-records/scripts/business-facts';
import { type OfficePhrases, type Shape, list, mapOf, object, openObject, optional, readPhrases, readYamlFile, text, toYaml, writeAtomic } from '../../arch-research-keywords/scripts/keyword-research';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { routeKey } from '../../_shared/scripts/route-key';
import { BORROWING_ROLES, type BorrowEntry, IaPlanError, borrowOf, runIaCli } from './ia-plan';
import { pageIdentities, parseIaRows } from './ia-tree';

const STAMPED_KEYS = ['name', 'type', 'page_type', 'keyword', 'tree_parent', 'borrows'];

// An entry with a route and the keys a borrow reads; every other key is kept as written.
type Entry = Record<string, Yaml> & BorrowEntry;
const BORROW_KEYS = openObject({ route: text, page_role: optional(text), office: optional(text), services: optional(list(text)), pages: optional(list(text)) });
const ENTRY: Shape<Entry> = (value, where, bad) => ({ ...mapOf((field: Yaml) => field)(value, where, bad), ...BORROW_KEYS(value, where, bad) });
const PLAN_SHAPE = object({ routes: list(ENTRY) });

export function stampPlan(iaText: string, plan: Yaml, offices: readonly OfficePhrases[]): { routes: Record<string, Yaml>[] } {
  const identities = pageIdentities(parseIaRows(iaText));
  const routes = PLAN_SHAPE(plan, '', (where, detail) => {
    throw new IaPlanError('PAGE_PLAN_INVALID', `${where}: ${detail}`);
  }).routes;
  return {
    routes: routes.map((entry: Entry): Record<string, Yaml> => {
      const { route, ...fields } = entry;
      const identity = identities.get(routeKey(route));
      if (identity === undefined) throw new IaPlanError('STAMP_ROUTE_UNKNOWN', `${route} is in page-plan.yaml but not in the ia.md ## Page Hierarchy tree`);
      const borrows = (): string => {
        const borrow = borrowOf(entry, routes, offices);
        if ('refused' in borrow) throw new IaPlanError('BORROW_UNKNOWN', `${route}: ${entry.page_role} borrows nothing: ${borrow.refused}`);
        return borrow.lender.route;
      };
      const rest = Object.entries(fields).filter(([key]: [string, Yaml]) => !STAMPED_KEYS.includes(key));
      return { route, ...identity, ...(entry.page_role !== undefined && BORROWING_ROLES.includes(entry.page_role) ? { borrows: borrows() } : {}), ...Object.fromEntries(rest) };
    })
  };
}

if (import.meta.main) {
  runIaCli('stamp-page-plan', ['ia', 'plan', 'phrases'] as const, [] as const, (args) => {
    const plan = resolveRepoPathField(args.plan);
    const stamped = stampPlan(readFileSync(resolveRepoPathField(args.ia), 'utf8'), readYamlFile(plan), readPhrases(resolveRepoPathField(args.phrases)).offices);
    writeAtomic(plan, toYaml(stamped));
    return [`STAMPED ${stamped.routes.length} entries ${plan}`];
  });
}
