# Implementation report: services-section

Phase: implement (slot A). Base: `e211d8f234e34d4166b6822a7a2a3a4b8d2c591f` (origin/main at handoff). Head: `81cceabfd7` (empty Test-Change trailer commit over `6b53477986178f4ebd97da5fba26515f9832ac2f`, same tree; verify reused the green receipt by tree).

## Refreshes

- Refresh 1: prior base `2f9d74e2c91df2773651b5d29ac0f822f8f5cfa8`, prior head `b8b0ff9e5c8f4c31948e089c5b8ed973f340ed40`; new base `fecc61e0004e1a15bce9e9e716c8e4ccf803d2a8`, new head `d68bea242e76b21e4a87e2fb713e4058498e85c9`. Clean rebase.
- Refresh 2: prior base `fecc61e0004e1a15bce9e9e716c8e4ccf803d2a8`, prior head `d570cd97d0d6acb8763a6d8dddea1efdcb1fea31`; new base `e211d8f234e34d4166b6822a7a2a3a4b8d2c591f`, new head `5dffbc2a97acce4baebc0b91ebe75e409ed49d2a`. Clean rebase; census commit after it: `6b53477986178f4ebd97da5fba26515f9832ac2f`.

## Changed files and reasons

Commits on the leaf branch (after `d68bea2` test-steps commit, replayed):

- `43e92b5` feat(services-section): services gate, carry rows, categories and services-links
- `d570cd9` test(services-section): wire hand sets to the services gate and carry business input (Test-Change trailer)
- `6b53477` docs(services-section): test census reason

Criterion 1 (gate): `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts` gains `SERVICES_SECTION_MISSING`, failing a local-route stem (`businessRoute(business) === 'local'`) holding a `gbp_landing_page` or `home` route-facts page whose stem list lacks `services-grid`, naming the stem (matches `[svc-c1]` detail prefix).

Criterion 3 (category): `.claude/skills/arch-research-keywords/scripts/keyword-research.ts` — the offering parser tracks the `## ` heading above each list-file bullet (`categoryOf`: leading `N.` and trailing parenthesized part removed, `## Facts` treated as no heading — see plan Implementation notes), puts `category` on the named offering and on `Offering` (optional in `OFFERING_SHAPE`, so plan.yaml round-trips). Individual service records carry no category.

Criterion 2 (carry): `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts` gains an optional `--business <business_data_path>` input (plan D1). On a local plan (one holding a `gbp_landing_page` entry) a route whose sections hold `services-grid` gets one `section: services-grid` row per distinct service route: services named by the wireframe page briefs, ordered by category heading order then record (offering parser) order, ungrouped last; target the entry holding `city/<page city>/<service>` else `service/<service>`; `group` from the heading; `featured: true` exactly when the service is in the route's own entry `landing_services`; a merged route emits once at its first service (D3); earlier `services-grid` rows and rows to a new target are dropped (D6); no planned target stops the carry with `SERVICE_ROUTE_MISSING` naming the service and writes nothing (all specs computed before writes). Header states the row form.

Criterion 4 (check): `.claude/skills/test-verify/scripts/check-writing-pages.ts` gains `services-links` (manifest branch only, plan D5): compares the page's `services-grid` section links against the spec's `section: services-grid` rows for same hrefs in same order and a `: one short line` exactly on featured rows; anchor wording never compared; no rows, no finding.

Criterion 5 (docs): `arch-create-wireframe/libraries/section-patterns.md` (row form, H3 per group, "More services"), `write-content/kit/contracts.md` (writer row form), `write-content/subroutines/prep/extract-unit-specs.md` (Step 5c passes `--business`, states the rows and `SERVICE_ROUTE_MISSING`), carry script header, `arch-create-wireframe/kit/contracts.md` §Services Grid, `arch-create-wireframe/subroutines/finalize/pool-stems.md` (stem rule), `arch-create-wireframe/subroutines/finalize/section-traceability.md` (gate code row), `test-verify/subroutines/verify/content-writing-coverage.md` (`services-links` named).

Gate fixtures: the six `test/section-traceability/` fixtures' home stems now hold `services-grid` (list, stem brief, page brief, sidecar) so each fixture keeps its single expected code under the new gate; `verify-section-traceability-fixtures.ts` passes 6/6.

Test wiring (commit `d570cd9`, trailered): `ia-spine.test.ts` carry helper passes `--business set.business`; `writeSidecars` gives home/`gbp_landing_page` stems a default `services-grid` section; the clt-c1 clearing expectation keeps the new services row; wf-c11 now expects the operator-prohibited `services-grid` landing set to fail `SERVICES_SECTION_MISSING`. No `[svc-c*]` expectation changed. `.claude/test-growth/services-section.md` is the census reason.

## Proofs

All kept output under this folder's `implementation/`; sizes in seconds unless noted.

- Criterion 1, 2, 3 (`ia-spine.test.ts -t svc-c`): `akrogon run-check --name criteria-green` at `5dffbc2` — `check criteria-green: 0 .../check-criteria-green-1797271324382-3194018.log`; ia-spine exit 0, writing-pages exit 0.
- Criterion 4 (`check-writing-pages.test.ts -t svc-c`): same run, exit 0.
- Never-red parts (plan red-run note): deliberate breaks at `d570cd9`, each run through run-check with its criterion's kept tests, then reverted:
  - Gate always-fail break (dropped the `services-grid` presence condition): `[svc-c1]` red on the pass-with-grid assertion. `check break-c1: 1 .../check-break-c1-1797271305926-3192979.log`.
  - services-links always-report break: first `[svc-c4]` test red (expects no findings), defect test still green. `check break-c4: 1 .../check-break-c4-1797271308965-3193284.log`.
- Regression suites (direct runs during implementation, before the final rebase): `bun test ia-spine.test.ts check-writing-pages.test.ts recording-driver-inputs.test.ts` — 205 pass, 0 fail. Findings along the way, all fixed in the diff: national recorded plan gained `Facts` categories (fixed by the `## Facts` exclusion), hand-set gates failed the new rule (fixed in `writeSidecars`), national replay carry tripped the services step (fixed by the local-plan scope), clt-c1/wf-c11 expectations (updated with trailer).
- Typecheck: `bun run hooks:typecheck` clean at `d570cd9` and inside verify.
- Full check: `akrogon verify` at `5dffbc2` red only on `check:test-census` (+219 lines, no reason file) — `check-cheap-1797271336619-3194715.log`; after the census reason commit, `akrogon verify` at `6b53477986178f4ebd97da5fba26515f9832ac2f`: `verify cheap: 0 .../check-cheap-1797271379496-3196326.log`, `verify leaf 6b53477...: green`. Trailer-only commit `81cceabfd7` then carried the 20 gate-fixture Test-Change lines the phase guard requires; verify reused the receipt by tree (`reuse receipt 9015ed4c... tree=c36bef4...`).

## Known limitations

- The carry service universe comes from wireframe page briefs, so a plan edited after wireframing that drops a service route refuses with `SERVICE_ROUTE_MISSING` rather than silently dropping the row (the brief's required behavior); see plan Implementation notes.
- Carry decides "local plan" by the presence of a `gbp_landing_page` entry in the passed plan; national/e-commerce carries never write services rows even when a stem lists `services-grid`.
- `anchor_text` on a services row is the target entry's stamped name and `keyword` its stamped keyword (the child-links row convention); `services-links` never compares anchor wording.
- Criterion 5 is prose for the reviewing seat to read in the diff; no script oracle by design.
