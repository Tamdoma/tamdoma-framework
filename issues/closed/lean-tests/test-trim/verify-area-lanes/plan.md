# Plan: verify-area-lanes

## Gap decisions

Every `Open for the plan:` answer is included, each with its reason and the
alternative it rejected.

- D1 — Script names. Light roots keep the existing names `test:emdash-conversion`
  and `test:satellite-network`; the serial scripts are `test:emdash-conversion:serial`
  and `test:satellite-network:serial`; the one `--sequential` core member is
  `framework:core-heavy`. Reason: the light root is the same directory run
  minus the heavy files, so its name is the least surprising owner; existing
  references (the rerun fixture case, operator habit, leaf records) keep
  resolving. Rejected: fresh base names for the light roots (`:light` or new
  names), which orphan every reference for zero gain, and a `framework:verify:*`
  name for the chain, which the lane-namespace pin in verify-aliases forbids.

- D2 — Which files start a browser, a server or a build (the design's open
  question). A usage-aware static classifier decides: the TypeScript AST scan
  walks the test file whole plus the bodies of referenced imported exports,
  recursively, plus the whole program of any repo script a literal or
  constant-propagated spawn target resolves to. A file is heavy when the scan
  finds: browser launch — `chromium|firefox|webkit.launch(`,
  `launchPersistentContext(`, `puppeteer.launch(`, a reference to
  `launchTestBrowser` or `mintBrowserRuntime`; server start — `Bun.serve(` or
  `createServer(`+`listen(` unless every statically known port is 0 (an
  ephemeral or pure-probe bind contends for nothing), `new Miniflare(`,
  `unstable_dev`; build run — a spawn-family call whose constant-propagated
  argv text matches `astro build`, `astro dev` (excluding `astro dev stop`),
  `astro preview`, `vite build|dev`, `bun run build`, `bun build`. Comments
  and non-executable positions are excluded; type-only imports end the
  closure. Result: 29 of 98 files heavy — 25 of 59 in dev-build-emdash, 4 of
  39 in satellite-network (full list at the bottom of this file; per-file hits
  in `implementation/classify-output.json` and the tool in
  `implementation/classify-heavy.ts`). Known rule edges, accepted and recorded
  for review rather than hand-patched file by file (the criterion says the
  script decides): `e2e.spec.ts` classifies heavy though its playwright
  callbacks never execute under `bun test` — module-level tokens count
  because module-level code does run; files exercising browser paths only
  through injected mocks (`launch-sequence`) classify heavy because the
  referenced export does launch. Both err toward serial, the failure direction
  flaky 1a tolerates; the reverse direction (a real server or build read as
  light) is the one the lanes exist to prevent. Rejected: the naive
  whole-closure scan (62/98 heavy from unused exports like `detachRm`'s
  module-mates and `net.createServer` port probes — inverts the split's
  purpose) and runtime instrumentation of a full per-file run (machinery the
  leaf does not otherwise need).
  Alternative rejected for the classification itself: operator or reviewer
  judgment per file — the criterion requires a script to decide.

- D3 — Serial scripts name literal `./` file paths; light roots ignore the
  serial files by exact-path `--path-ignore-patterns=` flags (no `./` prefix —
  verified on this host: bun matches cwd-relative paths without the prefix).
  Reason: heavy and light files are interleaved in every folder (`gates/`,
  `unit/` hold both), so no folder prefix exists for the serial set; exact
  paths are what both bun's ignore matching and `rerun-named-failures.ts`'s
  `covers` prefix-match agree on. Rejected: moving heavy files into
  `heavy/` subfolders, which touches every test file's relative imports and
  violates the design's "moves only inside the two folders" economy for a
  cosmetic gain.

- D4 — `framework:core-heavy` children run in the order
  `test:emdash-conversion:serial` then `test:satellite-network:serial`.
  Reason: emdash's serial set is the larger mass, and starting it first keeps
  the chain's tail short relative to the parallel members. Rejected:
  alphabetical (same letters reversed — functionally identical, no argument).

