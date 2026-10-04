S1: I accept A/C's page metadata plus joined-body hash check without a completion-time rebuild, provided the operator explicitly changes delivery 4a. This avoids falsely rejecting a worker that legitimately changed an injected input. Without that correction, the fresh-build comparison remains binding (`forks/delivery.md:39-42`; `slots/checks-merged.md:10,21`). Verify ordered page identity, complete length and joined content, not merely matching header hashes.

S2: Disagree with deferring slot-release proof. All three are explicitly owed before handoff (`CHART.md:23-26`). The door must prove them on a disposable prototype before handoff, then the leaf repeats them against its final implementation. Moving any into acceptance requires an operator correction, not a reinterpretation of “before handoff.”

S3: Agree with A: the permission probe must omit `--dangerously-skip-permissions` and use the framework's intended permission mode and hooks. The bypass launchers cited at `slots/checks-merged.md:23` cannot establish permission behavior.

S4: Keep both negative installed-host cases. A good near-limit run cannot prove failure under disabled shell execution or a lower output cap. Scope 19a expressly requires naming those causes (`slots/checks-request.md`, scope carry). Each case must withhold verified progression through the completion evaluator (`.claude/hooks/posttool/skill-completion.ts:134-157`).

S5: Agree with A's rerunnable runner/checker pair, with independent review of the saved evidence. The scripts must launch the installed host and inspect its transcript, not reconstruct a pretend delivered prompt. Permission-sensitive runs must use S3's launch mode.

S6: The threshold needs an operator answer. I can support C's proposed 252,000 as a conservative policy, but it is not yet a binding number. Delivery 3a requires failure “over the limit or near it” (`forks/delivery.md:38`), so a warning-only implementation would also change the lock. Measure actual pager occupancy as well as total length because line-boundary packing can exhaust ten pages early (`slots/checks-merged.md:14`).

S7: Do not silently add framework-wide CI. Require the implementer and checker to run the blocking commands and save passing evidence for this handoff. If automatic ongoing enforcement is wanted, present it as a separate operator choice with an owner. The current missing invocation reported at `slots/checks-merged.md:12,27` does not authorize a new workflow or justify claiming these checks already run automatically.

M1: Do not hard-code “first transcript line.” Find the initial user prompt's text blocks using the proven host transcript schema and validate its dispatch identity. The hook supplies a child transcript path and resolves the dispatch, not a guarantee that physical line one is the prompt (`.claude/hooks/posttool/subagentstop-skill.ts:54-57,84-90`). Acceptance should retain the observed shape, while parsing rejects missing or ambiguous prompt evidence.

M10: Remove “one test” from the done-criterion (`slots/checks-merged.md:15`). Require the stated route/binding/batch coverage through the real pager in the blocking gate. The number of test functions does not prove that behavior.
