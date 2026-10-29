# Review B: anchor-visible-target

Date: 2026-10-28. Phase: check.review. Verdict: **fix**.

Base: `7ed70ac92334aa2478378b756869d587391290cf`.
Reviewed head: `b66aaf43f7b97129b79296833c68c5f823bcfad9`.

## F1 — Criterion 4's first-source fallback has no effective proof

Location: `.claude/skills/_shared/libraries/page-measure.test.ts:413-438`, and plan C4a's claim that the selected hidden target cannot be observed.

Criterion 4 explicitly requires an all-hidden page to measure the first source h2 id. The test asserts only `target_visible === false`. It passes equally when captureAnchor navigates to an empty fragment and measures no target at all. This is a missing proof of a named done outcome, not a claim that the current product implementation omits the fallback.

Evidence: temporarily replaced `(visibleId ?? anchorId)` with `(visibleId ?? '')` at `page-measure.mjs:1378` and ran the exact planned C4a test command. It still passed, 1 test / 1 assertion. The original bytes were restored in `finally`; subsequent `git diff --exit-code` and `git status --short` were clean.

`check b-c4-fallback-sensitivity-current: 0 implementation/check-b-c4-fallback-sensitivity-current-1793226049437-289246.log`

Consequence today: the report marks C4 fully verified although its proof accepts omission of the required first-source navigation. Other cases do not exercise this null-selection branch. Criterion 4 is the blocking basis, under the review rule for a named done outcome without a test that catches its failure.

Required repair: add a browser case that observes the selected fragment for the all-hidden page while keeping the measured output's existing fields. Show the case rejects missing and wrong hidden targets, then passes on the correct implementation. Existing `launchIsolatedBrowser`, fixture HTML and `serveStatic` request recording provide the machinery, so this needs a case/capture rather than a new runner. Update the C4a proof explanation and report with a current run. The repair seat should hand this missing proof case to A under check.repair's existing-runner/missing-case rule.

## Scope and contract review

The entire three-file diff was reviewed against the brief, binding design, plan and report. The product change follows D1/D2: final viewport, base navigation, first browser-visible h2, planned-id fallback, fragment navigation, existing measurement. The fallback itself is correct by inspection. No additional product defect was established.

Read the reference index, skills area and `rendered-satellite-review.md`. Its anchor failure rule remains accurate: `target_visible` false or `covered_by_pinned` true. No documented consumer contract changed. No AREA.md changed, so no changed-area path listing was required. The gate, capture consumer, measured type and source-hash invalidation remain unchanged. Accepted plan limitations L1/L2 were not reopened.

Browser navigation was checked against the installed blepsis source: same-document navigation cancels the load-event wait when Page.navigate returns no loaderId, then checks document readiness.

## Verification evidence

Read back the following kept logs with `akrogon log`. All paths below are relative to this leaf.

| Outcome | Evidence |
| --- | --- |
| C1 red before product change | `check c1-anchor-visible-pick: 1 implementation/check-c1-anchor-visible-pick-1793225492991-4045752.log` reports `{target_visible:false, covered_by_pinned:true}` |
| C1/C5 current-head green | `check c1-anchor-visible-pick: 0 implementation/check-c1-anchor-visible-pick-1793225729549-5817.log` |
| C2 current-head green | `check c2-first-covered: 0 implementation/check-c2-first-covered-1793225746754-23572.log` |
| C3 current-head green | `check c3-covered-pinned: 0 implementation/check-c3-covered-pinned-1793225747193-23574.log` |
| C4a visibility-only green, insufficient for first-source selection | `check c4a-all-hidden: 0 implementation/check-c4a-all-hidden-1793225752043-31593.log` |
| C4b no-anchor-job green | `check c4b-no-h2-gate: 0 implementation/check-c4b-no-h2-gate-1793225732281-11346.log` |
| Browser regression suite | `check page-measure-suite: 0 implementation/check-page-measure-suite-1793225874080-54715.log`, 33 pass |
| Capture regression suite | `check site-capture-suite: 0 implementation/check-site-capture-suite-1793225891062-144197.log`, 8 pass |
| Configured verification | `check cheap: 0 implementation/check-cheap-1793225912247-152975.log`, from implementation's `akrogon verify` on reviewed head |

The report uses the planned commands. Tests were committed in `d7b4546ba`, before the product commit and all cited implementation green runs; no test/helper/fixture changed afterward. No planned runner, test or configuration was skipped or disabled in this diff. No proof-command replacement was recorded. Existing green runs were reused because the reviewed tree is unchanged. The temporary C4 violation is separate sensitivity evidence, not evidence of a product failure or a replacement for configured checks.

Before the additional browser proof, setup ran under the configured install lock: `check b-proof-setup: 0 implementation/check-b-proof-setup-1793226031276-257695.log`. No credentials, paid actions or remote fixtures were needed. The browser runtime was removed by the test's cleanup. No operator action is open.

## Test-Change trailers

`src/test-files.ts` identifies both changed existing `.test.ts` files as test files. Commit `d7b4546baf958ea68eb9a976b88fc66de4f4bc3a` carries:

```text
Test-Change: .claude/skills/_shared/libraries/page-measure.test.ts brief criteria 1-4: adds hidden-first-visible, covered-first and all-hidden anchor cases around captureAnchor's new visibility pick; no existing expectation changed
Test-Change: .claude/skills/_shared/libraries/satellite-site-capture.test.ts brief criterion 4: adds the no-h2-id gate case asserting the longest page emits no anchor capture; no existing expectation changed
```

Both sources match the brief. The diff adds cases and changes no pre-existing assertion or fixture. There are no other Test-Change trailers in base..HEAD. F1 concerns completeness of the new C4a proof, not the validity of those cited sources.

