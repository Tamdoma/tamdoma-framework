# Review A: rest-lanes

Base `7f3874862`, reviewed head `f9fa5d4eb`. Diff: 3 files, +55/−16 (package.json, verify-aliases.test.ts, index-urls-runner.test.ts). No AREA.md touched. `debate: no` — no position/rebuttal artifacts, expected.

## Criterion checks (independent re-computation)

- C1: HEAD package.json — four `framework:verify:rest-*` lanes are direct core members; 124 unique leaf members across lanes, zero duplicates, exact union with the base's three lanes; ex-rest-a members occupy exactly rest-a (39) + rest-d (41); parity only in rest-d; `test:backlink-promotion-map` in rest-b; emdash pair adjacent in rest-c. Lane totals from the report's recorded base times: 139.34/117.39/117.38/139.34 s; a/d 1 ms apart, min item ≥ 1 ms — no single move lowers the slowest total.
- C2: `check lane-shape: 0` (`check-lane-shape-1792479912266-3101994.log`) — closure preservation, no-double-run, reached-exactly-once, pinned namespace (rest-d the only new script name), red-lane fixtures. `playback-lane.test.ts` enumerates `framework:verify:*` members dynamically — covers rest-d. `verify-stage fast` precedes core in the staged run.
- C3: `check index-urls: 0` — five retry cases record sleeps ([1000]/[1000,2000]) with all prior assertions kept; file 13.02 s → 13 ms. Minute-reset case untouched ([3000]). Fifth case correctly identified: the health-preflight 500 retries through `sleepFor`.
- C4: `check verify: 0` — `verify-stage framework:verify:core wall_time=149.9s exit_code=0` vs base 224.2 s; member-times log corroborates (all 133 exit 0). No member red only under the new layout.
- Merge-gate receipt: `verify leaf f9fa5d4eb: green`.
- Trailers: `ee9cdb9f0` carries both required `Test-Change:` trailers.

Docs: no markdown names the lane scripts; documented behavior unchanged — no doc needed an update.

## Findings

No Fixes.

### Nits

- N1 — `plan.md` D3's per-lane origin counts for rest-b ("9 ex-rest-b") and rest-c ("8 ex-rest-c") are swapped relative to the committed lists (actual: rest-b 12 ex-b + 11 ex-c; rest-c 7 ex-b + 13 ex-c) and rest-d says "41 ex-rest-a" (actual 42 incl. parity). Cosmetic plan-prose mismatch only; every binding number (totals, membership) is right and the tests assert the real pins. Deferred: plan is a phase artifact, not a shipped contract. Promote if plan text ever drives a mechanical checker.

## Verdict

ready
