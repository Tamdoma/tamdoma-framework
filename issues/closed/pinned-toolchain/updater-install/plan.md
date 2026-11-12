# Plan: updater-install

Brief: `/home/ivan/Work/infra/tamdoma/framework/issues/open/pinned-toolchain/updater-install/brief.md`. Design: `design.md` beside it. No conflict between them found.

## Decisions

- **D1** — `runInstall` in `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` spawns `bun install --frozen-lockfile` without `--ignore-scripts`. The consumer manifest's `trustedDependencies` (merged HEAD names plus incoming-only names, `NAME_LISTS` in `root-files.ts`) is the allow-list; Bun runs lifecycle scripts only for those. The two `--lockfile-only` runs in `buildStagedLock` keep `--ignore-scripts` (design exclusion).
- **D2** — `runInstall` removes `<cwd>/node_modules` (`rmSync` recursive + force, which unlinks a symlink as a link) before spawning, gated by the existing `needsInstall`. A failed `bun install` removes `<cwd>/node_modules` again, then the existing `failBoth(... + RECOVERY_COMMAND, 1)` runs. A symlinked `node_modules` is removed as a link, never followed (design interface).
- **D3** — No change to `needsInstall`, the lock staging, the install spawn's environment, the bun pin, or `buildStagedLock`. Failure still leaves staged files for `RECOVERY_COMMAND`, marker unwritten.
- **D4** — Registry test input, not machinery: `root-registry.ts` gains a `pkgExtras` argument on `startRegistry` that merges manifest fields (`scripts`, `bin`) into packed package manifests and the packument version entries (bun reads `bin` from the packument, not the packed manifest — probed), plus a `drop(name)` that un-serves a version's tarballs (packuments stay, so locked URLs 404) and byte-stable re-`add` (repacked tarballs differ by mtime; the lock's integrity hash needs identical bytes). The 404-against-cold-cache is the transient install failure; `add()` restores and the retry succeeds.
- **D5** — Criterion proofs are new `*.fixtures.ts` files beside `install.fixtures.ts`, run through `bun <file>` via `akrogon run-check`. The consumer's broken pre-state is a direct `spawnSync("bun", ["install", "--frozen-lockfile", "--ignore-scripts"])` — the form `root-lock.fixtures.ts` and `transition-single.fixtures.ts` already use — so the fixture does not depend on old runner code.
- **D6** — Deliberate-break evidence per design: criterion 1 reds on the runner as-is (its test fails before the change). Criterion 2: temp edit `bun install --force --frozen-lockfile` (probed: keeps a dropped package, still re-runs trusted postinstall) → only its assertion reds. Criterion 3: temp edit `if (needsInstall(cwd))` → `if (true)` → red. Criterion 4: current code already reds each file's `node_modules` absence assertion; the dedicated temp break is runInstall without the failure-path `rmSync` → same red.

## Open-for-the-plan answers (from design.md)

- **Q-registry**: `root-registry.ts` can serve a package with an install script and a `bin` entry once `pkgExtras` feeds both the packed `package.json` and the packument version entry; a local tarball is not needed. Probed on bun 1.4.4: marker absent after `--ignore-scripts`, present after plain install of a removed `node_modules`; `.bin/legacy-bin` linked; `bun install --frozen-lockfile` after a prior `--ignore-scripts` install does not finish scripts (the bug form).
- **Q-setup-fixtures**: the fixture files that direct-install a consumer with `--ignore-scripts` are `root-lock.fixtures.ts` (lines ~79–81, ~167) and `transition-single.fixtures.ts` (~line 96); `replay-consumer.ts` (~lines 347–351) baselines the same way. They stay as setup; new fixtures reuse the pattern. `genRegistryManifest` also generates every pair with `--ignore-scripts`, which does not affect served artifacts.
- **Q-mutation-order**: between `runInstall(cwd)` and `writeMarker(cwd, incoming)` only `captureMarker` runs; it stats and reads `.claude/installed-release` and `git ls-files` — nothing reads `node_modules`. Criterion 4's ordering assumption holds.
- **Q-self-checkout**: the runner can run with `cwd` inside the framework source checkout: the markerless adoption path (installed tree null) treats it as an unadopted consumer, and `rm node_modules` then removes the developer's own tree. Nothing today refuses the framework checkout specifically; the guard that exists is the ordinary markerless refusal set (`unmatched-overlap`, `dirty`) and the adoption commit that already replaces the checkout's tracked files. Removing `node_modules` there is consistent with the documented adoption contract — the same contract that overwrites tracked content — so this leaf adds no guard; recorded as a limitation, not a defect.

## Limitations kept

- Running the updater inside a framework source checkout removes its `node_modules` like any unadopted consumer (Q-self-checkout above). Consistent with adoption semantics; no new refusal.
- A consumer whose `bun run` is already dead starts the fixing update once by hand: `bun .claude/skills/admin-factory-update/scripts/run-factory-update.ts` (design, operator-owned; no chart blocker).
- `buildStagedLock` keeps `--ignore-scripts` on `--lockfile-only` runs (design exclusion).

## Read-first paths

- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` — `runInstall`, `needsInstall`, `writeMarker`, `RECOVERY_COMMAND`, mutation sequence.
- `.claude/skills/admin-factory-update/scripts/root-files.ts` — `planSharedRoot`, `planLock`, `buildStagedLock`, `NAME_LISTS`, `depFieldsOf`, `REFUSED_PKG_FIELDS`/`refusedSpec` (registry dep required; `file:` specs refuse).
- `.claude/skills/admin-factory-update/scripts/release-build.ts` — `RELEASE_DROPS` (what a release strips).
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` — `setupPair`, `runRunnerWithGenesis`, inventory/marker assertions.
- `.claude/skills/admin-factory-update/test/root-registry.ts` — `startRegistry`, `genRegistryManifest`, `genRegistryPair`.
- `.claude/skills/admin-factory-update/test/install.fixtures.ts` — existing install-trigger and failure-recovery cases (kept; the new failure cases live in their own files).
- `.claude/skills/admin-factory-update/test/run-fixtures.ts` — fixture glob runner.
- `docs/reference-index.md`, `learnings/LESSONS.md` — grounding read; no lesson applies to this leaf.

## Interfaces needed

- `runInstall(cwd: string): void` — existing signature; internals change per D1/D2.
- `startRegistry(packages, pkgExtras?)` — extended per D4; `drop(name): Promise<void>` added; `add` re-serves identical bytes.
- Harness exports used as-is: `setupPair`, `runRunnerWithGenesis`, `publishRelease`, `ownedFiles`, `assertOwnedMatchesRelease`, `assertMarker`, `assertCommitDelta`, `git`, `gitTry`, `cleanupPair`, `writeFile`.

## Waves

Every unit owns disjoint paths, but each wave's fixture run must see the previous wave's commit land first: the new fixture files depend on the registry extension (D4), and `runInstall` is the product the tests prove. Waves:

- **Wave 1 — U1 (done this pass)**: `.claude/skills/admin-factory-update/test/root-registry.ts` — `pkgExtras`, `drop`, byte-stable re-add. Test commit.
- **Wave 2 — U2 (done this pass)**: `.claude/skills/admin-factory-update/test/install-scripts.fixtures.ts`, `install-failure-equal-lock.fixtures.ts`, `install-failure-differing-lock.fixtures.ts` — criterion proofs. Test commit.
- **Wave 3 — U3 (implement, serial-solo)**: `runInstall` in `scripts/run-factory-update.ts` per D1/D2 — the only product unit. No workers; every wave holds one unit.

## Done-criteria → proof

Each proof runs through `akrogon run-check --name <label> -- <cmd>`; all are real fixture runs at the runner's boundary (worktree `run-factory-update.ts` against a `setupPair` consumer + in-thread registry), seconds-scale, rerun trigger: any change to `runInstall`, `needsInstall`, `root-files.ts` lock paths, `root-registry.ts`, or the fixture files.

- **Criterion 1** (trusted script output exists after update):
  - Test: `install-scripts.fixtures.ts` first case. Boundary: full runner on a consumer installed `--ignore-scripts` at release1 (broken state asserted: `postinstall-ran` absent, `legacy-bin` present) → update to release2 (lock differs).
  - Observation: `existsSync(node_modules/postinstall-dep/postinstall-ran)` false before, true after. Product failure it catches: install scripts never run (the shipped bug).
  - Command: `bun .claude/skills/admin-factory-update/test/install-scripts.fixtures.ts`. Red before change: `trusted package install script did not run`.
- **Criterion 2** (dropped package absent):
  - Same file, same update. Observation: `node_modules/legacy-bin` and `node_modules/.bin/legacy-bin` absent after.
  - Product failure it catches: stale packages survive an update (`--force`/no-rm forms).
  - Same command. Deliberate break (D6): `--force` keeps `legacy-bin` → `dropped package still present`.
- **Criterion 3** (equal lock + node_modules present → no install):
  - Same file, second case: docs-only release3 → run. Before it, `postinstall-ran` deleted (any scripts-on install would recreate it) and a sentinel file placed in `node_modules` (any `rm` kills it).
  - Observation: exit 0, `postinstall-ran` absent, sentinel present, marker at release3, commit delta +1.
  - Product failure it catches: install on every update / unconditional node_modules removal.
  - Same command. Deliberate break (D6): `if (true)` → `install ran on an equal-lock update`.
- **Criterion 4, equal lock** (install ran only because node_modules absent; fails then reruns):
  - `install-failure-equal-lock.fixtures.ts`: consumer at release1, `node_modules` removed, docs-only release2 (assert lock+manifest identical). Registry drops the needed tarball → run exits 1, recovery line printed, marker still release1, HEAD unmoved, staged files present, `node_modules` absent.
  - After `runRecovery` + `reg.add`, rerun exits 0, `postinstall-ran` exists, marker release2.
  - Product failure it catches: empty `node_modules` leftover making the rerun skip its needed install; marker/commit on failed install.
  - Command: `bun .claude/skills/admin-factory-update/test/install-failure-equal-lock.fixtures.ts`.
