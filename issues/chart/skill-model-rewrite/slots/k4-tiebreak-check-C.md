# Slot C: K4 tie-break final-shape check (round 5, 1a)

Read 2026-10-05 at main `852bf22ef`. Disagreements only. Numbers 1-6 are the points in `slots/k4-tiebreak-check-request.md`. Skill paths are under `.claude/skills/`.

## Point 2: what step 1 compares

- T1 Compare the commit that brought in the disputed words, not the blame date of the line. Blame moves when any word on the line changes. Use `git log -S'<disputed words>'` per side. Evidence that the two can differ: `design-create-design-system/kit/quickref.md:43` is a 150-character line, and only part of it is the "18px" claim. In this case the claim and the line date match (commit `8553362cc`), but nothing in blame guarantees that.
- T2 Compare by commit order, not by date. Two commits on one day have equal dates. `git merge-base --is-ancestor` gives the order.
- T3 A row holds every occurrence of each side. Step 1 speaks only when every occurrence of one side is later than every occurrence of the other. Otherwise it is undecided.
- T4 Do not exclude large commits. 50 of 641 commits since 2026-04-21 touch 20 or more skill markdown files. One of my four correct picks came from a 60-file commit (`d8a7dfa5e`, "strip-removed-field"), which wrote `test-verify/SKILL.md:287`. A large commit can be a deliberate change. T1 is the right filter, not size.

## Point 3: the switch-off rule

It is too strict in one way and too loose in three.

- S1 Too strict: one miss ends the rule for the whole run. A rule that is right 9 times in 10 would be switched off after about ten scored rows and replaced by the judge, whose accuracy is not measured at all.
- S2 Too loose at the start: 4 correct picks out of 4 prove little. With zero misses in 4 rows, a true miss rate near 50% is still possible (0.5 to the power 4 is 6%). About 15 clean rows are needed before a miss rate above 20% becomes unlikely (0.8 to the power 15 is 4%).
- S3 Too loose after a switch-off: the rows step 1 already committed stay. The evidence that stopped the rule applies to them too.
- S4 Too loose on step 2: the judge is never scored. Step 1 can be stopped by one miss while step 2 runs unchecked for the whole chart.

Replacement, same size:
- R1 Score both steps on every evidenced row. Step 1's pick is recorded as now. The judge also picks on that row without seeing the evidence. Both scores go in each skill's acceptance record.
- R2 Step 1 is switched off at its second miss, or at its first miss while it has fewer than 10 scored rows. These two numbers are a judgement, not a measurement.
- R3 At switch-off, every earlier `k4-newer:` commit is listed by `git log --grep` and sent through step 2. A pick the judge confirms stays. A pick the judge reverses is reverted and redone.
- R4 If the judge's own score falls below step 1's, that is recorded as a gap. Nothing else can replace the judge without a human.

## "Contract file over example"

- C1 It belongs in step 2, as one named consideration the judge must record. It does not belong in step 1 and it is not a step of its own.
- C2 Reason it cannot be step 1: a script cannot tell which side is the contract and which is the example.
- C3 Reason it is not a rule by file rank: the file that looks like the contract was the wrong side in two evidenced rows. `test-verify/SKILL.md:21-25` requires `phase_handoff_path` for every run, and `subroutines/verify/redirect-continuity.md:7-23` with `extensions/redirect-continuity/extension.yaml:59-65` shows the redirect route has none. `test-verify/SKILL.md:146` says one subroutine per run, and the routes at `SKILL.md:93-97` run four.
- C4 The narrow form holds: a stated rule wins over an example or template row that breaks it. Cases: C10 (`arch-create-ia/kit/contracts.md:135-137` over the 31 template rows, confirmed by the consumer), and `design-create-design-system/libraries/tailwind-colors.md:153` (rule: 4.5:1) over `:178` (example at 3.74:1).

## Point 4: one addition

- J1 A rejection by the second agent must state one of three reasons, because each has a different exit.
  - "Picking this side breaks a named reader." That is evidence. The row becomes an evidenced row for the other side and leaves the tie-break.
  - "The two lines are not the same case." The row is reclassed as unsure. Unsure rows change nothing (agreed G2 in `slots/contradictions-merged.md`). The lock covers contradictions, so it is not broken.
  - "Same case, and no basis prefers either side." This is the only real tie. See point 5.

## Point 5: does it break "fixed, not kept"?

Yes. It ships an accepted skill with a known true contradiction. `CHART.md`, Forks taken: "every contradiction found inside a skill is fixed, not kept."

Replacement:
- K1 With J1, only real ties reach this point. In a real tie both sides are equally defensible, so a fixed rule decides and nobody waits.
- K2 The rule: the side with more occurrences in the text injected for that route wins. Reason: the model most likely follows the majority today, so this is the smallest behaviour change. A script counts it. If the counts are equal, the first judge's pick stands.
- K3 The commit carries its own prefix, `k4-split:`, and the row is named in the skill's acceptance record. These are the weakest decisions in the chart and must be the easiest to list and revert.
- K4 What this invites: a pick with no reason behind it can remove the right sentence. The limit is the tag and the one-row commit. The other choice, keeping both, leaves the model to resolve the conflict on every run with no record of what it chose.

## Point 6: commit prefix

- P1 No hook blocks the prefix. `.husky` does not exist and `package.json` has no commitlint entry. Most recent subjects use `fix:`, `feat:` or `test:` forms (187 of the last 300), and topic prefixes such as `strip-removed-field:` are also in use. `k4-newer:`, `k4-policy:` and `k4-split:` fit.

## Result

Three changes to the proposed shape. Step 1 compares the commits that introduced the disputed words, in commit order (T1, T2). The switch-off becomes a score kept for both steps, with a re-check of earlier step-1 commits when it trips (R1 to R3). Point 5 breaks the lock and is replaced by typed rejections plus a counted majority rule for real ties (J1, K1 to K3).