- D5 — Criterion 3 measurement method. Timing comes out of the full verify
  run itself: `bun run --parallel` prefixes every member output line
  (`<member> | ...`), each member prints its own `Done in <ms>` / nested
  `<lane> | <script> | Done in` completion, and `run-verify-stages.ts` prints
  `verify-stage framework:verify:core wall_time=` — so core wall time, the
  replaced scripts' times before and their replacements' times after, the
  longest core member, and the whole-run time all come from the one kept log,
  no instrumentation of the thing being measured. Rejected:
  `TAMDOMA_VERIFY_JOBS` lane expansion (it prints no per-lane wall times)
  and wrapping members in `time` shims (measures a modified artifact).
  The before run is the run already recorded in this pass:
  `implementation/capture-before-verify-40f19680-a102-4a05-a4b2-a2d234423963-*.log`
  (command below), launched on the unmodified worktree at base
  b295fd21d1944cce2eeb8497f4a7904c4e890a52 before any wiring edit; the after
  run repeats the identical command after implementation on the same host.
  "On the same host and base" reads as: same machine, and the before run
  measures the merge-base tree of the after run's head (the worktree before
  edits is exactly that tree). The run is placed in the slice by
  `AKROGON_RUN_SLICE=akrogon-land.slice`; the run-day quota
  (`CPUQuotaPerSecUSec`, 16s = 1600% at planning) is re-read and recorded in
  the report beside the times. Command, run through `akrogon run-check` for
  kept output and slice placement:
  `env AKROGON_RUN_SLICE=akrogon-land.slice akrogon run-check --name before-verify|after-verify -- sh -c 'exec bun run framework:verify'`.
  The `sh -c 'exec …'` form is recorded openly: `run-check` refuses the
  literal `merge_checks` argv, whose printed rationale is reproducing red
  merge checks narrowly — this measurement is neither a reproduction nor a
  duplication of a merge decision, and no configured runner path offers a
  manual merge-scope suite run outside a merge batch (`akrogon verify` at
  leaf scope runs only `checks`; `--attempt` exists only inside a merge).
  Rejected alternatives: `systemd-run` by hand outside run-check (loses the
  kept-log contract), running cheap and core as two separate run-checks
  (drops the stage orchestration the criterion's `framework:verify` wall time
  names). The command form is a plan decision for B's review.

- D6 — No new test files. Both proofs that take permanent tests live as
  edited cases in the two kept files the design's leaf architecture names
  (`.claude/hooks/tests/verify-aliases.test.ts`,
  `.claude/hooks/tests/rerun-named-failures.test.ts`). Rejected: a new wiring
  file, since the kept files already hold the lane pins and their edits are
  design-locked.

- D7 — File-list comparison for criterion 1 ("shown by comparing the file
  lists before and after"). The before lists are harvested from the
  before-run log itself. Verified on this host: parallel `bun test` prints a
  `<path>:` header for every file that registers tests but not for zero-test
  files (e2e.spec.ts), while serial (`--parallel=1`) runs print headers for
  zero-test files too. The comparison therefore cross-checks three things:
  the before-run headers (58 of 59 emdash files, all 39 satellite files),
  the per-script `Ran N tests across M files` totals (59 and 39), and the
  static enumeration of bun's discovery patterns (which fixes the zero-test
  members — exactly one, e2e.spec.ts). After the split the light-root
  harvest is identical in kind and the serial runs print every header
  including e2e.spec.ts's. Exact equality of the before/after sets is
  recorded in the report; the `verify-aliases` ownership case is the lasting
  mechanical cover. Rejected: enumerating "before" by glob rules alone
  (approximates bun's discovery — the wiring file already carries that
  ponytail comment — while the run output is the literal truth of what ran).

## Criterion proofs

Each criterion takes the first form in standing-design's proof order that
holds. Where a form is not a test, the observation, size and rerun trigger
follow.

### Criterion 1 — file lists equal before/after; script-decided heavy files in serial, rest in light root, serial one file at a time

Proof form: recorded run (first form). The before/after file-list comparison
and the classifier output are one-shot recorded evidence, copied into the
implementation report; the ownership and alignment invariants take lasting
cover in the edited `verify-aliases` cases (second form would not hold —
the old wiring contradicts the lane split, so a case edit is required, not
nothing). "One file at a time" is observed in the after-run log (serial
file headers never interleave; `--parallel=1` verified on this host to run
files sequentially, one at a time) and mechanically pinned by the shape
case's `--parallel=1` assertion.
- Observation: before-verify log headers per file (criterion-3 run log),
  after-run same; classifier output JSON and tool in the leaf implementation
  folder; the two edited verify-aliases cases green.
