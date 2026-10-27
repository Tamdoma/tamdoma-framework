# Review B: mockup-attribute-names

Phase: check.review, initial blind review. Date: 2026-10-26.
Base: `92702840eeb64e09b7a9e495794c41f131d338ed`.
Reviewed head: `21112294f424c73e0fd8c80ddf98d3635e0954ba`.
Verdict: **ready**. No Fixes, Nits or operator actions.

## Scope and behavior

Reviewed the brief, locked design, plan and implementation notes, report, all four changed files, the import consumer and publication flow. Both scanners consume the same exported patterns and video predicate. Whitespace prevents suffix matches, non-video data-src returns its original match, and video data-src remains a resource. Keeping srcset in its separate candidate-list pass avoids double rewriting. The extracted navigation logic preserves its prior decisions; missing/outside resolution and the CSS url pass are unchanged.

Opened `.claude/skills/design-create-mockup/kit/video-playback.md` and `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` through the repository reference index. Background video still uses its documented assets/videos data-src binding, and staging still collects referenced local assets. No documented behavior changed. No AREA.md or lesson removals occur in this diff. The design's url-in-data wording is clarified by the plan and brief's explicit unchanged-pass scope.

## Verification evidence

Existing evidence was read back using `akrogon log`; no test reruns were needed. The test file was committed before the recorded green runs, and no later test/helper/fixture edits, runner changes, filters or disabled planned tests appear in the reviewed diff.

- C1/C2/C5 and parity fail on the base: `check mockup-attribute-refs-base: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-data-attrs/mockup-attribute-names/implementation/check-mockup-attribute-refs-base-1793045551632-4015020.log`. The actual first missing path is missing/a.png, another false data-hook dependency, and the rewrite/staging failures also reproduce the stated defect.
- Deliberate src removal turns the video and retained-resource checks red: `check mockup-attribute-refs-break-src: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-data-attrs/mockup-attribute-names/implementation/check-mockup-attribute-refs-break-src-1793045564101-4023885.log`.
- All five criteria and scanner parity pass, 6 tests: `check mockup-attribute-refs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-data-attrs/mockup-attribute-names/implementation/check-mockup-attribute-refs-1793045793241-4127631.log`. These exercise the real functions, including present/missing video files, byte-preserving hook handling, navigation and UNRESOLVED.
- The planned owning suite passes, 14 tests, including import rewriting, dependency closure, staging and rendered selection: `check lens-connector-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-data-attrs/mockup-attribute-names/implementation/check-lens-connector-suite-1793045800954-4128154.log`.
- Required configured check, retained by implementation's `akrogon verify`: `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-data-attrs/mockup-attribute-names/implementation/check-cheap-1793045874878-4147950.log`. The report records the green verify receipt on the reviewed head. Read-back contains the actual cheap runner and completed typechecks/tests. No known-red disposition is needed.
- Review head, trailer listing and full diff: `check review-B-head: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-data-attrs/mockup-attribute-names/implementation/check-review-B-head-1793045921730-4192145.log`; `check review-B-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-data-attrs/mockup-attribute-names/implementation/check-review-B-diff-1793045927226-837.log`.
- Clean worktree, unchanged runner configuration and whitespace check: `check review-B-final-state: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-data-attrs/mockup-attribute-names/implementation/check-review-B-final-state-1793045984859-33426.log`.

The inspection command `review-B-contracts` exited 2 because guessed ancillary AREA/README paths do not exist. Those paths are not changed or advertised by this leaf. The actual publication contract was read successfully; this was an inspection-path error, not a failed configured check or product proof.

## Test-Change trailers

`92702840eeb64e09b7a9e495794c41f131d338ed..HEAD` contains one trailer, on `21112294f424c73e0fd8c80ddf98d3635e0954ba`:

> Test-Change: .claude/hooks/tests/media-intake-spine.test.ts comment only; the same-src-match claim went stale once data-src is video-scoped, no expectation changed

Accepted against design's changed-preconditions note and plan D6. The actual diff only updates that comment, leaving helpers and assertions intact. The other test file is newly added, so the changed-old-file trailer rule in `src/test-files.ts` does not require a trailer for it. No existing test expectation or fixture was changed or deleted.

The design records the prior disagreement over automated tests. This review adds no tests or runs and identifies no independent correctness defect from that disagreement. No proof-command correction was introduced.

## check.repair — 2026-10-26

Read both initial reviews at head `21112294f424c73e0fd8c80ddf98d3635e0954ba`. A's F1 is the only Fix; B had none. No operator actions or handoffs to A remain.

F1 repaired in commit `c4652300bf94ca7953f8a49594dc468e2a9b4744`. Only the localAssetRefs comment changes:

- Before: "Mirrors review-variants.mjs localFiles()".
- After: "Shares mockup-dependencies.ts's attribute rule".

The comment now names the rule imported and consumed immediately below it. Runtime behavior and tests are unchanged. As a documentation Fix, it needs no reproduction test or Test-Change trailer.

Before/after evidence, read back with `akrogon log`:

- `check repair-B-F1-before: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-data-attrs/mockup-attribute-names/implementation/check-repair-B-F1-before-1793046087641-107737.log` records the old comment and reviewed head. Its guessed workflow path for review-variants.mjs was wrong; that inspection error is not evidence about the actual script.
- `check repair-B-F1-after: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-data-attrs/mockup-attribute-names/implementation/check-repair-B-F1-after-1793046102887-121684.log` records the one-line diff, whitespace check, actual review-variants.mjs path and selectedArtifactDeps's readMockupDependencies call.

The scanner file changed, so both planned proofs were rerun after committing the repair and installing dependencies under the configured lock:

- `check mockup-attribute-refs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-data-attrs/mockup-attribute-names/implementation/check-mockup-attribute-refs-1793046110445-125102.log` — 6 pass, all five criteria plus parity.
- `check lens-connector-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-data-attrs/mockup-attribute-names/implementation/check-lens-connector-suite-1793046113706-125101.log` — 14 pass. Both proof logs were read back with `akrogon log`.

No reusable Nits remain.

`akrogon verify` completed on the repaired committed head: `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-data-attrs/mockup-attribute-names/implementation/check-cheap-1793046136018-132441.log`; `verify leaf c4652300bf94ca7953f8a49594dc468e2a9b4744: green`. The cheap log was read back with `akrogon log`. No merge_checks were run.

`check repair-B-final-state: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-data-attrs/mockup-attribute-names/implementation/check-repair-B-final-state-1793046148907-149526.log` confirms a clean worktree and that the complete repair diff is the single comment line. All Fixes are repaired; ready for merge.
