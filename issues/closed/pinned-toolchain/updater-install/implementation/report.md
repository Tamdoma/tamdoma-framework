# Implementation report: updater-install

Base: `07d7438ba6` (origin/main at refresh; fetch moved only `origin/release`, branch already up to date — no rebase moves). Committed head: `25b9ba5ad3f090dc8980720babc44c53b1b164c1`.

Run mode: serial-solo — the final plan holds one product unit in wave 3, so `implement: subagents` still means A implements directly (no workers, no worker worktrees, no grants drawn).

## Changed files

- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (`25b9ba5ad`): `runInstall` removes `<cwd>/node_modules` (`rmSync` recursive+force), spawns `bun install --frozen-lockfile` without `--ignore-scripts` (the manifest's `trustedDependencies` is the allow-list per D1), and removes `node_modules` again on spawn error or non-zero exit before the existing `failBoth(... + RECOVERY_COMMAND, 1)` (D2). `needsInstall`, staging, spawn env, `buildStagedLock` untouched (D3).
- Test files committed earlier in `cb0af2c1a` during plan.synthesis: `test/root-registry.ts` (`pkgExtras`, `drop`, byte-stable re-add), plus `install-scripts.fixtures.ts`, `install-failure-equal-lock.fixtures.ts`, `install-failure-differing-lock.fixtures.ts`.

## Commands run and results

All through `akrogon run-check`; logs under `implementation/check-*.log` with `capture-*` pairs beside them.

- `check impl-c12: 0` — `bun .claude/skills/admin-factory-update/test/install-scripts.fixtures.ts` on `25b9ba5ad` → `install-scripts-ok`. Proves criteria 1, 2, 3.
- `check impl-c4-equal: 0` — `bun .claude/skills/admin-factory-update/test/install-failure-equal-lock.fixtures.ts` on `25b9ba5ad` → `install-failure-equal-lock-ok`. Proves criterion 4 (equal lock, install ran because node_modules absent).
- `check impl-c4-differs: 0` — `bun .claude/skills/admin-factory-update/test/install-failure-differing-lock.fixtures.ts` on `25b9ba5ad` → `install-failure-differing-lock-ok`. Proves criterion 4 (differing lock).
- `akrogon verify` on `25b9ba5ad` → `verify leaf 25b9ba5ad3f090dc8980720babc44c53b1b164c1: green`. Configured `checks` = `cheap` only; `merge_checks` runs at merge, not here.

Red evidence from planning (recorded in plan.md): criterion-1 red `check c12-scripts: 1`, criterion-2 break `check c2-break2: 1` (--force keeps dropped package), criterion-3 break `check c3-break: 1` (unconditional install), criterion-4 reds `check c4-equal: 1`, `check c4-differs: 1`, breaks `check c4-break-equal: 1`, `check c4-break-differs: 1`. Helper regression `check helper-install: 0`, `check helper-root-lock: 0`.

## Done-criteria → proof map

1. Trusted package's install-script output exists after update — `install-scripts.fixtures.ts` first case (`postinstall-ran` absent before, present after). Green, `impl-c12`.
2. Dropped package absent from `node_modules` and `.bin` — same file (`legacy-bin` + `.bin/legacy-bin` gone). Green, `impl-c12`.
3. Equal lock + `node_modules` present → no install — same file second case (`postinstall-ran` deleted pre-run stays absent, sentinel survives). Green, `impl-c12`.
4. Failed install: exit 1 + recovery line + marker unwritten + `node_modules` absent; rerun installs — green in both cases, `impl-c4-equal` and `impl-c4-differs`.

## Limitations / unverified

- Running the updater with `cwd` inside the framework source checkout removes the developer's `node_modules` like any unadopted consumer — consistent with the markerless-adoption contract; plan records it as a limitation, no guard added.
- The spawn-error (`result.error`) failure path removes `node_modules` too; no criterion names it, untested per standing design.
- No doc changes: plan's checklist found no doc naming the install step.
