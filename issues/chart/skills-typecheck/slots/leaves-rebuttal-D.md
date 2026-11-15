# backlog-and-leaves Q2 rebuttal: slot D

HEAD 10d79e7a75, 2026-11-14. No wrong fact and no wrong attribution of my lines found. Three points.

## R1. E2 is stronger than written, and it decides against one leaf

Point: E2 "none of the 19 failing files is in today's 131-file list" (C).

Position: I measured the wider claim today. None of the 19 is in today's list program at all, roots or imports (`--listFilesOnly` on the list command: 333 files, 0 of the 19). So until `tsconfig.skills.json` is rewritten, no command in the repo reports these errors. That is the reason L1 must carry the config: it is the fix leaf's only proof. It also weighs against C's six leaves, where L1 lands a config that nothing runs and that reports 75 errors, with four leaves waiting on it.

## R2. One leaf (A): still against

Position: A's reason is "no window". The window is small and L2 owns it. The cost of one leaf is larger: the approved block change waits on the review of 18 behavior-touching files, three of them with no test (E7), and `setup-core.ts` with 30 errors and 2 test files. A revert of the switch takes the fixes with it. I stay with two.

## R3. Open question: exclude rule in `.claude/skills/AREA.md` (C)

Position: no. The `exclude` block in `tsconfig.skills.json` is the one record. A sentence in AREA.md is a second record that drifts when a glob changes. `AREA.md:7` ("typechecks skill scripts") stays true without an edit (measured in my notes, E4).

## Now agree

- Straggler rule (B,C): a large error set found at L2's base becomes a new fix leaf, not casts. Better than my "L2 owns any error".
- Recount at the fix leaf's base (B,C): yes, the 76 is a snapshot.
