# Review B: call-phase-checkpoint

Date: 2026-10-25. Phase: check.review. Verdict: **fix**.

Base: `472a63edb8fa12b4fff63edf2f9a4356eea031f5`.
Reviewed head: `37996f8a31f5ffc7045ca645637f351c2ec0380f`.
Reviewed the full seven-file diff blind. No code edits or commits.

## Fixes

### F1: Remove the prose substring test and record C4 by review

Location: `.claude/hooks/tests/extension-verify-gates.test.ts:669–673` and plan D7 / C4 proof mapping.

Source: the new `manual-checkpoint` proof command and the isolated regression run execute this documentation test against the real writer instructions. Its two independent `includes` assertions check only that `skill: manual` and `checkpoint: true` occur somewhere in the file. They do not establish the required relationship. The report currently presents this as mechanical proof that the writer states the rule, although even instructions forbidding the combination would satisfy both assertions. It also constrains future valid wording without testing executable behavior.

Gap: check-issue explicitly rejects tests of prose wording except literal executable commands, numbers, or fixed references. These assertions inspect explanatory Markdown, not an executed YAML manifest. The user instructions likewise assign content judgment to a thinking agent. C4 requires the writer instructions to state the rule, which can be directly reviewed without a prose test.

Correction: delete this new doc test, keep the validator/selection tests, and correct plan/report C4 evidence to direct review of the field table and checklist. Both currently state the required rule correctly. This changes an existing test expectation and the planned proof mapping, so the repair split hands it to A. Do not replace it with a stricter prose matcher.

Evidence: `check review-b-final-evidence: 0 implementation/check-review-b-final-evidence-1792918582580-55347.log` captures the actual assertions and writer/registry contracts. The existing green C2/C4 log below confirms the test is part of the claimed proof.

## Verification and contracts

Read brief, design, plan, implementation report, reference index, hooks/workflow area indexes, `.claude/docs/extensions.md`, `.claude/docs/phase-lifecycle.md`, `.claude/extensions/README.md`, and the changed writer instructions. No AREA.md changed. Documented behavior changes in the writer instructions as required by C4. The unchanged extension overview and registry README do not contradict the new restriction.

Product implementation matches D1/D2: the shipped call phase now carries checkpoint true, actor and callee stay unchanged, and the validator rejects only literal false with case-normalized manual skill. Absent and non-boolean values retain schema findings. Traced registry exclusion through selectionFailures to invalid-manifest, and effective phase composition through the shared manual-gate entry/reconcile predicate. Excluded runtime and blueprint surfaces remain unchanged.

Read these kept logs back with `akrogon log`:

- C1 red: `check c1-entry-reconcile-arm: 1 implementation/check-c1-entry-reconcile-arm-1792918447124-38733.log`. Entry reaches the actual call phase with a null gate; reconcile returns noop.
- C2/C4 red: `check c2-c4-validator-doc: 1 implementation/check-c2-c4-validator-doc-1792918449222-39019.log`. Planted manifest lacks the new finding, selection resolves instead of refusing, and Manual normalization fails. Positive/schema cases pass.
- C1 green: `check c1-entry-reconcile-arm: 0 implementation/check-c1-entry-reconcile-arm-1792918477040-41047.log`. Two cases pass through production progression/reconcile boundaries.
- C2/C4 green: `check c2-c4-validator-doc: 0 implementation/check-c2-c4-validator-doc-1792918478614-41244.log`. Six cases pass, subject to F1's rejection of the doc case.
- C3 green: `check c3-production-registry: 0 implementation/check-c3-production-registry-1792918480321-41493.log`. Real shipped registry and attach points pass.
- Regression: `check fixture-files: 0 implementation/check-fixture-files-1792918489440-42154.log`. 80 pass with isolation, including both corrected fixtures and the unchanged low-level manual non-checkpoint case.
- Required checks: implementation's `akrogon verify` green at reviewed head, kept `implementation/check-cheap-1792918523907-42754.log`. Read the log, including base/head identity and completed checks. No planned tests or runner configuration were removed, skipped, or disabled by the diff.

Green criterion runs follow the latest test/helper changes in tests commit `df68106d4320654e0fe946caf23f812907a34280` and product changes at the reviewed head. Planned criterion commands match the report. No proof-command correction was recorded. The additional multi-file regression uses the documented isolated runner, without filtering any cases. No rerun needed for the unchanged head with current evidence. No model, browser, or outside actions required.

Review inspection receipts: `check review-b-inspect: 0 implementation/check-review-b-inspect-1792918556133-51970.log` and `check review-b-flow: 0 implementation/check-review-b-flow-1792918571814-54132.log` (read back). The latter also records a clean diff whitespace check.

