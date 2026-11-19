# Report: pages-wrangler-home (slot A, implement)

## Base and head

- Refresh 1 (pass open): base `e2592cf56` → `0b8ae046a`; prior head `4134bec2c` → `6875bf319` (test commit `3b176b528` + learnings `1e81bf89b` replayed cleanly).
- Refresh 2 (after last unit): base `0b8ae046a` → `a7062d76d`; head `8ede89b9f` → `c410deed4` — all 7 leaf commits replayed cleanly.
- Committed head: `c410deed4` on `pages-wrangler-home` over `a7062d76d` (`origin/main` at last refresh).
- Verify receipt: `verify leaf c410deed46ce3502e7dc03870cd0f3f0a411dbf2: green`.

## Changed files and reasons

Leaf branch diff vs base `a7062d76d`:

- `.claude/tools/pages-wrangler/package.json` + `bun.lock` (new) — dedicated install root pinning `wrangler` exactly `4.54.0` (D1).
- `package.json`, `bun.lock` — root `devDependencies.wrangler` removed; lockfile regenerated, wrangler closure dropped (D1). Incidental churn in the regenerated lock: version bumps where remaining packages required newer versions.
- `.claude/skills/_shared/libraries/wrangler-bin.ts` — `pagesWranglerRoot(root)` added; `wranglerRoot()` = env-as-is ?? `pagesWranglerRoot(repoRoot())`; header rewritten for the two lanes (D2). Import switched to `path.join` style; `wranglerBin`/`resolveWrangler` signatures unchanged.
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` — `WRANGLER_NOT_INSTALLED` and version-mismatch halts name `bun install --frozen-lockfile --cwd <wranglerRoot()>`; spawn comment names the tool path (D3).
- `.claude/workflow/scripts/run-satellite-update-replay.ts` — `seamFromState`, all four live-wrangler functions and their bin constants retargeted to `pagesWranglerRoot(consumerRoot)`; `materialize` exported, gains `consumerOptions` pass-through and a `bun install --frozen-lockfile --cwd <toolRoot>` step before the seam call, `installOfflineCloudflare` gets the tool root; `applyConsumerEnv` exported and strips `TAMDOMA_WRANGLER_ROOT` (D4).
- Test side (committed `e8b126b5f` before product code, plus correction `cc52791e7`): `site-fixture.ts`/`network-fixture.ts` retargeted to the tool `.bin` + shared helpers; `deploy-core.test.ts` new env-unset/real-install/`--cwd`-message cases; `network-deploy.test.ts` root-`.bin` decoy case; `run-satellite-update-replay.test.ts` `fakeConsumer` retarget + `materialize`/`applyConsumerEnv` tests; `project-wrangler.fixtures.ts` rewritten to the C1/C4/C6 flow; `wrangler-removed.fixtures.ts` new for C2 (D5–D7).
- `.claude/skills/AREA.md:16`, `.claude/skills/admin-factory-update/SKILL.md` — tool-path line corrected for both lanes; recovery sentence added after `## Stopped runs` (D8).
- `learnings/LESSONS.md` + `learnings/history/2026-11-18-publish-release-reads-main-not-checkout.md` — lesson: `publishRelease` builds from `refs/heads/main`, not the checkout.

A's test correction (allowed exception): `cc52791e7` — `packSyntheticWrangler` wrote `bin/wrangler.js` without creating `bin/` (ENOENT in fixture setup, surfaced by worker U3's mismatch). `mkdirSync(packDir/bin)`; no assertion changed; `Test-Change:` trailer cites the real output.

## Worker returns (folded)

