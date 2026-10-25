# Implementation report: undersized-photo-hold

Serial-solo run (one unit in plan W1). Base `89cec7291`, head `3205c36a8`.

## Changed files and reasons

- `.claude/hooks/validation/validate-photo-intake.ts` (commit `cd43d34f7`):
  - `PHOTO_MIN_LONGEST_SIDE_PX = 1920` exported (plan D1).
  - `MapEntry`/`isMapEntry` now require numeric `width`, `height` and `kind` in `'photo'|'logo'`; a map entry lacking them is the existing failed-result refusal naming the optimizer rerun (D2, criterion 4).
  - `sizeLeftoversFor(map, root)` builds one `LeftoverInput` per photo-kind entry whose longest side is under the floor: location = `source_path`, `obligation 'photo-intake-size'`, effect names photo + `WxH` + asks for the full-size original, `uncertainty ''` keeps the fix recommendation, `evidence_revision` = live source-bytes sha256 so replaced bytes open a new problem and unchanged bytes keep the recorded answer (D3, criteria 1–3).
  - Size leftovers append to the excluded leftovers after every stale/membership check passes, flowing through the unchanged `buildTriageProblems`/`applyTriageProblems`/`residueDisposition` loop (D4).
- `.claude/hooks/tests/validate-photo-intake.test.ts`:
  - `e70724108` test-first commit: DC1–DC4 tests plus `largePng` reseed of C4-approves and both C5 tests (D5).
  - `a4262cb17` assertion correction (wrong expectation): DC2 asserted the superseded problem id leaves `readTriageProblems`; `applyTriageProblems` upserts and never deletes, so the test now asserts the rerun opens a new problem id (observed red output: received list still contained `0aa970e26ebf957c`).
  - `3205c36a8` F4 reseed missed at plan time: its `a.png` was 20×20 so the rerun-held approve expected `resolved` but got `invalid-gate`; seeded `largePng` (D5 applied to the missed case).

## Commands run (kept through akrogon run-check / verify)

- `check dc1-blueprints: 1` `check-dc1-blueprints-1792844246405-97903.log` — planned red: `resolved`, no hold existed
- `check dc2-fix-replace: 1` `check-dc2-fix-replace-1792844249916-98526.log` — planned red
- `check dc3-floor: 1` `check-dc3-floor-1792844252879-99130.log` — planned red
- `check dc4-mapshape: 1` `check-dc4-mapshape-1792844258339-100758.log` — planned red
- `check existing-suite: 1` `check-existing-suite-1792844261631-101352.log` — pre-implementation: 10 pass, 5 fail = exactly DC1–DC4
- `check criterion-proofs: 1` `check-criterion-proofs-1792844339519-128489.log` — mid-implementation: DC1, DC2(unchanged), DC3, DC4 green; DC2-replace red on the upsert assertion above
- `check criterion-proofs: 0` `check-criterion-proofs-1792844358323-148976.log` — all 5 DC tests green
- `check photo-gate-suite: 1` `check-photo-gate-suite-1792844377723-166324.log` — whole file red once on F4 (missed reseed), then
- `check photo-gate-suite: 0` `check-photo-gate-suite-1792844410499-212836.log` — 15 pass, 0 fail on head `a4262cb17`+F4 commit content
- `bun run hooks:typecheck` — clean (tsc exit 0, no output)
- `akrogon verify` → `verify cheap: 0` `check-cheap-1792844464369-230088.log`, `verify leaf 3205c36a8...: green`

## Criterion proofs

- C1 (four blueprints hold under 1920, message names photo/dims/original, proceed releases, entry kept): `bun test -t 'DC1'` on `a4262cb17` — green.
- C2 (fix keeps hold; replaced asks again; unchanged keeps answer): `bun test -t 'DC2'` on `a4262cb17` — green.
- C3 (no hold at ≥1920 portrait/landscape/at-floor; logos exempt): `bun test -t 'DC3'` on `a4262cb17` — green.
- C4 (map missing width/height/kind refuses as failed result with rerun message): `bun test -t 'DC4'` on `a4262cb17` — green.
- Suite plus configured `checks.cheap`: `akrogon verify` green receipt on `3205c36a8`.

## Known limitations

- Design Q3 limit stands: the reported consumer's intake usage is unverified; the gate guards projects that run the info-gathering checkpoint.
- A replaced source is first refused as a stale source-hash mismatch until the optimizer reruns; DC2 records that refusal as the correct intermediate state.

