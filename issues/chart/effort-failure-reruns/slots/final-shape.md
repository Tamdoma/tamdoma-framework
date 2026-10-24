# Proposed final shape after rebuttals (A)

Accepted from rebuttals: C X1-X4 verified at `normalize.ts:69-71`, `repair-3.md:5-10`, `pretool-skill.ts:147-166`, `posttool-skill.ts:240-241`, `skill-completion.ts:217`. A's earlier trace was wrong. B 1 (prove a real advance) and B 2 (reconcile wording) accepted.
New A fact: 14 pinned fork skills are positional (all admin-*, frontmatter `context: fork` + `argument-kind: positional`), so the positional hole is live, not theoretical. The record-less verified branch (`pretool-skill.ts:147-166`) also runs for handoff skills whose dispatch record is pruned or already claimed, and it clears nothing.

## Fork 1: admit when the spawn reruns at least one open pinned mismatch (unchanged).

## Fork 2 (changed): one rerun identity, keyed on the skill's argument kind, used by admission and by every verified clear
- Predicate on (failure, skill, phase, handoff path): skill equal case-insensitive; phase equal; for a skill whose registry `argumentKind` is `handoff`, a failure with a non-null path matches only an equal `normalizeRepoRelative` path (a null rerun path does not match); a null failure path matches any; for any other argument kind the path is not compared (positional identity is skill + phase, per repair-3 and design.md:102).
- Admission (`verification-gate-failure.ts`) and `clearMatchingEffortFailures` both call it.
- The record-less verified branch in `pretool-skill.ts` reconcileOneInline clears matching failures through the same clear (its own dispatch id plus matches), so positional reruns and pruned/claimed handoff dispatches clear.
- No writer change and no state migration: legacy raw-args positional entries match by argument kind.
- `no-model-request` clearing stays off route (C D4).
- Rejected: 2b normalize-only in clearing (leaves positional and record-less never-cleared); writer-side null storage (C X1 alternative): needs a legacy-entry rule anyway, argument kind gives it without a migration.

## Fork 3 proof (adds B 1 and C X4)
Real temp hook state through the rule, completeDispatch, the record-less reconcile branch, and one real phase advance:
1. two pinned mismatches, same skill/phase, different handoffs: rerun of each admitted; unrelated spawn and same-skill third handoff blocked;
2. mismatches on two skills: rerun of one admitted;
3. a verified handoff rerun under a new dispatch id with a different path spelling clears only its entry; a mismatch rerun keeps it;
4. a positional pinned mismatch stored with raw args: a rerun of the same skill/phase is admitted and its verified record-less completion clears it (replaces nothing; the test at effort-failures.test.ts:278 stays);
5. a handoff rerun whose dispatch record is already claimed clears through the record-less branch;
6. after both #324-shape reruns, phase advance succeeds through the existing replay pattern (`phase-advance-replays.test.ts`), with the remaining entry refused after the first.
Red first on main where a criterion is a bug. No live run.
