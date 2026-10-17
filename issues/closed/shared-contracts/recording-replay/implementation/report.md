# Implementation report: recording-replay

Slot A, serial-solo (each wave's units landed by A directly; the two parallel copy units were one cp each). Base 9bc74b0bb, head 1f27fe68c, rebased on origin/main (unchanged).

## Changed files

- `.claude/skills/dev-cf-pages-deploy/data/recordings/wrangler-4.54.0/` — 9 copied cases + `cases.json` + `README.md` (byte-identical to chart record).
- `.claude/skills/dev-cf-workers-deploy/data/recordings/wrangler-4.143.1/{standard,emdash}/` — 6 + 34 copied cases + `cases.json` + `README.md` each.
- `.claude/skills/_shared/scripts/recording-replay.ts` — `replayRecording` library + CLI adapter + `scanRecordingImports`.
- `.claude/skills/_shared/scripts/recording-capture.ts` — operator-run capture command (`--list`, live flags, `--replace`, `--rediff`, cf-transport absence read-back).
- `.claude/skills/_shared/scripts/recording-{replay,capture,import-check}.test.ts` — planned tests (committed at 149994dd2) plus one criterion-1 test correction (c4ca6a447).
- `package.json` — `skills:typecheck` gains both scripts; `test:recording-replay` added and joined to `framework:verify:core`.
- `.capture-2026-10-16T11-23-24-381Z/` beside `p2-r2-bucket-create` — the live-run capture artifact and diff.

## Proofs per criterion

1. Byte-identity: `diff -r` of all three copied trees against `/home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/recordings/…` → empty (BYTE-IDENTICAL, 49 cases). Pin/version equality: `recording-replay.test.ts` criterion 1, green on head.
2. Exact replay: whoami-json exit 1 + "Unknown argument: json", locked delete exit 0 + "Delete complete.", `p3-d1-export` recorded bytes written to argv `--output` path and `fileContents` override leaves the recording untouched. Green on head.
3. `recording-missing` names argv/scenario/pin dir; `recording-pin-stale` names 9.9.9 vs 4.143.1; `scanRecordingImports` flags a fixture `data/recordings/` reference and the live tree scan is clean. Green on head.
4. Refusals (no `--live`, no `--identity`, non-probe resource name) and `--list` prints all declared cases/resources with no writes. Green on head. `--list` run: `check capture-list: 0` (`check-capture-list-1792149781063-121145.log`).
5. Live run on tamdoma-primary via the shipped command, `p2-r2-bucket-create`, probe prefix `probe-20261016-lr2`, identity `recording-replay-leaf`: bucket created, `.capture-*` written with diff, normalized MATCH on exit code/stdout/stderr, bucket deleted, authenticated absence read-back clean. `check capture-live: 0` (`check-capture-live-1792149806691-122059.log`). A first attempt (`check-capture-live-1792149789474-121349.log`) created and deleted its bucket but crashed on the read-back envelope shape `{buckets:[…]}`; fixed, and the rerun is the one granted rerun. `diff.txt` initially showed a binding-name DIFFER (wrangler renders dashes as underscores); `normalize` now covers the underscore form and `--rediff` rewrote the stored diff to all-MATCH (`check capture-rediff: 0`, `check-capture-rediff-1792149997881-130100.log`).
6. `scanRecordingImports` covers production scripts; `skills:typecheck` type-checks both scripts (verified inside `framework:verify:cheap`); READMEs beside each case directory name the command and flags.

## Commands

- `akrogon run-check --name recording-replay -- bun test … 3 test files` → `check recording-replay: 0` (`check-recording-replay-1792149732964-118403.log`), 15 pass.
- `tsc --noEmit` on both new scripts → clean (direct run after `tsc` was absent from PATH; `node_modules/.bin/tsc`).
- `akrogon verify` → `verify leaf 1f27fe68c: green` (`check-cheap-1792150431556-152124.log`).

## Grant use

`readiness.grants` live-run grant: one live run + one rerun after a fixed failure — both consumed (run 1 failed in the read-back type, run 2 clean). Identity `recording-replay-leaf`, env `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`/`TAMDOMA_CF_ACCOUNT_ID` consumed inside the run process only. Created resources: `probe-20261016-lr1-std-uploads` and `probe-20261016-lr2-std-uploads`, both deleted with authenticated absence confirmed (final sweep empty — lr1's leftover also absent). No object, lock rule, lifecycle rule or other resource created.

## check.fix round 1 (2026-10-16)

Review findings (identical in review-A and review-B): F1 pending `.capture-*` dirs polluted replay discovery; F2 the capture test imported `runCapture`, violating criterion 6.

- B repaired the product side at head `3b5663136` (repro `6cff09bfd`): `listFiles` in `recording-replay.ts` skips dot-segments; a regression test proves argv-only replay of `p2-r2-bucket-create` ignores the committed capture.
- A repaired the test contract at `eca46b05d`: criterion-1's own enumeration skips dot-segments (49 again), and `recording-capture.test.ts` now spawns `bun recording-capture.ts` through `Bun spawnSync`, using a new `--declarations <dir>` flag for the fixture root. The dead `CaptureOptions` seams (`declarationsRoot`, `noWriteDir`, `print`, `repoRoot`) were removed with the importers.
- Proof on `eca46b05d`: `bun run test:recording-replay` → `check recording-replay: 0` (`check-recording-replay-1792151469498-215323.log`), 16 pass. `akrogon verify` → `verify leaf eca46b05d: green` (`check-cheap-1792151508209-215897.log`).

Prior head `1f27fe68c`; repaired head `eca46b05d`; base unchanged `9bc74b0bb`.

## Known limitations

- `--list` and `--rediff` are read-only; no live mutation paths exist beyond the declared runnable case.
- The `p3-deploy*` argv-identical cases require the case-name selector; wiring leaves must pass it (planned behavior, R2 in plan.md).
- `cases.json` declares every case but only `p2-r2-bucket-create` is `runnable`; other re-captures need a declaration flip plus grant.
- `noWriteDir` in `CaptureOptions` is a caller-observed directory the list test uses to show zero writes; the command itself writes nothing in `--list`.
