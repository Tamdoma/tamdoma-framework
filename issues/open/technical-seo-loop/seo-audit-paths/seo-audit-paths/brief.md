# Brief: seo-audit-paths

## What

Add three bind lines (B,C) to `.claude/workspaces/seo/blueprints/technical-seo-audit.md` in the form of `live-site-audit.md` ("Bind `outputs.deliverable_dir` to ..."): `seo-spider-preflight` and `seo-spider-crawl` bind `outputs.deliverable_dir` to `/.spec/workspaces/seo/deliverables/seo/technical-seo-audit/` (B,C); `seo-analysis` binds `inputs.deliverable_dir` and `outputs.deliverable_dir` to the folder `scripts/prepare-analysis-directory.ts` printed at crawl step C4.

## Why

The blueprint names both paths only in prose, so on every crawl and analysis dispatch the resolver reports `deliverable_dir` MISSING and the orchestrator picks a folder by hand; different runs pick different folders, which changes where analysis writes and what is promoted (#930).

## Done-criteria

1. A resolver draft for `test-audit-technical-seo` on each of `seo-spider-preflight`, `seo-spider-crawl` and `seo-analysis` (blueprint mode, `seo/technical-seo-audit`, the phase's route in the overlay) reports no missing `deliverable_dir` or `outputs.deliverable_dir`. The preflight and crawl value is parsed from the blueprint's bind line; the analysis value is `resolveAnalysisDirectory(<fixture slug>)` from `scripts/prepare-analysis-directory.ts`, created in the test's temporary root (B). Proof: a case in `.claude/hooks/tests/handoff-resolver.test.ts` that fails while the blueprint has no bind line and passes after.
2. The analysis path the blueprint binds and the path `prepare-analysis-directory.ts` builds stay one fact. Proof: the existing script-and-blueprint path check in `.claude/hooks/tests/validate-handoff-schema.test.ts` passes.
