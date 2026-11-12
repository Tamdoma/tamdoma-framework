# Leaf review, slot D

Read 2026-11-12 at aeb0b7f825. Code read today, cited lines spot-checked. Paths under `.claude/`. Letters (a) to (e) are the brief's classes.

## inline-dispatch-finish (#586)
- I1 (a, b K5) Criterion 3's checkpoint-approve half cannot pass. Approve runs `resolveGateTransition` (`hooks/infrastructure/hook-state-checkpoint.ts:333-500`). It reads no dispatch record, calls nothing in `advance-phase.ts`, and sweeps the open record (:467). `advance-phase.ts:839-840` refuses a checkpoint phase before the zero-completed refusal (:865), so the hint added at :865 is never reached for 6 of the 9 phases. Fix inside the leaf: add the hint to the :839 refusal too (message only), and reword criterion 3 to what approve really does (K6: it sweeps).
- I2 (a) Criterion 2, third run. In blueprint mode a pass on a non-checkpoint phase advances and deletes the record (`hooks/posttool/posttool-core.ts:479`). The third run then prints `unknown step` or `no attempt matches` (`hooks/scripts/recheck-completion.ts:193-196, 848`), not "completion already passed". The stated text holds only for direct mode and checkpoint phases.
- I3 (a, e) Criterion 4. No recheck message names expiry. A pruned direct record gives `unknown step '<skill>'`, the same text as never dispatched. "Names the expiry" needs a new message with no fact left to build it from. The refused log write is `hooks/validation/validate-log-route.ts`, not owned and reached by no proof. State which of the two each mode must show.
- I4 (e) Criterion 2, "no log, then log lands, then passes". The blocked killed finish closes the window (`hooks/posttool/skill-completion.ts:235`) and nothing reopens it. A real skill cannot write the log after that. The criterion passes only with a fixture write. Say so as a named limit.
- I5 (c) Approve tests live in `phase-advance-decisions.test.ts` (`runApprove`, :571). `checkpoint-skip.test.ts` has no advance-phase case.

## mini-blueprint-entry (#585)
- T1 (a, d) Criterion 5 cannot pass in the owned surfaces. `hooks/tests/skill-effort-pins.test.ts:129-140` asserts the exact list of nine effort-less skills, and `hooks:verify` runs it through `hooks:selftest`. A tenth inline skill fails it. Add the file to owned surfaces.
- T2 (e) The frontmatter list omits `model`. `workflow/scripts/contracts-verify.ts:682-686` fails `missing-model` without it, and `pinField` in the same test throws.
- T3 (d) Other all-skill lists the design does not name: `hooks/tests/context-loading-coverage.md:31` (checked by `hooks:verify-libraries`, likely fails on a missing row, not run), `docs/commands.md:13`, `docs/llm-context.md:45`.
- T4 (e) `workflow/skill-shape-contract.md:73` says an absent `lane` means fork with `context: fork`. The new skill has neither. The edit must change that sentence, not only add a shape.

## held-file-list (#580)
- H1 (d, a) Removing `printHolds` breaks six assertions on the stderr hold lines in `hooks/tests/step-commit-baseline.test.ts` (:297, :299, :331, :375, :405, :504). The file is not owned, and criterion 1 says the commit output is otherwise unchanged. Own the file and reword.
- H2 (e, d) "The completion notice prints the live list" has no stated place. `commitVerifiedStepOutputs` returns void (`hooks/posttool/skill-completion.ts:461-496`). The notice is one line stored on the record by `finalizeDispatchRecord` (:741-765) and drained later by `takeCompletionNotices` at five emitters (`posttool-skill.ts:277`, `posttool-failure-skill.ts:91`, `pretool-skill.ts:102`, `userprompt-controls.ts:323`, `recheck-completion.ts:943`). A list stored in that line is stale at drain time, which breaks H4. Name the call site: at each emit, or once in the store.
- H3 (c) Wrong names. `commitSourcesFor` is in `hooks/infrastructure/step-baseline.ts:102`. No `classify` exists (`classifyFrozen`, `step-baseline.ts:310`). `resolveCheckpointGate` is in `hook-state-checkpoint.ts:547`, called from `userprompt-controls.ts:172, 257`. `tryMarkStepCommitted` is in `hook-state-tracking.ts:2761`.
- H4 (e) The disabled check is `loadGitConfig().enabled` (`hooks/infrastructure/git-config.ts:36`, no git). Name it for the sweep writers.

Verdict: three leaves need edits before plan. Blocking: I1, T1, H1, H2.