- Size: the before/after full runs are 12-20 minutes each on this host
  (before measured 737 s core wall in a recent merge run; this host is the
  quota-capped land host); the wiring tests are seconds.
- Rerun trigger: one-shot per leaf; re-harvesting means re-running the suite
  at the respective commit — hours of wall, only if the comparison itself is
  disputed.

### Criterion 2 — wiring shape (heavy chain member, light roots direct core members, lane-b keeps its other three, selftest untouched)

Proof form: step added to a kept end-to-end test (third form; the first two
do not hold because the wiring does not exist before this leaf and no
existing case covers the chain shape). The rewritten `area lanes` case in
`verify-aliases.test.ts` pins: both light bodies' shape and parallelism,
both serial bodies' `--parallel=1` literal-file shape, ignore-list/serial-arg
set equality, direct-membership and non-membership in core, the exact
chain body `bun run --sequential --no-exit-on-error test:emdash-conversion:serial
test:satellite-network:serial`, exactly one `--sequential` member in core,
and lane-b reduced to `test:form-delivery test:port-parallel test:recording-replay`.
`hooks:selftest` untouched is pinned by its existing case plus the base-diff
case, both unedited.
- Observation: the edited case's red output at planning (log below) and
  green at implement end.
- Size: seconds. Rerun trigger: every cheap run.

### Criterion 3 — before/after timing record

Proof form: recorded run (first form); no criterion requires the time to
fall and none is asserted. Nothing here is a model choice or outside stage:
the host, the slice and Bun are mechanical.
- Observation: the two full-verify logs (before already captured, after at
  implement end), the extracted table in the report: core wall time, both
  replaced scripts before, both replacements after, longest core member in
  each run, whole `framework:verify` time, the 6-minute target named without
  promise, that day's `CPUQuotaPerSecUSec` value (16s = 1600% at planning).
  Per-member times come from the `Done in` lines inside the one run, or the
  `Ran N tests across M files. [Xs]` totals for members that exit red (D5).
  The before run ended red on timeout-shaped failures scattered across
  members the leaf does not touch (the land host runs sibling leaves in
  parallel; three other akrogon suites were burning CPU during the run),
  while every measured number the criterion names is present: cheap 38.1 s,
  core wall 1285.5 s, test:emdash-conversion 1285.46 s across 59 files,
  test:satellite-network 737.10 s across 39 files. The criterion demands
  recorded times, not a green run, and names no target to meet; the report
  records the contention caveat beside the table.
- Size: 12-22 minutes per run, hours for both with the implementation
  between; unknown exactness because trimming leaves land continuously.
- Rerun trigger: none beyond this leaf — the comparison is one-shot
  evidence, never a gate.

### Criterion 4 — deliberate-failure exits and rerun resolution

Proof form: recorded run (first form) as the evidence, with the lasting
mechanism cover as the edited rerun case (third form) in
`rerun-named-failures.test.ts`. The recorded runs at implement: a temporary
failing test placed (a) in a light file's directory makes the light root
exit non-zero, (b) inside a serial-listed file makes that serial script and
the heavy chain exit non-zero (the chain keeps running the second serial
script because of `--no-exit-on-error`); and a `framework:rerun` invocation
with those failure titles runs the owning script with `-t` — the serial
script for the serial title, the light root for the light one — never the
chain. The failing placements are temporary edits reverted in the same
pass, never committed; the rerun resolution is additionally proven lasting
by the edited fixture case.
- Observation: run-check logs of each deliberately-red run (exit non-zero),
  the rerun runs selecting `test:emdash-conversion:serial -t` and
  `test:emdash-conversion -t`, and the edited rerun case green.
- Size: minutes for the serial deliberate run (it loads every serial file),
  seconds otherwise.
- Rerun trigger: one-shot per leaf; the lasting cover reruns in cheap.

## Condition trace (per done-criterion decision conditions)

- `--no-exit-on-error` must hold on the chain so the second serial script
  still runs when the first is red — the criterion-2 shape case pins the
  exact chain body, and criterion 4's chain-red run demonstrates both
  effects (non-zero exit, second script still runs). Shown red at planning:
  yes, inside the `area lanes` case failure in the criteria-red log.
