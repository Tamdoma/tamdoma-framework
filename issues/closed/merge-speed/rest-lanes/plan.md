# Plan: rest-lanes

Debate is off (`debate: "no"`); this plan is direct synthesis from brief and design.

## Decisions

- D1 — Four sequential rest lanes under `framework:verify:core`, named `rest-a`, `rest-b`, `rest-c`, `rest-d` (new alias). All keep `bun run --sequential --no-exit-on-error`; core keeps `bun run --parallel --no-exit-on-error` and gains rest-d as 13th direct member. Locked: no pool, no new runner, fast still precedes core (design `lanes`, `stages`).
- D2 — Base per-member times measured on this leaf's base on this host, 2026-10-20, base SHA `7f3874862` (= current HEAD before leaf commits): a parallel run replicating `framework:verify:core`, all members green, loadavg 12.92/5.04/2.50. Lane sums: rest-a 224.2 s (the wall), rest-b 146.5 s, rest-c 142.8 s. Direct members: cf-workers-deploy 108.4, meta-content-coverage 100.1, playback-probe 100.0, audit-satellite-network 71.5, motion-probe 46.9, render-satellite 35.1, variant-review 25.6, port-parallel 2.2, recording-replay 0.1. The full per-member table is pasted in `implementation/report.md`; raw capture at `/tmp/rest-lanes-base-times.json` is reproduced by the measurement procedure in D9.
- D3 — Lane assignment (times are the D2 base measures):
  - `rest-a` 139.34 s, 39 members (all ex-rest-a).
  - `rest-b` 117.39 s, 23 members: 12 ex-rest-b (incl. `test:backlink-promotion-map`, excl. `test:variant-parity`) + 11 ex-rest-c.
  - `rest-c` 117.38 s, 20 members: 8 ex-rest-c incl. `test:emdash-kit` immediately followed by `test:e2e:emdash-kit` (pair = 93.47 s), 9 ex-rest-b, `test:migrate-deploy-workers:typecheck`, `test:action-check`, `test:e2e:action-activation`, `test:sb-cf-domain-meta`, `test:sb-lens-meta`, `test:backlink-coverage`, `test:offer-import-gate`.
  - `rest-d` 139.34 s, 42 members: 41 ex-rest-a + `test:variant-parity` (54.49 s).
  - Ex-rest-a members occupy exactly two lanes (rest-a, rest-d) — "rest-a splits in two". `test:variant-parity` left rest-b. `test:backlink-promotion-map` stayed in the lane named rest-b. emdash pair stays adjacent in rest-c, unit before e2e.
  - Local optimum by base times: slowest lanes rest-a/rest-d are 1 ms apart (139 340 ms / 139 341 ms); moving any item — or the emdash pair (93.47 s) — from rest-d to any other lane leaves the other tied lane at ≥ 139.34 s, and every member of rest-d is ≥ 1 ms. No single move lowers the slowest total. B/C at 117.4 s cannot beat it either (any moved item lands on a ≥ 139.34 s lane).
