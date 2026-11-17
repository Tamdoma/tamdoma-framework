// Prints the IA page selection from the phrases, the current competition reads and the competitor marks.
//
// Usage: bun plan-pages.ts --phrases <phrases.yaml> --competition <reads run dir> --marks <competitors.yaml> --business <dir> [--suggestions <suggestions.yaml>]
// Exit 0 printing YAML: pairs (merge bands per city and the site decision), unread pages, thin reads, geo_pages,
// geo_refused and suggestions_due. --suggestions also checks the model's title suggestions against the reads.
// Exit 1 `plan-pages: <CODE>: <detail>` (MARKS_INVALID, SUGGESTIONS_INVALID, GEO_AREA_SHARED, GEO_READ_MISSING,
// REPORT_INVALID, PLAN_INVALID, READ_INVALID, FIELD_INVALID). Exit 2 on bad usage.
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { toYaml } from '../../arch-research-keywords/scripts/keyword-research';
import { checkSuggestions, readInputs, runIaCli, selectPages } from './ia-plan';

if (import.meta.main) {
  runIaCli('plan-pages', ['phrases', 'competition', 'marks', 'business'] as const, ['suggestions'] as const, (args) => {
    const inputs = readInputs({
      phrases: resolveRepoPathField(args.phrases),
      competition: resolveRepoPathField(args.competition),
      marks: resolveRepoPathField(args.marks),
      business: resolveRepoPathField(args.business)
    });
    const selection = selectPages(inputs);
    if (args.suggestions !== undefined) checkSuggestions(inputs, selection.suggestions_due, resolveRepoPathField(args.suggestions));
    return [toYaml(selection).trimEnd()];
  });
}
