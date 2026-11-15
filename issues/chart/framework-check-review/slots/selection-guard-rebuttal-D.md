# selection-guard rebuttal, slot D

2026-11-13, HEAD 81ee7dd920. Read: selection-guard-merged.md in full. No repo edit apart from this return, no paid call, no model launch, no ledger write. Disagreements only.

## R1. Open point: a helper with no Read or Grep tool (Question 1 pitfalls)

Line: "C proposes a fallback line, ask the main session for the file. ... Open for rebuttal."

Correction: no fallback line. The message names Read and Grep and stops there.

- No helper of that kind exists in this repo. `.claude/agents/` holds only `README.md` and `_template`, so no custom agent type restricts tools. No `SKILL.md` under `.claude/skills/` has an `allowed-tools` line with Bash and without Read or Grep. Tier: better-than-training, search run 2026-11-13. This replaces "D searched none" in the merged line.
- A helper cannot ask the main session during its run. It can only return. So the fallback line gives an order the helper cannot follow as worded. Tier: model-knowledge of the harness, no probe run.
- The fallback adds a sentence for a case with no record.

## R2. Question 2, a reason given for 2a does not separate the options

Line: "2b cuts a run between USD 1.50 and 2 with no retry, losing the approved proof after most of the money is spent (A,C)."

Correction: the same loss happens under 2a to a run stopped at USD 2, with more money spent. The line is a cost of any cap with no retry. The only difference between the options is the USD 1.50 to 2.00 band, and no recorded run comes within USD 0.78 of its lower edge. I keep 2b.

I accept B's condition on 2b: the operator is told that spend can still pass USD 2, and that only no paid run gives an absolute limit.

## R3. Question 2, my own per-request figure is weaker than the merged line reads

Line: "D: the recording made 5 requests for USD 0.57 to 0.72, about USD 0.11 to 0.15 each".

Correction: the 5 requests come from one recording. The USD 0.57 to 0.72 range comes from several sessions and I did not match the two. The per-request figure is a rough size, not a measurement. It still supports the point that one extra request is far below USD 0.50. Tier: better-than-training for the request count, taken-not-re-read for the cost range.

## R4. Open point: what a stopped run means (Question 2 pitfalls)

Line: "A proposes the leaf lands with the audit change and states the audit agent's behavior on the new text unproven, as named-removals 3b worded it. Open for rebuttal."

Correction: the outcome is fine, but A cannot record it alone. It has to be stated in the operator round.

- The operator picked 3a over 3b. The round text for that question said "If you decline the paid run, say 3b or 3c. I will not pick for you" (named-removals `## Question`, question 3). A stopped run with no retry turns 3a into 3b's result, so landing with the gap is a pick between 3b and 3c made after the fact. Tier: better-than-training, fork text read 2026-11-13.
- One sentence in the round removes this: "If the cap stops the run, the change lands in both places and the work order says the audit agent's behavior is not proven." The operator's pick on question 2 then covers it. No extra question is needed.

## No disagreement

Question 1 pick and rejections, the Q-D1 answer (confirmed: `apply-change.md` Post-Edit Obligations say the orchestrator runs the selection writer), Q-D2 left unasked, and the remaining Question 2 pitfalls.
