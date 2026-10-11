# Design: copyfile-install

## Binding decisions, verbatim

### install-sharing (forks/install-sharing.md, Taken)
- 2a: no cache lock and no per-worktree cache. Cache identity is pinned explicitly in outside-inputs. Operator, 2026-10-10.
- 1a: the install command passes `--backend=copyfile`: `setup` in issues/config.yaml carries the flag, covering the root checkout and every worktree. bun 1.4.2 ignores an `[install] backend` bunfig key, so bunfig.toml carries none. Operator, 2026-10-11, reconciling the original bunfig form. The shared fixture-install helper (binary-boundary 3a) passes `--backend=copyfile` for roots outside the repo. Existing hardlinked installs are recreated: root once, worktrees at their move (migration done-criterion). Operator asked whether this duplicates data; the btrfs probe above shows 0 B exclusive. Cost about 0.05 s per install. Operator, 2026-10-10.
- Foreclosed: 1b, 2b, 2c, isolated linker, symlink backend, global virtual store.

### binary-boundary 3a (forks/binary-boundary.md, Taken)
3. 3a: every test that installs or removes packages does so in a fresh root it creates for that run and deletes after: C8 plus csp-spine (csp-spine.test.ts:255-265, live-worker-proof.ts:434-438), emdash-kit e2e.spec.ts:180-183,249-252, and the mpa-navigation, hero-small-h1, action-activation, lead-trigger and motion-probe run.js fixtures. The skip-if-node_modules-exists pattern goes away. Done-criterion: the added time per converted fixture is measured and recorded (csp-spine baseline 64-66 ms warm, A 2026-10-10); a fixture found slow is raised to the operator with 3b (lockfile-fingerprint reinstall) as the fallback for that fixture only. Existing fixed fixture node_modules folders are removed by the change. Foreclosed: 3c C8 only, top-level node_modules snapshot sensor.

### Exclusions
- C8 itself (binary-boundary 2a) belongs to root-influence. It links sharp into its own root and does not install, so it does not use this helper.
- Recreating the root checkout's install is operator step S3. Recreating worktree installs happens at their move (akrogon worktree-reconciler). Adding `--backend=copyfile` to `setup` in issues/config.yaml is operator step S1, done by the operator 2026-10-11.
- The cache identity pin and the constructed check env belong to akrogon check-env.
- Fresh roots go under os.tmpdir(). Inside an akrogon check that is the per-run TMPDIR (akrogon check-env), which akrogon removes after the run.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md
- Cheapest sufficient test: the link-count check is one install of a tiny package. Fixture behavior is proven by the fixtures' own existing runs going green from a fresh root, not by new mocks.
- New behavior shows one deliberate break turning its test red: point the helper at a fixed folder once and show the absence check fail.
- No vanity tests: no test that only re-reads bunfig text.

## Leaf architecture
Owned surfaces:
- `bunfig.toml` (add the `[install]` table, keep `[test] preload`).
- One new shared helper next to the existing test harness (`.claude/hooks/tests/harness/` or `.claude/skills/_shared/libraries/`), exporting a single function that takes a source fixture dir and returns the fresh root path plus a disposer. It copies the fixture's package.json, its bun.lock when present, and the files the fixture needs into `mkdtemp(os.tmpdir())`, runs `bun install --backend=copyfile` there, with `--frozen-lockfile` only when a bun.lock was copied (B), with `[install] auto = "disable"` in that root's bunfig, and removes the root in the disposer.
- Callers: `.claude/hooks/tests/csp-spine.test.ts`, `.claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts`, `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts`, `.claude/skills/dev-build-astro/test/declared-surfaces/e2e.spec.ts`, `.claude/skills/dev-build-emdash/test/e2e.spec.ts`, and run.js under `.claude/skills/dev-build-astro/test/{mpa-navigation,hero-small-h1,action-activation,lead-trigger,version-migration}/` and `.claude/skills/test-audit-design-impeccable/test/motion-probe/`. The implementer confirms which of these install today and converts exactly those.
- Removal of the fixed node_modules folders under those fixture dirs.
Interfaces: the helper's function is the only install entry for tests. Failure to install throws with the command, cwd and stderr.
