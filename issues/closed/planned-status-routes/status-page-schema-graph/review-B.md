# Slot B review

- Base `901d53ef75ce342bac843220f365dde570acefc1`
- Reviewed head `91161a929c65ade0e92d28444bccafb9fafb7478`
- Verdict **fix**

## Fixes

- **F1. Generated JSON-LD changes the injector's graph.** The Step 8 injector accepts string values in the schema plan and hands the resolved graph to `generate-status-pages.mjs`. At line 399 the replacement writes two backslashes into the JSON, so a standard consumer parsing the emitted script reads a literal backslash as part of the value. I ran the real injector, generator and Astro build with the same closing-tag value fixture S already uses. Parsing `dist/404.html` returned `<\/script>` instead of `</script>`. This fails criterion 2's verbatim graph contract. Fixture S checks that the source lacks the closing tag, and the spine graph equality case uses values that need no escaping. Preserve the decoded value and prove it by parsing the built script with ordinary `JSON.parse`. Red log `implementation/check-review-b-status-graph-roundtrip-1795232335254-2485261.log`.
- **F2. Finalize's validation checklist conflicts with the generator's required output.** Step 8 requires the planned status graph at `page-assembly-finalize.md:199` and the generator puts its script in the body at `generate-status-pages.mjs:407`. Step 2 and the Step 8 result description at lines 101 and 176 still describe components-only rendering, and the checklist at line 351 asks the finalizer to certify that generated bodies hold components only. A finalize run with either of Buffalo's planned status routes actually emits a body script, so valid criterion 2 output cannot satisfy that sign-off as written. Allow the required JSON-LD in the status-page body descriptions and checklist.

## Nit

- **N1. Post-build wording overstates what the gate pass proves.** `post-build-gate.md:140` says the gate verifies exact-one packaging, and its older checklist at line 249 still describes indexable routes alone. The registry and retained duplicate-JSON-LD spine case show packaging findings are reported as review with exit 0. The actual gate still checks planned noindex content. I deferred the older checklist discrepancy within the brief's narrow wording port. A build log showing the prose causing a false pass/fail decision would make it a Fix.

## Verification

- **Criterion 1.** Read Step 2.2 against `generate-status-pages.mjs` target derivation and the form producer. Empty maps target `/404` only, a site row adds `/thank-you` and `/form-error`, and an offer-only row adds `/<slug>/thank-you` and `/form-error` while the shared `/thank-you` still halts. This is the planned read-only verification.
- **Criterion 2.** The report's full `node .claude/skills/dev-build-astro/scripts/generate-status-pages.mjs --self-test` run passed on the reviewed tree, including the planned preserve finding and the unplanned 404 with no graph. I also exercised Buffalo's two route bindings and their emitted template with synthetic business facts and the real injector, generator, Astro build and gate. Both routes rendered one graph equal to their injected graph, and the gate exited 0. The first two diagnostic attempts used unrelated fixture page data and incomplete synthetic facts respectively. The final run corrected both inputs. Green logs `implementation/check-impl-selftest-1795232078073-2357909.log` and `implementation/check-review-b-buffalo-status-graphs-complete-facts-1795232489350-2644559.log`. The separate escaping case is F1.
- **Criterion 3.** The planned full `bun test --isolate ./.claude/hooks/tests/schema-spine.test.ts` run passed all 35 cases, including the emitted flat `404.html` and the unbuilt planned route. Keying projects the emitted pathname through the same trailing-slash policy as the plan. Read the red runs for absent status graphs and for the deliberately removed planned-route loop. No planned test or runner configuration was disabled. Green log `implementation/check-impl-schema-spine-1795232108469-2359883.log` and red logs `implementation/check-plan-red-selftest-1795231924196-2312778.log`, `implementation/check-plan-red-spine-1795231969619-2335270.log` and `implementation/check-plan-red-spine-break-1795231983008-2336844.log`.
- Configured `cheap` passed in receipt `dfec1683-5c63-4a75-975a-bfa27d1d1a65`. The report's tested commit `c40a88dd86` and reviewed head share tree `842ef9679765ff5c677d9ee30c7a5a9a27a20b9d`. The final commit only adds a citation. No covered operations appear in the report or the leaf timing entries. No `AREA.md` changed. Followed the reference index through the skills area and checked the changed prep, finalize and gate instructions against the live scripts and render-library pointer.

## Test-Change citations