No Nits or operator actions. No code changes or commits were retained during review.

## check.repair — 2026-10-28

Read both initial reviews for head `b66aaf43f7b97129b79296833c68c5f823bcfad9`. A records no Fixes; B's F1 is the only Fix. The head and worktree are unchanged. Confirmed that the all-hidden test still asserts only `target_visible === false`, while the product correctly retains `visibleId ?? anchorId`.

Evidence: `check b-repair-context: 0 implementation/check-b-repair-context-1793226138539-375000.log`, read back with `akrogon log`.

No B-owned repair, product change or commit is required. Existing green proof remains applicable to the unchanged files, subject to F1's recorded limitation. No tests were rerun because this pass changes only the handoff artifact. There are no operator actions. A's N1/N2 remain deferred and are not repair work.

### Handed to A

- F1 / criterion 4: add the missing browser proof of the all-hidden page's first-source fragment target using existing `launchIsolatedBrowser`, fixture HTML and `serveStatic` request recording; reject missing/wrong targets, pass on the correct implementation, and update the C4a proof explanation and current-run evidence. Exception: check.repair assigns a criterion missing only a case/capture/recording that existing tools can run to A. No new proof machinery or live authorization is needed.

## check.review re-check — 2026-10-28

Verdict: **ready**. F1 is resolved. No new Fixes, Nits or operator actions.

Prior reviewed base/head: `7ed70ac92334aa2478378b756869d587391290cf` / `b66aaf43f7b97129b79296833c68c5f823bcfad9`.
Handed-off base/reviewed head: `40c05265913148e5ca1def5cd860993eb31f0d47` / `6625c1765378fe76a85fbce94a91048c32878cde`.

Computed `git range-diff 7ed70ac92334aa2478378b756869d587391290cf..b66aaf43f7b97129b79296833c68c5f823bcfad9 40c05265913148e5ca1def5cd860993eb31f0d47..6625c1765378fe76a85fbce94a91048c32878cde`. Both original commits compare equal after rebase (`d7b4546ba` → `72fd0977b`, `b66aaf43f` → `a260be1de`). Only added commit `6625c1765` is repair work, touching only `page-measure.test.ts`; no conflict resolution or product change was introduced. Reviewed that repair only. Evidence, read back with `akrogon log`: `check b-recheck-diff: 0 implementation/check-b-recheck-diff-1793226334922-553342.log`.

### F1 resolution

The all-hidden fixture now uses `visibility:hidden`, retaining browser layout while still failing the same visibility predicate. Per-id `:target::after` image requests make fragment selection observable through the existing static server's request log. Assertions require the source-first beacon and reject the second heading's beacon, alongside the existing false-visibility assertion. This exercises the real capture operation and browser fragment behavior without adding a measured field or mocking the unit under test. The fixture change is justified by criterion 4's all-hidden outcome and F1's missing fragment observation. No old assertion was weakened or removed.

Read back the deliberate-break and green logs:

- `check cf1-break-empty: 1 implementation/check-cf1-break-empty-1793226237920-412780.log`: no fragment produces only `/all-hidden.html`, failing the required first-source beacon assertion.
- `check cf1-break-wrong: 1 implementation/check-cf1-break-wrong-1793226243789-413701.log`: wrong hidden target produces `/hit-sec-2.png`, failing that assertion.
- `check cf1-all-hidden-current: 0 implementation/check-cf1-all-hidden-current-1793226247708-419195.log`: correct fallback passes all three assertions.
- `check c4a-all-hidden: 0 implementation/check-c4a-all-hidden-1793226261866-433204.log`: the exact planned command passes on committed head `6625c1765`, after the final test change.

The plan's C4a explanation and implementation report now describe the observable proof accurately. The proof command was retained, so no command-equivalence correction is needed. This was a proof repair, not a product failure or rejected merge.

### Current verification and trailers

Read back the current-head proof logs. C1/C5, C2, C3 and C4b remain green using their planned commands:

| Proof | Kept result |
| --- | --- |
| C1/C5 | `check c1-anchor-visible-pick: 0 implementation/check-c1-anchor-visible-pick-1793226261834-433199.log` |
| C2 | `check c2-first-covered: 0 implementation/check-c2-first-covered-1793226266630-443373.log` |
| C3 | `check c3-covered-pinned: 0 implementation/check-c3-covered-pinned-1793226267457-443376.log` |
| C4b | `check c4b-no-h2-gate: 0 implementation/check-c4b-no-h2-gate-1793226265105-443393.log` |
| Configured verification | `check cheap: 0 implementation/check-cheap-1793226294508-452125.log`, implementation's `akrogon verify`; logged base/head match the handed-off base and reviewed head |

No planned test or runner setting was skipped, disabled or removed. No subsequent test/helper/fixture change invalidates these runs. Reused current evidence rather than rerunning green checks without a new concern. Browser proof logs show runtime cleanup. The worktree is clean.

The two original Test-Change trailers listed above remain unchanged on rebased test commit `72fd0977b`. The only additional trailer in the current base..HEAD range is:

```text
Test-Change: .claude/skills/_shared/libraries/page-measure.test.ts brief criterion 4 and check.review F1: the all-hidden case now proves the browser navigated to the passed source-first id via per-id :target beacon fetches in the server request log; display:none becomes visibility:hidden so :target::after fires; no existing expectation changed
```

The path matches `src/test-files.ts`, and the cited criterion and F1 justify the changed fixture and added assertions. Reopened the rendered-review anchor rule; no documented behavior changed and no AREA.md changed. Evidence: `check b-recheck-contract: 0 implementation/check-b-recheck-contract-1793226363967-586856.log`, read back with `akrogon log`.

B holds no reusable Nit requiring a lesson entry. No code changes or commits were made during this re-check.
