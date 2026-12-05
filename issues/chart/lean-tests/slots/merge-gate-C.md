# Fork notes: merge-gate (slot C)

## Q1: Full `framework:verify` at merge

**(1) Pick: Hardened O1.** `merge_checks.verify` runs `cheap` + affected-area tests, failing closed to full verify on `HEAD==AKROGON_BASE`, unset base, diff error, or shared edits (`package.json`, `bun.lock`, `hooks/`, `workflow/`, `_shared/`, `tsconfig*`, `biome.json`), plus a **nightly full run on `origin/main`** (host `systemd --user` timer via `akrogon verify --holder ...`, alerting watch).
- **Reason:** Full verify caught 12 verified cross-area breaks in 10 days (Nov 24–Dec 3; 10 after green `cheap`): **8 from shared edits** (caught pre-merge by fallback) and **4 from local edits** (2 `hooks:selftest` invariants, `client-voice-spine`, `identity-text-truth`). Meanwhile 76/87 open `test-trim` leaves edit one area's tests (no `package.json`) yet burn 11.2m/merge at 64% Dec 1–5 first-run reds (mostly unrelated EmDash flakes, e.g. `satellite-content-test-audit`).
- **Cost:** ~150-line selector (rewired in `verify-collapse`), host timer, ~1–4 local cross-area breaks/10d caught nightly (~1/10d once trimmed spines always run).

**(2) Rejected:** **O3 (cheap + schedule)** misses 94% (45/48) of real non-`cheap` catches—including 27 same-area regressions missed by `cheap`/review (~1.5–2 breaks/day on `main`)—and needs `merge_covers: []` plus dropping `rerun.verify` (`config.ts`). **O2 (per-batch full, framework-only)** is unsafe without akrogon changes (Q2). **O4 (keep full + trim/split/collapse)** sends ~107 open leaves through 6–11m full runs (~11–20h + unrelated flakes) against operator intent; revisit post-`verify-collapse` if full ≤2–3m.

**(3) Evidence:** **T1 (repo telemetry/git, 2026-11-01–12-05):** `verify-runs.jsonl`: 1,030 merge rows (997 head, 33 `compares`, 12 incomplete; 433 red head, 31 red base; med 588s, p90 799s, 153.5h; Dec 1–5 med 670s; `cheap` med 24s). `timings.jsonl` shows 1,117 `verify` rows because `commandRow` (`verify.ts`) logs a second row per `framework:rerun` (100 reruns: 61 rescues, 39 red; 1,016 setup-ok + 100 ≈ 1,117). Haiku correction: `failures[]` exists on 100% of red setup-ok merges since `2026-11-12T12:29Z` (337 runs); of 137 exact-sha `red->green(new_sha)`, 20 shared `patch_id` (rebase-only), leaving 117 real fixes (91 with `failures[]`, 48 with diffs: 1 `cheap`-only, 27 same-area, 2 deleted, 12 verified cross-area). Relay correction: `tailwind-v4-guide` (2026-12-03, `case.md`) was a pre-existing external-loader flake on `main`. **T2 (practitioner, Oct 2026):** Anthropic (`anthropic.com`, Oct 2026; 2,500->30,000 agent merges/day) replaced full-suite merge locks with Test Impact Analysis + post-merge/pre-deploy checks; CircleCI Smarter Testing GA (`circleci.com`, 2026-10-13; CI vendor) pairs coverage selection with auto-rerun and full backstops because smaller subsets amplify flakes.

**(4) Pitfalls & removals:** `compares` sets `sha==akrogonBase` (`verify.ts`), emptying `git diff` -> fail closed on `HEAD==AKROGON_BASE` (covers nightly `main`). `resolvedOnMain` clears `main-red` on any green landed `verify` -> nightly watch alert (*exact fix: akrogon, out of scope*). `decideSlow` flags full fallbacks -> tolerate during trim (*split: akrogon, out of scope*). `merge_covers: [cheap]` + `rerun.verify` stay valid (`cheap` runs; `rerun-named-failures.ts` scans `framework:verify`).

**(5) Missing questions:** Does O1 supersede `akrogon-review 2a` and narrow `wiring 3a` T2 to full/nightly runs (reverting if post-collapse ≤2–3m)? Who triages/reverts nightly reds?

## Q2: Full run once per batch without akrogon changes