- U1 `19328e91e` → lane `a9b020ae8`: tool folder + resolver. Report: all ACs except `hooks:typecheck` (expected red on pending U3 exports; green after U3). Nameless manifest accepted — no `name` field needed.
- U2 `0984c1e3` → lane `ba37e7259`: runner halts + comment. 94 deploy/network tests + skills:typecheck green.
- U3 `bed172ef` → lane `23e41cc93`: replay retarget + exports + env strip. Mismatch on the planned test's fixture bug (ENOENT, reproduced); A corrected the test (`cc52791e7`); product commit kept — all other new tests green on arrival.
- U4 `47bc3517` → lane `c410deed4`: docs only; AREA.md stays 40 lines.
- Grant count lines: no worker ran a paid-session command; each worker's count = 0.

## Commands run (proofs, on committed head `c410deed4` unless noted)

- `check cheap: 0` — `implementation/check-cheap-1795038839020-1120438.log`. Configured checks command (flock install + own-modules + `framework:verify:cheap`), ~3.5 min.
- `check pages-deploy-c3: 0` — `implementation/check-pages-deploy-c3-1795038870231-1197100.log`. C3: 105 tests across deploy-core/network-deploy/shutdown-core, including env-unset tool resolution, `--cwd` halt texts, real-install case, root-`.bin` decoy, wranglerless PATH. ~19 s.
- `check update-replay-c5: 0` — `implementation/check-update-replay-c5-1795038873632-1223645.log`. C5: 36 tests incl. materialize seam/decoy/sentinel + env strip. <1 s test time.
- `check workers-c7: 0` — `implementation/check-workers-c7-1795039109890-1224704.log`. C7: 624 tests, workers lane untouched. ~4 min.
- `check wrangler-home-final: 0` — `implementation/check-wrangler-home-final-1795039385250-1384016.log`. C1+C4+C6-scratch: `consumer-updated-ok release=dcefda8f` (exit 0, `^4.125.0` retained), `tool-preflight-recovery-ok version=4.54.0` (halt names `--cwd` command → run from outside → real pin → site `wrangler.js` byte-identical → second `--check` exit 0), scratch scans green. ~9 min, run `d6047570`.
- `check wrangler-removed-final: 0` — `implementation/check-wrangler-removed-final-1795039399181-1470970.log`. C2: `wrangler-removed-ok` — `--check` exit 0, `removed=dep.wrangler` on the shared package.json line. ~1 min, run `5491a410`.
- `check cf-pages-suite: 0` — `implementation/check-cf-pages-suite-1795039448877-1475041.log`. C6 first half: 231 tests, 12 files. ~34 s.
- `check factory-update-suite: 0` — `implementation/check-factory-update-suite-1795039839112-1485538.log`. C6 second half: 60 fixtures pass, incl. both leaf fixtures in-suite. ~7 min.
- `akrogon verify` — `verify leaf c410deed4: green` (fresh-checkout `checks` + frozen-path guard).
- Mid-pass run-checks from workers: `u1-*` (tool install, root install, version, typecheck), `u2-deploy/u2-network/u2-typecheck`, `u3-replay` (1 fail = the corrected fixture), `u3-replay-fix: 0`, `u3-typecheck: 0` — logs under `implementation/`.

## Criterion proof map

- C1 (update exit 0, own spec kept): `wrangler-home-final` `consumer-updated-ok`.
- C2 (`removed=dep.wrangler`, exit 0): `wrangler-removed-final` `wrangler-removed-ok`.
- C3 (tool-folder-only resolution, `--cwd` messages, real install): `pages-deploy-c3`.
- C4 (named recovery installs real pin, site binary byte-identical, second `--check` exit 0): `wrangler-home-final` `tool-preflight-recovery-ok`.
- C5 (replay seam/live/decoy/sentinel at tool binary, env stripped): `update-replay-c5`.
- C6 (kept suites green, scratch scans clean): `cf-pages-suite`, `factory-update-suite`, `wrangler-home-final` scratch half.
- C7 (workers lane unchanged): `workers-c7` 624 tests; `git diff` of the workers tree = empty.

## Known limitations / unverified criteria

