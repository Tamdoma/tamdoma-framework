# Territory map (A), written before reading map-B

U = .claude/skills/admin-factory-update/scripts/run-factory-update.ts

## Forks

F1 consumer-path recovery (forks/stop-recovery.md Q1). Row HEAD present, installed absent, incoming present (U `planUpdate`).
- a: delete the `consumer-path` refusal. Equal HEAD and incoming → nothing. Different → write + local edit, so the exit-2 stop lists it with the seed line and `--overwrite` takes it and lists it in the commit body under "Overwrote local edits:". Code: the `n !== undefined && i !== undefined` row widens to `n !== undefined`, local edit when `h === undefined || i === undefined || !entriesEqual(h, i)`; `consumer-path` leaves the `Refusal` union. Breaks later: nothing silent, Q3 stop-and-list still holds; the consumer's own bytes stay in git history (HEAD is committed). Invites: a consumer file adopted by a release becomes framework-owned from then on, which is what taking means.
- b: keep the exit-1 refusal (Q36 as written); the line names the manual step (`git rm` the path, commit, rerun). Cost: two manual steps per clash, the refusal still blocks equal bytes.
- c: a new flag only for consumer-path. Adds a flag for one row; rejected.
- A's pick: a. It deletes a refusal kind and a dead end, and the seed decision's consumer action becomes one `--overwrite` run.
F2 print once (Q2). `failBoth` (U) and the top-level catch write each stop to stdout and stderr.
- a: one stream, stdout. Fixtures assert stop text on stdout (consumer-path, check-output, reserved-marker, markerless-*); replay-consumer.ts haltNote falls back to stdout when stderr is empty. Fewest changes.
- b: one stream, stderr (clig.dev: errors and messaging go to stderr). Rewrites the stop assertions in fixtures.
- A's lean: a, decided after B's notes.

## Practitioner questions
- Does the fix reach consumers whose installed updater is old? Yes: `runReleaseRunner` re-executes the incoming release's scripts folder (U `runReleaseRunner`), so the release's planner decides.
- Does `--check` preview it? Yes, as `local-edit: <path>` (U check branch).
- Consumer-only files under the same folder (yale's renamed `admin-mini-blueprint/kit/quickref.md`) are outside the owned set ((installed ∪ incoming) ∩ (HEAD ∪ incoming)) and stay; removing them is consumer work (signpost 5a).

## Pitfalls
- P1 fixture A1/A2/B in test/consumer-path.fixtures.ts assert the old refusal; they are rewritten as the done-criterion proofs (equal → exit 0 untouched; differs → exit 2 listed, `--overwrite` exit 0 with commit body; two-release still retires).
- P2 SKILL.md "Stopped runs" and the file-ownership design text describe the refusal; SKILL.md is in the leaf, the closed design is history.
- P3 worktree clash: an untracked file at a write path with HEAD absent still refuses `file-dir-clash`; unchanged.
- P4 hook importers of U (`.claude/hooks/infrastructure/default-browser-policy.ts`) import exports; no export removed except the union member.

## Split
One standalone issue, one leaf: updater-consumer-path. No dependency.

## Operations to observe before handoff
- `bun run test:factory-update` on main (existing check the leaf's proofs ride on): free.
- The reported refusal reproduced on a fixture pair (free, local temp repos).
