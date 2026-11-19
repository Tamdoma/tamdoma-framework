# Slot B initial review

- Date: 2026-11-19
- Base: `1b553644eced5c73d531de504bdae29977604141` (`origin/main`)
- Reviewed head: `3470d74128cdceece51d083a98807252788c03b9`
- Verdict: `fix`

## Fixes

**F1. The rendered worker gets conflicting hero requirements (C3, D3).** The real Buffalo `/thank-you` and `/form-error` briefs both use `hero-minimal` and ask for an outcome. The current wireframe reader returned both briefs in `check b-review-status-sources: 0` (`implementation/check-b-review-status-sources-1795054186461-2751407.log`). When those planned routes become custom-page units, their worker receives the same contract and subroutine shown in the C3 render. The block at render lines 1832–1835 overrides the hero template and display-line paragraph above it and forbids the hook, value proposition and CTA line. The same render at line 867 requires those three lines as structural outputs, and custom-page Step 8 at line 1868 still tells the worker to validate those outputs. The worker cannot write the locked status hero and pass its own checklist as written. Make the status-page exception apply explicitly to that checklist and its shared hero rule. Read the new render against the same status brief.

**F2. The C6 report assigns all missing stems to Step 5c, even when prep checks the route earlier.** In a local run with `facts/local.md`, Step 5b reads the route's sections to decide whether it uses area facts (`extract-unit-specs.md:757–761`). Buffalo has this file and its actual prep-3 run executed Step 5b (`2026-11-19-buffalo-content-writing-prep-3.md:155`). If a newly mapped SECONDARY route lacks a stem, this read reaches the `ROUTE_STEM_MISSING` halt in Step 2.6 (`extract-unit-specs.md:225–235`), before `carry-wireframe-briefs.ts` runs at Step 5c. An operator following the report would look for the wrong failing command on that path. Qualify the C6 report to name the first wireframe read as the source of `ROUTE_STEM_MISSING` and Step 5c as the source of `H1_MISSING` when the route has a stem and the H1 is absent. Keep the verified statement that the mapper admits the route. The explicit Step 5c wording in the locked criterion requires A to reconcile the report with the actual prep order.

## Verification

- C1/C2: `check c1-c2-mapper: 0` (`implementation/check-c1-c2-mapper-1795053863939-2671717.log`), 19 passed on head. `check c1-deliberate-break: 1` (`implementation/check-c1-deliberate-break-1795053864365-2672016.log`), five expected failures including all three scope cases. `check c1-after-restore: 0` (`implementation/check-c1-after-restore-1795053864896-2672357.log`), 19 passed. URL precedence and the 16-value `PAGE_TYPES` export are preserved. The exact C2 consumer command passed in review, `check c2-business-facts: 0` (`implementation/check-c2-business-facts-1795054103122-2723860.log`), 29 passed. The planned combined consumer run passed with five pre-existing url-rule recording skips (`implementation/check-mapper-consumers-1795053878594-2675129.log`). No runner change or added test skip in the leaf diff.
- C3: `check c3-render: 0` (`implementation/check-c3-render-1795053877916-2674828.log`). The expected 40–80 words, no sales copy, verbatim H1, confirmation, error, other outcome, phone source and recorded-time rules are present at lines 1832–1840. F1 cites the conflicting instruction in the same render. The current Buffalo IA mapper exits 0 (`implementation/check-b-review-buffalo-mapper-1795054102837-2723861.log`). Buffalo's current IA intentionally parks the two status rows pending #718, so that run does not exercise their mapping. C1's hand IA cases provide the mapping proof.
- C4: the scoped SEO planning page tells P2 and P4 to state the outcome and reads the route's wireframe view first. National and ecommerce SEO planner text is outside C4.
- C5: Step 2 reads office phones from the GBP profiles and uses the matching location record title as the label. Buffalo's files confirm the slug-to-title join. The prep text omits the key without the record, Step 2.6b permits the field, and Custom Page Fields and the unit contract list it. Custom-page Step 1 accepts empty or absent keywords. `check c5-text-pins: 0` (`implementation/check-c5-text-pins-1795053895446-2675565.log`), 289 passed. The planned proof reads the prep and writer instructions and does not include a model run on a status unit.
- C6: the report records no phone on National and Ecommerce status pages. It needs the missing-stem correction in F2.
- Configured `cheap` receipt `e796db46-f8f2-4d0d-afc2-8dfdac3bb24d` is green on the reviewed head (`implementation/check-cheap-1795053954856-2685364.log`). The prior receipt covers the unchanged head. `git diff --check` passed.
- No AREA or index changes in the diff. Read the write-content kit, writer brief, prep, IA scope contracts and SEO planning sections. The shared writer brief issue is in F1.
- Grants are empty. The 27 check starts, completions and kept check logs match, and none is a paid or live operation.

## Test-Change trailers

