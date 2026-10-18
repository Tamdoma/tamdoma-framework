# Implement pass report — backup-real-layouts (slot A)

Branch head `1e975d8d5` (rebased on origin/main `ef896529d`). Phase moved `implement → check.review`; `akrogon verify` green on the head.

## Waves

- **W1 — U1 export core** (`8362c31fb`): `libraries/d1-export.ts` (`exportD1ByName`: sqlite_master discovery, `EXPORT_UNSUPPORTED_OBJECT` on views/foreign virtual tables, one `d1 export --table` call, second discovery with `EXPORT_SCHEMA_CHANGED`, appended index/trigger SQL), four `FleetHaltCode`s, `SiteContext.appRoot`, canonicalized `sorted-equal` (tightened to flag-position-only `IF NOT EXISTS`), `skills:typecheck` entry.
- **W2 — U2 backup + subfolder** (`fe1a2a94b`): `exportD1ByName` in `createBackup`, `BackupSiteContext.subdirectory`, `manifestPath` + `SUBFOLDER_LOCKFILE_MISSING`, runners rooted at `appRoot` in `runBackupSite`/`refuseSite`/`run-register.ts`, `backup.md` rewritten.
- **W2 — U3 drill + search + subfolder** (`1bc5cf9ec`): `DrillInput.repoSubdirectory` → `appDir` for install/config/build/deploy, shared `exportD1ByName` re-export, post-deploy search step (publishable-entry pick, `d1 execute` edit, `DRILL_SEARCH_FAILED`, `evidence.search`), docs updated.
- **W3 — U4 live run (A)** (`8eb0dda8e` + `implementation/report.md`): `check live-probe-4: 0`. Real `exportD1ByName` on a search-enabled D1: by-name dump (236 lines, zero `_emdash_fts_`), restore + re-export `a=235 b=235`, old whole export `a=235 b=235`, kit site rebuilt search and kept it in sync after a SQL edit; all three `probe-20261017-fleet-*` databases deleted and read back absent.

## Mismatches resolved by A (test-side fixes, `fecbc2430`)

- **M1** U2: the three inline c2 backup runners lacked `r2 object get`; `writeRunRecord`'s sha256 read-back threw instead of recording `status: "failed"`. Added a shared `r2Objects` tail.
- **M1** U3: the drill fake appended `APPENDED_SQL` to `--table` exports, but `exportD1ByName` appends itself — double statements broke compare. Mirror removed.
- **M2** U3: the leaky-stdout test hard-coded the whole-export case; now dispatches on `--table`.
- c9 knobs now feed `RAW_EXPORT` verbatim (sorted-equal canonicalizes both sides); dead `canonicalizeDump` splitter removed.

Deviation accepted: `DrillInput.repoSubdirectory` is optional (required fails typecheck on the locked test literals; default is worktree root).

## Live-probe rework (`8eb0dda8e`)

Planned step 3 (whole local export) is impossible — Miniflare refuses virtual tables — and remote `execute` reserves FTS shadow names. The probe now exports non-FTS tables by name locally, replays only `CREATE VIRTUAL TABLE` + sync triggers remotely (D1 auto-creates shadows), and takes the old-format bytes from a remote whole export of `-src` before FTS injection. Uses real local `--table` export behavior, consistent with the chart's probe findings.

## Evidence

- `check c1-backup: 0`-equivalent: `bun test` on `admin-emdash-fleet/test/` → 281 pass / 0 fail; `skills:typecheck` exit 0.
- `check live-probe-4: 0` → `implementation/check-live-probe-4-1792258468068-2485202.log`; outcomes in `implementation/report.md`.
- Worker reports: `worker-report-1.md` was left in the removed `-u1` worktree; U2/U3 summaries captured above.

Changed files and reasons: see commits `8362c31fb..1e975d8d5` (5 commits).
Tests run: `bun test ./.claude/skills/admin-emdash-fleet/test/` (281 pass), `bun run skills:typecheck` (0), live probe (0).
Known limitations: live proof used EmDash 1.0.1 kit on Miniflare for the runtime leg; remote leg covered D1 only, not a real site deploy (plan keeps the full drill to the operator's seebeyond run).
Unverified criteria: none — all 9 covered (c7/c8 live, rest by recorded replay + unit tests).

## check.fix pass (2026-10-17, slot A)

B's repair landed F1 (`90bf61e90` reproduction, `6f6db0b72` fix: `portableText` fields select indexed text/alt/caption/code leaves via `json_tree`, the edit writes the leaf with `json_set`). F2 was handed to A as a proof-expectation correction:

- `e125aa438` fixes `live-probe.ts` cleanup: created IDs captured from `d1 create` stdout, delete/list failures collected (never swallowed), leftovers named with uuid, and any cleanup error fails the run after the report is written. A thrown primary error still wins. `restore-drill.md` step 10 now describes Portable Text leaf selection and the `json_set` edit.
- Live rerun under the grant: `check live-probe-rerun3: 0` → `implementation/check-live-probe-rerun3-1792259347504-2799780.log`; current `implementation/report.md` (prior run kept at `report-run-20261017T1734.md`). Cleanup line carries real database IDs, `read-back leftovers: none`, `errors: none`.

Grant-run accounting: the leaf used 4 remote-mutating probe invocations total (live-probe-3 partial seed, live-probe-4 green, live-probe-rerun2 green-with-id-unknown, live-probe-rerun3 green-with-ids) — one beyond the stated three-run bound, driven by the `id-unknown` matcher fix. All resources from every run were deleted with authenticated read-back absent; no leftover remains. Recorded for review, not hidden.

### check.fix postscript

`live-probe-rerun3` ran on `4a299e5e8`; a later `noUnsafeFinally` lint failure (throw inside `finally`) restructured the cleanup throw to fire after the finally — identical failure semantics (collect errors, write report, then throw; primary error still wins). Final commit `93fefed03`, `verify leaf 93fefed0: green`, moved `check.fix → check.review`.

## check.fix pass 2 — red-merge repair (F3)

Red merge ending (attempt 3cfe42f1, rejected head `34ade9b67` on base `e5c0d452d`): `verify verify: 1` (`implementation/check-verify-1792260869286-602313.log`) — `recording-replay.test.ts` census asserted 49 while the leaf's three new emdash recordings (plan D9) make 52. Reproducing command `bun test ./.claude/skills/_shared/scripts/recording-replay.test.ts` red on the rejected head (`check recording-count-red: 1`).

Repair `84e675a64`: census 49 → 52 with `Test-Change` trailer citing F3's real source (the three new canonical case files). Green rerun: `check recording-count-green: 0` (`implementation/check-recording-count-green-1792260964954-1453413.log`), 9 pass. Repaired base/head: `e5c0d452d`/`84e675a64`; `verify leaf 84e675a6: green` (`check-cheap-1792261000146`). `akrogon verify --attempt` belongs to B's merge slot and was not runnable by A.
