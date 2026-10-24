# Plan: lock-staged-always

Debate is off (`debate: no`); this synthesis uses the brief and locked design directly. The change is one seam: `planLock` keeps choosing the seed by the existing dependency-map rules but marks every planned lock result for a staged finish, and the runner finishes each marked result with `buildStagedLock` before any write. Proofs are the real updater against synthetic Git consumers through the existing fixture harness and worker-thread registry, judged by the consumer CI oracle (`bun install --lockfile-only`, then `git diff --exit-code -- bun.lock`).

## Decisions

- **D1.** `planLock` carries the staging mark in the note, not the kind. Rule 1 (`mergedDeps == headDeps` and the release lock unchanged) emits `{kind:"unchanged", path:"bun.lock", note:"lock-staged:kept"}` so `sharedIdle` still sees `unchanged` and same-release reruns stay no-ops (answers design open 2). Rule 2 emits `{kind:"unchanged", note:"lock-staged:incoming"}` when the incoming lock text equals HEAD's and `{kind:"write", note:"lock-staged:incoming"}` otherwise. Rule 3 keeps `{kind:"write", content:"", note:"lock-staged:rebuilt"}` as the placeholder the runner fills. The HEAD-absent branch (release ships no lock, consumer holds one) keeps note `lock-kept` with no staging mark: nothing plans a lock result, so bun never adopts a lock a release does not carry.
- **D2.** In `runUpdateWithGenesis`, after the same-release no-op exit and before any checkout or shared write, every shared result whose note starts `lock-staged:` is finished by `buildStagedLock` over the merged `package.json` and the rule-selected seed: HEAD's lock text for `lock-staged:kept`, the incoming lock text for `lock-staged:incoming` and `lock-staged:rebuilt`. Built bytes equal to HEAD's lock map the result to `{kind:"unchanged"}` keeping its note; otherwise `{kind:"write", content: built.lock}` keeping its note. Failure is today's path: `bun staging install failed:` plus bun stderr, exit 1, before any tree/index/marker touch. `buildStagedLock`'s `incomingLock` parameter is renamed `seedLock`; its two bun runs (`--lockfile-only --ignore-scripts`, then `--lockfile-only --frozen-lockfile --ignore-scripts`) are unchanged.
- **D3.** (answers design open 3) A lock result marked for staged finishing counts as a write for the dirty-worktree refusal. When any shared result carries a `lock-staged:*` note and no bun.lock op already exists (rule 2/3 writes already contribute one), the ops list gains `{kind:"write", path:"bun.lock"}`. Bun may produce bytes differing from HEAD; an uncommitted consumer lock must not be silently overwritten. Under `--check` the same refusal exits 1, consistent with other dirty paths.
- **D4.** (answers design open 1) The `--check` preview prints the `lock-staged:*` note as planned, so the preview states that bun finishes the lock without running it. `root-check.fixtures.ts` cases A/B/C wants update to the new notes; new case E proves the keep-rule note and that no bun ran, via a stale fake consumer lock plus a dead registry that would fail any spawn.
- **D5.** (answers design open 4) `Built bun.lock with bun <version>` follows the final lock result being a `write`, not the staged run happening. The flag (renamed `lockWritten`) is set when the finished result kind is `write`. A script-only update whose staged bytes equal HEAD's claims no rebuild; an incoming- or keep-rule update whose lock the commit writes does claim it.
- **D6.** Seed choice keeps using `depFieldsOf` (four dependency maps); pin provenance is unchanged from today and a rebuild seeded from the incoming lock may still re-resolve a consumer-only dependency, as excluded by the design. Registry/env handling is unchanged (registry-env O1). `needsInstall`, `runInstall`, the engines.bun check, and the order of `--check` and no-op exits ahead of staging are unchanged.
- **D7.** `root-lock.fixtures.ts` Case A takes the taken offline setup (design): pre-install while the registry is live, keep registry configuration untouched, stop the registry, run with an empty `BUN_INSTALL_CACHE_DIR`; the dead-port `.npmrc` rewrite is removed. It gains the CI oracle assertion. `install.fixtures.ts` case 3 changes its trigger: a garbage incoming lock no longer fails (bun repairs it in staging, then run 2 sees a consistent tree), so the recovery proof uses a dead-registry tarball fetch inside `runInstall`.

## Read-first