## Human-only blockers

None.

## check.fix 2026-10-24 — repair requested from merge attempt 1fa5a837

### Rejected run (from review-B.md)

- Recorded command: `akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify'"'"''`
- Rejected run base `89cec7291`, tested head `3205c36a8`; failing output ended in `runParity is importable, injects one browser, and never launches its own` receiving child status 11 plus base-shared timeouts; the fresh-base comparison could not clear the status-11 failure.
- Handed-off base/head after this pass's refresh: base `89cec7291` → `aed2348e2` (upstream added `issues/` docs only); head `3205c36a8` → `07771b2b` (rebase, tree unchanged: diff still the same two files).

### Reproducing command

- Narrowest red unit, `bun test ./.claude/skills/test-audit-design-impeccable/test/variant-parity-shared-browser.test.ts` (merge seat had it green twice on the rejected head): `check repro-runparity-A: 0 check-repro-runparity-A-1792849806869-874827.log` on `07771b2b` — green again, so the reproducing command is the whole recorded command.
- Rerun 1 of the whole recorded command on `07771b2b`: `check verify: 1 check-verify-1792850426705-887681.log` — red; runParity absent, failures = hooks:selftest handoff-schema batch (15), prepareRun scratch cleanup timeout, shallow-checkout replay 30s timeout, new-entries cleanup timeout, phase-capture, effort-receipts, plus site-nav e2e.
- Retry of the same command (no diff cause): `check verify: 1 check-verify-1792851073629-1549279.log` — red; same base red set, no handoff-schema batch, no runParity.

### Known-red judgment

`akrogon verify --known-red` on `07771b2b`: `verify cheap: 0 check-cheap-1792851139905-2100607.log`, `verify leaf 07771b2b…: green`. Every failing unit in both red replays also fails on the merge pass's fresh-base log `check-verify-1792847537625-2526207.log` (head `89cec7291` then; new base `aed2348e2` is docs-only, so the code base comparison carries). Judgment agrees: each red name is a real test name failing on base; the merge-blocking runParity status-11 is not reproducible in isolation, in rest-a, rest-d, or on the rebased head. The leaf's two-file diff (photo-intake gate + its test file) has no path to any failing unit.

### Proofs on the rebased head

- `check dc1-blueprints: 0 check-dc1-blueprints-1792851174495-2193830.log`
- `check dc2-fix-replace: 0 check-dc2-fix-replace-1792851174940-2194343.log`
- `check dc3-floor: 0 check-dc3-floor-1792851177131-2196253.log`
- `check dc4-mapshape: 0 check-dc4-mapshape-1792851177461-2196538.log`
- `akrogon verify` → `verify cheap: 0 check-cheap-1792851139905-2100607.log`, green on `07771b2b`.

No code or test changes; no commits added. Machine load ran 40–50 during the merge replay window, matching the recurring timeout set.

## check.fix 2026-10-24 (round 2) — F1: current full-command evidence

Handed to A from `check.repair`: a green replay of the rejected `merge_checks.verify` command on `07771b2b`, or its current-head/fresh-base known-red receipts and successful comparison. Correcting the earlier record: `akrogon verify --known-red` at `check.fix` scope runs `checks.cheap` only (verify.ts: scope is `leaf` unless the leaf holds a live merge `batch.attempt`), so it cannot clear the merge command — the prior section's pass claim applies to `cheap` alone.

### Runs this pass (recorded command payload, unchanged)

- Fresh merge base `aed2348e2` in a detached sparse worktree mirroring `createSparseWorktree` (`/*` minus `issues/`): `check verify-base: 0 check-verify-base-1792851893036-2460579.log` — GREEN end to end, including `runParity`, `handoff-schema-subroutine-contracts`, hooks selftest and satellite stages.
- Head `07771b2b` replay (run `27d4aad5-4b5d-43c8-90d8-967c254910a9`): `check verify: 1 check-verify-1792852732110-3259812.log` — red with a fresh, disjoint flake set under load ~30–86 on 32 cores: `ahrefs-env-runner` 5s timeout, `test:render-satellite` site-nav e2e + ignored-freeze + one unnamed, `hooks:selftest` prepareRun scratch cleanup / new-entries cleanup / phase-capture / effort-guard live / shallow-checkout replay, `test:satellite-network` assemble parity 60s timeout, `emdash-kit` unnamed. `runParity` and the whole `handoff-schema` block passed this run.

