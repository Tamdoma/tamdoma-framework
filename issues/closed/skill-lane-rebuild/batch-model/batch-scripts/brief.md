# Brief: batch-scripts

## What
Four shared scripts under `.claude/skills/_shared/scripts/`: make-batch-handoffs.sh writes one handoff per contiguous batch from a manifest and batch assignments; make-repair-handoffs.sh does the same from a gate's `repairs` block; sync-manifest.sh takes one argument and marks units complete from files on disk; probe-fork-concurrency.sh measures how many forks run at once, including a nested dispatcher case, and prints a line for LESSONS.md.

## Why
The website repo needed these scripts to make batch dispatch a two-command operation. On main only write-content/scripts/sync-manifest.sh exists, it takes two arguments, and a wrong second argument once reset 188 units to pending (F10).

## Done-criteria
1. `make-batch-handoffs.sh <manifest> <batch-assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill>` writes one valid handoff JSON per batch in the handoff-contract-slim shape, units carrying unit_id, unit_type, path and any per-unit keys the manifest holds. Objective text is passed through the environment, not `awk -v`. Verified with `validate-handoff.ts` on a fixture manifest.
2. `make-repair-handoffs.sh <repairs-yaml-or-json> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill>` writes handoffs whose units carry `repair: {kind, items}` and no spec path. A batch handoff may mix full and repair units.
3. `sync-manifest.sh <manifest>` derives the output dir from the manifest's own directory (or a `output_dir` key inside it), marks a unit complete when its file exists, pending otherwise, never in_progress. A fixture test asserts a wrong extra argument is rejected.
4. `probe-fork-concurrency.sh` dispatches N trivial forked probe skills in one message, records start and end timestamps per fork, and reports the observed concurrency. It also dispatches two dispatcher forks that each fork two workers and reports whether more than 2 ran at once. The result line format is `fork-concurrency <date> <claude-code-version> flat=<n> nested=<n>`, appended to `learnings/LESSONS.md` by the operator. The first run's result is recorded in this leaf's log.
5. write-content/scripts/sync-manifest.sh is removed and write-content references the shared script.
6. bun run hooks:selftest, bun run hooks:parity and bun run contracts:verify all exit 0 on the leaf branch.
