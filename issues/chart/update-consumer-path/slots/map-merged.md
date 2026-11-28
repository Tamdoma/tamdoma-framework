# Merged map (A, B) — also the merged fork notes for forks/stop-recovery.md

B's notes are map-B F1-F3, written blind before any A text was shared; A's are map-A F1-F2.

## Q1 consumer-path recovery (row HEAD present, installed absent, incoming present)
- 1a (A,B): delete the `consumer-path` refusal; a differing entry becomes write + local edit, so the exit-2 stop lists it with the seed line, `--overwrite` takes it and the commit body lists it under "Overwrote local edits:". `consumer-path` leaves the `Refusal` union. Cost: re-decides Q36's `--overwrite` bar; a reflexive `--overwrite` replaces a consumer file at a newly claimed path, kept in git history because HEAD is committed (A,B).
- 1b (A,B): keep the exit-1 refusal, its line names `git rm`, commit, rerun. Cost: the two-step friction #932 hit, then a second stop for sibling edits (B); advice incomplete when the folder holds extra files (B).
- 1c (A,B): a separate flag for consumer-path. Cost: a flag per refusal kind; two flags for the #932 case (B). Rejected by both.
- Invariant after 1a (B): with a marker, a write is a local edit iff HEAD differs from the installed baseline (absent when unshipped).

## Q2 byte-identical consumer path
- 2a (B; A's map row "equal → nothing"): no operation, no local edit. Matches markerless `planUpdate` and root-files `planPackage` (B). Cost: ownership passes to the framework silently; a later retiring release removes it, already accepted in consumer-path.fixtures.ts case B (B).
- 2b (B): exit-2 stop with nothing to overwrite. Cost: a commit-body entry for zero changed bytes.

## Q3 one stream for stop text (`failBoth` and the top-level catch)
- 3a stderr only for non-zero exits, stdout for exit 0 (B pick). Matches clig.dev and sibling scripts in the skill (`schema-producer-gate.ts`, `print-framework-block.ts`, B); keeps `err=` + stderr diagnostics in ~40 fixtures (B). Cost: mechanical migration of stop assertions from stdout to stderr across test/ including framework-history/ and replay-consumer.ts `runAdoption` (B).
- 3b split by exit code (B): rejected, two stream rules.
- 3c stdout only (A's lean): zero assertion changes, replay haltNote falls back to stdout (A). Cost: unexpected-failure diagnostics that print stderr go blank (B).
- 3d TTY gating (B): rejected, agent shells have no TTY so the bug stays where it was reported.

## Pitfalls and what removes each
- Missing the top-level catch (B): both routes covered by one criterion asserting single-stream output on exit 1 and exit 2.
- Weakening markerless `unmatched-overlap` (#781) or untracked `file-dir-clash` (B): only the marked branch changes; existing fixtures `markerless-consumer-authored`, `clashes` stay green.
- Uncommitted edits at a newly writable path (B Q3): the existing `dirty` refusal in `refuseWorktreeClashes` catches it; one done-criterion proves it for this row.
- Self-handoff (B): changes stay in scripts/ with node builtins (signpost hard limit).
- SKILL.md and `write-lane-reachability.test.ts` (B): SKILL.md "Stopped runs" updated in the leaf.

## Points where slots differ
- Q3: A leaned stdout (fewest test edits), B picks stderr (convention, diagnostics).

## Open questions
- Distinct marker for newly claimed paths in the exit-2 list (B Q2): A's view, one uniform list.
- Gitlink at a consumer path (B Q4, low confidence): rare, recorded only.

## Observations (A, 2026-11-26, HEAD 5c6a01bc14, bun 1.4.5)
- `bun run test:factory-update`: exit 0, 65 passed, 1m36s.
- Fixture-harness repro (custom/p.md differs): exit 1 with and without `--overwrite`; stdout and stderr each hold `refusal: custom/p.md consumer-path`.
