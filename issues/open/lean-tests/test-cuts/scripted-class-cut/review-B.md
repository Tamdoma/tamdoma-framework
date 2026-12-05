# Slot B review: scripted-class-cut

Date: 2026-12-04
Phase: check.review
Base: `a68771f027cb807fdd90e9891556d4f9f59483f2`
Reviewed head: `4726897681aa0f3478a50fa189bd500543b011eb`
Verdict: **fix**

Initial blind review. No peer review was read and no peer was contacted. Worktree is clean. No code, tests, plan or design were edited during this review.

## Fixes

### F1 — Correct the P1 ledger's claimed schema-guide catcher

Source: `implementation/report.md:37`, criterion 2's required model-choice record, says the technical SEO audit consumers parse the current guide tables at runtime and that the kept-set technical SEO spine covers them.

That claim contradicts the current inputs. The deleted `schema-guide-types.test.ts` read the current `libraries/schema-structured-data-guide.md`, parsed its subtype table and checked its contents. No surviving tracked TS/JS/MJS source outside issues and recordings names that guide, its subtype-table heading or MedicalSpa. The existing `.claude/hooks/tests/schema-spine.test.ts:11-20,76` replays committed producer outputs and reads recorded `schema-recommendations.md`. It does not read the current guide. The new technical SEO audit spine is chart work specified in `design.md:87,90,130`, not a current catcher delivered on this head. Its specified scope is crawl ingest, findings and remediation plans over recordings.

Consequence today: the required deletion ledger presents an absent automatic check as remaining protection for the live guide's subtype contents. The reviewer cannot accept criterion 2's account of what still catches the removed test's failure and what gap is accepted. This is a contradicted factual premise in the recorded choice, not a different preference about deleting the approved batch.

Evidence: `check review-b-ledger-sources: 0 implementation/check-review-b-ledger-sources-1796393219083-714272.log` (read back with `akrogon log`). The saved trace includes the empty code-reader results, current schema-spine inputs and the report/design lines.

Required correction: redo that part of the P1 ledger from current sources. State which current checks actually remain and explicitly record the loss of the live guide-content pin. Do not count a planned spine as current coverage. The approved deletion does not need to be reversed, and this record correction needs no new test or paid call. Under check.repair's recorded-model-choice exception, hand this correction to A.

## Verification and scope

- V1 — Criterion 1 passes. The diff deletes exactly the 35 approved files plus three exclusive context-acceptance fixtures. Only `package.json` and the non-test runner comment are modified. The stored predelete classifier table and classes both identify the base above, and all approved paths are in their approved classes. No other test is changed. All four unapproved class members remain untouched.
- V2 — Criterion 2 has all three nonblank ledgers. P2/P3 describe the loss of one-off drivers and direct branch coverage. P1 needs F1's factual correction.
- V3 — Criterion 3 passes. B independently reran the planned reference scope over all 38 deleted names. A's saved `bun run hooks:typecheck` run is green after the final comment edit. There are no later code/helper/fixture changes invalidating it.
- V4 — Criterion 4 passes. All 34 akrogon testFile-classified deletions have exactly one extracted trailer citing the dated split 3a class approval. The four P2 runners are outside that classification.

B's independent boundary/reference/trailer proof:
`check review-b-boundary: 0 implementation/check-review-b-boundary-1796393152455-708864.log`.
Read back with `akrogon log`. It reports approved membership and exact boundary PASS (35 approved, three fixtures), exact test-path trailers PASS (34), and no surviving references PASS (38).

A's proof logs read back with `akrogon log` using their absolute leaf paths:
- `check classify-predelete2: 0 implementation/check-classify-predelete2-1796392393632-621613.log` — CLASSIFY_OK, with preserved table/classes JSON checked against the approved design list.
- `check deletion-diff: 0 implementation/check-deletion-diff-1796392615135-639322.log` — the initial deletion boundary, followed by the reported comment repair. B checked the final committed boundary independently.
- `check grep-no-refs-2: 0 implementation/check-grep-no-refs-2-1796392721312-644273.log` — GREP_CLEAN.
- `check typecheck-postdelete: 0 implementation/check-typecheck-postdelete-1796392733304-646468.log` — `tsc --noEmit -p tsconfig.hooks.json`.
- `check classify-postdelete: 0 implementation/check-classify-postdelete-1796392753673-648579.log` — STILL-MEMBER: none.
- `check trailers-verify: 0 implementation/check-trailers-verify-1796392788917-653725.log` — MISSING: none. B independently extracted and checked the real trailer block.
- `check cheap: 0 implementation/check-cheap-1796392830420-654080.log` — saved leaf verify check. The completed `issues/verify-runs.jsonl` receipt `779edbc4-12a5-4242-ac7e-8db3268339fa` identifies this exact reviewed SHA/base, setup 0 and `bun run framework:verify:cheap` exit 0. No planned check was skipped or filtered beyond the explicitly approved deletions and residue script removal.

