# Slot B review

Date: 2026-11-13. Phase: check.review. Verdict: **fix**.

Base: `b0af6392815c5a48566cdb238d8aacf0ceddc851`.
Reviewed head: `549e6bec401967c4dd9610f8faad22dbd38f694c`.
Worktree was clean before and after review. No code was changed or committed. Initial review was independent of slot A.

## Fixes

### F1 — External rows lose a slash form when the twin is a static route

Locations: `.claude/skills/dev-build-redirects/scripts/emit-map.ts:31` and `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts:106`.

Source and trace: the supported supplied-URL-list workflow accepts `https://example.com/about/`. An operator-authored mapping decision classifies that inventoried URL as `external` to `https://other.example/about`, while the rebuilt site has `src/pages/about.astro` and `dist/about.html`. The real inventory → propose → review/freeze → emit → verify CLIs accept that decision. This is the external disposition at the same slash-twin/static-route intersection explicitly covered by the binding form rules, not an invalid-schema input or a direct call bypassing the authoring boundary.

Observed consequence: emission writes only `/about/ https://other.example/about 301`. Its attribution is `{"/about/": ["/about/"]}`. Verification returns `PASS` with no errors. The new static-route twin filter runs for external rows in both independent copies, so the external row silently loses the `/about` rule. Under the required both-form emission, verification would instead refuse the `/about` rule for shadowing a built page, exposing the conflicting mapping for correction.

Contract: brief What explicitly says “an `external` row always writes its forms”; design Binding decisions says “an `external` row keeps every form”. Plan D2's separate twin filter and the implementation narrow this exception without a binding decision authorizing that change. The documented external exception in `phases/emit-map.md` is therefore also unreliable for this reachable input. Criterion 4's current external case has no matching static route and cannot catch this defect.

Repair: retain both forms for external rows in emit and verify's independent expected-form rule. Keep the existing built-page shadowing refusal. Add the external-row/static-route intersection to the behavior reproduction, rather than weakening the shadowing check or changing the frozen requirement.

Evidence: `check review-b-external-forms: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/deployed-redirects/exact-final-urls/implementation/check-review-b-external-forms-1794524899043-3211212.log` (read back with `akrogon log`). The command ran the configured frozen install under the install lock, then a Bun driver invoking all five real CLIs on the URL list, YAML decision, pages and dist described above. Every CLI exited 0, verification printed `PASS`, and the final both-form assertion failed. The driver removed its scratch directory in `finally` and reported `scratch_removed true`. This red is caused by the reviewed diff and is not a known-red candidate.

## Verification and scope

- Read the brief, design, plan, implementation report, reference index, affected skill/phase docs, extension wiring, callers, schemas and test path rule. All five planned criteria have meaningful boundary assertions. Emit and verifier remain independent. Existing chain/loop handling remains in place.
- Read back `check plan-red: 1 implementation/check-plan-red-1794524384289-2834858.log`: compilation passed, 47 existing cases passed, and the five new criterion cases failed on the pre-product head.
- Read back `check criteria-final: 0 implementation/check-criteria-final-1794524718822-3069086.log`: the planned `bun run test:redirect-continuity` command compiled and passed 52/52 on the final head. The test file and its exercised product code had no later changes. No proof-command correction, test filtering, skipped planned test or runner modification was found.
- Read back `check u4-hook-tests3: 0 implementation/check-u4-hook-tests3-1794524705802-3060378.log`: 341 hook tests passed, including the final pages_root input changes. The final criterion run followed both hook-file changes as the plan requires.
- Checked verify receipt `/home/ivan/.akrogon/verify-passes/6b813997-02ba-46d0-a283-11059a83d276`: scope leaf, exact reviewed SHA/tree, configured cheap command, status 0. Read back the kept cheap log. No full-check rerun was needed because its evidence exists on this head. The additional targeted proof above addresses F1 only.
- Changed docs were checked against the live scripts and extension inputs. F1 is the behavior/documentation discrepancy. No `AREA.md` changed, no lesson removal occurred, and there is no changed area-file path listing to audit.
- No paid/live operation was launched. The leaf declares no grants or required environment names. Count lines are not applicable. Review used local scratch artifacts only, with cleanup confirmed. No operator actions or Nits are open.

## Test-Change trailer audit

`git log b0af6392815c5a48566cdb238d8aacf0ceddc851..HEAD` contains these trailers:

1. `a89d2783fe`: `Test-Change: adds five criterion cases to verify-redirect-continuity-fixtures.ts (exact live-route URLs, exact or terminal redirect and merged targets, page shadowing and twin-form skips, emit-verify line agreement, propose slash_twins); createFixture dist becomes file-built (new.html) and chain-test targets gain the directory-build trailing slash; no existing expectation weakened`.
2. `549e6bec40`: `Test-Change: .claude/hooks/tests/pretool-skill.test.ts emitHandoff supplies pages_root required by phases/emit-map`.
3. `549e6bec40`: `Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts emit step supplies pages_root and whitelists subroutine-required pages_root like propose-map`.

Judgment: the existing fixture's file-build change aligns its `/new` target with brief criteria 1–2. The chain fixture's `/new/` and `/new2/` targets align with its actual directory build and criterion 2 while retaining the prior-rule and exclusion assertions. The emit CLI argument update follows D5. Both hook-file updates follow the new required pages_root input in D6 and retain their prior behavioral assertions. The whitelist addition follows the existing propose-map required/optional conflict mechanism, not a disabled test. The two hook files match `src/test-files.ts` and each has its exact-path trailer. The skill fixture filename does not match that mechanical path rule, but its additional trailer and brief citations still account for the existing-fixture changes. No unsupported existing-expectation change was found.


## 2026-11-13 — check.repair

F1 repaired. Slot A's initial review had no Fixes; F1 was the only repair item. The brief/design external-row requirement is unchanged. A dated implementation note was appended to plan.md before editing, recording the external exception omitted from D2's twin-filter wording.

- Reproduction commit: `2ba4cbe08` (`test(redirects): reproduce external static-route twin omission`). Adds one behavior test using the existing CLI emission and independent verifier fixture helpers. Its `Test-Change` trailer cites F1's supplied-list/authored external-mapping source. No existing test expectation was changed.
- Fix commit/head: `5fb43ccae6d260f7ca7a8e53775b1358f0a8b813` (`fix(redirects): retain external forms at static-route twins`). Each independent form filter now applies the external exception to the entire filter. The emitter and verifier still share no generation helper. The existing shadowing refusal remains unchanged. The skill invariant and emission-phase text now state the external exception explicitly.
- Search: `sourceVariants` has one caller in renderRedirects; `expectedForms` supplies both approved-source construction and per-entry missing-rule checks. These are the only two form-filter implementations on the owned surfaces. Both were repaired, including both verifier consumers through their existing helper.
- Before: `check repair-b-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/deployed-redirects/exact-final-urls/implementation/check-repair-b-f1-red-1794525062619-3407425.log`. Reviewed product head plus the new reproduction test, before the fix. The unchanged planned runner `bun run test:redirect-continuity` compiled, passed the prior 52 cases and failed only the reproduction: external emission omitted `/about`. The reproduction test was then committed separately before product edits.
- After: `check repair-b-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/deployed-redirects/exact-final-urls/implementation/check-repair-b-f1-green-1794525090839-3442160.log`. Same command on the tree committed as the repaired head, compilation green and 53/53 cases passing. Both runs performed the configured frozen install under the install lock and their logs were read back with akrogon log. The existing A-authored criterion cases C1–C5 also pass, satisfying the independent planned-proof requirement. No helper, fixture or product input changed after that green run.

The reproduction checks both emitted lines, requires verify to reject omission of the external twin, and confirms complete external forms fail solely for built-page shadowing. Its scratch fixture is removed in finally on success or failure. No paid/live activity, environment access, new dependency, skipped test, proof-command correction, outstanding Nit or operator action. The prior hook-test evidence is retained because hook inputs and schemas did not change. No Handed to A items remain. Configured-check verification on the committed head is recorded below before the phase move.

Configured checks: `akrogon verify` returned `verify leaf 5fb43ccae6d260f7ca7a8e53775b1358f0a8b813: green`. Receipt `/home/ivan/.akrogon/verify-passes/4206e731-77fd-4ca4-aed0-cf482ab329ba` records that exact SHA/tree, leaf scope and status 0. `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/deployed-redirects/exact-final-urls/implementation/check-cheap-1794525167113-3470001.log` was read back with akrogon log. No merge_checks were run. Final worktree is clean, diff whitespace check passes, and all repair work is committed. F1 is closed; ready for merge.


## 2026-11-13 — solo merge attempt ea216d61-5f71-4270-95af-6ec20ac143e4

Fetched origin and rebased onto `d610227a895d9900062924e6b5207483e187cf5f` (`origin/main`, merged reasoned-map). Prior reviewed/repaired head: `5fb43ccae6d260f7ca7a8e53775b1358f0a8b813`; prior base: `b0af6392815c5a48566cdb238d8aacf0ceddc851`; resolved rebase head: `431d07962214a2bc8f17cbaa2237409e6ed17cc1`; final integrated head before checks: `9426008428c06a0a1f0d160957d654ebb7a2d141`.