- `17887c39b6` — `Test-Change: .claude/hooks/tests/schema-spine.test.ts — adds the stage-11 describe and fixtures/schema-spine/status-404/ plan+facts inputs; no existing expectation changed.` Correct. The diff adds the two criterion 2/3 cases and their fixtures and leaves the existing assertions intact. The existing test file matches `src/test-files.ts`; the two new fixture paths are additions.
- `91161a929c` — `Test-Change: .claude/skills/dev-build-astro/scripts/generate-status-pages.mjs — fixture S appended to its own --self-test block in 17887c39b6; the product commit then added the --schema-facts path it proves; no existing expectation changed.` Correct description of the criterion 2 addition and matching red log. The script path does not match `src/test-files.ts`. The citation is extra, and its commit has the same tree.

## 2026-11-21 check.repair

Repaired head `fb17ffd979634003276a464125c9e938d059f996`. Slot A reported no blocking findings. Both slot B Fixes were completed in this pass.

- **F1.** Reproduction commit `1ffde508b` adds the mixed-case closing-tag string to the existing 404 fixture. The existing stage-11 equality assertion failed on the reviewed generator, with 34 pass and 1 fail. Fix commit `ff81279bd` uses a single JSON slash escape and retains the matched case. The same full suite passed with 35 pass and 0 fail on the repaired head. Red and green evidence `implementation/check-repair-b-graph-roundtrip-red-1795232620781-2710169.log` and `implementation/check-repair-b-schema-spine-1795232702960-2735395.log`.
- **F2.** Docs commit `fb17ffd97` aligns the status panel output description, Steps 2 and 8, and the validation checklist. The old checklist required that “generated bodies hold components only.” The current checklist states that generated pages “render `StatusPanel` and inline the injector's graph at planned routes.” It refers to Step 8 for preserved-target repair findings, which also covers slot A N2.
- Criterion 1 was re-read against the generator targets and the form owner mapping. Criteria 2 and 3 passed through the planned generator self-test and full schema spine. Fixture S still reports the missing preserved-page graph and keeps the unplanned 404 graph-free. A separate local Astro build with the two Buffalo bindings and synthetic facts passed schema conformance and exact graph equality for both routes. Green logs `implementation/check-repair-b-status-generator-1795232700090-2735394.log` and `implementation/check-repair-b-buffalo-status-graphs-1795232700787-2735396.log`.
- The configured `akrogon verify` passed on the repaired head. Receipt `686fbb8d-249c-4ecc-a307-815b4057ff5f` records setup and `cheap` exit 0. Kept output `implementation/check-cheap-1795242958624-3601046.log`.
- The merge guard also required a fresh citation for the generator because it contains the frozen planned self-test. Citation commit `6eefee38a` records the F1 source and shares the verified tree `f8e2149fabddaf5be18c3932acd426c5a085647d`.

## 2026-11-21 merge (attempt 5d27ed78-12f7-4a30-9c73-86b18d3b6f5e)

- Rebase target (`AKROGON_BASE`): `008cc396383522df9389de72bd87e676183e1326`
- Tested head: `a5ff6345cfaa59712ff2684514db64202995746d`
- Land run `675cad9b-b668-4ff2-9509-840a11f985de` (`implementation/check-verify-1795246427651-672309.log`) exited red in `framework:verify:core` on two unrelated timeout failures with no causal connection to this leaf's diff (8 files under `dev-build-astro` and `schema-spine`):
  - `hooks:selftest` — `.claude/hooks/tests/capture-review.test.ts` (`satellite record keeps the prior fixture when the verifier exits nonzero`) timed out at 120000ms.
  - `test:cf-workers-deploy` — `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (`join prep refuses an emdash hub when a protected live-built route is dropped`) failed with `capture did not settle for route "/" at 1440px within 30000ms; unfinished requests: http://192.0.2.1/hero-1400.png`.
- Unchanged-head retry `akrogon verify --attempt 5d27ed78-12f7-4a30-9c73-86b18d3b6f5e` (receipt `49d4d1c1-3b7b-4445-be88-460f61999309`): **green** (`verify setup: 0`, `verify verify: 0`, `verify merge a5ff6345cfaa59712ff2684514db64202995746d: green`).
  - Setup log: `implementation/check-setup-1795253801571-2663157.log`
  - Verify log: `implementation/check-verify-1795254568034-2663157.log`
- Judgment: `inconsistent` (red land log `implementation/check-verify-1795246427651-672309.log` vs green retry log `implementation/check-verify-1795254568034-2663157.log`); no base-red issue filed per lifecycle rules. No advisory failures. Proceeding to `merged --check`.