- None unverified. All seven done-criteria have green proof on `c410deed4`.
- `installLiveKillShim`'s shim SOURCE (`consumerRoot/.claude/workflow/scripts/fixtures/wrangler-kill-shim.sh`) is inside `CONSUMER_EXCLUDED_DIRS`, so archived consumers never carry it — the live kill-shim stage has not run since `9646c4ba8` introduced the copy. Pre-existing, recorded for review in `plan.md`; the leaf only moved the destination per design.
- Root `node_modules/wrangler` from the pre-change install may linger locally; it is no longer in `package.json`/`bun.lock` and not a diff member.

## Implementation notes

- The tool manifest carries no `name` field — `bun install` accepts the nameless manifest (verified by U1), so the folder stays a pure install root.
- Lockfile regeneration produced incidental version bumps (`acorn`, `path-to-regexp`) required by remaining packages — kept as `bun install --lockfile-only` emitted them; the alternative hand-edit would diverge from what any future regen produces.

## check.fix — F1 repair (2026-11-18)

B's F1: `test:cf-pages-deploy` was red under criterion 6's `.claude/tools`-absent condition because the real-install case read the shipped tool manifest+lock from the checkout (`check review-b-c6-tools-absent: 1`, 230 pass / 1 ENOENT fail).

Proof-command correction record (plan.synthesis rule) for criterion 6's Pages-suite conjunct:

- Old proof input: the real-install case in `deploy-core.test.ts` copied the shipped `.claude/tools/pages-wrangler/{package.json,bun.lock}` into the fixture, making the suite depend on the shipped folder — red under the named condition.
- New proof input (`89cc472da`/replayed): the case writes the exact pin manifest and generates `bun.lock` via `bun install --lockfile-only` in the fixture root, then runs the literal named command `bun install --frozen-lockfile --cwd <toolDir>` from another directory and probes `4.54.0` under a wrangler-free PATH. Same tests and cases run; the install-command assertion is unchanged; a break of the `--cwd` resolution still fails it.
- The shipped manifest+lock's own frozen install stays proven — by criterion 4's consumer fixture (`wrangler-home-final`), which runs the named command against the tool folder of a real published release.
- Resolved C6 condition, recorded from evidence (second round): the absent condition means `.claude/tools` deleted from the caller's *working copy* while the git revision — and therefore the release the fixtures publish — stays intact (`cloneSharedFramework` clones git objects, `publishFixtureRelease` builds from the clone's `main` ref). Under that condition: `test:cf-pages-deploy` exits 0 (`check c6-absent-pages-final: 0`, 231 tests) and `test:factory-update` exits 0 with all 60 fixtures green (`check c6-absent-factory-v2: 0`). The earlier `check c6-absent-factory-final: 1` run was an over-strong condition — it deleted the files from the release input too (committed deletion), and `project-wrangler` correctly rejected that different release. Retracted the earlier claim that the factory failure was expected.

check.fix commands run on committed head `89cc472da` (rebased onto `1f1bd84c6`):

- `check c6-absent-factory-v2: 0` — `implementation/check-c6-absent-factory-v2-1795042451670-3029647.log`: `bun run test:factory-update` in a clone of `89cc472da` with `.claude/tools` deleted from the working copy only — 60 pass, 0 fail.

- `check c6-absent-pages-final: 0` — `implementation/check-c6-absent-pages-final-1795041462780-2604187.log`: `bun run test:cf-pages-deploy` in a `git archive` copy with `.claude/tools` deleted — 231 pass, 0 fail.
- `check c6-absent-factory-final: 1` — `implementation/check-c6-absent-factory-final-1795041794783-2639383.log`: `bun run test:factory-update` in a tools-deleted clone of the leaf head — 59 pass / 0 skip / 1 fail (`project-wrangler`, expected as above).
- `check fix-real-install: 0` — `implementation/check-fix-real-install-1795040768450-2242779.log`: the hermetic case alone.
- Refreshes: base `a7062d76d` → `1f1bd84c6`; head `c410deed4` → `89cc472da` (8 commits replayed cleanly).