### Comparison result

`baseCoversHead` on this pair fails: the fresh base log lists no failing units, so nothing covers the head's flake set. Judgment: the leaf's two-file diff (`validate-photo-intake.ts` + its test file) has no path to any unit that failed; the operator's watch confirms load, not content, drives the reds, and the `handoff-schema` block is a test-order bug fixed in cover-image-sizes at `56f8cf26e` (`invalidateSkillRegistryCache()`), unrelated to this leaf.

### Held state

Operator watch serializes full suites one leaf at a time. This leaf's first window produced the red run `27d4aad5` (load ~77); queue now: cover-image-sizes, update-cycle-seed, then this leaf. No full suite starts until `GO undersized-photo-hold`. Targeted tests remain allowed.

Current head `07771b2b13b15b525c90b7e5d6181e601ae61f55` on base `aed2348e2` (main unchanged since the last refresh). Outstanding for merge clearance: one green full-command replay on this head. Criterion and cheap evidence from the re-check stands: `check-dc1-blueprints-1792851174495`, `check-dc2-fix-replace-1792851174940`, `check-dc3-floor-1792851177131`, `check-dc4-mapshape-1792851177461`, `check-cheap-1792851139905-2100607.log`, all green on `07771b2b`.

## check.fix 2026-10-24 (round 3) — refresh and wait state

Refresh: `git fetch` + rebase moved main `aed2348e2` → `2e5311f99` (`chore(issues): drop emdash-live-adoption chart…`, issues-only). Rebase clean; head `07771b2b` → `c56dc84a5`, identical tree (diff remains the same two files; `git diff aed2348e2..2e5311f99` touches no code). Base per `akrogon config`: `2e5311f99`.

F1 stands: no green full-command replay exists on the new head yet. The watch holds full-suite starts until it names a window (this leaf is first in that queue); no `merge_checks.verify` replay was launched this pass. Targeted criterion proofs and the green `cheap` receipt remain valid for the identical tree but were recorded on `07771b2b`; on the next replay pass they rerun under the rerun rule only if the watch go lands after further base movement.

No code edits, no commits, worktree clean.

## check.fix 2026-10-24 (round 3, resumed) — F1 cleared

Watch hold released (akrogon now serializes full suites across repos; queue replaces the GO gate). Replayed the rejected `merge_checks.verify` command on `c56dc84a5`:

- Replay 1: `check verify: 1 check-verify-1792858933100-2343954.log` — red with two units (`site-nav e2e`, `prepareRun` scratch-cleanup timeout), both in the earlier base-red set; one no-cause retry per the Shared context rule.
- Replay 2 (retry, same command, same head): `check verify: 0 check-verify-1792860252202-3369651.log` — GREEN end to end. Recorded as `inconsistent` for the first run: the red replay had no cause in the leaf diff and its green retry confirms flake, not product. F1's required green replay now exists on the current head.

Proofs on `c56dc84a5`:

- `check criterion-proofs: 0 check-criterion-proofs-1792860324607-60809.log` — DC1–DC4 all green.
- `check photo-gate-suite: 0 check-photo-gate-suite-1792860355244-94104.log` — 15 pass, 0 fail.
- `akrogon verify` → `verify cheap: 0 check-cheap-1792860395026-98690.log`, `verify leaf c56dc84a5…: green`.

Current head `c56dc84a5611e11eb2a225f4629379aa07d69ff0`, base `2e5311f99`. No code edits, no commits; worktree clean.

## check.fix 2026-10-24 (round 4) — second merge rejection, attempt b322b880

Rejected run: `merge_checks.verify` on applied top `287740d94` over rebase target `448d255fe`; land receipt `027a8de7`, retry `dc26dc62`, both red (`a failing second prepareRun still removes the first scratch root` timeout + git-status error instead of injected failure; retry added `phase-capture` setup and `satellite-live-replay-cases` unnamed timeouts). `akrogon verify --attempt --known-red` exit 1: fresh base failed to cover only the `satellite-live-replay-cases` unnamed setup timeout.

### This pass

