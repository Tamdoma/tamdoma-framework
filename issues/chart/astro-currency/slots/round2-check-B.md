## R1 · Shape 1 needs a preflight and a defined failure boundary

`shape-A.md:9–11` applies changes before checking Node and before discovering whether later migrations recognize the project. A late halt can therefore leave an edited, incompatible project. Post-edit gates detect failure but do not establish the operator's “sites must not break” requirement.

Evidence: `issues/chart/astro-currency/forks/baseline.md:19–20` requires a tested migration route. `dev-build-astro/subroutines/phases/environment-check.md:90–100` performs individual replacements and refuses unknown shapes, but provides no transaction across multiple replacements. Reusing that style alone does not supply one.

Change: preflight Node, resolved dependency versions and all applicable migration shapes before mutation; capture the pre-upgrade route/sitemap baseline; validate the candidate in an isolated project copy before applying the reviewed patch and lockfile. Define failure as leaving the original project untouched, including authored changes. An equivalent explicit transaction is acceptable, but checks after partial edits are insufficient.

## R2 · Migration applicability cannot depend only on Astro being below baseline

`shape-A.md:9` skips every named step when Astro already equals the baseline. A developer may have bumped dependencies without updating the router, schema import or configuration. That project still needs structural migration. Newer-than-baseline projects also have no defined outcome.

Evidence: `kit/pattern-layout-template.astro:19` imports the obsolete component independently of the package version. `environment-check.md:88–100` correctly checks actual config/helper shapes, not package version. `issues/chart/astro-mpa-default/forks/route-model.md:19` requires MPA generation, without exempting projects whose dependency was already bumped.

Change: decide dependency upgrade from the resolved version, and decide idempotent source/config migrations from inspected usage; validate an already-current project and explicitly define the newer-than-baseline outcome without silently downgrading it.

## R3 · Existing smoke/configuration is not evidence for all promised migration gates

`shape-A.md:9–11` promises every existing route renders, unchanged sitemap URLs, a passing forms validator and one pageview per navigation through “existing” gates. The shape does not identify who supplies the before/after inventory or those assertions.

Evidence: `kit/pattern-playwright.config.template.ts:8–10,19` tells the developer to create tests in `e2e/`; it does not supply the promised coverage. Its `:84` can reuse an existing server, which could test old output. `_shared/subroutines/validation/form-integration.md:83–85,112,172–183` permits delivery-unverified WARN, so requiring literal validator PASS conflicts with the selected no-live-submission approach in `issues/chart/formspark-submission-mode/forks/submission-owner.md:21`.

Change: name the migration test owner and assertions, use the candidate build's own server, compare captured route/sitemap baselines, require structural/UI form success while allowing delivery-unverified, and measure one pageview only where analytics and the applicable consent state make it eligible. Do not imply a generic Playwright configuration proves these outcomes.

## R4 · The 6.4.7 starting fixture cannot simply be the unmodified old kit

`shape-A.md:12` says both origin fixtures are materialized from the old kit. Its `ViewTransitions` import is already invalid on v6. A broken origin fixture cannot establish before/after compatibility for a working 6.4.7 consumer.

Evidence: `kit/pattern-layout-template.astro:19,108`; the primary [v6 migration guide](https://docs.astro.build/en/guides/upgrade-to/v6/#removed-viewtransitions--component) documents removal of that component. The same defect was identified in the item-6 map.

Change: supply independently buildable 5.x and 6.4.7 origin fixtures representing their supported source shapes, verify each baseline before migration, then run both through the final migration. Keep broken partial-upgrade fixtures as separate negative/recovery cases.

## R5 · Docs preload leaves its execution, write scope and version identity undefined

`shape-A.md:16` introduces `docs:` metadata and automatic workspace writes without naming the reader/invocation mechanism or an authorized output. `:20` separately invokes preload in analytics, leaving whether “once” means per skill or per caller unclear. The declared preload fields also omit the version/source identity needed for `:17` to decide whether evidence answers the current question.

Evidence: `.claude/hooks/infrastructure/skill-registry.ts:17–32,177–196` neither represents nor parses `docs`; `_shared/subroutines/connectors/_principles.md:26–33` describes explicit inline invocation, not automatic startup. `.claude/hooks/pretool/declared-output-window.ts:22–26` derives write scope from the handoff's log/deliverable outputs, not an arbitrary run-workspace directory. `_shared/subroutines/connectors/context7.md:130–141` already has a versionless optional cache, which must not become the new contract accidentally.

Change: name one owner for parsing/invoking preload on actual routed and batch entry paths; retain evidence in context by default or declare its exact permitted run output; deduplicate analytics against that same invocation. Bind evidence to resolved source, applicable installed/target version and retrieval time, and reject mismatched preload evidence as an answer while retaining the operator-selected WARN/continue behavior on lookup failure.
