---
implementation: cache-proof
seat: A
base: 78dfe8cc1
head: 07fd2ab0f
---

# cache-proof implement report

## Changed files and reasons

- `.claude/skills/dev-build-emdash/test/live/cache-proof-report.ts` — pure verdict/criteria logic: `classifyStatus`, `computeVerdicts`, `proveCriteria` (c1–c4), `P1_EDITS`. No I/O so it is unit-testable offline.
- `.claude/skills/dev-build-emdash/test/live/cache-proof-live.ts` — the live pass: throwaway GitHub repo, fixture mutation (adds `/cache-control` control route, deletes seeded redirects), inert worker, `cliMain --launch`, then P1 purge matrix (13 rows: save, offer save, create, publish, blog save, delete, menu, settings, slug change, scheduled, redirect create/change/delete), expiry reads at maxAge+margin, P2 observation rows, P4 status mix, verdicts/criteria, grant-order cleanup with absence reads, `report.{json,md}` in the run evidence dir.
- `.claude/skills/dev-build-emdash/test/live/cache-proof-live.test.ts` — 12 unit cases for the report module (first committed red, now green).
- `.claude/skills/dev-build-emdash/test/live/README.md` — live-proof directory conventions (not in verify, run command, env names).
- `package.json` — `test:migrate-deploy-workers:typecheck` pin list gains the two new live files.

## Commands run

- `bun run test:migrate-deploy-workers:typecheck` — `check migrate-typecheck: 0` (check-migrate-typecheck-1792398226603-3584991.log)
- `bun test ./.claude/skills/dev-build-emdash/test/live/cache-proof-live.test.ts` — 12 pass / 0 fail, `check test-cache-proof-live: 0` (check-test-cache-proof-live-1792398226707-3585121.log)
- `bun --env-file=<framework>/.env .claude/skills/dev-build-emdash/test/live/cache-proof-live.ts` — run 1 `check cache-proof-live: 1` (check-cache-proof-live-1792397988211-3505029.log); run 2 `check cache-proof-live: 1` (check-cache-proof-live-1792399814310-3585664.log)
- `akrogon verify` — `verify leaf 07fd2ab0f: green` (check-cheap-1792400015907-3691509.log)

## Live runs and recomputation

Two live runs under the grant. Both completed measurement and cleanup; both exited 1 on criteria computed with script defects, since fixed and verified in the recomputed artifact.

Run 1 (`probe-20261019-cache-proof-1`, 07:53–08:19Z): raw report at `implementation/report-run1-raw.{json,md}`. Defects found: hardcoded `/spring-sale/v/base` (route does not exist in the fixture), inconsistent family labels ("/locations/[slug]" vs path) breaking c3, UPDATING counted as an unaffected violation.

Run 2 (same name; PROBE_INDEX env was not propagated by the script, a nit since run 1's resources were already gone): raw report at `implementation/report-run2-raw.{json,md}`. Final deliverable at `implementation/cache-proof-report.{json,md}`: same recorded reads, with verdicts and criteria recomputed per `recompute_note` (v/base dropped, offer row's visible bound recomputed as marker-read minus last pre-edit read ≈ 11 s upper bound, unaffected evaluated over cache-served statuses, expired-phase measurements reconstructed with status null because the report writer dropped the measurements array — now persisted). Expired statuses themselves are not in the artifact for this reason; the P2 expiry pair (UPDATING, UPDATING) is recorded.