- `.claude/skills/admin-factory-update/scripts/root-files.ts` (`planLock`, `depFieldsOf`, `buildStagedLock`, `SharedResult`)
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (`runUpdateWithGenesis`: sharedOps/refusals → check → sharedIdle → staging loop → exit-2 → checkout → shared writes → needsInstall → marker → commit)
- `.claude/skills/admin-factory-update/test/root-lock.fixtures.ts` (cases A-I; new criteria cases appended)
- `.claude/skills/admin-factory-update/test/root-check.fixtures.ts` (`--check` shared-note wants; new case E)
- `.claude/skills/admin-factory-update/test/install.fixtures.ts` (case 3 recovery rework)
- `.claude/skills/admin-factory-update/test/root-worktree.fixtures.ts` (dirty-path refusals; new bun.lock case)
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` (`setupPair`, `runRunnerWithGenesis`, `snapshotInventory`, assert helpers)
- `.claude/skills/admin-factory-update/test/root-registry.ts` (`startRegistry`, `genRegistryManifest`, `genRegistryPair`)
- `issues/chart/update-lockfile/forks/lock-shape.md` and `registry-env.md` (taken decisions and proofs P1-P4)

## Needed interfaces

No new interfaces. `buildStagedLock({ mergedPkg, seedLock, npmrc, bunfig })` keeps its shape with the seed parameter renamed. `planSharedRoot` stays pure (no bun spawn). `SharedResult` keeps its union; the staging mark lives in `note`.

## File/criterion checklist

### Wave 1 — serial-solo (single unit; the two script edits are one coupled change, so implement-issue's serial-solo rule applies and A implements without workers)

- `.claude/skills/admin-factory-update/scripts/root-files.ts`: `planLock` notes per D1 (rules 1-3 carry `lock-staged:*`; HEAD-absent keep stays `lock-kept`); `buildStagedLock` parameter rename to `seedLock` per D2.
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`: staging loop keyed on `lock-staged:*` notes with rule-selected seeds and unchanged/write remap per D2; bun.lock write op added for the dirty refusal per D3; `lockRebuilt` becomes `lockWritten` keyed on the final write per D5.
- Test files were already committed at plan.synthesis: `test/root-lock.fixtures.ts` (Case A rework + cases J-N), `test/root-check.fixtures.ts` (notes + case E), `test/root-worktree.fixtures.ts` (dirty bun.lock case), `test/install.fixtures.ts` (case 3 rework). Implementation edits none of them.

### Affected docs

No agent or human doc is affected: `admin-factory-update/SKILL.md` describes `shared:` outcomes generically and nothing outside scripts/tests names the lock notes; a grep over `docs/`, `.claude/README.md`, `.claude/guides/` and `.claude/workflow/` finds no lock-rule or lock-note claims.

## Done-criteria → observation

