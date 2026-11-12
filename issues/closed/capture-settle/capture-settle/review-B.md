# Review B: capture-settle

Date: 2026-11-12. Phase: initial check.review. Verdict: **fix**.

Base: `ee56902b25443fecdbceacfdf2300057f65a4b4e`.
Reviewed head: `8c668c4f24fe89e1bdd03da2b09498f960527b13`.
Worktree was clean and remained on that head. No code edits or commits. Peer review was not read.

## Fixes

### F1: Record the required deliberate-break proof for criterion 2

Source: the locked design's Standing design paragraph explicitly requires dropping the `playState`, timeline and rate conditions and observing the paused/scroll-driven/zero-rate proof turn red. Plan condition C2 repeats this requirement. `implementation/report.md:31` instead calls it "covered by construction."

Consequence today: the accepted proof does not demonstrate that the exclusion cases detect the violation they guard. The recorded criterion-2 base red stops at the first, delayed-transition assertion (`check-c2-red-1794508225288-2248881.log`: one assertion, `error: delayed transition`). It never reaches the excluded-animation assertions. The earlier implementation red stops at `::before animation`. Neither run exercises the required faulty filter. The complete artifact/timing inventory contains no deliberate filter-break run. Green results alone do not supply the missing negative proof.

This blocks criterion 2's locked verification requirement and the plan.synthesis condition-check rule. It is a verification defect, not a claim that the current product filter is wrong.

Required repair: with the existing criterion-2 fixture and runner, temporarily apply the design's filter break, record a failing `bun test --isolate --timeout=240000 ./.claude/skills/_shared/libraries/page-measure.test.ts -t 'criterion 2'` through `akrogon run-check`, restore the implementation, and record the current green result. Record the actual failure and remove the unsupported construction claim. Preserve expectations unless a real source supports changing them. No new proof machinery or product feature is needed. The missing deliberate-break recording uses the existing test, so check.repair's missing-case/capture/recording exception hands this item to A.

Evidence, read back with `akrogon log`:

- `check review-B-proof-inventory: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/capture-settle/capture-settle/implementation/check-review-B-proof-inventory-1794509240158-2767628.log` lists the leaf artifacts and matching timing rows.
- `check review-B-proof-condition-lines: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/capture-settle/capture-settle/implementation/check-review-B-proof-condition-lines-1794509246336-2769836.log` records the assertion order and report claim.
- The first audit invocation supplied Python on stdin, which run-check did not forward. Its empty `check-review-B-proof-audit-1794509226652-2762056.log` is not evidence. The argv-based inventory above supersedes it.

## Verification and contract review

The implementation matches the planned filter, shared settle body and call placements. Natural motion is read before the first settle. Reduced-motion and media-reset reads settle in the planned order. Interactive menu proofs retain their original timing, and both instant-scroll overrides remain. Nav groups settle between opening and measuring each panel. No exported return shape changes.

Read the brief, design, complete plan, implementation report, readiness record, reference index, skills area, rendered-satellite-review procedure, affected capture code and evidence-hook consumers. The documented review behavior is unchanged. No AREA.md or lesson file changed. No baseline or runner configuration changed, and no existing tests were deleted or disabled.

Read the retained green logs rather than repeating passing runs:

- `check-full-green-1794509074030-2543198.log`: planned two-file command, 50 pass, 0 fail, including all five criterion tests and the existing measurement-hash test. This run began after the final fixture edit/commit and proves the current tests.
- `check-c2-green-1794508897548-2539224.log`: criterion 2 passes, six assertions.
- `check-c345-green-1794508908535-2539806.log`: criteria 3–5 pass.
- `check-cheap-1794509108381-2645320.log`: configured cheap check completed with exit 0, recorded by `akrogon verify` on the reviewed head. No known-red disposition is needed.
- Criterion-1 base red shows the fading-menu pixel failure. Criterion-4 base red shows missing `div#rm` in newly_hidden. Criterion-5 base red shows the 23 px font-strip difference against a 4 px bound.

The initially red `check-c12-green-1794508763351-2493357.log` is superseded by the fixture correction and current full green. No planned test was filtered out of the complete two-file run. The report's admitted motion-inventory ordering limitation is preserved by the plan and does not open a new finding.

No grants, credentials, paid calls or external live operations apply. Review launched only local artifact reads. Artifact and timing inspection found no unexplained covered activity. No operator actions or Nits.

