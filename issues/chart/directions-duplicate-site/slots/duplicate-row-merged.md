# Merged notes: duplicate-row

A, 2026-11-11, from slots/duplicate-row-A.md and slots/duplicate-row-B.md (both blind). Paths are under `.claude/skills/design-satellite-homepage/`.

## Q1 options

- 1a refuse the repeat (A,B pick). Reason: a second row for one site is never valid work, so the refusal cannot block honest output. It sits in the one existing owner (`validateHomepageDirections`, called by the CLI and by prep), and after it every check and the reader see the same one row. Cost: a file that passed before with a repeat is sent back to plan repair. No measured incident and no frequency figure exist, so nothing is claimed about looks or paid cost (B).
- 1b last row wins (A,B reject; B: coherent if the operator wants replacement). It must normalize before every check. A later accidental row replaces good steering without a word, and rule 1 changes.
- 1c change nothing (A,B reject; both call it a defensible risk choice). The mixed return value and refusals caused by an unused row stay.

The decision is the operator's (A,B).

## Evidence

- (A,B) better-than-training: validator and prep read and run 2026-11-11 at `46f03ccc3a`. Two rows pass, first returned row mixed, prep keeps the last row.
- (B) better-than-training: real prep on a scratch copy, one handoff, last row's steering, scratch deleted. Three-site case where an unused row fails the spread and the plan passes without it.
- (A,B) better-than-training: `test/homepage-directions.test.ts`, 25 pass, no repeat case. The chain plan is hand-written, no recording replays a repeat.
- (A,B) operator: check-retirement Taken 1.3 and 2, check-reduction Taken.
- (A) practitioner: Tricorder (ICSE 2015) as cited in check-retirement, not re-read. (B) offers no practitioner evidence.

## Leaf shape if 1a

- L1 (A,B) One violation per repeated `site_id` in the coverage block, collected with the others, no early return. The line names the site and asks for exactly one complete row. (B) no row positions, no second Set or count table: the existing `directionIds` Set is filled by walking the entries.
- L2 (A,B) Results: two otherwise valid rows for one site are refused, by the CLI (exit 1) and by prep (plan-only handoff with the same line in `directions_violations` and the spec `violations`). No successful return holds two rows for a site. Any row order with one row per site passes, the committed chain plan included. Other violations in the same file are still listed. (B) a repeat together with a missing site reports both. (B) after the repeat is replaced by one row, the next prep run goes on to the site work.
- L3 (B) No test pins the whole English sentence. It shows the line names the site and the one-row remedy, and that the CLI line and the handoff line are the same.
- L4 (B) Repair: the worker picks one complete intended plan for the named site by judgment and leaves other sites alone. It is not told to keep the last row, since that would be 1b by the back door. No new instruction text: rule 1 and Repair mode in `network-plan.md` already cover it. (A) agrees.

## Pitfalls and what removes each

- (A,B) Length comparison as the fix: results are stated per site id, and one result covers a repeat with a missing site.
- (A,B) Early return: a result says other violations are still listed.
- (A,B) Unusable message: it names the site and the one-row remedy.
- (A,B) Second checker in prep: the validator is the one owner.
- (B) Overclaiming: the leaf reports dispatch inputs only. It does not say a model repairs in one attempt, and it does not say no client run was ever affected.
- (B) "No site is harmed today" is wider than the evidence. Proven: prep takes the checked last row and no real case was found. The round says that and no more.

## Where the slots differ

- D1 Where the keep statement lives (outcome prevented, one accepted variation). A: the `description` of the gate `homepage-directions-valid` in `verification-gates.json`, which already says what the gate refuses and is what a later retirement review lists. B: a short comment beside the coverage block in `validateHomepageDirections`, where the change is maintained, and not repeated elsewhere.
- D2 B asks a question the fork lacks: must repair keep the last row or choose by judgment. A takes B's answer (judgment, L4) as part of 1a and does not ask the operator separately.

## Open questions

None.