The original reference run's one comment hit was repaired before the green proof. No unrelated red, known-red cover, paid/live operation, abandoned capture or operator action applies. Full merge checks were not run during review.

The fixture audit corrections in plan.md preserve real dynamic readers: render coverage enumerates its fixture directories, and context-acceptance-consumer copies the three scratch skill folders by composed path. The three removed fixture names have no surviving reader in the scoped reference check.

Opened `docs/reference-index.md`, `.claude/guides/testing.md` and `.claude/workflow/AREA.md` for the testing/command surface. No documented product behavior changed. No AREA.md is changed or deleted. No lesson line is removed in this diff. No permanent tests or proof commands were added or changed. No Nits or Operator actions.

## Test-Change trailers in origin/main..HEAD

Target for this review is the recorded base above. Each following line was extracted with Git's trailer parser and judged against design.md's explicit class approval. Fixture citations additionally name the deleted sole reader. All are valid sources for these authorized deletions.

```text
Test-Change: .claude/hooks/tests/architecture-url-depth.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P1); deletion of an approved class member
Test-Change: .claude/hooks/tests/blueprint-team-record.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P1); deletion of an approved class member
Test-Change: .claude/hooks/tests/heading-only-instructions.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P1); deletion of an approved class member
Test-Change: .claude/hooks/tests/page-plan-flag-docs.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P1); deletion of an approved class member
Test-Change: .claude/hooks/tests/photo-intake-resolve.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P1); deletion of an approved class member
Test-Change: .claude/hooks/tests/spec-root-exit-probe.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P1); deletion of an approved class member
Test-Change: .claude/hooks/tests/variant-handoff-examples.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P1); deletion of an approved class member
Test-Change: .claude/hooks/tests/verify-fail-blocks.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P1); deletion of an approved class member
Test-Change: .claude/skills/design-bootstrap-image-slots/test/scaffold.test.js operator approval 2026-12-04, lean-tests split 3a class package (P1); deletion of an approved class member
Test-Change: .claude/skills/design-create-mockup/test/motion-reference.test.mjs operator approval 2026-12-04, lean-tests split 3a class package (P1); deletion of an approved class member
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/teardown-timeout.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P1); deletion of an approved class member
Test-Change: .claude/skills/dev-render-satellite/test/photo-gate-doc.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P1); deletion of an approved class member
Test-Change: .claude/skills/test-audit-technical-seo/test/schema-guide-types.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P1); deletion of an approved class member
Test-Change: .claude/skills/write-satellite-content/test/dilutor-page-groups-docs.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P1); deletion of an approved class member
Test-Change: .claude/skills/write-satellite-content/test/reader-focused-copy.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P1); deletion of an approved class member
Test-Change: .claude/skills/write-satellite-content/test/topic-fact-docs.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P1); deletion of an approved class member
Test-Change: .claude/workflow/scripts/residue-close-docs.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P1); deletion of an approved class member
Test-Change: .claude/skills/_shared/libraries/image-slot-coverage/scripts/collect-all.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P3); deletion of an approved class member
Test-Change: .claude/skills/_shared/libraries/motion-vocabulary/scripts/collect-all.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P3); deletion of an approved class member
Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/collect-all.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P3); deletion of an approved class member
Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/halt-log.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P3); deletion of an approved class member
Test-Change: .claude/skills/_shared/libraries/repo-paths/scripts/collect-all.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P3); deletion of an approved class member
Test-Change: .claude/skills/_shared/libraries/sanctions-register/scripts/collect-all.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P3); deletion of an approved class member
Test-Change: .claude/skills/_shared/libraries/schema-plan/schema-plan.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P3); deletion of an approved class member
Test-Change: .claude/skills/_shared/scripts/check-site-design-content.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P3); deletion of an approved class member
Test-Change: .claude/skills/_shared/scripts/pool-smell.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P3); deletion of an approved class member
Test-Change: .claude/workflow/scripts/check-context-acceptance.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P3); deletion of an approved class member
Test-Change: .claude/workflow/scripts/context-acceptance-font.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P3); deletion of an approved class member
Test-Change: .claude/workflow/scripts/missing-blepsis-replay.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P3); deletion of an approved class member
Test-Change: .claude/workflow/scripts/oversize-probe-handoff.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P3); deletion of an approved class member
Test-Change: .claude/workflow/scripts/test/lib-homepage-lookalike.test.ts operator approval 2026-12-04, lean-tests split 3a class package (P3); deletion of an approved class member
Test-Change: .claude/hooks/tests/fixtures/context-acceptance/combined-child.jsonl fixture read only by deleted .claude/workflow/scripts/check-context-acceptance.test.ts; operator approval 2026-12-04, lean-tests split 3a class package
Test-Change: .claude/hooks/tests/fixtures/context-acceptance/new-site-complete.md fixture read only by deleted .claude/workflow/scripts/check-context-acceptance.test.ts; operator approval 2026-12-04, lean-tests split 3a class package
Test-Change: .claude/hooks/tests/fixtures/context-acceptance/new-site-in-progress.md fixture read only by deleted .claude/workflow/scripts/check-context-acceptance.test.ts; operator approval 2026-12-04, lean-tests split 3a class package
```

