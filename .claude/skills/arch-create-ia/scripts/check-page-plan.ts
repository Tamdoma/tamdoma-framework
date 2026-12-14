// Checks an IA tree, its page plan and navigation against the phrases, the current competition reads, the competitor
// marks and the business records.
//
// Usage: bun check-page-plan.ts --ia <ia.md> --plan <page-plan.yaml> --nav <navigation.md> --phrases <phrases.yaml>
//   --competition <reads run dir> --marks <competitors.yaml> --business <dir>
// Exit 0 with no output when the plan holds. Exit 1 with one stderr line `<CODE> <detail>` per problem
// (PAGE_PLAN_INVALID, ROUTE_UNPLANNED, PLAN_ROUTE_UNKNOWN, PLACEHOLDER_ROUTE, PAGE_KEY_UNKNOWN, PAGE_UNCOVERED, PAGE_TWICE,
// SERVICES_MISMATCH, READS_MISMATCH, ROLE_MISSING, ROLE_TYPE_MISMATCH, IDENTITY_MISMATCH, PARENT_INVALID, LOCK_MISMATCH, OFFICE_TYPE_MISMATCH, LANDING_SERVICES_MISMATCH,
// MERGE_MISSING, MERGE_REFUSED, GEO_MISMATCH, GEO_ROUTE, GEO_SERVICE_AREA, ROUTE_TWICE, HUB_WITHOUT_ARTICLE, FRONTMATTER_MISMATCH, UNMAPPED_IA_PAGE), or
// `check-page-plan: <CODE>: <detail>` when an input does not parse (PAGE_PLAN_INVALID, IA_TREE_INVALID, MARKS_INVALID, ...). Exit 2 on bad usage.
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { checkPagePlan, runIaCli } from './ia-plan';

const FLAGS = ['ia', 'plan', 'nav', 'phrases', 'competition', 'marks', 'business'] as const;

if (import.meta.main) {
  runIaCli('check-page-plan', FLAGS, [] as const, (args) => {
    const files = Object.fromEntries(FLAGS.map((flag) => [flag, resolveRepoPathField(args[flag])])) as Record<(typeof FLAGS)[number], string>;
    const problems = checkPagePlan(files);
    if (problems.length === 0) return [];
    for (const entry of problems) console.error(`${entry.code} ${entry.detail}`);
    return process.exit(1);
  });
}