Conflicts resolved preserving both behaviors: chain-fixture YAML keeps reasoned-map reasons and exact-final-urls directory-target slashes; propose/review result lines keep fan-in output and slash_twins while writing schema-pure maps; extension/proposal docs keep agent-drafted reasoned decisions and their approval guidance alongside exact matching and slash-twin instructions. No assertion or expected output was corrected at merge. A scoped follow-up fixture-input commit `9426008428` supplies the newly required reason field to this leaf's 15 rule-emitting fixture rows, citing merged reasoned-map brief What and criterion 1 in its Test-Change trailer. Existing assertions and intentionally reasonless negative fixtures remain unchanged.

Recorded before verification: `check merge-range-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/deployed-redirects/exact-final-urls/implementation/check-merge-range-diff-1794526494969-112342.log`, command `git range-diff b0af6392815c5a48566cdb238d8aacf0ceddc851..5fb43ccae6d260f7ca7a8e53775b1358f0a8b813 d610227a895d9900062924e6b5207483e187cf5f..9426008428c06a0a1f0d160957d654ebb7a2d141`. Read back with akrogon log. Changed commits correspond to the conflict resolutions above plus the fixture-input adaptation. No unrelated code change.

Retired-lesson helper: `check merge-retired-lessons: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/deployed-redirects/exact-final-urls/implementation/check-merge-retired-lessons-1794526481427-109115.log`, read back: `none`. No removal commit needed. Worktree is clean and diff whitespace check passes. No paid/live launches or grant counts apply.


First merge verification: `akrogon verify --attempt ea216d61-5f71-4270-95af-6ec20ac143e4`, receipt `6df361a5-54e6-479e-bbc8-8eb27e2da1da`, rebase target `d610227a895d9900062924e6b5207483e187cf5f`, tested head `9426008428c06a0a1f0d160957d654ebb7a2d141`, red. Exact failing configured command: `bun run framework:verify`, which invoked `bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun .claude/hooks/scripts/run-verify-stages.ts -- bun run framework:verify:cheap -- bun run framework:verify:core`. `check-verify-1794526538500-119208.log` was read with akrogon log. Cheap failed because `biome lint .claude integrations shared` found one error; core was not run and is not claimed passing.

Narrow diagnosis: `check merge-lint-diagnosis: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/deployed-redirects/exact-final-urls/implementation/check-merge-lint-diagnosis-1794526564792-136239.log`, command after locked setup `bun run lint --diagnostic-level=error`. Read-back identified `lint/suspicious/noRedeclare`: PROPOSE_SCRIPT at fixture line 1351 duplicated the declaration at line 25. Both leaves added the same constant at different locations, an integration defect in the reviewed diff, so no unrelated-red retry/known-red judgment applies.

Mechanical repair `21c0a3a14`: remove only the duplicate declaration, retaining the earlier definition used by both suites. Test-Change trailer cites the concrete merge lint error and confirms no expectation changes. No assertion, schema, proof command or binding decision changed. Current planned criterion proof: `check merge-redirect-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/deployed-redirects/exact-final-urls/implementation/check-merge-redirect-proof-1794526584107-141237.log`, same planned `bun run test:redirect-continuity` after locked setup, compilation green and 57/57 cases green (this leaf's 53 plus reasoned-map's four). Read back with akrogon log. Proceeding to the required merge verification on the committed repaired head.


Repaired merge head: `21c0a3a14f8b8c806be0f1dd6db1a08b66ab18fe`. Required rerun `akrogon verify --attempt ea216d61-5f71-4270-95af-6ec20ac143e4` returned `verify merge 21c0a3a14f8b8c806be0f1dd6db1a08b66ab18fe: green`. Receipt `/home/ivan/.akrogon/verify-passes/1a89947f-4fa6-4869-b21e-c4954835f2f0`, status 0, covers the committed head. `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/deployed-redirects/exact-final-urls/implementation/check-verify-1794527183648-142463.log`, read back with akrogon log. Both cheap and core stages ran; the full run includes 57/57 redirect-continuity fixtures. No advisory failures, known-red cover, killed run or outstanding Fix. Worktree remains clean.


Final gate: `akrogon phase exact-final-urls merged --slot B --check --attempt ea216d61-5f71-4270-95af-6ec20ac143e4` returned `ok`, recording the tested top. Gathered completion-owner context from deployed-redirects/ISSUE.md and both child briefs (exact-final-urls and deployed-redirect-check). The latter remains a separate leaf; this merge completes the exact-final-urls dependency only. Invoking the command-owned push with the same attempt.
