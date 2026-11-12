# Map A: directions-duplicate-site

Slot A, door t3k, 2026-11-11, HEAD `46f03ccc3a`. Written before reading map-B.md. Paths are under `.claude/skills/design-satellite-homepage/` unless a full path is given.

## 1. The defect

- A1 Confirmed by a pure-function call (no file written). One config site, two rows for `site-1` with different text: `validateHomepageDirections` returns `valid: true` and two rows. `scripts/check-homepage-directions.ts`, `validateHomepageDirections`: `configIds` and `directionIds` are Sets, so a repeated id is never counted.
- A2 New finding, not in the report: the first returned row is mixed. It carries row 1's `direction`, `lockup` and `pinning` with row 2's `kinds` and `arrangements`. Cause: `ideaBySiteKind.set(entry.site_id, ...)` and `arrangementBySiteKind.set(entry.site_id, ...)` keep the last row per site, and the final `entries.map` reads those maps for every row.
- A3 What a repeat bends inside the validator:
  - lockup and pinning spread: counted per row, so a repeat adds to a count. The cap uses the config site count. A repeat can only push a count up, so it can cause a refusal and cannot hide one (three-site and larger cases reasoned, three-site case run).
  - ideas and arrangements: last row wins, the earlier row's `kinds` and `arrangements` are never checked.
  - duplicate direction and the denied-token check: run on every row's `direction`, the unused one included.

## 2. Callers and readers

- A4 One production caller: `scripts/design-prep.ts`, top-level flow. It calls the validator, then builds `new Map(validated.map((entry) => [entry.site_id, entry]))`. The last row for a site wins. The site spec reads `direction`, `kinds`, `arrangements`, `lockup`, `pinning` from that one entry.
- A5 The last returned row is coherent: its own direction, lockup and pinning, plus the last-wins ideas and arrangements. So the site gets exactly the last row, and every field of that row was checked.
- A6 The CLI runs as the blocking gate `homepage-directions-valid` on the `network-plan` route (`verification-gates.json`) and the writer runs it itself before finishing (`subroutines/units/network-plan.md`, the gate block).
- A7 `scripts/check-design-instructions.ts` imports only the two spread rule texts and checks `network-plan.md` carries them. It does not read the directions file.
- A8 No other non-test file under `.claude/` names `homepage-directions`. No caller rejects a repeated id before the validator.
- A9 `design-prep.ts` validates the file again on every run. A file that fails goes back to the network-plan step with the violation list (`emitPlanOnly`, `directions_violations`).

## 3. Harm in a real run

- A10 Nothing wrong reaches a site today. The one consumer takes the last row and that row is fully checked.
- A11 What does go wrong: the file holds a row nobody uses. That row can cause a refusal on its own (a denied token, a repeated direction, a spread count). The validator's returned list holds a mixed row that no caller reads today but any future caller of `result.directions` would.
- A12 The likely way a repeat is written: repair mode. `network-plan.md` says "rewrite only the violating entries". A model that appends a corrected row and leaves the old one produces exactly this file. For an idea or arrangement violation the appended row then passes, because the old row's ideas are no longer checked.
- A13 No real case found. `find /home/ivan/Work -name homepage-directions.json` returns three files, all copies of the fixture, two rows, no repeat. Real network files in client projects were not found on this machine.

## 4. Writer side

- A14 `network-plan.md` rule 1: "The array carries exactly one entry per site the config lists, covering every site and no other site." The gate description says "fails set-exact site coverage". Neither is pinned verbatim by a check (only the two spread rules are).
- A15 On refusal the model sees one line per violation, prefixed with the file path, and fixes the file in the same session.

## 5. Does the rule earn its place

- A16 Outcome it prevents: a directions file where a site's steering is ambiguous (two rows, one silently dropped) and where the check judges a row that is never used. Valid variation it accepts: rows in any order.
- A17 It guards a file shape the next script needs, which is the kind of check the operator's keep test keeps. A repeated row is never valid work, so the refusal has no honest output to block.
- A18 If the rule were dropped, `design-prep.ts` still takes the last row and the site still builds. Nothing else catches the dead row.
- A19 Enforcing the rule is still a change to what blocks: a file that passes today would be refused. Under the session's direction that goes to the operator by name.

## 6. Fix shapes

- A20 Refuse in the coverage block. About three lines in `validateHomepageDirections` and one case in the leaf's test. The message names the site. Removes the mixed row and the unchecked row as a class inside this validator, because after it every site has one row. No instruction text changes.
- A21 Change the file to an object keyed by `site_id`. A repeat cannot be parsed into two rows. Cost: the writer instruction, the validator, the consumer, the fixture and every in-flight file change. `JSON.parse` keeps the last of two equal keys without a word, so the repeat is hidden and not refused. Much larger, changes a model-facing input.
- A22 Keep accepting and make the validator return one row per site. Hides the writer's mistake and adds a silent rule.
- A23 Relax rule 1 to "a later row replaces an earlier one". Makes the dead row legal.
- A24 Change nothing, close #596 as recorded. Honest, since no site is harmed, but the mixed row and the false refusals stay.

## 7. Siblings of the same class

- A25 `kinds` and `arrangements` are objects, so a repeat cannot survive parsing. Not a gap.
- A26 A config whose `sites` repeats a `site_id`: the schema text says foundation-init requires `site-1` to `site-N`. I found no code that enforces it (grep over `arch-plan-satellite-network/scripts`, `_shared/scripts`, the workspace scripts). Low confidence, not this chart's report.
- A27 Other checkers that build id Sets from model-written rows were not surveyed. That belongs to framework-check-review if it is wanted.

## 8. What a fix turns red

- A28 A20 turns nothing red: no existing test passes a repeated id (`test/homepage-directions.test.ts` test names read, the fixture has two distinct sites). It adds one refusal line a model reads only when it wrote a repeat. No recording replays a repeat, so no recording goes stale and nothing paid is needed.
- A29 A21 changes the fixture file, the homepage-chain recordings' input shape and the instruction, which can need a paid re-record.

## 9. Networks in flight

- A30 A stricter check can refuse a file that passed before. `design-prep.ts` validates on every run, so an in-flight network with a repeat goes back to the network-plan repair once and is fixed there. That is fixing forward. A live network does not run this step again.

## 10. Forks, questions, pitfalls

- A31 One material fork: what happens to the gap. Refuse the repeat (A20), or record and close (A24). A21 to A23 are designed out above.
- A32 Practitioner questions: has it ever happened (no case found), does anything downstream break (no), is the new refusal ever wrong (no), does the repair wording invite the repeat (A12, yes).
- A33 Pitfalls: the refusal message must tell the repair writer what to do ("keep one row for site X"), or a model may delete the wrong one silently. The repair wording "rewrite only the violating entries" is advice that already fits. No new instruction text is needed.

## 11. Split and whether to change at all

- A34 One destination, one leaf, if the operator wants the refusal. No prerequisite. Free proof.
- A35 The gap is small. No site is harmed today. The case for the fix is that it is three lines inside a check that already exists and already claims this rule, and it removes a mixed return value. The case against is the operator's direction to stop adding refusals. A recommends A20 and puts it to the operator.
