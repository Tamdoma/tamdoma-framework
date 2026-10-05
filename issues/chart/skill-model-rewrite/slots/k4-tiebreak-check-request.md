# Final-shape check: K4 round 5 answer 1a (no-evidence rows)

Read `forks/contradictions.md` sections "K4 final-shape check" and "Answer, round 5". Operator: "1a | 2a | 3a |". Standing rule: no personal operator approval anywhere.

Proposed final shape:
1. A true row with no code, test or confirmed consumer evidence goes to the tie-break.
2. Step 1: `git blame -w -M` on the wording of both sides. If the dates differ, the later wording wins.
3. Calibration: on every row that has evidence, the scan also records what step 1 would pick. Step 1 is switched off for the rest of the run at the first evidenced row where it disagrees. Its rows then go to step 2.
4. Step 2: a judge agent (not the proposer, not the rewriter) picks the side that fits the chart Destination and locks with the smallest behaviour change. A second agent accepts or rejects. The row records alternatives, reasoning, uncertainty and one concrete case that tells the sides apart. It is labelled a policy decision, not a fact.
5. If the second agent rejects, a fresh judge decides once more. A second rejection keeps both sentences, the row stays open, and the skill continues with that row named in its acceptance record. No operator wait.
6. Every step-1 and step-2 commit carries the message prefix `k4-newer:` or `k4-policy:`, one row per commit, so `git log --grep` lists them and each reverts alone.

Write exactly `slots/k4-tiebreak-check-<your slot letter>.md`. Disagreements only with evidence. Short. Say if the switch-off rule in 3 is too strict or too loose, whether "contract file over example" (C's earlier step) belongs in step 1 or 2 or nowhere, and whether 5 breaks the "fixed, not kept" lock (CHART.md Forks taken) and what should replace it.

Write only that file. Edit nothing else.
