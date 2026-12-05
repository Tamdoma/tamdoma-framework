# Rebuttal B: fork split, merged notes

Slot B, 2026-12-05. Disagreements only.

## Agreed facts

- D1 · F4 names the wrong reader for me. I named `.claude/scoreboard/scan.ts`. `census.ts` calls `scanLedgerFile` from it. Change: "read by `census.ts` through `scan.ts`".
- The rest: none.

## Agreed picks

- D2 · "No stubs" gives a reason that is not mine. Mine: no entry file is deleted (F1), so there is nothing to stub. Change: attribute "silently disables" to C and D only.
- D3 · Dropped: the 2a member table is charting work that must exist at the handoff review. Standing design: "A step physically requiring the operator is a human-only prerequisite completed before the leaf opens." Change: add it as a door step that blocks the handoff, not a leaf.
- D4 · Dropped: the two sources disagree on the N3 line. The map says the N3 answer is needed "before any mixed-file cut" (`slots/map-merged.md`, After rebuttals, N3 line). The fork's Carries say "no protection branch cut before the operator's N3 answer". Change: state it. It is why this is an operator question.
- The rest: none.

## Disagreements

X1 · Grouping and the N3 line.

- Strongest measured reason: the branches C holds for N3 are the ones that hurt and protect nothing. The spec-path malformed lane has 38 recorded stops, and 8 of 29 sampled handoff-schema stops were wrong (map E3). The warn-only branches appear in no block log (map E4), so cutting them cannot weaken a refusal.
- What I accept: leaf count is sizing, which the fork leaves to the handoff, so nine, seven or ten is not the dispute. I accept D's rule as the wording (no protection cut before N3, N3 no prerequisite for unrelated cuts). I accept C's two waves as the fallback if the operator picks the strict reading.
- Against A's grouping by kind: it puts two leaves on `index.ts` at once.

X2 · `validate-handoff-fixtures`.

- D5 · I keep the placement and weaken my own reason. I called the scan a catcher for the handoff leaf. It reads 5 fixture files in 2 skills, 4 of them expected-invalid, and none holds `deliverable_path` (`git ls-files '.claude/skills/*/fixtures/handoffs/*.json'`). So it catches little there. Admission took no cut verdict, so this chart has no answer to delete it under. Change: the hook-guard successor gets it with this count. C's delete is the likely verdict there.
- The other two validators: none. Lean-tests lock 2a keeps them either way.

X3 · Shipped deletions and N5.

- D6 · "Hold file-deleting leaves, ship edit-only leaves first" holds the safe changes and ships the risky one. By F1 and F2 a deleted internal module reaches the consumer together with the `index.ts` that stopped importing it, so no consumer breaks. The one consumer-visible break is F3, and that is an edit to a schema, not a file deletion. Edit-then-delete also leaves a validator nothing calls, with passing tests. Change: X3 asks the operator about N5 for this chart now. If there is no answer, the leaf to hold is the satellite schema-key change, not the file deletions.

X4 · Regrowth.

- D7 · Against D's "review guidance only": the review reads `.claude/hooks/AREA.md` already, so the line is where the guidance lives. It adds no check.
- D8 · C's `class-table.ts` step is fine as upkeep, not as a requirement. An unregistered code only prints as "unlabelled" in the census (`.claude/scoreboard/census.ts`, `classify(code) ?? 'unlabelled'`). Change: the AREA line mentions it, and no leaf is refused for skipping it.

## Sources

None.