## Test-Change trailers

All four changed existing tests match `src/test-files.ts`'s path rule. Commit `df68106d4320654e0fe946caf23f812907a34280` contains:

- `Test-Change: .claude/hooks/tests/manual-phase-close.test.ts criterion 1 — C9a composed entry arms the gate via checkedProgression, C9b reconcile arms the stranded state`. Accepted against brief C1 and binding state-level proof.
- `Test-Change: .claude/hooks/tests/extension-verify-gates.test.ts criteria 2+4 — validator finding, invalid-manifest refusal, Manual normalization, checkpoint-true/absent/non-boolean shapes, writer doc rule`. C2 additions accepted. C4 prose test rejected under F1.
- `Test-Change: .claude/hooks/tests/blueprint-call-refs.test.ts fixture correction — ext-local-call gains checkpoint: true so same_package stays the asserted refusal`. Accepted against design's confirmed fixture correction. The actual same-package assertion remains intact.
- `Test-Change: .claude/hooks/tests/user-phase-gate.test.ts fixture correction — test-shift-ext inserted-phase gains checkpoint: true so the index shift stays the asserted result`. Accepted against design's confirmed fixture correction. The index-shift assertion remains intact.

No Nits or operator actions. No lessons file read as review input.

## check.repair — 2026-10-25

Read both initial reviews: A reports ready with no findings. B's F1 is the only Fix. Head remains `37996f8a31f5ffc7045ca645637f351c2ec0380f`, and the worktree is clean. No B-owned repair, commits, or changed proof inputs, so no tests were rerun. Existing verification remains recorded above. No operator actions or missing proof machinery.

Evidence, read back with `akrogon log`: `check repair-b-handoff-state: 0 implementation/check-repair-b-handoff-state-1792918662517-66056.log` confirms head, clean worktree, and the still-present doc test.

## Handed to A

- F1: remove the new prose substring test and correct plan/report C4 evidence to direct review. Exceptions: correction of a test expectation and correction of the planned proof mapping. A must record the proof correction and current verification after the test edit. No product change or design change is needed.

## Re-check after check.fix — 2026-10-25

Verdict: **ready**. F1 resolved. No new findings, Nits, or operator actions.

Prior base: `472a63edb8fa12b4fff63edf2f9a4356eea031f5`. Prior reviewed head: `37996f8a31f5ffc7045ca645637f351c2ec0380f`. Handed-off base: same. Reviewed repair head: `d476a2acf58cfcda723b475dfdabd463a7ce32cc`.

Computed `git range-diff 472a63edb8fa12b4fff63edf2f9a4356eea031f5..37996f8a31f5ffc7045ca645637f351c2ec0380f 472a63edb8fa12b4fff63edf2f9a4356eea031f5..d476a2acf58cfcda723b475dfdabd463a7ce32cc`: original two commits unchanged, one repair commit added. The repair deletes only the six-line prose test. No product, helper, fixture, runner, AREA.md, or documentation changes. Worktree clean and diff whitespace check passes. Evidence read back: `check review-b-repair-diff: 0 implementation/check-review-b-repair-diff-1792918759759-88207.log`.

Repair trailer accepted: `Test-Change: .claude/hooks/tests/extension-verify-gates.test.ts review-B.md F1 — removed the manual-checkpoint doc test; a prose-substring assertion is rejected evidence and the criterion is proved by direct review`. It cites the actual requested correction. All other Test-Change judgments above stand.

Plan D7/C4 and its implementation note now replace the rejected prose proof with direct review. The report's check.fix entry records the old proof, reason for removal, replacement observation, repair commit, and current evidence. This is the F1-directed removal of an invalid content check, not a runner substitution dropping executable cases. The C2 command and its five executable cases remain unchanged. The criterion's observable result remains unchanged. I read the live writer instructions: both the checkpoint field row and Validation checklist require inserted manual phases to carry checkpoint true. C4 passes by direct review. No documented behavior changed in this repair.

Read current kept logs using `akrogon log`:

- `check c2-validator: 0 implementation/check-c2-validator-1792918695837-72035.log`: five remaining manual-checkpoint cases pass after the test edit.
- `check extension-gates-full: 0 implementation/check-extension-gates-full-1792918697496-73457.log`: all 22 tests pass with isolation, including the shipped-registry C3 case.
- Required `akrogon verify` green on `d476a2acf58cfcda723b475dfdabd463a7ce32cc`, `implementation/check-cheap-1792918728612-74575.log`: current head recorded and all configured cheap stages complete successfully.

C1's earlier green evidence remains valid because none of its inputs changed. C3 also passes in the current full-file run. No missing current evidence or reason to repeat checks. No B edits or commits during re-check.
