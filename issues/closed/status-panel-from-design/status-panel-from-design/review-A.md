# Review A: status-panel-from-design

check.review, 2026-11-21. Base `0977bcd96ba7f169a6514377834a76e9af3b7c81`, reviewed head `97c185d0f1b14efd1768ad91e3366065cbc95b45` (5 commits: `82919bada` tests, `3acc44e9`/`542ffa3e` expectation corrections, `ad319374` generator, `97c185d0` doc).

## Judged against plan D1–D9, brief criteria 1–4, design exclusions

- **D1 (lock)**: `STATUS_PANEL_SOURCE`, mid-loop write, `components_written` (report/JSDoc/header) removed; `generateStatusPages` throws `STATUS_PANEL_MISSING: <abs> does not exist; author it from the design's opening hero component before generating status pages` as its first statement — exact lock message, before any possible write. The two `STATUS_PANEL*` hits left in `.claude/` are this file and the updated doc. Faithful to Buffalo's #775 hunks.
- **D2 (lock)**: Step 8 paragraph names pre-generator existence check, opening-hero-of-plainest-pages (privacy/terms example), never-generic-light-panel (with the transparent-header reason), one `data` prop rendering `data.hero`/`data.block`/`data.home`, halt message. `outputs_written` description names Step 8 producer; entry kept (`collectRouteObligations` reads `outputs_written` paths — verified `deliverable-verification.ts:95`). Item 3 drops `components_written`. Stale claims Buffalo left (intro "StatusPanel is absent the generator produces it", checklist "component is produced when the project has none") are corrected per plan D6.
- **D3 (lock)**: `buildFixture` default flipped, fixture C explicit panel, fixture P (library throw, nothing-written), fixture K (CLI spawn: exit≠0 + message + nothing-written, then exit 0 + `written` empty + byte-identical + panel exists), arch self-test writes a minimal panel pre-spawn, `owned-none`/`shared-gtm` fixture panels verbatim Buffalo.
- **D5 exclusions kept**: no `routeKey`/`schemaFacts`/`--schema-facts`/fixture S; no forms-declaration hunks; no consumer edits; diff is 5 files, all inside `dev-build-astro`.
- **Tests vs criteria**: criterion 1 proven at the real CLI boundary (K) and the library boundary (P); criterion 2's mechanical half proven (report-key + own-source checks); criterion 3 proven; criterion 4 proven by green runner outputs. Deliberate-break evidence recorded (K2 violation edit). No planned test skipped or filtered.
- **Expectation corrections**: two `Test-Change`-trailered commits fix the self-source check that self-matched its own literals — cited real output (`[FAIL] A: no panel source in generator` on correct code), same assertion semantics. Legitimate under the cited-source rule.
- **Report**: proofs named with kept logs and head; all criteria mapped; no unverified criteria except the Step-8 model choice left for reviewer read.

## Evidence read

- `check-gen-self-test-1795216545027-2596415.log`: `[PASS] generate-status-pages self-test` on head.
- `check-sb-arch-source-checks-1795216560557-2613818.log`: `404-emitted-passes` PASS.
- `check-lead-trigger-1795216575361-2619801.log`: `lead-trigger: ok`.
- `verify leaf 97c185d0f1b14efd1768ad91e3366065cbc95b45: green`.
- Red-first logs at planning recorded in plan.md.

## Doc surface

Generator behavior changed → opened `page-assembly-finalize.md` (updated in diff), `deliverable-verification.ts` (obligation intact), grep for `components_written`/`STATUS_PANEL` repo-wide: only the two edited files. No other documented behavior changed.

## Findings

**Nits**

- N1 — Step 8 says "with defined design tokens only" where lock D2 and plan D2 say "defined tokens and existing components only". Concern: a finalize model could read the narrower wording as forbidding reuse of an existing hero subcomponent. Deferred because the same paragraph mandates authoring "from the opening hero component", the wording is verbatim Buffalo's shipped lock text, and no concrete consequence exists today. Promote to Fix if a real finalize run omits an existing component citing this line.

## Verdict

`nits` — merge requested.