- D4 — `package.json` member order inside each lane preserves each member's original within-lane order (ex-rest-b items before ex-rest-c items in b/c lanes; parity appended last in rest-d). Order is cosmetic; totals are what matter.
- D5 — `verify-aliases.test.ts`: replace "the rest-b remnant is exactly two sequential rest lanes with disjoint members" with a four-lane test: every `framework:verify:rest*` core member is sequential no-exit-on-error, lane member sets are pairwise disjoint, rest-b contains `test:backlink-promotion-map`, and no rest lane contains `test:variant-parity` other than by name check — rest-b must not contain it. Update the pinned namespace list to add `framework:verify:rest-d` (the only new script name). "emdash-kit unit and e2e stay in one lane in order" and all other tests stay unchanged — they read the lane set dynamically. `playback-lane.test.ts` already enumerates `framework:verify:*` core members dynamically and covers rest-d with no edit.
- D6 — `index-urls-runner.test.ts`: in the five retry cases that today sleep real seconds through `sleepFor` → `Bun.sleep` (429→1 s; 500-malformed→1 s+2 s; 503 indexing_paused→1 s+2 s; 503 other→1 s+2 s; health-failure 500 on `GET /`→1 s+2 s), replace `Bun.sleep` with a recorder and assert the recorded waits: `[1000]` for 429 and `[1000, 2000]` for each 5xx case. This preserves retry counts/results and proves the computed backoff is unchanged while the clock no longer waits. The minute-reset case (`sleepCalls` `[3000]`) already stubs and is unchanged. Library code (`monkey-indexer-rest.ts`, `run-index-urls.ts`) is unchanged — the design says the test drives the mocked server differently, not the code under it.
- D7 — Brief/design conflict resolved by design: criterion 1 bounds the planned lanes only by base times (no head-run bound; design's held disagreement rejected a guessed cap inside noise).
- D8 — Repair scope (brief): a member red only under the new layout is diagnosed at its isolation cause (shared scratch/order between former neighbours now parallel), fail-first reproduced in the owning code's tests, fixed where it lives or moved back. No rerun-until-green. Measurements retaken on the final repaired head.
- D9 — Head measurement procedure (repeat of D2 for the report): same host, similar load (record loadavg), run `framework:verify:core` member-replicating parallel measurement to capture per-member times, plus the configured `verify` run for stage walls. The criterion-4 evidence is the `verify-stage core wall_time=` line plus the member table, base vs head.

## Read-first paths

- `package.json` scripts `framework:verify:*` (the only product edit).
- `.claude/hooks/tests/verify-aliases.test.ts` — lane shape/namespace tests.
- `.claude/hooks/tests/playback-lane.test.ts` — dynamic lane enumeration (no edit).
- `.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts` + `_helpers/mi-rest-mock.ts` — retry cases and sleep stub.
- `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts` — `sleepFor`/`shouldRetry` (read-only, unchanged).
- `.claude/skills/test-audit-backlink-portfolio/test/promotion-map.test.ts` — pins `test:backlink-promotion-map` to rest-b.
- `.claude/hooks/scripts/run-verify-stages.ts` — prints `verify-stage core wall_time=` lines.
- `docs/reference-index.md` → `.claude/hooks/AREA.md` for hook test conventions.
- `learnings/LESSONS.md` — nothing lane-related applies.

## Interfaces

- No code interfaces change. `framework:verify:rest-d` is a new `package.json` script of the same `bun run --sequential --no-exit-on-error` shape.

## Checklist (waves)

Every wave holds one unit — each unit depends on the previous (test commit precedes product commit precedes final measurements) — so this is a serial-solo run: A implements, no workers.

### Wave 1 — planned test edits (test-only commits)

- [x] `.claude/hooks/tests/verify-aliases.test.ts`: new four-lane test (D5) + namespace list gains `framework:verify:rest-d`. → criteria 1, 2
- [x] `.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts`: stub `Bun.sleep` with a recorder in the five retry cases and assert recorded waits `[1000]` / `[1000,2000]` (D6). → criterion 3

Committed ahead of product code as `ee9cdb9f0`. Planned red recorded: `check lane-shape: 1` (`implementation/check-lane-shape-1792479803379-2886702.log`) — new lane test fails `Missing package script: framework:verify:rest-d` and the namespace list mismatches, 18 pass / 2 fail on the 3-lane base. The index-urls criterion is a test-internal driver change: its missing-behavior evidence is the base file's real-sleep marks (`[1.00s]`/`[3.00s]` per case, 13.02 s file wall); green run at 13 ms is `check index-urls: 0` (`implementation/check-index-urls-1792479829476-3063019.log`).

### Wave 2 — product edit

- [ ] `package.json`: add `framework:verify:rest-d`, set the four lane bodies per D3, add `framework:verify:rest-d` to `framework:verify:core` (13 members). → criteria 1, 2

### Wave 3 — head measurement and report

- [ ] Run the criterion commands below on head at similar load; record base-vs-head core wall, per-member times and index-urls file wall in `implementation/report.md`. → criteria 3, 4

## Verification (criterion → observation → command)

Runner commands already named inside criteria; `checks.cheap` covers the alias/test edits. All commands exist at `AKROGON_BASE`; only test-file contents change.

1. Criterion 1 (four lanes, split, pins, local optimum). Observation: `package.json` lane set/membership, plus the recorded D2 base-times table and lane totals reproducing the D3 local-optimum arithmetic in `implementation/report.md`. Boundary: package scripts and the report's numbers. Failure caught: a missing/doubled lane, parity back in rest-b, pair split, promo-map out of rest-b. Command: `akrogon run-check --name lane-shape -- bun test ./.claude/hooks/tests/verify-aliases.test.ts` (seconds). Report-side: the checker's own re-addition of the D2 table (no command needed). Rerun trigger: package.json script change. Planned-test red: with the test committed and package.json still on 3 lanes, `lane-shape` fails (`Missing package script: framework:verify:rest-d` inside the new lane test, and the namespace test's unequal list).
2. Criterion 2 (same checks, once each; failures still visible; playback guard). Observation: `framework:verify` closure equality vs `AKROGON_BASE` and single-reachability of every member — existing tests in `verify-aliases.test.ts` (closure preservation, no-double-run, reached-exactly-once, red-lane fixtures) plus `playback-lane.test.ts` dynamic coverage. Command: `akrogon run-check --name lane-shape -- bun test ./.claude/hooks/tests/verify-aliases.test.ts ./.claude/hooks/tests/playback-lane.test.ts` (seconds). Rerun trigger: script-name edits. No new test needed.
3. Criterion 3 (mocked retries without real backoff; minute-reset kept). Observation: the five retry cases still assert identical status/request-count results, now with recorded waits instead of elapsed seconds; file wall on this host dropped from 13.02 s (base, measured today, load ~13) to 13 ms — recorded in report. Command: `akrogon run-check --name index-urls -- bun test ./.claude/skills/dev-index-urls/scripts/test/index-urls-runner.test.ts` (seconds). Red evidence: the unmodified file's real sleeps — base run `[13.02s]` total with per-case `[1.00s]`/`[3.00s]` marks; edited file is green at 13 ms with the recorded-wait assertions.
4. Criterion 4 (head core wall < base). Observation: `verify-stage core wall_time=` from a live `framework:verify` run vs the D2 base measurement (rest-a lane 224.2 s set the wall; equivalent single figure: measured base core wall 224.2 s), plus per-member tables both sides. Command: `akrogon run-check --name verify -- bun run framework:verify` — the configured merge check (minutes; rerun trigger: any head change; model-free). Per-member times come from the D9 replication run, recorded in the report.
5. Merge gate: the configured `merge_checks.verify` run provides the criterion-4 head wall — no extra whole suite is added.

Affected docs: none. No markdown names the lane scripts outside the two test files.

## Risks

- R1 — Ex-rest-b/c items now run beside ex-rest-a items: shared scratch paths or ordering between former lane-mates → red only under the new layout. Handled by repair scope D8.
- R2 — Times drift vs base measurements: acceptable; criterion 1 fixes the assignment by base times only, criterion 4 compares walls, no cap.
- R3 — Host load skew between base and head runs: record loadavg both sides (D9); rerun at similar load if far off.

## Implementation notes

- 2026-10-20 (check.fix, review F1): the criterion-1 balance evidence must retain the precise base member-time capture. The capture is kept at `implementation/base-member-times.json` (millisecond `ms` fields) and the report table carries those exact values; the local-optimum arithmetic is computed on them. The first capture was lost and the assignment was re-derived from the re-measurement, which changed lane membership.

## Blockers

None. `akrogon status` shows no `Missing:` env names; the index-urls mock supplies its own `MONKEY_INDEXER_API_KEY`.