**(1) Pick: Reject fake per-batch scripts; use O1.**
- **Reason:** Pre-push batching needs akrogon changes. Akrogon deleted member stacking in `6640ab5f` (2026-10-14) and `6e7a33ff` (2026-10-19); all 158 `members` rows in `merge-attempts.jsonl` predate Oct 19, all 1,269 since are single-holder. `mergeTurn`, `buildStack`, `landAttempt`, `landPush` verify/push one leaf per turn; `config.ts` lacks batch knobs.
- **Cost:** None beyond O1. *Out of scope (akrogon):* pre-push stacking + bisection or native post-merge verify.

**(2) Rejected:** **Queue-drain skipping** (reading `<git-common-dir>/../issues/open/**/state.yaml` while ≥1 leaf awaits `merge`; 279/536=52.1% of merges since Nov 1, 257 bursts avg 2.09): akrogon pushes `L1..L(k-1)` on exit 0. A break in `L1` reds `main`, misblames `Lk` in `check.repair`, and on `taken8Trigger` retry `knownRedReceipt` matches red `base=L(k-1)` and **lands `Lk` onto red `main`**. **Every-N counter:** same blame inversion; bursts <N stay unverified.

**(3) Evidence:** **T1 (akrogon, 2026-10-14–12-05):** `6640ab5f`, `6e7a33ff`, `batch.ts`, `land.ts`, `next.ts`, `phase.ts`, `config.ts`, `merge-attempts.jsonl`, `log.jsonl`. **T2 (practitioner, 2026-08-16):** Théo Penavaire (`theopnv.com`, CI consultant, *"Merge queues: how many changes can you land at once?"*) proves batching fails unless `N×p < 1`; at ~21% post-rerun / 64% first-run reds, even true batching thrashes.

**(4) Pitfalls & removals:** Arrival starvation -> reject queue-drain (emergency bridge only: cap N≤5 + O1 on skipped leaves).

**(5) Missing question:** Accept post-push blame inversion for burst savings during `test-trim`, or keep O1's per-leaf isolation?

## Q3: CPU cap during verify

**(1) Pick: Two-layer framework cap now.** Wrap `framework:verify` and `framework:verify:cheap` in `taskset` pinning 50% of cores (`0-15`/32), default `TAMDOMA_VERIFY_JOBS=4` in `run-verify-stages.ts` (routing standalone `cheap` through it), and lower `--parallel=N` (`hooks:selftest` 8->4, others ≤3) so `lanes×workers≤16`.
- **Reason:** Bare `bun run --parallel` (Bun 1.4.5) is unbounded (40×0.4s in 0.42s): `cheap` spawns 26 lanes, `core` spawns 15×`--parallel=3..8` (33+ workers + Astro/esbuild, Chromium, `workerd` -> load 65/32 cores). `akrogon-land.slice` sets `CPUWeight=1000`, no `CPUQuota`; `run-check.ts` cuts `DBUS_SESSION_BUS_ADDRESS` (blocking `systemd-run`). `/usr/sbin/taskset` needs no D-Bus/root, inherits to children, and caps `nproc`/`availableParallelism`/`hardwareConcurrency` at 16.
- **Cost:** ~15–30% slower full runs, offset by O1/`verify-lane-split`. *Out of scope (akrogon):* `CPUQuota=1600%` in `akrogon-land.slice`.

**(2) Rejected:** **No cap** (`verify-lane-split` adds lanes, worsening spikes); **`--max-concurrency`** (0 `test.concurrent`/`--concurrent` uses; ignores `--parallel`); **`TAMDOMA_VERIFY_JOBS` env alone** (`constructedEnv` strips unlisted vars unless defaulted/inlined or in `pass_env`; misses standalone `cheap` and child pools).

**(3) Evidence:** **T1 (host/source, 2026-12-05):** 32-core `nproc`, Bun 1.4.5 `--parallel` bench, `taskset -c 0-15` `hardwareConcurrency=16`, `run-verify-stages.ts`, `package.json`, `akrogon-land.slice`, `run-check.ts`.

**(4) Pitfalls & removals:** Fixed `0-15` breaks smaller hosts -> compute `0-$(( $(nproc)/2-1 ))` (min 1). `verify-aliases.test.ts` pins scripts -> update or wait for `verify-collapse`.

**(5) Missing questions:** Target headroom (50%=16 vs 75%=24 cores), and should `verify-lane-split` benchmark 6m under that cap?
