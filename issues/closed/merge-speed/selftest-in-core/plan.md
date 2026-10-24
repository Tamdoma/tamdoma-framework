# Plan: selftest-in-core

Debate is off (`debate: "no"`); this plan is direct synthesis from brief and design.

## Decisions

- D1 — `hooks:selftest` becomes a direct member of `framework:verify:core`, listed first in its member list (the `bun run` parallel members all start together; first position keeps the diff one insertion). `hooks:selftest` script body is untouched: its checkout guard and `--parallel=8` flags are pinned by `parallel-selftest-exit.test.ts` and `run-with-checkout-guard.test.ts`.
- D2 — `framework:verify:fast` is removed (design's open question, resolved: removal — the repo search found no consumer outside package.json, the three test files and `issues/` records). `framework:verify` becomes `${guardCommand} bun .claude/hooks/scripts/run-verify-stages.ts -- bun run framework:verify:cheap -- bun run framework:verify:core`. Stage names in `verify-stage` lines become `framework:verify:cheap` and `framework:verify:core`; the stage runner code is unchanged.
- D3 — `framework:verify:cheap` body unchanged: cheap stays the only stage before core and its membership is untouched (design `gate` o1).
- D4 — `verify-aliases.test.ts` edits:
  - `stagedVerifyBody` gains the D2 string.
  - "framework:verify:fast is cheap plus hooks:selftest…" is replaced by a test asserting `framework:verify` has no `framework:verify:fast` stage, `framework:verify:cheap` is the stage before core, and `hooks:selftest` is a direct `framework:verify:core` member reached exactly once in the `framework:verify` closure.
  - `missingFast` becomes `missingCheap` = `setDiff(effectiveSteps(current, 'framework:verify:cheap'), reached)` — cheap steps must still all be reached.
  - `test:schema-version-bumps` lane closures use `['framework:verify:cheap', 'framework:verify:core']`.
  - Fixture stage names `fast`→`cheap` in the three staged-runner tests (stage-name coverage now matches production; red-stop and wall-line assertions unchanged).
  - Namespace pin drops `framework:verify:fast`; no new script is added.
- D5 — `run-with-root-state-guard.test.ts` edits: drop `framework:verify:fast` from the names-exist list; public-wrapper expectation uses the D2 body; core "should not invoke framework fast" becomes "should not invoke framework:verify:cheap"; "framework fast runs the cheap group then the hooks selftest" is replaced by a cheap-body pin (`framework:verify:cheap` starts with `bun run --sequential --no-exit-on-error `); destructive fixture scripts swap `framework:verify:fast`→`framework:verify:cheap` (still asserts `framework:verify:core not_run` after a red first stage).
- D6 — `playback-lane.test.ts`: the lanes list swaps `framework:verify:fast`→`framework:verify:cheap` (playback-probe must not appear in any lane including the pre-core stage).
- D7 — Checkout-writer open question: `scratch-root-inventory.test.ts` already proves statically that no `framework:verify:core` or `hooks:selftest` reachable code anchors a scratch root inside the checkout; it stays green unchanged since selftest's own glob was already scanned. The live question — a member writing during selftest's open guard snapshot — is resolved empirically by the criterion-3 head runs: a checkout-guard red there means a parallel core member wrote inside the checkout; identify the writer (the guard reports paths, not members), reproduce fail-first in that member's own tests, fix in the member under Repair scope, never narrow the guard. Unresolvable in scope → leaf stops `failed` naming member and cause.
- D8 — Measurement procedure (brief criterion 3): three `bun run framework:verify` runs at the final head in this worktree plus three at `AKROGON_BASE` in a detached `git worktree add` checkout at `e35f61698` (rest-lanes' own base, `bun install --frozen-lockfile --backend=copyfile` first there). Runs alternate or sequence under comparable load; record `/proc/loadavg` per run. Per-member times come from the same member-replicating driver rest-lanes used (uncommitted, report-only): reads `package.json`, runs pre-core members sequentially then core members in parallel, emitting `{name, ms, exit}` JSON retained under `implementation/`. Base stage walls = `verify-stage` lines (fast wall counts as base's pre-core stage — both sides' "stage before core" is the one stage before core; base's is `framework:verify:fast`, head's is `framework:verify:cheap`).
- D9 — Comparison: median(head cheap+core walls) < median(base fast+core walls); every head run green; every red on either side recorded including diagnostics. The criterion compares medians of the observed runs, not capped bounds.
- D10 — Repair scope (brief): a selftest red/timeout/checkout-guard report appearing only at head is diagnosed at cause and fixed where it lives — possibly a core member sharing scratch, order or checkout state — with a fail-first reproduction in the owning code's tests and reruns of every changed stage. Measurements retaken on the final repaired head. No narrowing the guard, no retry-until-green, no moving selftest back without a recorded cause.
- D11 — Post-landing watch is a stated limitation: the door reads the next three framework merge verify logs on main; the leaf itself only proves 3-vs-3.

## Read-first paths

- `package.json` — scripts `framework:verify{,:cheap,:fast,:core,:rest-*}`, `hooks:selftest` (the only product edit).
- `.claude/hooks/scripts/run-verify-stages.ts` — stage order, `not_run` lines, `verify-stage <name> wall_time=` output. Unchanged.
- `.claude/hooks/scripts/run-with-checkout-guard.ts` + `checkout-guard-shared.ts` — `diffCheckouts` reporting; unchanged.
- `.claude/hooks/tests/verify-aliases.test.ts` — stage/closure pins (D4).
- `.claude/hooks/tests/run-with-root-state-guard.test.ts` — guard wrapper + destructive-stage pins (D5).
- `.claude/hooks/tests/playback-lane.test.ts` — lane enumeration (D6).
- `.claude/hooks/tests/scratch-root-inventory.test.ts` — static checkout-writer audit (D7).
- `.claude/hooks/tests/{parallel-selftest-exit,run-with-checkout-guard}.test.ts` — `hooks:selftest` body pins; unchanged.
- `issues/open/merge-speed/rest-lanes/plan.md` + `implementation/report.md` — sibling leaf: measurement driver pattern, report format.
- `learnings/LESSONS.md` — relevant: 2026-10-08 bun spawnSync stall (the removed hang this leaf relies on), 2026-10-14 `.e2e-evidence/` residue flipping `test:changed-reads`, 2026-10-17 bun multifile env race (ad-hoc `bun test` invocation trap), 2026-10-10 base-comparison dependency visibility (detached base needs its own `bun install`).

## Interfaces

No code interfaces change. Package-script surface: `framework:verify:fast` removed; `framework:verify` retargets stage 1 to `framework:verify:cheap`; `framework:verify:core` gains `hooks:selftest`.

## Checklist (waves)

All units serialize — tests commit before product code, product before measurement — so this is a serial-solo run: A implements, no workers.

### Wave 1 — planned test edits (one test-only commit)

- [x] `.claude/hooks/tests/verify-aliases.test.ts`: D4 edits. → criteria 1, 2
- [x] `.claude/hooks/tests/run-with-root-state-guard.test.ts`: D5 edits. → criteria 1, 2
- [x] `.claude/hooks/tests/playback-lane.test.ts`: D6 edit. → criterion 2

Committed ahead of product code as `e08797f32`; planned red is the `stage-shape` record below.

### Wave 2 — product edit (one commit)

- [ ] `package.json`: `framework:verify:core` gains `hooks:selftest` (first), `framework:verify` retargets to cheap, `framework:verify:fast` deleted. → criteria 1, 2

### Wave 3 — measurement + report

- [ ] Base worktree at `e35f61698`; install; three `framework:verify` runs + member-replica run; capture loadavg, stage walls, per-member JSON. → criterion 3
- [ ] Three head `framework:verify` runs + member-replica run on the final head. → criteria 3, 4
- [ ] `implementation/report.md`: per-stage and per-member tables both sides, medians, all reds, any D7/D10 diagnosis and repair. → criteria 3, 4

## Verification (criterion → observation → command)

All runner commands exist at `AKROGON_BASE`; only test-file contents are new. `checks.cheap` is the configured runner covering the edited test files (they run inside `hooks:selftest`).

1. Criterion 1 (selftest once, as direct core member; cheap alone before core; red cheap → core not_run). Observation: `package.json` script bodies and the staged-runner fixtures' `verify-stage` lines. Boundary: package scripts. Failure caught: selftest missing/doubled, fast alias surviving, core running after a red cheap. Command: `akrogon run-check --name stage-shape -- bun test ./.claude/hooks/tests/verify-aliases.test.ts ./.claude/hooks/tests/run-with-root-state-guard.test.ts ./.claude/hooks/tests/playback-lane.test.ts` (seconds). Rerun trigger: any package.json `framework:verify*` or `hooks:selftest` script edit.
2. Criterion 2 (same checks, same count; red selftest fails verify with all core failures shown; guards keep every check). Observation: `framework:verify` closure equality vs `AKROGON_BASE` (closure-preservation, orphan-file, no-double-run and reached-exactly-once tests); `--no-exit-on-error` fixtures (all lanes run after a red, failures named); unchanged checkout-guard/root-state-guard test suites (guard behavior itself is untouched). Command: same `stage-shape` check (seconds). No new machinery.
3. Criterion 3 (3+3 full runs, medians, head faster). Observation: `verify-stage ... wall_time=` lines in each run's log plus member-replica JSON; `git` head SHA and `/proc/loadavg` recorded per run; median(head cheap+core) < median(base fast+core) in the report. Commands (minutes each; rerun trigger: any commit touching the head, or load incomparability noted in report): `akrogon run-check --name verify-head-N -- bun run framework:verify` in this worktree ×3; `akrogon run-check --holder <leaf implementation dir> --name verify-base-N -- bun run framework:verify` in the detached base worktree ×3; member replica via the same pattern on each side. Model-free; no recorded-output rule applies — these are live wall-clock measurements, the report is their recording.
4. Criterion 4 (head-only red fixed at cause). Observation: D10 reproduction test red→green plus the rerun command output, or "none observed" stated in the report. Command: the failing stage's own rerun (the same `stage-shape` or the member's `bun test` invocation), minutes or less. No standing proof when no head-only red occurs — the criterion is conditional.
5. Merge gate: the configured `merge_checks.verify` run supplies one head `verify` — it counts as one of the three head runs when executed on the final head; no extra whole-suite requirement is added.

Planned red (recorded before product code): `stage-shape` on the unedited package.json — `check stage-shape: 1` `implementation/check-stage-shape-1792482002712-4035470.log`, 54 pass / 4 fail: `hooks:selftest is a direct framework:verify:core member` (not yet a core member), both wrapper-body pins (old `fast` string), namespace pin (`framework:verify:fast` still present). An earlier attempt red (`check-stage-shape-1792481991231-4034899.log`, `Cannot find package 'js-yaml'`) was the uninstalled worktree, resolved by `bun install`; it is kept for the record, not counted. Tests committed as `e08797f32`. Rerun trigger: package.json `framework:verify*` or `hooks:selftest` script edits.

Affected docs: none — no markdown names `framework:verify:fast` outside `issues/` chart records (design search); hooks AREA/docs name `hooks:selftest` only, unchanged.

## Risks

- R1 — A core member writes inside the checkout while selftest's guard snapshot is open → head-only guard red naming paths, not the writer. Handled by D7/D10.
- R2 — Selftest's 8 test workers contend with browser members → head-only selftest red/timeout. D10; measured by D8/D9.
- R3 — Load skew between base and head runs muddies the median comparison. Mitigate: comparable-load scheduling, loadavg recorded, red runs still recorded (D9).
- R4 — Net-zero checkout diff: a parallel member's write masked if undone before the guard's after-snapshot. Accepted guard semantics; scratch-root-inventory already bans checkout-anchored scratch statically.

## Blockers

None. `akrogon status selftest-in-core` shows no `Missing:` env names.
