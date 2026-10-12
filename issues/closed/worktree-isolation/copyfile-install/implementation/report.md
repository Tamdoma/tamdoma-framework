# Implementation report — copyfile-install

Base: `35bd4ce02db82187c70f687f8e65d9fcc378eecf` (AKROGON_BASE)
Head: `bcecc0977` on branch `copyfile-install` (6 commits on top of base)

## Landed commits

| Commit | Unit | Content |
|---|---|---|
| `4f102aa3f` | U1 | `bunfig.toml` `[install] backend` line (verbatim, inert on bun 1.4.2), new `fixture-install/index.mjs`, new `fixture-install.test.ts`, `--backend=copyfile` flags in `migrate-to-baseline.js` + `write-profile.ts` |
| `df8c08179` | U2 | `csp-spine.test.ts` + `live-worker-proof.ts` install `site/` into a per-run root |
| `4c964344d` | U4 | six `run.js` drivers on the helper; disposal via `process.on('exit')` so `process.exit(1)` paths still clean up |
| `1d3254a97` | U3 | `emdash-kit` + `declared-surfaces` e2e specs on the helper; `seed.ts` `SEED_RECORDINGS_DIR` env override so the copied seed resolves committed recordings |
| `f1a526bfd` | A | emdash-conversion stale CSP expectation fix (see base-run section) |
| `bcecc0977` | A | AREA.md lines naming the helper |

## Key finding: bun 1.4.2 ignores `[install] backend` in bunfig.toml

Reproduced independently by U1 worker and A: `bunfig [install] backend = "copyfile"` + flagless `bun install` on home btrfs → 132+ hardlinked files; `backend = "bogus-nonsense"` installs identically with no parse error; only the `--backend` CLI flag works (0 hardlinks). The binary's parsed `[install]` keys contain no `backend`; no env equivalent exists.

Resolution (plan.md `## Implementation notes`, recorded before implementation): D1 line kept verbatim per locked design 1a; D4's committed fixture-bunfig pins replaced by flagging the two production install sites the converted callers reach (`installerFor`, `write-profile.ts`); helper installs always pass `--backend=copyfile`.

## Done-criterion proof