- `b866f7f5c` — `Test-Change: .claude/hooks/tests/map-unit-types.test.ts plan.synthesis — expectation correction: /careers and /help SECONDARY refusals are false after the locked #718 decision, so they now map to custom-page and the refusal path is proven on a LOCAL SOLUTION row; criterion 1 and 2 cases added; shown red on base 1b553644e`
- The path matches the Akrogon test-file rule. #718 and D2 authorize the flipped expectation and the LOCAL SOLUTION refusal still exercises the CLI error path. The unrelated #301 hub assertion remains. This is the only edited test file and the kept green proof runs the committed version.

## check.repair 2026-11-19

- Repaired A F1 and B F1 in `a8cf0aa879f53ae39a8791b62cfa6dd5e9843953`. The status-page hero rules now explicitly govern the hero copy checked in Step 8 and the kit's missing-line rule.
- Before: `implementation/check-c3-render-1795053877916-2674828.log`, lines 576, 867, 1832–1835 and 1868, shows the shared rules, the narrower local override and the Step 8 reference. After: `check c3-render: 0` (`implementation/check-c3-render-1795054325892-2765262.log`), lines 1832–1840, gives the status block precedence over those shared hero rules and carries the full C3 instructions. I read the render against the same Buffalo `hero-minimal` briefs from the initial review. The planned proof covers the rendered prompt.
- `check c5-text-pins: 0` (`implementation/check-c5-text-pins-1795054341183-2765260.log`), 289 passed on the repair commit. C1, C2 and C4 retain their earlier evidence. The narrow diff passed `git diff --check`.

### Handed to A

- B F2 (C6, locked brief wording). Reconcile the criterion and implementation report with prep's first wireframe read. Step 5b can hit `ROUTE_STEM_MISSING` on the local area-facts path before Step 5c. Step 5c still checks for the route's H1 when prep can read its stem. Keep the mapper and phone statements supported by the existing evidence.

## check.review re-check 2026-11-19

- Base: `1b553644eced5c73d531de504bdae29977604141`.
- Prior reviewed head: `3470d74128cdceece51d083a98807252788c03b9`.
- Reviewed head: `a8cf0aa879f53ae39a8791b62cfa6dd5e9843953`.
- Verdict: `ready`.

The range-diff shows the four original commits intact and only `a8cf0aa87` added. Slot A's C6 repair lives in the leaf report and plan notes. `git diff --check` passed and the repair touches no tests.

- A F1 and B F1 are closed. The planned C3 render on the repair head (`implementation/check-c3-render-1795054325892-2765262.log`, lines 1832–1840 and 1868) shows the status hero rules explicitly governing Step 8 and the kit's missing-line rule. The planned C5 run on the same head passed all 289 tests (`implementation/check-c5-text-pins-1795054341183-2765260.log`).
- B F2 is closed. The C6 report and D8 correction name the first wireframe read as the point of `ROUTE_STEM_MISSING`, including the early read used by Step 5b when local facts exist. They retain Step 5c when no earlier step reads the route and for a route whose stem exists but whose H1 is absent. Step 2.6, Step 5b and Step 5c in `extract-unit-specs.md` and the ordered checks in `carry-wireframe-briefs.ts:48–50` substantiate the split. Slot A's direct reader probe (`implementation/check-fix-f2-stem-missing-at-2-6c-1795054436806-2777781.log`) exited 1 with the expected route-specific refusal. The old-layout attempts were setup errors and do not prove the outcome. The correction makes the report match prep order and preserves the criterion's missing-input diagnostic and phone statement. The locked brief and design text and the planned proofs are unchanged.
- The configured `cheap` check passed for the reviewed head, receipt `4226020c-6ba8-400f-8880-71e93b4c56df` (`implementation/check-cheap-1795054462964-2778486.log`). Earlier proof still covers C1, C2 and C4. All 34 check starts and completions match the 34 kept logs. Grants are empty and there was no paid or live operation.

No new blocking findings.

## merge attempt 5352cdfd-d0f7-4916-9996-6c72d9a7ed72

- Rebase target: `1b553644eced5c73d531de504bdae29977604141`.
- Applied and tested top: `a8cf0aa879f53ae39a8791b62cfa6dd5e9843953`, equal to the reviewed head. Worktree clean.
- Automatic land verification `9b192e50-a912-47a4-8d8c-990882b0f083` ran `bun run framework:verify` and exited 1 (`implementation/check-verify-1795055256249-2814405.log`). The only failed test was `c3: WebSockets are blocked and listed without contacting their server`. The fixture's CLI returned 1 where the test expected 0 at `verify-form-delivery.test.ts:296`. The framework suite completed with its own exit 1.
- The test builds its own temporary HTML and invokes the form-delivery CLI directly. Neither the test, the verifier, nor its runner changed in the leaf. The diff has no plausible cause for the red. Started the prescribed retry with `akrogon verify --attempt 5352cdfd-d0f7-4916-9996-6c72d9a7ed72` on the same top (run `4e250468-53da-47f9-b3ed-680cc6943ac7`).
- Retry `4e250468-53da-47f9-b3ed-680cc6943ac7` ran the same `bun run framework:verify` on the same top and exited 0. Receipt: `implementation/check-verify-1795055995772-3222854.log`. The WebSocket test passed and the suite completed. The initial red is inconsistent across runs.
