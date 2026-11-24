# verify-load notes: slot A (2026-11-23, HEAD cd021adb3d)

Written before reading verify-load-B.md or verify-load-C.md.

## 1. History-free proof without the nested rerun

- Pick: keep one run of `test:satellite-content`, the consumer-shaped one, and delete the other. Two options carry this. 1a: delete `test:satellite-content` from `framework:verify:rest-b` (package.json:198) and keep the nested run in `verify-history-free.test.ts:152-161`, so the one run proves both the suite and the property. 1b: keep the rest-b run and delete the nested test, proving history-freedom some other way. A leans 1a. It is pure removal, it keeps the only proof of the property (criterion 1 in the file header, lines 1-8), and no new check is written. Cost: the one suite run sits inside hooks:selftest (`--parallel=8`, per-test 30 s default, this test 300 s, package.json:8) and copies the checkout (`buildConsumerScratch`). The second copy (line 164, the schema-gate test) can share the first test's scratch, which removes one full checkout copy per verify.
- Rejected: a static scan for git calls in satellite tests (a new check beside the real proof, and it misses indirect git reads through libraries). `GIT_DIR` pointed at nothing during the rest-b run (breaks tests that init their own scratch repos, unverified).
- Evidence (better-than-training, read 2026-11-23): `verify-history-free.test.ts:1-13,152-161,164`; package.json:8,143,193,198. Red row 2026-11-23T00:50:14Z (checkpoint-approval-by-agent merge) lists the verify-history-free criterion among failures, so the nested copy does go red under load (verify-runs.jsonl).
- Pitfalls: the history-free run then carries the satellite suite's own failures, so a product red in the satellite suite shows under hooks:selftest's name. Removed by naming the suite in the assertion message, which already prints the nested tail (line 158).
- Ask: does any lane or script besides rest-b run `test:satellite-content` (cheap lane line was not fully read)?

## 2. Lane limit on the merge path

- Fact: `TAMDOMA_VERIFY_JOBS` never reaches the merge verify. akrogon forwards only `passForwarded` (verify.ts:907-921), repo `env` and `pass_env` (`issues/config.yaml:7`: DISPLAY, WAYLAND_DISPLAY, XDG_RUNTIME_DIR). Unset, `run-verify-stages.ts:240-246` runs `framework:verify:core` as one child, which is `bun run --parallel` over 13 lanes (package.json:193). The limit machinery (leaf verify-load, 11-18) has run only in its own tests (`run-with-root-state-guard.test.ts:617-662`).
- Pick: signpost 6a says measure on HEAD first. The lane cap acts only on one verify's own lanes, while 171 of 184 merge verifies since 11-21 ran with no other merge verify (B), so the pressure comes from concurrent leaf sessions, which only akrogon admission can cap. A leans to delete the unwired limit machinery and its tests, as behavior-neutral removal (the merge path never used it), and file admission by host load as an akrogon seed. Cost: if HEAD measurement later shows the verify's own 13 lanes are the load, the cap must be rebuilt.
- Rejected: connecting it with a chosen N now (a number with no measured basis, against 6a). Leaving it unwired (dead machinery in the stock, the P4 pattern).
- Evidence: verify.ts:907-926 (akrogon release ddff2ddccc), run-verify-stages.ts:42-48,144,240; `git log -S TAMDOMA_VERIFY_JOBS` (35d6918e6f, 41332ef508, 11-18). Only one merge red since 18669087e4 (11-23 10:25Z): review-findings-by-cause 10:41Z, a real contract failure (C's map).
- Pitfall: measurement window is short (3 merges). The leaf records the red rate over the merges between charting and its own merge as information, never as a pass threshold.

## 3. #851 spawn fix home

- Fact: `seedTechPack` in the fixture script `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts:195-208` spawns `"bun"` with `scriptEnv(consumer)` (`satellite-replay-consumer.ts:42-44` = consumer env + BUN_OPTIONS). The test hand-builds `env: {}` cast to `ReplayConsumer` (`backlink-capture-seeds.test.ts:24`), an env no real consumer has. The same file spawns `"bun"` at :197, :314, :594.
- Pick: spawn `process.execPath` at the three spawns in capture-audit.ts, the driver running the same runtime it runs under. Reason: removes PATH dependence for every caller of this fixture, not one test. Cost: none found.
- Rejected: give the test a PATH env (fixes one caller, keeps the class). Sweep all ~200 bare spawns (scope widening beyond the reported class, signpost 5a).
- Pitfall: `fail(... build.stderr.trim())` throws a TypeError when spawn itself fails. Removed by reporting `build.error` (C's map), one line.

## 4. #850 after measurement

- Fact: `chain-evidence.test.ts` passes 6/6 in 4.72 s alone on HEAD (single run 2026-11-23). It already spawns `process.execPath`. Its reds were under load.
- Pick: no change in this chart unless C's lazy-import claim (Playwright and fontkitten loaded at top of `capture-chain-evidence.ts:28-29` before the stub path) is confirmed, in which case moving those imports into the live branch removes the start cost. That is removal of load, not a limit change.
- Rejected: any limit change (signpost 5a).

## 5. akrogon gaps

- Pick: file three akrogon seeds through seed-issue (red logs kept after the leaf closes, failing names and `tested_top` on red rows, admission by host load). No leaf here depends on them.
- Evidence: map-B.md G1 and rebuttal R4.
