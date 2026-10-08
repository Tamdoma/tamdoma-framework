# Merged map · verify-speed (A, B, C)

Sources: map-A.md, map-B.md, map-C.md. Tags name the slots whose own map holds the line.

## Facts agreed
- Core is 129 sequential scripts; log 4 core ≈ 1,942-1,955 s. Four browser suites ≈ 1,484 s (76%): render-satellite 516, variant-review 502, cf-workers-deploy 330, audit-satellite-network 135 (A,B,C).
- Bun 1.4.2 has `bun run --parallel --no-exit-on-error`, no cap flag (A,B,C). `bun test --parallel=N` exists, implies `--isolate` (B,C).
- Port 4377 is a string assertion, not a bound port; e2e servers and Chrome use port 0 / mkdtemp (B,C). A's fixed-port list is mostly config strings and Playwright configs that bind 0 or run `astro build` only (C).
- Root-state guard checks one sentinel around the whole run; it is detection, not isolation (B), and parallel children do not change it (A,C).
- Merge reruns `checks` before `merge_checks`: selftest twice, parity/contracts ~5x, ≈3 min (A,B,C).
- akrogon already batches merges and reuses a tested result on record-only restacks (B,C). C: 6 of 14 leaves at/after merge are `solo: true` because `checksums.json` rebase conflicts dissolve the stack, so each queued leaf still pays its own verify (C).

## Cross-script hazards found
- emdash-kit: `test:emdash-kit` installs into the committed site dir, `test:e2e:emdash-kit` needs it, clears `.wrangler`, rewrites and restores `entry-ids.json`, may remove `node_modules`; `hooks:verify-mojibake` reads that ignored `node_modules` (B). Install, unit, e2e stay in one lane in order, and the scanners must not overlap the e2e (B,C partially; C named only install→e2e).
- `test-audit-satellite-network` fixed `.temp` root, `reset()` deletes it (B). Only one script uses it, so it blocks two runs in the same checkout, not lanes (B,C).
- variant-review writes shared `self-test.log` and per-case output dirs under one `.temp` root (B). Cases are independent child processes with own Chrome (B,C).
- Deploy tests swap `process.env`, `fetch`, `Bun.spawn`, `Bun.sleep` per file, so no `--concurrent` cases there (B).
- Renderer fixture code mutates process-wide vars (`fixture-ctx.ts:378-379`), fine across processes, unsafe within one (B). site-nav already runs 10 browsers via `Promise.all` (B).

## Forks and positions
### Q1 · Concurrency mechanism for core
- Lane aliases in package.json: core = `bun run --parallel --no-exit-on-error lane-1..N`, each lane `--sequential --no-exit-on-error`, binned by measured time, heavy suites one per lane (B,C; A switches here after gate-composition 3b, which foreclosed an executable inventory and kept package.json aliases). Keeps contracts-verify `reachableScriptNames` and `test:changed` `isCompositionAlias` working (C). Cost: lane membership drift, removed by one alias assertion that the lanes' union equals the core set with each script once (C; B R1).
- Custom pooled runner script (A's map). Rejected by A after merge: second inventory, contradicts gate-composition 3b.
- Flat `--parallel` over all 129: rejected (A,B,C).
- Reopens only reporting-main-run 1a's `--sequential` mechanism; its reason (every failure shown, non-zero exit) is kept by `--no-exit-on-error` at both levels (A,B,C). Probe by A 2026-10-08: nested lanes ran concurrently, every step ran after a failure, outer exit 3.
- Lane count: fixed 6-8 (C), "a few bounded lanes" (B), CPU-derived (A's map). A now: fixed, because lanes are literal aliases and consumers then get the same shape everywhere.

### Q2 · Hot suites
- variant-review: run the 16 case processes concurrently with a small cap, unique per-case output and per-case log (C; B's O2, which keeps the CLI boundary). B: browser reuse (O1) only after profiling shows startup dominates. A: concurrent case processes work whatever dominates, so no profiling gate.
- render-satellite: `bun test --parallel` over its files, so site-nav (368 s) overlaps chrome-copy (118 s) and the rest (C). Floor becomes site-nav ≈ 370 s (C). B: watch browser count (10 from site-nav plus others).
- cf-workers-deploy two 60 s `join prep` negatives: trace, then fix the demonstrated wait (B,C). Changes production capture code (`unchanged-output.ts:623-637`). After lanes it is off the critical path (330 s < 370 s) (A).
- audit-satellite-network 135 s: not on the critical path (A).

### Q3 · Duplicate checks at merge
- Leave for now (B,C). Operator config dedupe on main (A's map). akrogon opt-in later as its own issue (B).
- gate-composition 1a names selftest in the `checks` baseline (C), so dropping it from `checks` reopens that lock.

### Q4 · Regrowth guard
- Timing ranking printed per run, no failing budget (A,B,C). C: ranked table at end. B: timing as evidence in leaf, no blocking timer. A: Bun already prints `Done in` per script; a ranked table at the end needs a wrapper that reads output, which is a new moving part.

### Q5 · Batch dissolution on checksums.json (outside #199 text)
- Out of this chart, own chart (C). Not raised by A or B. C: with working batches 7 queued leaves need 1-2 verifies, not 7.

### Q6 · Target and evidence
- One controlled full run with per-script timing as leaf evidence, after live merges allow (B). ~15 min ceiling (B) vs ~10 min (C, Fowler). Expected: lanes alone ≈ 9 min; with render-satellite and variant-review ≈ 7 min (C).

### Removed from earlier B/C proposals
- Duplicate file invocations (three satellite-ledger files and prepare-briefs-live-plan run twice, ≈28 s) (B F12): include in the lanes leaf with the union assertion, or leave (A undecided).

## Open questions
- Lane count (Q1), variant-review mechanism (Q2), join-prep in or out (Q2), duplicates (Q3), ranking yes/no (Q4), batch dissolution chart (Q5), time ceiling (Q6).

## Where slots differ
- Runner shape: settled to lanes after merge (A moved).
- variant-review: B wants profiling before choosing; A,C pick concurrent case processes now.
- join-prep: B,C include it; A puts it off route as off the critical path and a production-code change.
- Duplicate merge checks: A config step; B,C leave.