## check.repair — 2026-12-04

Read both initial reviews for head `4726897681aa0f3478a50fa189bd500543b011eb`. A's verdict is ready with no Fixes. B's F1 is the only blocking finding. HEAD is unchanged and the worktree is clean.

No Fix is repairable by B in this pass. Plan D10 explicitly makes the criterion-2 ledger a recorded model choice, so check-issue's recorded-model-choice exception assigns its correction to A. No code, tests, report, plan or design were edited by B, and no commits were made. There are no operator actions or missing proof machinery. F1 asks for an accurate coverage record, not delivery of the future technical SEO spine.

A's additional `grep-corrected` evidence was read with `akrogon log`: `check grep-corrected: 0 implementation/check-grep-corrected-1796393246866-715224.log`. Its broader needles cover the same deleted set and extension/exclusion scope. The hits identify original leaf citations or surviving product modules sharing a stem, rather than references to the deleted test files. This adds no blocking repair item. The earlier criterion-1, criterion-3 and criterion-4 evidence remains applicable to the unchanged head.

### Handed to A

- F1 — Redo the P1 schema-guide coverage judgment in `implementation/report.md` using the current source evidence already cited above. Name the actual remaining checks and the accepted loss of the current guide-content pin. Exception: recorded model choice. No new test, product change or paid call is required.

No verification suite was rerun: the head and proof inputs are unchanged, and the next move is `check.fix`, which requires no new leaf receipt. No new Nits were raised. Requested destination: `check.fix` for A's record correction.

## check.review re-check after check.fix — 2026-12-04

Verdict: **ready**. F1 is resolved. No open Fixes, Nits or Operator actions.

Prior reviewed base and handed-off base: `a68771f027cb807fdd90e9891556d4f9f59483f2`.
Prior reviewed head and handed-off/reviewed head: `4726897681aa0f3478a50fa189bd500543b011eb`.

Reviewed only A's repair: the P1 ledger correction and the appended check.fix record in `implementation/report.md`. The repaired judgment now states that no mechanical catcher remains for the current schema-guide subtype table, distinguishes recorded producer outputs from the current guide, identifies the technical SEO spine as future chart work, and records the lost pin as an accepted gap under the existing class approval. This addresses F1's named harm and agrees with the current source evidence already kept in `check-review-b-ledger-sources-1796393219083-714272.log`. Criterion 2 now passes. No reproduction test is required for this model-choice correction.

A reports a clean refresh with no branch changes. B independently computed `git range-diff a68771f027..4726897681 a68771f027..HEAD`: the sole commit is unchanged. The repair diff from the prior reviewed head is empty, the head remains identical, and the worktree is clean. Evidence, read back with `akrogon log`: `check review-b-recheck: 0 implementation/check-review-b-recheck-1796393585557-740641.log`.

Criteria 1, 3 and 4 retain the initial review's passing evidence. No test, helper, fixture, runner configuration, lockfile, product/model input or proof command changed during check.fix. The existing completed leaf verify receipt `779edbc4-12a5-4242-ac7e-8db3268339fa` still names this exact head, with setup 0 and cheap 0. No rerun or paid/live operation is needed for an artifact-only correction. No new Test-Change trailers exist, so the initial 34-trailer list and source judgments remain current.

No documented product behavior changed. No AREA.md or lesson line changed. No new defect was introduced by the repair. No reusable Nit is held. Requested destination: merge.