Every proof runs the real updater binary (`run-with-genesis.ts` → `runUpdateWithGenesis`) on scratch Git consumers via `setupPair`/`runRunnerWithGenesis`, with the worker-thread registry serving packuments — the same boundary `bun run framework:update` uses. State before → after is the committed `bun.lock` bytes plus the CI oracle diff. Product failure caught: a committed lock `bun install --lockfile-only` would rewrite (the #316 failure), a clobbered dirty lock, or a false "Built bun.lock" claim.

| # | Criterion | Case (file → output token) | Proof command | State before → after | Size | Rerun trigger |
|---|-----------|----------------------------|---------------|----------------------|------|---------------|
| 1 | Keep rule: release adds a trustedDependencies name; committed lock is CI-stable and lists it | `root-lock.fixtures.ts` → `lock-trust-keep-ok` | `bun .claude/skills/admin-factory-update/test/root-lock.fixtures.ts` | Base: committed lock kept HEAD bytes, oracle diff fails → After: staged finish adds trust, oracle exit 0 | minutes | Any change to `planLock`, the staging loop, `buildStagedLock`, or seed selection |
| 2 | Incoming rule: consumer trust name unions with the release's | `root-lock.fixtures.ts` → `lock-trust-union-ok` | same | Base: incoming bytes written verbatim, consumer trust name absent, oracle diff fails → After: union lock committed, oracle exit 0 | minutes | Same as #1 |
| 3 | Script-only update, extra dep, complete HEAD lock, stopped registry, empty cache: exit 0, lock byte-identical | `root-lock.fixtures.ts` → `lock-kept-ok` (reworked case A) | same | Before/after identical committed bytes; a re-resolution bug fails offline (dead registry) or shifts bytes | minutes | Same as #1; also `needsInstall`/`runInstall` |
| 4a | Release that changes a dep pin advances it in the committed lock | `root-lock.fixtures.ts` → `lock-pin-advance-ok` | same | Committed lock resolves `left-pad@2.0.0` | minutes | Same as #1 |
| 4b | Keep-rule update seeded from HEAD retains a consumer-only pin despite a newer in-range version | `root-lock.fixtures.ts` → `lock-keep-retains-pin-ok` | same | Committed lock keeps `sharp@3.0.0` though 3.1.0 is served; a wrong-seed bug resolves 3.1.0 and shifts bytes | minutes | Same as #1 |
| 5a | `--check` runs no staged bun build | `root-check.fixtures.ts` → `check-exit2-lock-rebuilt-ok`, `check-keep-staged-note-ok` | `bun .claude/skills/admin-factory-update/test/root-check.fixtures.ts` | Preview prints `lock-staged:*` notes; a spawn would hit the dead registry/fake lock and exit nonzero | minutes | Any change to planning notes or the `--check` path |
| 5b | Same-release rerun prints "Already at ..., nothing to do." with no staged build | `root-lock.fixtures.ts` → `lock-same-release-noop-ok` | `bun .claude/skills/admin-factory-update/test/root-lock.fixtures.ts` | Stale seed + dead registry would exit 1 if bun ran; correct run exits 0 with zero commits | minutes | Order change of no-op exit vs staging |
| 6 | Staged bun failure exits 1 with bun stderr; tree/index/marker untouched | `root-lock.fixtures.ts` → `lock-missing-dep-ok` (rebuild, existing case D) and `lock-keep-staged-failure-ok` (keep, new) | `bun .claude/skills/admin-factory-update/test/root-lock.fixtures.ts` | Dead registry + unresolvable dep: exit 1, output names the dep, inventory/marker/commit count unchanged | minutes | Failure-path changes in the staging loop |

Supporting (D3 consequence, not a numbered criterion): `root-worktree.fixtures.ts` → `worktree-dirty-lock-ok` — dirty `bun.lock` on a staged-lock update refuses exit 1 leaving bytes untouched. `install.fixtures.ts` → `install-failure-ok` — recovery path intact with the reworked trigger.

Deliberate breaks that turn these red (implement-time check): skip staging on `lock-staged:kept` → J, A, M, N fail; skip on `lock-staged:incoming` → K fails; always rewrite bytes instead of mapping equal-to-HEAD to `unchanged` → A fails and claims a build line; stage before the no-op exit → N fails; run bun during `--check` → E fails; drop the dirty write op → O fails; emit "Built bun.lock" on every staged run → A's body assertion fails.

### Red evidence (recorded at plan.synthesis on the base tree)

- `check root-lock-red` (run 9c01fb32, `bun .claude/skills/admin-factory-update/test/root-lock.fixtures.ts`): exit 1. Criterion 1 `lock-trust-keep`: committed lock trust block lacks `left-pad`. Criterion 2 `lock-trust-union`: committed lock trust block missing union names. Criterion 6 `lock-keep-staged-failure`: run exited 0 and committed `docs/keep.md` instead of exiting 1. Green on base: `lock-keep-retains-pin`, `lock-pin-advance`, `lock-same-release-noop`, reworked `lock-kept` and all existing cases. Log: `implementation/check-root-lock-red-1792580239095-1018124.log`.
- `check root-check-red` (run 31c565fb, `bun .claude/skills/admin-factory-update/test/root-check.fixtures.ts`): exit 1. Case A want `shared: bun.lock lock-staged:kept`, got `shared: bun.lock lock-kept`; cases B/C/E carry the same class of note change. Log: `implementation/check-root-check-red-1792580244146-1023331.log`.
- `check root-worktree-red` (run ..., `bun .claude/skills/admin-factory-update/test/root-worktree.fixtures.ts`): exit 1. Dirty `bun.lock` expected exit 1, got exit 0 `Updated to ... (2 files)` — the keep-rule update proceeded and committed while the consumer's lock edit sat uncommitted. Log: `implementation/check-root-worktree-red-1792580248417-1028432.log`.
- `check install-green` (run 08ff5c9f, `bun .claude/skills/admin-factory-update/test/install.fixtures.ts`): exit 0, `install-failure-ok` — the reworked recovery trigger passes on the base.

## Verification

1. `akrogon run-check --name 'root-lock' -- bun .claude/skills/admin-factory-update/test/root-lock.fixtures.ts`
2. `akrogon run-check --name 'root-check' -- bun .claude/skills/admin-factory-update/test/root-check.fixtures.ts`
3. `akrogon run-check --name 'root-worktree' -- bun .claude/skills/admin-factory-update/test/root-worktree.fixtures.ts`
4. `akrogon run-check --name 'install' -- bun .claude/skills/admin-factory-update/test/install.fixtures.ts`
5. `bun run test:factory-update` — whole fixture suite green (restarts are per `*.fixtures.ts` file; run-fixtures spawns each file in sequence)
6. `bun run skills:typecheck` — changed scripts typecheck under the configured compiler
