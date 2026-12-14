// Prints the IA page selection from the phrases, the current competition reads and the competitor marks.
//
// Usage: bun plan-pages.ts --phrases <phrases.yaml> --competition <reads run dir> --marks <competitors.yaml> --business <dir> [--suggestions <suggestions.yaml>]
// Exit 0 printing YAML: pairs (merge bands per city and the site decision), unread pages, thin reads, geo_pages,
// geo_refused and suggestions_due, and on the local route main_keywords, cells (one keyword per place page), geo_cells
// and landing_services (page-1 landing counts banded with the merge settings).
// --suggestions also checks the model's title suggestions against the reads.
// Exit 1 `plan-pages: <CODE>: <detail>` (MARKS_INVALID, SUGGESTIONS_INVALID, GEO_AREA_SHARED,
// REPORT_INVALID, PLAN_INVALID, READ_INVALID, FIELD_INVALID). Exit 2 on bad usage.
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { toYaml } from '../../arch-research-keywords/scripts/keyword-research';
import { checkSuggestions, landingServices, placeCells, readInputs, runIaCli, selectPages } from './ia-plan';

if (import.meta.main) {
  runIaCli('plan-pages', ['phrases', 'competition', 'marks', 'business'] as const, ['suggestions'] as const, (args) => {
    const phrases = resolveRepoPathField(args.phrases);
    const inputs = readInputs({
      phrases,
      competition: resolveRepoPathField(args.competition),
      marks: resolveRepoPathField(args.marks),
      business: resolveRepoPathField(args.business)
    });
    const selection = selectPages(inputs);
    if (args.suggestions !== undefined) checkSuggestions(inputs, selection.suggestions_due, resolveRepoPathField(args.suggestions));
    return [toYaml(inputs.kind === 'city' ? { ...selection, ...placeCells(inputs, selection.geo_pages, phrases), landing_services: landingServices(inputs) } : selection).trimEnd()];
  });
}