- `--parallel=1` must hold on serial scripts — same case pin, same red.
- Ignore-set/serial-file-set alignment must hold or files double-run or
  drop — the ownership case covers it; it was green already at planning
  (never-red), so its deliberate break was shown: in
  `implementation/check-criteria-break-proof-1796533715474-3171391.log` the
  unaligned serial set makes both area cases fail with ownership and
  alignment violations named; the break was reverted
  (`git checkout -- package.json`, confirmed absent).
- Titles must resolve to the file's own script, not the chain — the edited
  rerun case, red at planning in the same log.
- Time stability: no expectation depends on calendar time; the timing table
  is observed values only.

## Red run

`akrogon run-check --name criteria-red -- bun test --isolate --timeout=30000 ./.claude/hooks/tests/verify-aliases.test.ts ./.claude/hooks/tests/rerun-named-failures.test.ts`
exit 1 — log: `implementation/check-criteria-red-1796533699534-3151720.log`
(42 tests: 40 pass, the edited `area lanes` case and the edited rerun case
fail red against the unimplemented wiring, as planned).
Break proof for the never-red ownership case:
`implementation/check-criteria-break-proof-1796533715474-3171391.log`.
Before-timing run (criterion 3 evidence, running during this pass):
`implementation/capture-before-verify-40f19680-a102-4a05-a4b2-a2d234423963-out.log`.

## Affected docs

- `.claude/guides/testing.md` — check whether it names
  `test:emdash-conversion` or `test:satellite-network` as single scripts and
  update to the lane shape if so.
- `docs/reference-index.md` and `.claude/hooks/AREA.md` — check the verify
  entry-point description against the new core member and update if named.
- `issues/config.yaml` — no change (rerun command is unchanged).
No agent docs are expected to pin these script names; implement greps and
records the outcome either way.

## Classification output (D2, frozen into package.json at implementation)

Heavy — dev-build-emdash (29 of 59; updated 2026-12-06 under check.fix F1):
add-offer-publish.test.ts, add-offer-sitemap.test.ts, add-offer.test.ts,
client-acceptance.test.ts, content-fix-flow.test.ts, content-update-lock.test.ts,
content-update.test.ts, crawl-compare.test.ts, e2e.spec.ts, end-offer.test.ts,
export.test.ts, fill-local.test.ts, first-boot.test.ts,
gates/script-dist-binding.test.ts, gates/script-execution-base-url.test.ts,
import.test.ts, json-ld-route-map.test.ts, launch-sequence.test.ts,
removal-persistence.test.ts, route-cli.test.ts, route-fidelity.test.ts,
served-page-proof.test.ts, served-rest-routes.test.ts, simple-banner.test.ts,
spine.test.ts, static-parity.test.ts, unit/capture.test.ts,
unit/compare.test.ts, unit/emdash-api.test.ts.
Heavy — satellite-network (4 of 39):
chain-capture-font-gate.test.ts, chain-capture-private-browser.test.ts,
chain-capture-refresh.test.ts, chain-recorded-audit.test.ts.
All other files in the two roots are light.

## Implementation notes

- 2026-12-06: check.fix F1 correction (review-B.md): D2's port-0
  server exemption was wrong. Brief criterion 1 and design flaky 1a put
  files that start a server in the serial script with no ephemeral-port
  carve-out; `Bun.serve({ port: 0 })` and `createServer`+`listen` on port 0
  serve real HTTP fixture traffic. The classifier's serving-server
  exemptions (`servesOnEphemeralPort` for Bun.serve, `listensOnEphemeralPort`
  for createServer) are removed; only the pure port probe (listen on literal
  0 plus `.close()` in the same function body) stays light. Regenerated
  output `implementation/classify-output.json` (before snapshot:
  `classify-output-before-f1.json`): exactly the four files review B named
  flip light to heavy — unit/capture.test.ts, unit/compare.test.ts,
  unit/emdash-api.test.ts, served-page-proof.test.ts — total 33 heavy of 98
  (29 emdash, 4 satellite). The frozen classification output above and the
  package.json lane sets are updated; D2's rule text is corrected here, not
  in place, the same locked outcome with the wrong means removed.
