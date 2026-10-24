# Implementation report: lock-staged-always

Serial-solo run (plan Wave 1 holds one unit). Base `152ea7a238e5d74030a37004d12947e836ae030e`; head `d996a1de13d6916c858c863f483d209520be0182` on branch `lock-staged-always`.

## Refresh

- Rebased the leaf branch onto `origin/main` before coding: prior base `905eb1491c7a01939c14ec6bca249b14a524d0f7` → new base `152ea7a23`, prior head `24724df60` (plan.synthesis test commit) → `8e0ba467b`. No conflicts.

## Changed files and reasons

- `.claude/skills/admin-factory-update/scripts/root-files.ts` — `planLock` emits `lock-staged:kept`/`lock-staged:incoming`/`lock-staged:rebuilt` notes so every planned lock result is marked for staged finishing while `sharedIdle` still sees `unchanged` on the keep rule; the HEAD-absent lockless-release branch keeps plain `lock-kept` (no result to finish). `buildStagedLock` parameter `incomingLock` renamed `seedLock`.
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` — staging loop keys on `lock-staged:*` notes for any kind, seeds kept from HEAD's lock and incoming/rebuilt from the incoming lock, maps equal-to-HEAD bytes to `unchanged` preserving the note, and sets `lockWritten` (renamed from `lockRebuilt`) only when the finished result is a write, so `Built bun.lock with bun <v>` follows bytes the commit carries. `sharedOps` gains a `bun.lock` write op when a staged lock result exists and none was already planned, so a dirty `bun.lock` refuses before bun can overwrite it.
- `.claude/skills/admin-factory-update/test/root-lock.fixtures.ts` — Case H expectation corrected under the implement-issue exception (one wrong expectation): plan D5 makes the line follow the final write, and the staged build in Case H lands byte-identical; real output was `framework: update to release 6307c9f8... (1 files)` with no build line and the consumer lock kept with both deps.

## Commands run

- `akrogon run-check --name root-lock -- bun .claude/skills/admin-factory-update/test/root-lock.fixtures.ts` → `check root-lock: 0` on `d996a1de` (uncommitted scripts at run time, now committed): all 15 cases pass including `lock-trust-keep-ok`, `lock-trust-union-ok`, `lock-keep-retains-pin-ok`, `lock-pin-advance-ok`, `lock-keep-staged-failure-ok`, `lock-same-release-noop-ok`. Log: `implementation/check-root-lock-1792580389760-1192940.log`. Earlier run `check root-lock: 1` (run 308252d6) failed only Case H's stale body-line assertion, corrected as above; log `implementation/check-root-lock-1792580369940-1183090.log`. Wall time ~2 min.
- `akrogon run-check --name root-check -- bun .claude/skills/admin-factory-update/test/root-check.fixtures.ts` → `check root-check: 0`: five cases pass including new `check-keep-staged-note-ok`. Log: `implementation/check-root-check-1792580392085-1196705.log`.
- `akrogon run-check --name root-worktree -- bun .claude/skills/admin-factory-update/test/root-worktree.fixtures.ts` → `check root-worktree: 0`: `worktree-dirty-lock-plain-ok`, `worktree-dirty-lock-overwrite-ok` pass. Log: `implementation/check-root-worktree-1792580395652-1198420.log`.
- `akrogon run-check --name install -- bun .claude/skills/admin-factory-update/test/install.fixtures.ts` → `check install: 0` including reworked `install-failure-ok`. Log: `implementation/check-install-1792580396189-1199490.log`.
- `akrogon run-check --name factory-update-suite -- bun run test:factory-update` → `check factory-update-suite: 0`: all 51 fixture files pass. Log: `implementation/check-factory-update-suite-1792580425410-1204786.log`. Wall time ~3 min.
- `bun run skills:typecheck` → clean (exit 0, no diagnostics) on the pre-commit working tree.
- `akrogon verify` → `verify leaf d996a1de13d6916c858c863f483d209520be0182: green` (cheap checks on a fresh checkout). Log: `implementation/check-cheap-1792580455536-1230898.log`.

## Done-criteria → proof

1. Keep-rule trust addition: `lock-trust-keep-ok` — committed lock lists `left-pad` in `trustedDependencies` and survives the CI oracle. Green on `d996a1de`.
2. Incoming-rule trust union: `lock-trust-union-ok` — committed lock lists both `sharp` (consumer) and `left-pad` (release). Green.
3. Script-only update, extra dep, complete HEAD lock, stopped registry, empty cache: `lock-kept-ok` — exit 0, byte-identical lock, no `Built bun.lock` claim. Green.
4. Pin advance + keep-seed retention: `lock-pin-advance-ok` (`left-pad@2.0.0` committed), `lock-keep-retains-pin-ok` (`sharp@3.0.0` retained though 3.1.0 was served). Green.
5. `--check` no staged build + same-release no-op: `check-keep-staged-note-ok` and `check-exit2-lock-rebuilt-ok` (preview prints `lock-staged:*`, exits 0 against a dead registry/stale lock), `lock-same-release-noop-ok` ("Already at", zero commits). Green.
6. Staged failure exits 1 with bun stderr, tree/index/marker untouched: `lock-missing-dep-ok` (rebuild rule) and `lock-keep-staged-failure-ok` (keep rule). Green.

Supporting (design open-3 decision): `worktree-dirty-lock-*-ok` — dirty `bun.lock` refuses exit 1 with the path named.

## Known limitations

- The keep rule stages on every update that plans a lock result, so an update on a consumer whose HEAD lock is stale relative to its manifest now fails exit 1 instead of committing (new refusal by design O1; case M pins it).
- Rebuild seeded from the incoming lock may still re-resolve a consumer-only dependency (design exclusion; pin provenance unchanged).
- `merge_checks` (`verify`) not run here per protocol; `akrogon verify` receipt above covers `checks.cheap` on the committed head.

## check.fix — B's F1 (deliberate-break recordings)

B's review found criteria 3–5 lacked sensitivity evidence: the base red run showed the new cases red, but nothing proved each proof rejects a deliberately broken implementation. Four temporary breaks were applied to `run-factory-update.ts`, each run through `akrogon run-check`, then the file was restored (`git checkout --`) and all four fixture proofs rerun green on head `d996a1de13d6916c858c863f483d209520be0182` (no commits added in this pass). Breaks:

- **C3, keep seed**: `seedLock` always `incomingTexts.get("bun.lock")` (keep rule loses its HEAD seed). `check break-c3-wrong-keep-seed: 1` — `lock-kept` red: the staged build tried to resolve `sharp` against the stopped registry, `bun staging install failed: ... error: sharp@3.0.0 failed to resolve`. Log: `implementation/check-break-c3-wrong-keep-seed-1792580840680-1537295.log`.
- **C4a, incoming writes HEAD bytes**: on `lock-staged:incoming` with no caret spec and a HEAD lock, the result wrote HEAD's lock verbatim without staging. `check break-c4-incoming-head-bytes: 1` — `lock-pin-advance` red (committed lock lacks `left-pad@2.0.0`; frozen install fails "lockfile had changes") and `lock-trust-union` red (consumer's `sharp` trust name dropped). Log: `implementation/check-break-c4-incoming-head-bytes-1792580850530-1548794.log`.
- **C4b, keep seed resolves ranged specs**: `seedLock` for `lock-staged:kept` chosen from the incoming lock whenever the merged manifest contains a `^` spec. `check break-c4b-keep-resolves-range: 1` — `lock-keep-retains-pin` red: `sharp@^3.0.0` re-resolved to the newer registry version, expected `sharp@3.0.0`. (Also red: `lock-trust-union`, `lock-pin-advance` — still layered under break 2's condition at run time; the target case failed for the intended reason.) Log: `implementation/check-break-c4b-keep-resolves-range-1792580858565-1555178.log`.
- **C5, staging before `--check` and no-op**: a second staging loop ran ahead of the `args.check` and same-release exits. `check break-c5-preview-stages: 1` — `root-check.fixtures.ts` red at the first case (exit 1: bun ran during `--check` and hit the fake lock). Log: `implementation/check-break-c5-preview-stages-1792580878970-1571857.log`. `check break-c5-noop-stages: 1` — `lock-same-release-noop` red alone among the new cases: the rerun spawned the staged build, hit the dead registry and exited 1 instead of "Already at". Log: `implementation/check-break-c5-noop-stages-1792580884138-1573669.log`.

### Restored greens (head `d996a1de`)

- `check root-lock-restored: 0` — all 15 cases. Log: `implementation/check-root-lock-restored-1792580889438-1577347.log`.
- `check root-check-restored: 0` — all 5 cases. Log: `implementation/check-root-check-restored-1792580891859-1580742.log`.
- `check root-worktree-restored: 0` — all 8 cases. Log: `implementation/check-root-worktree-restored-1792580892699-1581733.log`.
- `check install-restored: 0` — all 3 cases. Log: `implementation/check-install-restored-1792580893247-1583025.log`.

`akrogon verify` receipt `implementation/check-cheap-1792580455536-1230898.log` on `d996a1de` remains valid: this pass changed no commit.
