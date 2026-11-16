// Plans one keyword research run from the business records and the two saved location lists.
//
// Usage: bun plan-keywords.ts --business <dir> --route local|national|ecommerce --serp-list <file> --ads-list <file> --out <dir> [--office <name>] [--head-terms <file>]
// --head-terms needs --office: a YAML mapping of offering slug to a pinned head term, copied into plan.head_terms in file order.
// Writes <out>/plan.yaml, then <out>/ideas-tasks.json, only after every check passes. A halt writes nothing.
// Exit 0 printing `area: <name> <code>` first, then `unresolved geo area: <office>: <area>` lines. Exit 1 printing `plan-keywords: <CODE>: <detail>`
// (ENTRIES_INVALID for a head-terms slug that is not an offering or a blank term). Exit 2 on bad usage.
import { mkdirSync } from 'fs';
import * as path from 'path';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { readLocationRows } from '../../admin-add-business-records/scripts/business-facts';
import { ROUTES, buildPlan, ideasTasks, isRoute, noteLines, readHeadTerms, readSettings, runCli, toYaml, writeAtomic } from './keyword-research';

if (import.meta.main) {
  runCli('plan-keywords', ['business', 'route', 'serp-list', 'ads-list', 'out'] as const, ['office', 'head-terms'] as const, (args, usage) => {
    if (!isRoute(args.route)) usage(`unknown route "${args.route}"; expected ${ROUTES.join('|')}`);
    if (args.office !== undefined && args.route !== 'local') usage('--office needs --route local');
    if (args['head-terms'] !== undefined && args.office === undefined) usage('--head-terms needs --office');
    const settings = readSettings();
    const built = buildPlan({
      business: resolveRepoPathField(args.business),
      route: args.route as (typeof ROUTES)[number],
      lists: { serp: readLocationRows(resolveRepoPathField(args['serp-list'])), ads: readLocationRows(resolveRepoPathField(args['ads-list'])) },
      settings,
      office: args.office
    });
    const headTerms = args['head-terms'];
    const plan = headTerms === undefined ? built : { ...built, head_terms: readHeadTerms(resolveRepoPathField(headTerms), built) };
    const tasks = ideasTasks(plan, settings);
    const out = resolveRepoPathField(args.out);
    mkdirSync(out, { recursive: true });
    writeAtomic(path.join(out, 'plan.yaml'), toYaml(plan));
    writeAtomic(path.join(out, 'ideas-tasks.json'), `${JSON.stringify(tasks, null, 2)}\n`);
    return [
      `area: ${plan.area.name} ${plan.area.ads_location_code}`,
      `offerings: ${plan.offerings.map((offering) => offering.slug).join(', ')}`,
      `ideas tasks: ${tasks.length}`,
      ...noteLines(plan, null)
    ];
  });
}
