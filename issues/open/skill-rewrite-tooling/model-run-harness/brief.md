# Brief: model-run-harness

## What
A command that runs one skill N times at a named framework revision, with caps, and records each run: `bun .claude/workflow/scripts/run-skill-model.ts --rev <commit> --skill <name> --input <dir> --prompt <file> --model <id> --effort <level> --runs <n> --max-usd-run <usd> --max-usd-total <usd> --timeout-s <s> --judge <command> --out <dir>`.

It consumes the permission-safe launch (`skipPermissions: false`) and the trusted consumer builder that leaf `context-acceptance` (fork-context-size) adds in `.claude/workflow/scripts/lib/session-trace.ts` and `.claude/workflow/scripts/lib/context-acceptance-consumer.ts`.

## Why
The skill-model-rewrite pilot and the high-risk skills need 3 runs before and 3 after each rewrite. The existing runners pass `--dangerously-skip-permissions`, have no time or cost cap, record no cost and only run the checked-out HEAD.

## Done-criteria
1. The launch never includes `--dangerously-skip-permissions`, puts the prompt before `--allowedTools Skill`, and passes `--max-budget-usd` from `--max-usd-run`.
2. A run longer than `--timeout-s` is killed with its whole process tree and recorded as `killed, cost unknown`. No child process remains.
3. Each run record holds revision, skill, model, effort, host version (`claude --version`), exit, result subtype, reported cost, duration, judge command, judge exit and judge output path.
4. No new run starts when recorded spend plus `--max-usd-run` would pass `--max-usd-total`. The command reports the stop.
5. The consumer is rebuilt from `--rev` (any commit, not only HEAD) at the already trusted consumer path before every run, and each run's output is copied to `--out` before the next rebuild (C). The command refuses with a named error when the path is not trusted or a live process holds the lock. A lock whose recorded pid is dead counts as free (C).
6. Each record carries a cache key: git tree hash of `.claude/` at `--rev` (covers parent, shared files and framework judges), hash of the prompt file bytes, hash of the input folder, the judge command, model, effort and host version (B,C). A request for N runs reuses only distinct completed records with that key whose launch and judge both finished, and runs the rest (B).
7. One real run of the smallest skill by eligible size from the conservation-proof 5a run set whose input the leaf can freeze, at a named revision, under these flags and the grant in readiness.yaml, writes its deliverable through the hooks and completes with a recorded cost and judge exit. The run is valid at the leaf's final commit. The implementation report names the skill, the run directory and the revision. (B,C)
