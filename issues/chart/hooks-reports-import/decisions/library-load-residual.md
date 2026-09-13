# Does the unscoped-library-load report carry anything after the injection hook was deleted?

## Question
The report asked for per-subroutine, execution-time library loading instead of one large bag injected at spawn. The hook mechanism it targeted (`library-injection.ts`, `subagentstart-libraries.ts`) is deleted. Loading is now skill-owned in `_shared/scripts/inject-context.ts:143-172`, which loads always-libraries plus the selected route's subroutine libraries, or the full set when no route is selected. Close the report here, or open a separate skills chart for a narrower loading contract.

### Carries
- Out of scope in CHART.md: skill-lane items. skill-lane-rebuild is closed.

## Findings
- (both) Not a hooks item any more. Nothing was measured on the current loader.
- (B) The full-set fallback when no route is selected is the surviving concern; only worth a chart if the operator still wants that contract changed.

## Resolution
Operator 2026-09-13: "6a". Closed here as not a hooks item. A skills chart is new intake if the full-set fallback is ever wanted changed.
