// Stamps each page-plan.yaml entry with its identity from the ia.md `## Page Hierarchy` tree: name, type, page_type,
// keyword and tree_parent (non-root rows only), written right after route. Every other key keeps its order; stamped keys
// already in the plan are replaced, a stale `borrows` key is dropped from every entry, and `reads` is dropped from
// entries whose page_role is geo_area or geo_service.
//
// Usage: bun stamp-page-plan.ts --ia <ia.md> --plan <page-plan.yaml> --phrases <phrases.yaml>
// Exit 0 printing `STAMPED <n> entries <plan>`. Exit 1 with `stamp-page-plan: <CODE>: <detail>` when the tree does not
// parse (IA_TREE_INVALID), the plan does not parse (PAGE_PLAN_INVALID) or a plan route has no tree row
// (STAMP_ROUTE_UNKNOWN). Exit 2 on bad usage.
import { readFileSync } from 'fs';
import { type Yaml } from '../../admin-add-business-records/scripts/business-facts';
import { type Shape, list, mapOf, object, openObject, readYamlFile, text, toYaml, writeAtomic } from '../../arch-research-keywords/scripts/keyword-research';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { routeKey } from '../../_shared/scripts/route-key';
import { IaPlanError, runIaCli } from './ia-plan';
import { pageIdentities, parseIaRows } from './ia-tree';

const STAMPED_KEYS = ['name', 'type', 'page_type', 'keyword', 'tree_parent', 'borrows'];

// An entry is a route plus whatever keys it was written with; `borrows` is dropped as a stamped key, not written.
type Entry = Record<string, Yaml> & { route: string };
const ROUTE = openObject({ route: text });
const ENTRY: Shape<Entry> = (value, where, bad) => ({ ...mapOf((field: Yaml) => field)(value, where, bad), ...ROUTE(value, where, bad) });
const PLAN_SHAPE = object({ routes: list(ENTRY) });

export function stampPlan(iaText: string, plan: Yaml): { routes: Record<string, Yaml>[] } {
  const identities = pageIdentities(parseIaRows(iaText));
  const routes = PLAN_SHAPE(plan, '', (where, detail) => {
    throw new IaPlanError('PAGE_PLAN_INVALID', `${where}: ${detail}`);
  }).routes;
  return {
    routes: routes.map((entry: Entry): Record<string, Yaml> => {
      const { route, ...fields } = entry;
      const identity = identities.get(routeKey(route));
      if (identity === undefined) throw new IaPlanError('STAMP_ROUTE_UNKNOWN', `${route} is in page-plan.yaml but not in the ia.md ## Page Hierarchy tree`);
      const dropsReads = fields.page_role === 'geo_area' || fields.page_role === 'geo_service';
      const rest = Object.entries(fields).filter(([key]: [string, Yaml]) => !STAMPED_KEYS.includes(key) && !(dropsReads && key === 'reads'));
      return { route, ...identity, ...Object.fromEntries(rest) };
    })
  };
}

if (import.meta.main) {
  runIaCli('stamp-page-plan', ['ia', 'plan', 'phrases'] as const, [] as const, (args) => {
    const plan = resolveRepoPathField(args.plan);
    const stamped = stampPlan(readFileSync(resolveRepoPathField(args.ia), 'utf8'), readYamlFile(plan));
    writeAtomic(plan, toYaml(stamped));
    return [`STAMPED ${stamped.routes.length} entries ${plan}`];
  });
}
