# cleared run ef675ede-8c1d-467e-bf50-bb3e7ddc3b98

Abandoned run: `akrogon run-check --name effort-verify -- bun run hooks:verify`, killed by the caller's 600s timeout mid-`hooks:selftest` (out log ends at selftest start; err log ends on an unrelated beforeEach timeout in `skill-invocation-guard.test.ts`).

## Discovery

- `systemctl --user list-units` — no `akrogon-run-ef675ede*` scope or guard service; the run's unit is gone.
- `ps aux | grep ef675ede` and pattern checks for `hooks:verify`/`selftest` in this worktree — no surviving processes (the akrogon-run scopes alive now belong to other leaves: ai-budgets, geo-pages-own-stem).
- `/var/tmp/akr-1000` dirs newer than the run — all `run-*` dirs belong to other suites (`akrogon-suite-2842597`, `akrogon-suite-2952791`); nothing tagged to this run.
- Worktree `.temp/` holds only `integrations/` from unrelated tests; hook-state test roots self-clean through `inTempRoot`.

## Cleanup

Nothing to clean: the systemd scope already tore down, no orphan processes, no run-owned temp dirs.

## Absence read

Re-ran `akrogon run-check --name effort-verify -- bun run hooks:verify` to completion (check-effort-verify-1795369166015-2781606.log): it finished the whole suite rather than leaving state mid-write. Its only reds were three leaf-diff assertions (fixed and committed in `d1de88893`) and two unrelated environment timeouts that reproduce on clean main. The later `akrogon verify` on `d1de8889` is green.
