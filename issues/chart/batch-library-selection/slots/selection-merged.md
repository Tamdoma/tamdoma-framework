# Merged notes: fork selection

Merged by A, 2026-11-11, from `selection-A.md` and `selection-B.md`. Tags name the slots that wrote the point. HEAD `a791482f02`.

## Q1. Source of the list

- 1a (A,B): the parent map for the subroutines the batch's unit types and repair kinds select, plus the parent's always set. `batch.libraries` is deleted. Reason: one source for one fact, restoring operator lock 9a, and the fix is a deletion. Cost: the existing disagreements must be reconciled first and the readers of the deleted key migrated.
- 1b rejected (A,B): keeps the drift and adds a registry per worker, against the single-map lock.
- 1c rejected (A,B): leaves the disagreement with the lock and the unused check-worker input.
- Bound detail (B): a repair that also carries a unit type selects both subroutines. Keep that union, deduplicated in encounter order. A batch with no units, as the shared size probe sends, gets the always set and never the parent's full-mode list.
- Evidence: operator, `issues/closed/skill-lane-rebuild/skill-injection/injector-and-routes/design.md` decisions 9a and 11c, read 2026-11-11 (A,B). Better-than-training, `context-build.ts` `buildContext`, `batch-size-fit.ts` `fitSlot`, `replay-injection.sh`, read 2026-11-11 (A,B).
- Pitfalls: a replay copy of the old branch would leave two algorithms, removed by making `replay-injection.sh` follow the surviving rule (A,B). The fat-library fixture must move its file to a parent entry so the overflow test still loads it (B). A subroutine with no parent entry prints no library, which equals today's empty lists and stays valid (A,B). Old guidance could bring the key back, removed by deleting it from the type (A). No authoring text teaches the key today: a repo search found it only in the builder, the replay script, one test and one fixture (A).

## Q2. Which list wins

- 2a (A,B): for the five dev-build-astro subroutines no route names, the parent entry becomes what the worker prints today. The existing entries stand for `targeted/apply-site-annotations` and the three check subroutines. Reason: today's worker text is the tested one and no run changes. Cost: explicit parent-map edits and one inventory line.
- 2b rejected (A,B): drops the fidelity library the assemble worker's Work section requires, drops prohibitions against fork-context-size, grows extraction by 8,469 bytes, adds Tailwind to a repair.
- 2c rejected (A,B): keeps 33,040 unused bytes on two of three check workers and would widen entries a non-batch route also reads.
- Bound detail (B): the Astro quickref stays in the always set. The other files go into the entries in today's order, so the text does not change. `html-artifact-fidelity.md` must be added to the parent's library inventory when an entry names it, or the map scanner rejects it.
- What changes (A,B): the `universal` and `quality-criteria` check workers lose six rule packs. A site-annotations repair without a page unit type gets the set the non-batch route already uses. With a page unit type the union still prints today's libraries, so no per-kind saving is promised (B).
- Evidence: free renders 2026-11-11 of the recorded assemble handoff (9 library sections) and extract handoff (2 library sections) (A). Route membership enumerated from the dev-build-astro frontmatter (A,B). `scan-context-loading.ts` `validateConditional`, and its `--check` passing today (A,B).
- Pitfalls: a recording goes stale unnoticed, removed by a done-criterion that the recorded assemble and extract handoffs render the same library sections in the same order before and after (A,B). The map coverage file goes stale, removed by regenerating it in the leaf (A,B). The five entries describe the batch job, so a future route for one of them inherits the same entry (B).

## Q3. Category-rules packs

- 3a (A,B): all six stay. One pack by category is recorded only. Reason: the category is not carried in the handoff, and the check worker's Work section forbids reading library files. Cost: one check worker in three keeps 33,040 bytes.
- 3b rejected (A,B): moves loading into worker reads and leaves category transport unproven.
- Pitfall (B): a mixed batch holding a category-rules unit still prints six packs. Measure whole handoffs.

## Q4. Proof and measurement

- 4a (A): free renders before and after, byte change recorded, no model call. Reason: the change is which sections are printed, and a render shows that exactly. The two check subroutines never name a rule pack. If a pack was helping by accident, one parent entry restores it. Cost: no live proof and no billed-token figure.
- 4b (B): 4a plus one paid check-worker run without packs, with a seeded defect and a valid variation, judged independently. Reason: evidence about the changed worker's behavior, not only the selection. Cost: one paid run, named to the operator first. B notes one case does not prove every check job and that 4b still gives no token saving, only the candidate's usage.
- Both (A,B): the token saving is not measured by either option. Bytes are. A fair token figure needs a comparable paid baseline.
- Bound detail (B): no test-check-batch handoff exists in the fixtures, so the check render needs a handoff the leaf's own test builds.
- Pitfalls (B): check the kept assemble and extract content and order, the removed packs, the kept category packs, mixed unions and the moved fat-library case. Do not pin exact prompt hashes or add a prose-format blocker. Do not derive tokens from bytes.

## Open questions

- Whether "the token saving measured" in the working statement is met by bytes. (B) A: the Destination now says the byte change is recorded.
- Whether the chart is worth a leaf. (A) Both maps answer yes for the deleted second list, not for the tokens.

## Where the slots differ

- Q4 only: A picks 4a, B picks 4b.
