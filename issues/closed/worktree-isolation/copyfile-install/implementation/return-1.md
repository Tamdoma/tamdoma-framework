# Return report — copyfile-install brief-1 (rev A)

Commit: d24bd6315064126e4281677118fa075d367e76a8 (detached HEAD)
Message: test(copyfile-install): fresh-root install helper and copyfile backend flags
5 files changed, 178 insertions(+), 2 deletions(-). Working tree clean.

## Changed files and reasons

- `bunfig.toml` — added `[install]\nbackend = "copyfile"` above the untouched `[test]` preload (AC1). Inert on bun 1.4.2; kept verbatim per locked design 1a and plan.md Implementation notes.
- `.claude/skills/_shared/libraries/fixture-install/index.mjs` (new) — `createFixtureRoot(sourceDir, { installs })` → `{ root, fixtureDir, dispose }`: mkdtemp under os.tmpdir(), .git ancestor guard, cpSync with the brief's skip sets, per-install-dir `bunfig.toml` with `auto = "disable"`, `spawnSync('bun', ['install','--backend=copyfile',(lockfile? '--frozen-lockfile')])`, argv+cwd+2KB-stderr-tail error, idempotent dispose, root removed on install failure (AC3).
- `.claude/hooks/tests/fixture-install.test.ts` (new) — selftest: fresh root outside repo, bunfig+sentinel+node_modules/typescript, frozen-lockfile happy path and mismatch path (real generated bun.lock), unresolvable package error contents, double dispose (AC4).
- `.claude/skills/dev-build-astro/scripts/migrate-to-baseline.js` — `installerFor` bun branch args `['install']` → `['install','--backend=copyfile']` (AC5).
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` — `Bun.spawnSync` args append `"--backend=copyfile"` (AC5).

## Tests run

- `bun test --isolate ./.claude/hooks/tests/fixture-install.test.ts` — 4 pass / 0 fail (final run [387ms]); `ls -d /tmp/fixture-install-src-* /tmp/*fixture-install*` → 0 leftovers.
- `rm -rf node_modules && bun install --frozen-lockfile --backend=copyfile` (under akrogon-install.lock flock) → 619 packages; `find node_modules -type f -links +1` → only `node_modules/bun/bin/{bun,bunx}.exe`; count excluding `node_modules/bun/` → 0 (AC2).
- `node .claude/skills/dev-build-astro/test/version-migration/run.js` → exit 0, all fixtures PASS incl. `version-migration: ok` (AC6).
- `export AKROGON_BASE=35bd4ce02... && flock ... 'bun install --frozen-lockfile --backend=copyfile' && bun run hooks:parity && bun run contracts:verify` → parity 23 pass / 0 fail; contracts: ok (pre-existing malformed-outputs warnings in test-audit-backlink-portfolio, unrelated).

## Deliberate-break proof (not committed)

Temporarily redirected the selftest's first `createFixtureRoot` call so mkdtemp landed at `.claude/break-*` inside the worktree (patched `fs.mkdtempSync`/`fs.existsSync` via the CJS default export; ESM namespace objects are frozen so `os.tmpdir` could not be patched). The test failed at the outside-repo assertion (`fixtureDir.startsWith(REPO_ROOT)` true → `toBe(false)`), and `find .claude -name node_modules` caught `.claude/break-YwL6Y1/fixture-install-src-i5Psow/node_modules`. Reverted; `find .claude -name node_modules` now clean. Note: the helper's own .git ancestor guard also caught the in-tree root in a first attempt (threw before install) — the guard is real, not decorative.

## Mismatch evidence (accepted; plan.md ## Implementation notes records it)

bun 1.4.2 (/usr/bin/bun) ignores `install.backend` in `bunfig.toml`:

- scratch dir, `[install] backend = "copyfile"` + `bun install` → 132 files nlink>1; `--backend=copyfile` → 0.
- `backend = "bogus"`/`"wat"` → installs with no parse or validation error; `[install] linker = "isolated"` takes effect — the table is parsed, `backend` is unmapped.
- worktree root flagless `bun install --frozen-lockfile` with the bunfig edit → 55006 nlink>1 files sharing inodes with sibling worktrees (e.g. parse5/dist/index.js inode 1661085 across 8+ worktrees).
- binary strings dump: parsed `[install]` keys (dryRun, frozenLockfile, concurrentScripts, linker, globalStore, linkWorkspacePackages, scanner, minimumReleaseAge, publicHoistPattern, hoistPattern) contain no `backend`; no env equivalent; `--backend` exists only as a CLI flag.

Resolution per revised brief: D1 line kept verbatim (inert); criterion 1 proven via the flag; D4 replaced by flagging `installerFor` and `write-profile.ts`; no committed fixture bunfigs.

## Known limitations

- Flagless `bun install` at repo/worktree root still hardlinks (inert bunfig). Repo-wide copyfile for flagless installs needs the flag in `issues/config.yaml` setup/checks — operator step S1 per plan.md Implementation notes.
- Production/proof install sites outside the 3a caller list remain unconverted: `run-upgrade.ts:816`, `admin-*`, `dev-cf-workers-deploy`, `run-batch-lane-trace`, `run-excluded-worker-proof` (plan.md records the list).
- `node_modules/bun/bin/{bun,bunx}.exe` keep nlink>1 even under `--backend=copyfile` (bun internal self-linking, 35 links each) — AC2's stated exclusion.
- Helper-written bunfig sets `auto = "disable"` verbatim per spec; its effect on `bun install` subprocesses is unverified (auto-install is a runtime feature, not an install-phase one — likely also inert, consistent with the backend finding).

## Unverified criteria

- None. AC1-AC6 verified above; `bun test` preload ran (spec-sandbox-preload.ts) and did not interfere.
