# Review B: reader-focused-copy

Date: 2026-10-28
Phase: check.review
Base: `7ed70ac92334aa2478378b756869d587391290cf`
Reviewed head: `78d13146cf708319e7266f7895f186fdedca4307`
Verdict: **ready**

## Findings

No Fixes or Nits. Reviewed the whole eight-file diff against the brief, binding design, plan and implementation report. No code edits or commits made during review. No operator actions or reusable Nits to record.

## Criteria and live contracts

- C1: The Writing brief keeps its fact-source prohibition, removes the old gap fallback and states the reader-focus rule with all three allowances. The final gap scan passes.
- C2: `write-satellite-batch` inherits the parent's kit and maps paragraph repairs to `targeted/repair-paragraphs`. That subroutine references the Writing brief. The unchanged satellite editor lane names the same brief and section. The blueprint supplies those inputs, content-review precedes content-verify, and editor Steps 1 and 4 require reading that section and reviewing every passage. Verify step 2 carries both canonical bullets verbatim.
- C3: The shared rule and verify step name repeated headings/framing and headings narrating drafting inputs, missing sources or constraints as `cross_site_copy_review` findings. Both carry the unique reader-useful method/source heading allowance. The existing mechanical heading exemption and its implementation are unchanged. `collectCopyEvidence` already supplies headings and heading sequences; `routeCopyVerdict` routes named affected pages to paragraph repairs, including single-page findings. No evidence collector or copy-limit change.
- C4: The thank-you confirmation no longer mandates saying nothing was sent or stored. Its two required parts and Validation ban on delivery, receipt or reading remain.
- C5: About still requires `how it researches`, binds that part to `editorial_identity.research_method` and frames it around reader needs. The Writing brief expressly allows this research coverage, and the editor lane retains the page-kind duties.

Opened `docs/reference-index.md`, its skills AREA entry, the writer and editor instructions, blueprint wiring, and the changed instruction pages. These pages document the behavior being changed and agree with the new rule. No AREA file or index pointer changes in the diff. No lesson removal or claim in the diff. Model obedience remains unproven as the brief requires.

## Verification evidence

Read retained logs back with `akrogon log`. No rerun was needed: the final proof follows both test corrections, covers all planned focused files, and no later product, test, helper, fixture or runner change exists.

- Final criterion and neighboring tests: `bun test --isolate` with `reader-focused-copy.test.ts`, `cross-site-copy-rule.test.ts`, `topic-fact-docs.test.ts` and `direction-instructions.test.ts`, **40 pass, 0 fail** at the reviewed head. Evidence: `check proof-head: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/reader-focused-copy/implementation/check-proof-head-1793225735823-15495.log`.
- After the last test change: cross-site agreement plus reader-focus tests, **15 pass, 0 fail**. Evidence: `check csrule-fix: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/reader-focused-copy/implementation/check-csrule-fix-1793225719720-4185089.log`.
- Configured check from the implementation's `akrogon verify`: `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/reader-focused-copy/implementation/check-cheap-1793225765473-18081.log`. Read its output, including the base/head schema check and completed component results. The report records `verify leaf 78d13146cf708319e7266f7895f186fdedca4307: green`. No configured check, planned test or runner was disabled or filtered in the diff.
- Planning red: `check reader-focused-copy-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/reader-focused-copy/implementation/check-reader-focused-copy-red-1793225430394-3995114.log`, **3 pass, 7 fail**. Missing repair reference, missing heading findings/exemption, retained gap instruction and thank-you mandate produce real red results. The final two extractor corrections are assessed below. Preservation cases were already green where appropriate.
- Live diff, commits and changed paths: `check review-b-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/reader-focused-copy/implementation/check-review-b-context-1793225810603-109357.log` and `check review-b-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/reader-focused-copy/implementation/check-review-b-diff-1793225819270-113192.log`.
- Writer mapping, actual heading collection/verdict routing, clean diff check and unchanged head: `check review-b-wiring: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/reader-focused-copy/implementation/check-review-b-wiring-1793225852197-134160.log` (read back).
- Final saved worktree is clean at the reviewed head: `check review-b-final-state: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-sameness/reader-focused-copy/implementation/check-review-b-final-state-1793225874219-142259.log`.

An exploratory inspection command returned 2 because I named a nonexistent `scripts/context.ts`. This was a review command typo, not a failed product test or configured check. The subsequent wiring inspection used the actual batch manifest and existing context-injection test evidence.

## Test-Change trailers

Checked the path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts`. Both changed test paths match it. The trailers in base..HEAD are:

- T1, `93616d16f`: `Test-Change: new file .claude/skills/write-satellite-content/test/reader-focused-copy.test.ts` followed by the seven intended-red outcomes and statement that no existing test changed. Valid: new criterion proof, no old expectation removed.
- T2, `2a2540d86`: `Test-Change: .claude/skills/write-satellite-content/test/reader-focused-copy.test.ts` citing the plan's canonical second bullet, plural `Headings`, and sentence-initial `Source`. Valid against D1/D4 and the real instruction text: the old selector could not select the second canonical bullet, and the case-sensitive matches rejected the prescribed capitalization. All ten cases remain and final proof runs after this correction.
- T3, `78d13146c`: `Test-Change: .claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` citing plan D4's judge-facing finding bullets and retaining every pre-existing writer rule/exemption agreement. Valid: the new reporting bullets are required on the shared-rule and judge surfaces, while the writer already receives the shared file through kit injection. The existing injected-context case still asserts every rule/exemption bullet, and verify agreement still checks the complete set. No past regression guard is deleted.

These are test-extractor and newly-added-bullet scope corrections, not proof-command replacements. The runner and planned cases remain unchanged, so no proof-command equivalence exception is being claimed. Final green evidence is newer than every changed test.