## Test-Change trailers

Path rule inspected: installed akrogon's `src/test-files.ts` matches `page-measure.test.ts`.

- `efec6b9d6e7bb08a61410562b9c182f9697d9910`: `Test-Change: .claude/skills/_shared/libraries/page-measure.test.ts capture-settle: added criterion 1-5 proofs per plan.md`. Accepted: the brief and plan require these new cases. Existing expectations remain intact.
- `8c668c4f24fe89e1bdd03da2b09498f960527b13`: `Test-Change: .claude/skills/_shared/libraries/page-measure.test.ts capture-settle: corrected the criterion-2 ::before fixture after real output showed finish() reverting to the underlying style; no existing expectation changed`. Accepted: the retained c12 red names the pseudo-element failure, and the old non-fill animation reverts to its blue underlying style when finished. The edit gives the fixture its intended green resting style while retaining the blue animated start and the same assertion. The current full green follows this edit. No proof-command correction occurred.

## 2026-11-12 check.repair

Read both initial reviews, brief, design, plan and implementation report again. A has no Fixes. B's F1 is the only Fix and meets the missing-recording handoff exception. No operator actions are open. A's N1 and N2 remain deferred Nits and are not repair work.

Head remains `8c668c4f24fe89e1bdd03da2b09498f960527b13`, with a clean worktree. No code, tests, proof inputs or commands changed. No commits or proof runs were needed in this pass. Earlier green evidence remains applicable, while F1 remains unresolved. This handoff runs no verification suite, as required for a check.fix move.

### Handed to A

- F1 — criterion 2 lacks the locked deliberate-filter-break recording. Existing tool: `akrogon run-check` with `bun test --isolate --timeout=240000 ./.claude/skills/_shared/libraries/page-measure.test.ts -t 'criterion 2'`. Temporarily drop the design's playState/timeline/rate conditions, retain the resulting red output, restore the implementation, record green, and replace the report's unsupported construction claim. Exception: the existing runner and fixture can produce the missing recording. No proof machinery is absent.

## 2026-11-12 check.review after check.fix

Verdict: **ready**. F1 is resolved. No new Fixes, Nits or operator actions.

Prior and handed-off base: `ee56902b25443fecdbceacfdf2300057f65a4b4e`. Prior and reviewed head: `8c668c4f24fe89e1bdd03da2b09498f960527b13`. Worktree is clean. The repair changed only leaf artifacts: the plan now names the temporary break and the report replaces its construction claim with executed red/green evidence. No product, fixture, assertion, proof command or runner configuration changed.

The report records a branch refresh without movement. B independently ran the required range comparison and read its retained output: `check review-B-repair-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/capture-settle/capture-settle/implementation/check-review-B-repair-range-1794509428852-2840706.log`. All three commits compare equal. The repair code diff and new Test-Change trailer set are empty. Earlier trailer judgments stand. No documented behavior changed.

Read both repair proof logs with `akrogon log` and checked their completed timing rows:

- `check c2-break-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/capture-settle/capture-settle/implementation/check-c2-break-red-1794509367264-2836617.log`: the planned criterion-2 run fails during the first settle eval after the documented temporary removal of playState/timeline/rate restrictions. The runner ends with its own one-test failure summary and removes its browser runtime. This establishes the requested deliberate-break failure. The log reports a generic eval rejection and does not establish the report's more specific attribution to a paused animation; acceptance relies only on the observed filter-break failure.
- `check c2-restore-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/capture-settle/capture-settle/implementation/check-c2-restore-green-1794509381007-2838198.log`: the same criterion passes after restoration, with six assertions and browser-runtime cleanup. No expectation changed.

The deliberate red is the intended proof mutation, not an unexplained check failure. No retry or known-red disposition applies. Existing runner semantics, tests and cases are preserved, so there is no proof-command correction to judge.

Verified receipt `a1bc411d-a368-48d6-92fc-59a42d4a351e` is completed with status 0 for the reviewed head and tree `1e1d88d4de80c3e9d243bd571a378fb2d101ae8e`, equal to the current tree. The previous full two-file run (50 pass) and other criterion evidence remain current. No new suite run was necessary. No grants, paid launches or external live actions occurred. B holds no reusable Nit requiring a lesson entry.
