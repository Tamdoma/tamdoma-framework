# Brief: area-selector

## What
Add `bun run test:changed`, which selects area suites by folder ownership. It requires `AKROGON_BASE`, collects changed paths from `git diff --name-only "$AKROGON_BASE"` plus untracked files, and runs every area script whose owned folder holds a changed path. A changed path outside every owned folder runs every area script. Area scripts are the `bun run <name>` steps reached from `framework:verify` that are not reached from `framework:verify:fast`. This consumes the `framework:verify:fast` alias that verify-aliases produces, so this leaf waits on verify-aliases. Ownership comes from the `.claude/skills/<skill>/` folder in each script's command, and a hand-written list covers scripts that name several skills or none. `test:changed` refuses with a non-zero exit, naming the script, when any area script has no owner. Selected scripts run with `bun run --sequential --no-exit-on-error` so every failure shows.

## Why
#115: `test_changed` asserts `AKROGON_BASE` but selects no area suite, so workers only see their own area's breaks at merge.

## Done-criteria
1. A test this leaf adds: a change under `.claude/skills/dev-cf-workers-deploy/` selects only scripts owned by that folder.
2. A test this leaf adds: a change under `.claude/skills/_shared/`, in `package.json` or in `bun.lock` selects every area script.
3. A test this leaf adds: an area script with no owner makes `test:changed` exit non-zero and name it.
4. A test this leaf adds: unset `AKROGON_BASE` exits non-zero. Uncommitted and untracked changes are selected.
5. A test this leaf adds: with two selected scripts failing, output names both and the exit is non-zero.
6. `bun run contracts:verify` and `bun run hooks:parity` pass.