- **Criterion 4, differing lock**:
  - `install-failure-differing-lock.fixtures.ts`: consumer populated at release1 (`--ignore-scripts`), `node_modules` removed in setup so the update's install must fetch under old and new code alike (a populated `node_modules` makes the old `--ignore-scripts` form succeed with "no changes"); release2 lock differs; dropped tarball fails the install → same exit/marker/HEAD/`node_modules`-absent assertions; recovery + re-serve → rerun exits 0, `postinstall-ran` exists, `legacy-bin` gone.
  - Command: `bun .claude/skills/admin-factory-update/test/install-failure-differing-lock.fixtures.ts`.
- **Helper regression**: the registry extension feeds every registry fixture; `bun .claude/skills/admin-factory-update/test/install.fixtures.ts` and `bun .claude/skills/admin-factory-update/test/root-lock.fixtures.ts` run as proof the shared helper still serves them. `bun run skills:typecheck` does not cover the new fixture files (not in its file list); files are typechecked by running them under bun.

## Condition check (per plan-issue rule)

- D1 conditions: "trusted script runs" — violated by `--ignore-scripts` (current code → criterion-1 red recorded) and by `bun pm trust` (runs nothing, design C). Case: criterion-1 assertion. Red: current runner output.
- D2a conditions: "node_modules differs from lock" states — dropped package (criterion 2), unfinished package (criterion 1). Violating forms: `--force` (keeps dropped, criterion-2 red recorded), plain frozen install ("no changes", criterion-1 red as current code). Cases recorded above.
- D2b condition: "node_modules absent after failed install" — violated by leaving the empty directory bun produces (current code → criterion-4 `node_modules left behind` red recorded; temp break = failure path without `rmSync`, same red). Also: staged files must survive (recovery asserts non-clean index), marker unwritten (`assertMarker(release1)`), HEAD unmoved — all asserted in both criterion-4 files.
- D3 condition: "no install when lock equal and node_modules exists" — violated by unconditional install (`if (true)` break → criterion-3 red recorded).
- D4 conditions: packument `bin` field (probed: without it `.bin` never links — criterion-2's before-state assert catches); re-added tarball byte-identity (integrity mismatch would fail the criterion-4 retry — covered by re-serve cache).
- D5 condition: the pre-state must be the real broken one — asserted before the update run (`postinstall-ran` absent, `legacy-bin` linked; both throw "fixture setup wrong" otherwise).
- Spawn-error path: `result.error` (e.g. `bun` missing) also removes `node_modules` under D2 — no criterion names it; no test (consequential edge per standing design).

## Red evidence (recorded this pass)

All runs through `akrogon run-check`; logs under `issues/open/pinned-toolchain/updater-install/implementation/`.

- **Criterion 1+2 file, current runner (intended red, bug fix)**: `check c12-scripts: 1` — `error: trusted package install script did not run: postinstall-ran absent after update` at install-scripts.fixtures.ts:96. Under the fix: `check c12-scripts-green: 0` (`install-scripts-ok`).
- **Criterion 2, deliberate break** (`rm` omitted + `bun install --force --frozen-lockfile`, temp, reverted): `check c2-break2: 1` — `error: dropped package still present in node_modules` at line 100. Criterion 1's marker passed under this break (force re-ran postinstall), so the red is isolated to criterion 2.
- **Criterion 3, deliberate break** (`if (needsInstall(cwd))` → `if (true)`, temp, reverted): `check c3-break: 1` — `error: install ran on an equal-lock update: postinstall-ran recreated` at line 127.
- **Criterion 4 equal lock, current runner (intended red)**: `check c4-equal: 1` — `error: node_modules left behind after failed install` at install-failure-equal-lock.fixtures.ts:101. Under the fix: `check c4-equal-green: 0`.
- **Criterion 4 differing lock, current runner (intended red)**: `check c4-differs: 1` — `error: node_modules left behind after failed install` at install-failure-differing-lock.fixtures.ts:95. Under the fix: `check c4-differs-green: 0`.
- **Criterion 4, deliberate break** (new code minus the failure-path `rmSync`, temp, reverted): `check c4-break-equal: 1` and `check c4-break-differs: 1` — same `node_modules left behind` assertions.
- **Helper regression**: `check helper-install: 0` (lock-change-ok, overwrite-lock-ok, install-failure-ok), `check helper-root-lock: 0` (all six cases) under the extended registry.

Notes on reds observed and discarded: a first `c4-differs` run exited 0 because the populated `node_modules` made `--ignore-scripts` a no-op (fixture setup fixed by removing `node_modules` before the update run, above). A first `c2-break` stayed green because the surviving pre-install `rmSync` dominated `--force`; the break was corrected to the "keeps node_modules" form.

Tests committed before product code: `cb0af2c1a` on `updater-install` (root-registry.ts + three fixture files, Test-Change trailer).

## Docs

No agent or human doc change: the change alters one function's behavior inside an existing contract the SKILL.md already describes (`run-factory-update.ts` "applies a release"); no SKILL.md, guide, or README names `--ignore-scripts` or the install step. New fixture files carry their own header comments per repo style.