1. **Link count 1, no flag** — proven via the flag (criterion's no-flag phrasing unsatisfiable on bun 1.4.2; see notes): `bun install --frozen-lockfile --backend=copyfile` → `find node_modules -type f -links +1 -not -path "node_modules/bun/*"` → empty. `node_modules/bun/bin/{bun,bunx}.exe` self-links are bun-internal and excluded.
2. **Fresh root per run, absent after** — every converted caller uses `createFixtureRoot` (mkdtemp under `os.tmpdir()`, `.git` ancestor guard) with `dispose()` on every exit path (`process.on('exit')` in run.js drivers, `afterAll`/`finally` in tests and specs). Post-run `find .claude ... -name node_modules` → empty; `git status --porcelain` clean.
3. **No skip-if-exists, no in-repo node_modules** — `grep -rn "existsSync.*node_modules\|lstatSync.*node_modules" .claude` → empty; all skip/unlink blocks deleted.
4. **Added time measured** (warm cache, `bun /tmp/time-installs.mjs`, copy + install per fixture):
   csp-spine site 100 ms, mpa-navigation 138 ms, hero-small-h1 109 ms, action-activation 108 ms, lead-trigger (4 roots) 416 ms, version-migration 9 ms, motion-probe 16 ms, emdash-kit site 760 ms, declared-surfaces 94 ms.
   csp-spine baseline was 64–66 ms warm → ~35 ms added; well under the report-to-operator threshold. No fixture needs the 3b fallback.

## Commands run (representative)

- `bun run hooks:selftest` → **3508 pass / 0 fail / 234 files, 209.01 s**
- `bun run hooks:parity` → 23 pass / 0 fail
- `bun run contracts:verify` → ok (pre-existing malformed-outputs warnings in test-audit-backlink-portfolio only)
- `bun test --isolate ./.claude/hooks/tests/csp-spine.test.ts` → 18 pass (U2)
- `bun test --isolate ./.claude/hooks/tests/fixture-install.test.ts` → 4 pass (U1)
- `bun run test:mpa-navigation`, `test:lead-trigger`, `test:version-migration`, `test:e2e:hero-small-h1`, `test:e2e:action-activation`, `test:motion-probe` → all exit 0 (U4)
- `bun run test:e2e:emdash-kit` → 15 pass; `bun run test:e2e:declared-surfaces` → 5 pass (U3)
- `bun run test:e2e:emdash-conversion` → 3 pass on lane after expectation fix (was 1 failed / 2 pass before)

## Base-run record (red test with no leaf cause)

- Command: `bun run test:e2e:emdash-conversion`; leaf log: worker return-3 (1 failed/2 pass); base log: `/tmp/emdash-base-run.log`
- Base: `35bd4ce02` in detached worktree `.temp/tmp.U3yy41CFRO` (removed after), `bun install --frozen-lockfile --backend=copyfile`, same material conditions.
- Result: red at base, identical test (`e2e.spec.ts:228`, `toBeUndefined()` receiving compiled CSP header).
- Disposition: the red test's **expectation is wrong** — it contradicts committed `a7ae4099e` ("bind compiled policy into build identity and emdash worker responses"), where `pattern-emdash-worker.ts` `withCsp()` wraps every response including `/_emdash/*`. Spec assertion `2d1e1ba6e` predates it (`git merge-base --is-ancestor 2d1e1ba6e a7ae4099e` → true).
- Fix (A's own commit `f1a526bfd`): admin/manifest now assert the identical compiled header the home page returns (`toBe(homeCsp)`), comment updated. Rerun on lane: 3 pass / exit 0.
- Base worktree removed (`git worktree remove --force`); base log preserved at `/tmp/emdash-base-run.log`.

## Deliberate-break proof (standing design, not committed)

U1 pointed a `createFixtureRoot` call at a fixed in-worktree dir: the outside-repo assertion failed, and `find .claude -name node_modules` caught the in-tree install; the `.git` ancestor guard also threw on the in-tree root. Reverted; behavior verified both ways.

## Worker deviations (accepted)

- sa-3: `seed.ts` `SEED_RECORDINGS_DIR` override — required for the copied seed to reach committed recordings; default path unchanged.
- sa-4: `hero-small-h1` copies the whole `dev-build-astro` skill and symlinks `fx.root/design-create-compositions` (site imports the sibling skill's component); `motion-probe` copies `test/` and symlinks `fx.root/kit`. Both needed for out-of-fixture imports. Disposal via `process.on('exit')`.

## Known limitations

- Flagless `bun install` still hardlinks on bun 1.4.2 (inert bunfig). Repo-wide copyfile for flagless installs needs `--backend=copyfile` in `issues/config.yaml` `setup`/`checks` — operator step S1, outside leaf scope.
- Production/proof install sites outside the 3a caller list unconverted: `run-upgrade.ts:816`, `admin-emdash-fleet`, `admin-factory-update`, `dev-cf-workers-deploy`, `run-batch-lane-trace`, `run-excluded-worker-proof`, `run-docs-identity-proof`.
- `live-worker-proof.ts` verified by syntax check + identical conversion; its live Cloudflare deploy was not run (manual proof).
- `node_modules/bun/bin/*.exe` self-links persist under copyfile (bun internal).

## check.fix repair (2026-10-11, review-B F2)

`test:emdash-kit` still installed into the committed fixture: `package.json:55` ran `bun install --frozen-lockfile --cwd ./.claude/skills/dev-build-astro/test/emdash-kit/site`, leaving a fixed hardlinked node_modules between gate runs. Repaired in `d0e1b6e61`: prefix dropped; the two consumers that resolve the site's own deps (`cache-response.test.ts` `@astrojs/cloudflare` provider import, `worker-response.test.ts` createRequire/miniflare + `src/worker.ts` bundle) install `site/` into a per-run fresh root via `createFixtureRoot` and dispose in `afterAll`. Proof: `bun run test:emdash-kit` → 116 pass / 0 fail, no `site/node_modules` after, `cold-install.test.ts` still green (child run does its own fresh-root installs). `hooks:parity` + `contracts:verify` replayed green.

## F1 resolution (2026-10-11) — operator amended design + brief, S1 done

The operator reconciled the locked decision: design install-sharing 1a now reads "the install command passes `--backend=copyfile`: `setup` in issues/config.yaml carries the flag … bun 1.4.2 ignores an `[install] backend` bunfig key, so bunfig.toml carries none"; brief criterion 1 reworded to the flag form. Live `issues/config.yaml` carries `setup: bun install --frozen-lockfile --backend=copyfile` (uncommitted in the main checkout; operator-owned). Repaired in `8db7b52e6`: root `bunfig.toml` `[install]` table removed, `[test] preload` unchanged. Criterion 1 verified: current flagged worktree install → `find node_modules -type f -links +1 -not -path "node_modules/bun/*"` → empty.

### New akrogon-version defect found (not this leaf's scope)

`akrogon config` now wraps every check in `akrogon run-check -- akrogon guard ancestors && …`: `guard ancestors` walks `git toplevel` ancestors and refuses when any holds `node_modules`/`package.json`. Every leaf worktree lives under `<repo>/issues/worktrees/<slug>`, so the checkout itself is a canonical ancestor and the guard exits 1 (`ancestor /home/ivan/Work/infra/tamdoma/framework holds node_modules or package.json`) — verified in this worktree; main checkout passes. Inner commands (`hooks:parity`, `contracts:verify`, `hooks:selftest`, setup install) all pass under `run-check`'s env. The guard is akrogon-repo code outside this leaf's owned surfaces; recorded for the operator (check the worktree_root/nesting assumption in `akrogon/src/guard.ts` `offendingAncestor`).

## check.fix round 2 (2026-10-11, review-B F3)

A `Bun.build` failure in `worker-response.test.ts` leaked the installed fresh root: the file registers `afterAll` only after `await mf.ready`, and a module-scope throw after a top-level await exits before the hook exists. Probes pinned the mechanism: under `bun test`, a module-scope throw after a top-level await runs **none** of `afterAll`, `beforeExit`, `unhandledRejection` or `process.on('exit')` handlers (a sync throw without an intervening await still runs exit handlers). Repaired in `c396a6b62`:

- `worker-response.test.ts`: setup moved into `bootWorker()`; the module-scope `await bootWorker()` sits in try/catch that calls `siteFx.dispose()` before rethrowing, and an `mf.ready` failure disposes `mf` inline. `cache-response.test.ts` (same pattern via its `Bun.build`/import awaits) got the same inline dispose.
- `fixture-install/index.mjs`: the disposer is now idempotent and also registered on `process.on('exit')`, covering Node/Playwright/script callers where exit handlers do fire.
- `fixture-install.test.ts` gained the regression proof: a child `bun` process that throws at module scope after `createFixtureRoot` leaves nothing under a dedicated TMPDIR.

Proof: B's repro (syntax error injected into a copied `site/src/worker.ts`) previously left `site-XXXX/site/node_modules`; after the fix the dedicated TMPDIR holds no fixture root. Green path: `bun run test:emdash-kit` → 116 pass, `csp-spine.test.ts` → 18 pass, `fixture-install.test.ts` → 5 pass, no in-tree `node_modules`.

### Infrastructure defect still open (operator)

`akrogon guard ancestors` (now the first gate of every configured check) exits 1 in every leaf worktree — worktrees live under `<repo>/issues/worktrees/`, so the checkout itself is the offending ancestor. B proved it red at base `35bd4ce02` too (`/tmp/akrogon-1000/copyfile-install-2258dbe2ef28/tmp.PNIyEOUoIS/base-guard.log`). The guard lives in the akrogon repo, outside this leaf's surfaces; the operator must reconcile the guard with the registered `worktree_root` layout before configured checks can run in leaf worktrees.

## check.fix round 3 (2026-10-11, merge attempt a88b2ac0 M1)

`run-meta.test.mjs` copies the mpa-navigation fixture into bare scratch and runs the copied `run.js`; the relative `createFixtureRoot` import in `run.js` dies at module load there (`ERR_MODULE_NOT_FOUND` for `/_shared/libraries/fixture-install/index.mjs`), so the copied script never reached its gates and the meta-test's `gate failed: composition-coverage`/`analytics-id` assertions went red inside merge_checks `framework:verify` (`test:sb-mpa-meta`).

Repaired in `a383ab71b`: a static specifier cannot survive that layout, so `run.js` resolves the helper via `process.env.FIXTURE_INSTALL_HELPER ?? '../../../_shared/libraries/fixture-install/index.mjs'` through a dynamic import (same boundary-override shape as `SEED_RECORDINGS_DIR` in `declared-surfaces/seed.ts`), and `run-meta.test.mjs` sets the env to the real helper path for its copied child.

Proof: `node run-meta.test.mjs` → `[PASS] run-meta: corrupted run.js reports both gate failures` (was red under merge); `bun run test:mpa-navigation` → 15/15 gates pass, fresh root `mpa-navigation-z8BTjb` absent after the run, no in-tree `node_modules`.

Between this fix and B's last review, B's check.repair landed `0dbb7000f` (Chrome socket regression test), `9ec6abc5c` (launcher TMPDIR fix) and `05e58b0b6` (verify-aliases expectation updated for the F2 command change) on this branch — all green on this head.

## check.fix round 4 (2026-10-11, review-B M1 remainder + M2)

B's check.repair split M1: `aeaba2e85` strengthened the meta-test (no verifier `MODULE_NOT_FOUND`, real `ANALYTICS_ID_CONFIG_NOT_FOUND`) and `0469778e9` bound `scriptsDir` through `MPA_SCRIPTS_DIR` for the copied caller. Handed to A:

- **M1 remainder** (`b0b99ff19`): the meta-test's composition corruption removed `composition-maps/`, which ships only `.gitkeep` — `verify-composition-coverage.js` checks custom maps only when the dir exists, so removal yields zero sections and no violation; the old expectation passed falsely while module loads were failing. The corruption now plants `composition-maps/custom/bad-page.json` violating the verifier's real component-ID contract (`/^comp-[a-z0-9-]+$/` → `Section 0 invalid component ID`). Fail-before: only `gate failed: composition-coverage` missing; pass-after: both real gate failures asserted.
- **M2 replay**: exact rejected merge_checks.verify command rerun under `akrogon run-check --name verify`:
  - Command: `akrogon run-check --name verify -- sh -c 'akrogon guard ancestors && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile' && akrogon guard own-modules && sh -c 'bun run framework:verify''`
  - Rejected run: attempt `a88b2ac0`, tested base `b98039b3297d32b4b8b9b097b529e8ff11814d9c`, top `07e5d7e812b79927ae6003bac46bc1bfdd1d6f35`, exit 1 at `test:sb-mpa-meta`.
  - Rerun: base `35bd4ce02db82187c70f687f8e65d9fcc378eecf` (this leaf's base; merge-base at run time), head `b0b99ff19`, worktree `issues/worktrees/copyfile-install`. Terminal result **exit 0**: `verify-stage framework:verify:fast wall_time=183.3s exit_code=0`, `verify-stage framework:verify:core wall_time=303.3s exit_code=0`; `test:sb-mpa-meta` → `[PASS] run-meta: corrupted run.js reports both gate failures` (9.92s). Full log: `implementation/check-verify-1791704512260-2401325.log`.

## Unverified criteria

- None on the amended brief: criterion 1 proven under `--backend=copyfile` (the mechanism the reconciled design mandates); criteria 2–4 verified above.