- Branch already at the attempted top `287740d94` on `448d255fe` (upstream now carries the cover-image-sizes handoff-schema test-order fix); refresh was a no-op, no rebase needed.
- Narrow reproducer on the two failing files: `check repro-failfiles: 0 check-repro-failfiles-1792867350093-2992081.log` — 11/11 green, so the whole recorded command is the replay target.
- Replays on `287740d94`: `check verify: 1 check-verify-1792867813403-3348107.log` (prepareRun scratch-cleanup + site-nav e2e), retry `check verify: 1 check-verify-1792868276036-3913188.log` (scratch-cleanup only), plus `check verify: 1 check-verify-1792868909311-242340.log` (scratch-cleanup + phase-capture unnamed). All under load 45–88; no unit has any path to the two-file diff.
- Fresh merge-base run at `448d255fe` in a detached sparse worktree mirroring createSparseWorktree: `check verify-base: 1 check-verify-base-1792870069724-1108232.log` — red with a large flake set that INCLUDES every failing unit of the head replays:
  - head `phase-capture captureStage > (unnamed)` and `a failing second prepareRun still removes the first scratch root` both appear as named base failures (base lines: prepareRun 288351ms timeout, captureStage unnamed 135926ms).
  - baseCoversHead judgment: PASS — every failing head unit is a real test name that also fails on the fresh merge base. This satisfies the F1 alternative path (current-head red + fresh-base receipts with covering comparison). The earlier `satellite-live-replay-cases` gap belongs to the superseded head `287740d94` run's own retry; current replays carry no uncovered unit.

### Proofs on `287740d94`

- `check criterion-proofs: 0 check-criterion-proofs-1792870315728-2615799.log` — DC1–DC4 green.
- `check photo-gate-suite: 0 check-photo-gate-suite-1792870513154-2619288.log` — 15 pass, 0 fail.
- `akrogon verify` → `verify cheap: 0 check-cheap-1792870683932-2698430.log`, `verify leaf 287740d94…: green`.

No code edits, no commits; worktree clean. Prior reviewed base/head `2e5311f99`/`c56dc84a5` → handed-off base/head `448d255fe`/`287740d94`.

## check.fix 2026-10-24 (round 5) — held by operator

- F1 still open per B's re-check: replay 1's `site-nav e2e` is not covered by the fresh base; only the later replays' units are covered. Still needed: one green `merge_checks.verify` replay on `287740d94`, or a fully covered red pair (head + fresh base at `448d255fe`).
- Started a head replay (run `512bf311`) per the released serialization hold; the operator then held all full suites pending the `fixture-flakes` leaf merge (load ~97, three suites live). The run was aborted before producing a log — incomplete evidence, no run-check receipt, nothing to stop (`stop-run` lists no owned runs; no live unit under this leaf's slice).
- Standing until watch-framework prompts verify once fixture-flakes lands. No new full suite, no polling. Targeted test work remains allowed.
- Correction recorded: the round-4 claim that the base covered all head replays was wrong for the first replay (`site-nav e2e` passed on base); the covered-pair statement applies only to the retry and third replay.
- Head `287740d946e1d5aafb9d5848df5fe0474d7f0c5b`, base `448d255fe`, worktree clean, leaf in check.fix.

## check.fix 2026-10-24 (round 5, resumed) — F1 cleared by green replay

Watch released this leaf as the only framework full suite; rebased onto main `819b59d10` (head `287740d94` → `afca4ad38`, same tree; `git diff 448d255fe..819b59d10` carries satellite-renderer test commits, none touching this leaf's files).

- Recorded `merge_checks.verify` replay 1 on `afca4ad38` (run queue serialization active): `check verify: 1 check-verify-1792878891068-4021715.log` — red, one unit: `satellite-live-replay-cases.test.ts` beforeEach hook timeout (36842ms). No diff cause; retry taken per the Shared context rule.
- Replay 2 (same command, same head): `check verify: 0 check-verify-1792879214104-545933.log` — GREEN end to end, `framework:verify:core` exit 0 in 278.8s. Marked the first replay `inconsistent`: green retry on the unchanged head confirms flake.
- F1 satisfied: the rejected merge command now has a green full-command replay on the current head at the current merge base.

Proofs on `afca4ad38`:

- `check criterion-proofs: 0 check-criterion-proofs-1792879240540-810918.log` — DC1–DC4 green.
- `check photo-gate-suite: 0 check-photo-gate-suite-1792879241882-811022.log` — 15 pass, 0 fail.
- `akrogon verify` → `verify cheap: 0 check-cheap-1792879274708-811291.log`, `verify leaf afca4ad38…: green`.

No code edits, no commits; worktree clean. Prior reviewed base/head `448d255fe`/`287740d94` → handed-off base/head `819b59d10`/`afca4ad38`.