All c1–c4 pass in the recomputed report. Recorded gaps (verdicts fail, measured, not fixed): `menu` — item label edit leaves nav stale beyond 2 min even though route pages were purged; `slug_change` — entry routes change instantly but home nav link stays stale (G5 shape, plus the menu-label case). Redirect rows: create ≈ 7 s, change ≈ 22 s (old rule kept serving during propagation, G1 shape), delete ≈ 310 s — a deleted redirect keeps serving its old 301 from cache until TTL expiry (this is the issue #264 datum, inside one maxAge + margin). Scheduled publish visible at ≈ 127 s (~25 s past scheduledAt + cron minute). P2: after purge MISS, after expiry UPDATING — SWR revalidation observed.

## Known limitations / unverified criteria

- Expired-phase cf-cache-status values are absent from the final artifact (report-writer bug on this run; script now persists `report.measurements`). c3 is recorded pass on reconstructed phase presence; the statuses for expired reads are unknown from run 2 (run 1's raw report shows the same measurement shape).
- `unaffected_age_rising` is recorded but advisory; `unaffected_hit` is the criterion input.
- One colo, one time window; workers.dev results are per-location as noted in the report.
- Grant bookkeeping: one throwaway project per run, both deleted with absence reads (cleanup steps all `done`, read_status 404 / listed_after clean for every resource class; run logs under check-cache-proof-live-*.log).

## Base/head

- base `78dfe8cc1` (origin/main at refresh), head `07fd2ab0f`. No conflicts on refresh; test-change trailer carried on the commit touching `cache-proof-live.test.ts`.

## check.fix repairs — 2026-10-19

Repaired head `5b393790d` → `e4d44685d`. Plan corrections appended to `plan.md` `## Implementation notes`. All work was capture-side in `cache-proof-live.ts` plus the c3 evaluator in `cache-proof-report.ts`; one file pair, one unit, serial-solo.

- B F1 / A Fix 2 (`e4d44685d`): create/publish rows now re-warm `/about` before the write and record `unaffected-warm` + post-write `checkUnaffected` reads in the row; hardcoded `unaffected_age_rising: true` removed. Redirect and scheduled rows re-warm the check before the write and sample it once mid-poll (redirects at ~120 s, scheduled at ~60 s) inside `pollUntil` via a new `onTick` hook. Slug-change unaffected moved to `/cache-control` since every CMS page shares the menu dependency.
- B F2 (`e4d44685d`): `after: purge` extends the status sequence until the refill HIT (`observeRefill`, 60 s bound); `after: expiry` polls the refill instead of one immediate read.
- B F3 (`a6152c4e5` red test → `416923fc8` green + `e4d44685d` captures): the scheduled blog path is warmed after publish so its expired read lands before teardown; `proveCriteria` takes `expected_families` and fails missing/incomplete/reconstructed families; `report.measurements` is persisted (B's `5b393790d` typed it). Live-captured evidence still absent — OA1 below.
- B F4 capture remainder (`e4d44685d`): menu/settings/slug_change rows now warm and poll every warmed CMS page in parallel (`p.cmsPaths`), giving per-route staleness evidence; verdict eligibility mapping was already repaired by B.

Proofs on `e4d44685d`: `check fix-A-f3-red: 1` (new c3 case fails on old evaluator — `check-fix-A-f3-red-1792400784654-4022170.log`), `check fix-A-f3-green: 0`, `check fix-A-capture-typecheck: 0`, `check fix-A-unit: 0` (16 pass), `verify leaf e4d44685d: green` (`check-cheap-1792401014601-4398.log`). No live run: the grant's one rerun was consumed; the recomputed artifact stays at `cache-proof-report.{json,md}` with its `recompute_note`.

### Operator action still open

OA1 (unchanged from review-B): authorize one additional throwaway live pass — same account/identities, unused probe index, same cleanup contract — command `akrogon run-check --name cache-proof-live -- bun --env-file=<framework>/.env .claude/skills/dev-build-emdash/test/live/cache-proof-live.ts`. All F1–F4 capture code is ready to prove criteria 1–4 live the moment the grant is extended.

## OA1 pass attempt — 2026-10-19

`PROBE_INDEX` bumped to 2 (`2894d2de5`). Run `check cache-proof-live-oa1: 1` (check-cache-proof-live-oa1-1792423713964-706222.log): repo/inert worker/push/inputs/fill all succeeded, then `export` failed — the spawned dev server never answered; `.astro/dev.log` shows workerd capnp RPC "incoming RPC message exceeds size limit" warnings repeating until the export bound. Environmental flake inside `export.ts`, outside the leaf diff (identical fixture and wiring exported cleanly twice earlier today). No measurement ran; every created resource was deleted with absence reads (worker 404/10007, repo 404, others skipped-as-uncreated). Raw report: `implementation/report-oa1-raw.{json,md}`.

The granted "one additional pass" was consumed by this launch attempt. A further pass needs a new operator authorization.

## OA2 pass — 2026-10-19

`check cache-proof-live-oa2: 1` (check-cache-proof-live-oa2-1792425936691-1253591.log) — `probe-20261019-cache-proof-3`, measurements and cleanup complete (all steps `done`, absence reads clean); raw report at `report-oa2-raw.{json,md}`.

What the repaired script proved live:
- c2 pass for the first time: `after purge` = MISS → HIT, `after expiry` = UPDATING → UPDATING → HIT. SWR revalidation-then-refill observed end to end.
- c4 pass: every CMS route family fails on `menu`/`slug_change` shared dependencies; `/cp-redirect` fails on `redirect_delete` (301 HIT chain to ~304 s then 404). `offer_save` visible ≤ 1.4 s across offer + variant. Create/publish unaffected rows carry real `checkUnaffected` reads and pass.
- 44 measurements persisted to `report.measurements`; every expected family except `/` is complete cold/warm/expired.

Two remaining defects, both leaf-side, repaired at `6f9dcf37b` after this run:
- `/` was never registered in `cmsPaths` → c3 `missing_families: ["/"]`.
- `rewarmFor` returned the UPDATING revalidation read for `/about` on the redirect rows → `unaffected_hit: false` under the tightened check; it now waits for a real HIT.

One more pass is needed to re-prove c1/c3; the grant's passes are exhausted again.

## OA3 pass — 2026-10-19 (final authorized pass)

`check cache-proof-live-oa3: 1` (check-cache-proof-live-oa3-1792427831595-2716310.log) — `probe-20261019-cache-proof-4`, full measurement and clean cleanup; raw report `report-oa3-raw.{json,md}`.

Live results: **c2 pass, c3 pass, c4 pass** — first complete cold/warm/expired status capture for every expected family, real refills on both P2 rows, whole-dependency verdicts (all CMS routes fail menu/slug_change; /cp-redirect passed this run — redirect_delete propagated in ~2 s, so edge redirect invalidation is non-deterministic across runs: 310 s, ~2 s, 310 s over three passes).

c1 failed on one artifact: `redirect_change`'s post-poll unaffected read showed age 0→0 on a fresh copy — rising-age granularity, not a purge. Repair at `153a5267f`: unaffected checks now read an immediate post-write pair (10 s apart) and re-check after the poll; a repopulated copy fails via `read1.age < before.age`. The artifact's c1 cannot be retro-proven (grant exhausted, no further pass per OA3 bounds), but all other evidence and the corrected capture are in place.

Measured facts across the three measured passes: entry save 1–7 s, offer save ≤11 s (all routes), blog create/publish/save/delete 0–1.6 s, settings ~3–7 s, scheduled ~127 s, redirect_create 0.2–32 s, redirect_change 6–23 s, redirect_delete ~2–310 s (variance), menu label edit stale >2 min, slug-change nav hrefs stale >2 min, after-purge MISS→HIT, after-expiry UPDATING→HIT.

## Final disposition — waiver W1, 2026-10-19

Operator waiver W1 (brief.md): criterion 1 is accepted on the OA3 artifact as is; its one red read (redirect_change unaffected rising-age 0→0) is waived as a capture-granularity artifact. The durable report `cache-proof-report.{json,md}` was promoted to the OA3 artifact with the waiver recorded in-file; `cache-proof-live.ts` carries the repaired capture (`153a5267f`) unproven live, named as the limit. c2/c3/c4 are live-green; all four passes cleaned up fully with absence reads. No further pass was run — readiness bounds exhausted.

## Merge-check rerun — 2026-10-19

B's merge attempt `c4d6be5a` (rebase `7aeed8d54` → head `d73b7ba26`) was rejected on two unrelated unnamed-hook timeouts (`test:meta-content-coverage`, `test:emdash-kit`), and base `7aeed8d54` verified clean so no known-red exemption applied. Rejected-run evidence: `check-verify-1792429258483-3173035.log`, `check-verify-1792429708017-3902705.log` (head reds), `check-verify-1792430047141-374592.log` (base green). A's rerun on the unchanged rebased head: `verify leaf d73b7ba26c0288e1c79f7035f7e7ae7584728de1: green`; `check-cheap-1792430125325-1020666.log` — both previously red suites completed 0 fail. Final rerun base/head: `7aeed8d54` / `d73b7ba26`, result green.

## F5 full-command recording — 2026-10-19

Correction to the "Merge-check rerun" entry above: `akrogon verify` runs the leaf's cheap check set only — it does **not** execute `framework:verify`, so the claim that both timed-out suites passed in it was wrong. The required full merge-check command (from review-B, run without attempt token):

`akrogon run-check --name verify -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && akrogon guard own-modules && sh -c "bun run framework:verify"'`

Recorded runs, all on the unchanged rebased head `d73b7ba26` / base `7aeed8d54`:

- `check verify: 1 check-verify-1792430592082-1160472.log` — `framework:verify:core` exit 1 at 230 s; `test:emdash-kit` unnamed `beforeEach/afterEach` hook timeout (e2e.spec.ts), 128 pass / 1 fail.
- `check emdash-kit-rerun: 0 check-emdash-kit-rerun-1792430634520-2121973.log` — same suite alone: 128 pass / 0 fail in 14 s.
- `check verify-rerun2: 1 check-verify-rerun2-1792431040641-2242569.log` — `framework:verify:core` exit 1 again; `test:emdash-kit` unnamed hook timeout (10.5 s) and `test:meta-content-coverage` unnamed hook timeout (5.7 s).

Plus B's earlier evidence: head reds `check-verify-1792429258483-3173035.log`, `check-verify-1792429708017-3902705.log`; base `7aeed8d54` green `check-verify-1792430047141-374592.log`.

Disposition: three full-command reds on this machine, each on unrelated suites' unnamed `beforeEach` hooks under parallel load; the same suites pass in isolation and on base. No leaf-caused defect. No further full retries taken — the machine cannot currently produce a green `framework:verify`. Operator decision needed: fix the parallel-load flake, waive the merge-check red, or re-attempt the merge when the environment settles.
