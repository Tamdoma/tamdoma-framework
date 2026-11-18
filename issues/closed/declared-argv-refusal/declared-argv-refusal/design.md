# Design: declared-argv-refusal

## Binding decisions, verbatim

From issues/chart/test-proof-integrity/forks/declared-argv.md, `## Taken` (A's pick under full autopilot):

Binding decisions: refusal on the selected case, in both named and inferred selection, naming case, declared and recorded argv (E); a drifted declaration of another case does not block unrelated calls. Stated limit: a literal broadened into a slot still matches its recording (B R5).

Reason: signpost 3a (the reader that already loads both files refuses at the point of use) and B's false-pass probe. Foreclosed: capture-owned pattern copy (adds a third copy across 53 files).

Leaf-review corrections: `.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.ts:55-60` catches a thrown replay error, treats `error.message.includes("ambiguous")` as retryable and replays `select.default`. The refusal must not match that retry, by distinct error identity or by the wrapper testing identity instead of text (E). Criterion 2 rests on the named suites plus the static all-declaration check, since the refusal fires only on a mismatch. Held disagreement: B asked for a one-off replay of every committed pair by name. Not adopted, because the static check proves the same no-refusal property more cheaply. (A,B,C,D,E)

Exclusions: no change to the recording format or to capture; no new permanent declaration scanner.

Standing design: /home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md. Interpretation: the refusal lives where `recording-replay.ts` already reads `decl?.argv ?? found.json.argv` and calls `patternMatches`; no second matcher. One good case, one broken case. The `learnings/LESSONS.md` line for `learnings/history/2026-10-16-cases-json-argv-drift.md` is removed, and the history file gets `Applied <date> by <commit>: replay refuses a declaration that does not match its recording`. Every replay goes through this reader, so the Retire clause is met for the drift the lesson names. The stated limit above stays.

## Leaf architecture

- Owned: the recording-replay module (`recording-replay.ts`; the plan names its path at base) and its test; `.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.ts` only if the retry must test error identity; `learnings/LESSONS.md` one line and one history file. (A,E)
- `recording-replay.ts:143-173` writes file targets, so a probe never points a replay at a recorded host path (B).
- Pitfall: `learnings/LESSONS.md` uses `merge=union`. The merge seat checks the removed line stays absent after the rebase (D, low confidence).