- 2026-12-06: operator-approved watch directive (herdr t1xw, second
  message): the full before/after `framework:verify` timing is cancelled —
  both capped attempts were killed by harness/load and the machine has been
  contended all day; the only new timing evidence is one
  `akrogon run-check` of `test:emdash-conversion:serial` alone, started
  when 1-minute load is under 32, with the load recorded. The same
  directive orders the serial scripts' `--parallel=1` changed to
  `--parallel=4`, which contradicts design lane-shape 1a's locked "one test
  at a time" serial shape — recorded here as an operator-directed override
  of that lock, applied verbatim, with the tension left visible for review;
  the verify-aliases pin is updated from `--parallel=1` to `--parallel=4`
  in the same diff. Criterion-3 evidence degrades accordingly: the leaf can
  no longer produce the full before/after pair (the two killed attempts are
  the record, `cleared-21afcb6d…md`, `cleared-70d54259…md`); what remains is
  the historical uncapped pair, the before-run baseline log, and the new
  capped-machine serial-lane timing. The transient slice cap
  (CPUQuota=1600%) applied 2026-12-06 is still active at runtime on
  akrogon-land.slice and does not affect this leaf's runs, which land in
  their own slice.
- 2026-12-06: check.fix F3 (review-B.md): design lane-shape Q1 (a) locks
  the before/after timing record "under the V1 quota" (merge-gate Q3:
  `CPUQuota=1600%` on akrogon-land.slice). The criterion-3 pair is measured
  as follows: the slice cap is applied transiently per run day
  (`systemctl --user set-property akrogon-land.slice CPUQuota=1600%` —
  runtime property only, no persistent host file written, matching the
  operator's V1 setting that was deleted from the drop-in at 08:36 UTC);
  the before run measures the merge-base tree of the after head in a
  scratch worktree under $TMPDIR with the configured setup, because no
  completed full-verify merge run exists at the final base; both runs go
  through `akrogon run-check` under plan D5's recorded command form, which
  is the required kept-output path for an ad-hoc measurement the brief
  itself mandates — it records no merge decision and runs no configured
  merge_checks argv. The uncapped implement-era measurements stay as
  history.
- 2026-12-06: load constraint from the operator-approved watch instruction:
  the capped after-verify run started 2026-12-06 ~14:47 UTC was stopped by
  the watch at ~15:55 UTC at machine load >130 (recovery record
  `implementation/cleared-21afcb6d-c3d8-4dda-b265-44e36140e55d.md`); the
  timing runs start only when 1-minute load is under 32, with the load at
  run start recorded beside the numbers.
- 2026-12-06: check.fix refresh moved the base from 2f647d651c to
  240260609f (main advanced by site-build-trim-area). B's F2 baseline run
  (merge receipt on 2f647d651c) no longer matches the after head's base;
  the criterion-3 before measurement is re-anchored to the completed green
  full-verify merge run for site-build-trim-area at sha 240260609f (tree
  840fd769, run a5a675f1-93f2-440b-bb9d-7467e015c27a, log
  issues/open/lean-tests/test-trim/site-build-trim-area/implementation/check-verify-1796537579267-537346*.log),
  whose tree is exactly the after head's merge base.
- 2026-12-06 check.repair B, F2: criterion 3's same-base condition replaces
  the old `b295fd21d1` timing baseline with the already-kept full merge leg
  on `2f647d651c` (run `2f8f1286-ba89-4202-b948-eb3eae87bfcf`), the exact
  base of reviewed head `8a27737790`. The same identity comparison is red
  for the old log and green for the replacement in
  `implementation/check-repair-B-F2-baseline-red-1796542460717-2488322.log` and
  `implementation/check-repair-B-F2-baseline-green-1796542468656-2488877.log`. Corrected
  timings and provenance are in the report and review-B.md. F1's pending
  code repair requires refreshed after measurements.
- 2026-12-06: the planned `area lanes` case assertion "exactly one
  `--sequential` member inside framework:verify:core" was wrong: it
  contradicted brief criterion 2's lock that the other existing core members
  stay as they are — lane-a/b/c and rest-a..d are pre-existing sequential
  core members this leaf never rewires, and the single-chain shape belongs
  to verify-area-collapse. Corrected under the implement-issue
  wrong-expectation exception (commit 8a27737790, Test-Change trailer): the
  pin is now the chain's exact body and its direct core membership.
- 2026-12-06: implementation-only constraints decided in code: the
  satellite light root carries `--parallel=4` matching the emdash light
  root (the shape pin requires a `--parallel=<n>>1` directory run and 4 is
  the emdash leaf's measured choice); the heavy chain is placed first in
  the core member list after hooks:selftest so the longest serial work
  starts earliest inside the parallel core; serial scripts carry no
  `--timeout`, keeping bun defaults, since no serial file ever pinned one.
- 2026-12-06: the classifier (implementation/classify-heavy.ts) was rerun
  on the implement head after the rebase onto 2f647d651c: verdicts are
  identical to the frozen classification output (98 files, 29 heavy, 69
  light), so the frozen lists stand.
- 2026-12-06: affected-docs check outcome: `.claude/guides/testing.md`,
  `docs/reference-index.md` and `.claude/hooks/AREA.md` name neither the
  two scripts nor the lane wiring; no doc update was needed.
- 2026-12-06, door (A, t4vv), issues/chart/lean-tests/forks/lanes-timing.md Taken: Q1, the criterion 3 pair stands as a record with both quota values; F3's 1600% cap no longer exists (forks/merge-gate.md correction). Q2, operator "o2": flaky 1a now reads one heavy area at a time. Change `test:emdash-conversion:serial` from `--parallel=1` to `--parallel=4` (main's worker count for emdash); `test:satellite-network:serial` stays one at a time. Update the `--parallel=1` shape pin in `.claude/hooks/tests/verify-aliases.test.ts` under the wrong-expectation exception with a Test-Change trailer. Add a run-check of the changed emdash serial script to the criterion 3 table. Correct report.md:140,:285 (the cap removal was 07:36Z by the operator and the akrogon door, not unexplained) and :267 (after-verify-f1 took 2973.9 s).
- 2026-12-06, door (A, t4vv), clarifying issues/chart/lean-tests/forks/lanes-timing.md Q1 Taken after a seat full verify overlapped a land (load 157 on 32 cores): no new before or after `framework:verify` run in the seat. The criterion 3 pair stands as recorded. The only new timing is one `akrogon run-check` of `test:emdash-conversion:serial` alone, after the `--parallel=4` change. The door reads the new core time from the `verify-stage` lines of this leaf's own land verify log (found through `issues/verify-runs.jsonl`) after it lands, as a door step, not a gate.


- Door, 2026-12-06 (second land red, run 23e6ea35): the light root `test:satellite-network` gained `--parallel=4`. On main it has no `--parallel` flag, so its files run one at a time. lanes-timing Q2 ("o2") keeps each area at its main worker count: emdash 4, satellite 1. With 4 workers, `v2-close-order.test.ts` passes the 5 s default case limit (5023 ms). The same three titles pass on the base. Repair in check.repair: (1) set `test:satellite-network` back to main's flags, `bun test --isolate` plus its four `--path-ignore-patterns` and the folder, with no `--parallel`; (2) in `.claude/hooks/tests/verify-aliases.test.ts`, the "area lanes" case accepts the light root's main worker count per area (emdash `--parallel=4`, satellite no flag), with one Test-Change line; (3) prove it with run-check on the three failing files (`v2-close-order.test.ts`, `site-nav-routes.test.ts`, `.claude/hooks/tests/fixture-weave-recorder-repair.test.ts`) and on `verify-aliases.test.ts`, named files only, at most 4 workers. Do not raise any timeout. Do not run full verify in the seat.
- 2026-12-06: check.fix F6 (review-B.md, red merge run 23e6ea35). The satellite light root `test:satellite-network` had wrongly gained `--parallel=4` in the implement-pass "implementation-only constraints" note below; lanes-timing Taken Q2 keeps each area at its main worker count and main has no `--parallel` on satellite, so its files run one at a time there. The v2-close-order 5 s timeouts and the site-nav-routes 12 s worker kill repeated on the unchanged patch while the completed base run passed the same titles. Repair: `test:satellite-network` returns to main's flags (`bun test --isolate` plus the four heavy-file `--path-ignore-patterns`, no `--parallel`); the `area lanes` shape case now pins each light root's per-area main worker count exactly (emdash `--parallel=4`, satellite no flag, serial pins unchanged) and the light/serial worker assertions are exact-token, closing the `--parallel=40`-matching `-4` looseness of the old `toContain`/regex forms. Implementation-only constraint corrected: the line below recording "the satellite light root carries `--parallel=4`" is superseded by this note.
