# Implement report — composition-page-map

## Result

All five units landed; done-criteria evidence green. HEAD `6922863ea` on `composition-page-map`.

## Wave execution

- W1 (3 workers, detached worktrees at leaf HEAD `bf12372657`):
  - U1 `0bdac3436a` — resolver `composition-page-map-resolver.js` + checks 16–18 rewritten; `verify-page-map.js` normalizeRoute moved (require).
  - U2 `328eb3b093` — coverage resolves custom routes / template `pages[]` members through `.page-map.json`; `src/data/pages` derivation, family-dir walk, stale-member rule deleted; `PAGE_MAP_MISSING` gate.
  - U3 `758cff7a46` — writer/schema/gate/shared-lib `unit_id` required; 3 writer copies byte-synced.
- W2 (2 workers): U4 `4536b5811b` fixture data migrations (30 files); U5 `23cb4589b1` contract docs.
- A-owned follow-ups: `bdbda441a0` (test slice + materializer corrections), `723e3ca651` (recorded gate hash refresh), `8befcdc050` (fixture-runner `.page-map.json` emitters + fixture membership fields), `6922863ea` (mpa-navigation fixture config installs page-map integration).

## Done-criteria observations

- Criterion 1 (#483 repro): `bun test ./.claude/skills/dev-build-astro/test/composition-page-map.test.ts` — 11/11 pass, zero findings on the #483-shaped project (check-composition-page-map-1793272275805).
- Criterion 2 (named findings): same file — all 10 break cases assert named findings (same log).
- Criterion 3 (writer refusal): writer-proof `unit_id` describe green; `verify-page-map.js --self-test` green incl. unit_id cases (suite-final log, check-verify-page-map-1793272292429).
- Criterion 4 (membership declared, not scanned): reader-consistency 9/9 — bound non-member is no defect, removed member still verifies (check-reader-consistency-1793272278763); template-shared-source 3/3.
- Criterion 5 (machinery gone): grep finds no `compIdToPascalVariants`/`relPage === slug`/`typeLower`/`src/data/pages` derivation in `composition-checks.js`/`verify-composition-coverage.js`; `pre-page-gate.md` drops `--composition-maps-path` with reason line; `unit_id` present in page-assembly.md and page-assembly-finalize.md.
- Full sweep: 81/81 across the 10 touched suites (check-suite-final-1793273396994); fixture runners all PASS (check-fixture-runners2); mpa-navigation end-to-end PASS all gates; composition-spine 99/99; write-profile 51/51; emdash fixture-structure+route-cli 30/30; `akrogon verify` green; `bun run hooks:typecheck` green.

## Mismatch/exception record

- sa-1 reordered checks 16–18 after check 28 to work around a test bug; A reverted the reorder and corrected the test's block slicing instead (the slice matched its own header at offset 0).
- sa-2 flagged `reader-consistency.test.ts` line 243 as unsatisfiable — confirmed a genuine expectation bug (`expect(pass.code === 0).toBe(0)`), corrected to assert the exit code.
- Scope additions beyond the written plan (all test/materializer data, no new product logic): `.page-map.json` emitters in `verify-{n1-content-source,section-required-fields,section-content-purity,image-prop-wiring}-fixtures.js` + materializer writes in `conditional-consumer-ts-binding`, `extract-template-family-spine`, `internal-gate-function`, `media-intake-spine`; `page`/`pages` fields added to n1 and template `fixture.json` compositions (the contract fields the resolution consumes — compositions without them would spuriously fail); `.page-map.json` committed into 9 canonical-data-source fixture projects, `deferred-gates-enable`, `internal-gate-function/recordings/pre-page`, `pass-template-shared-source-slices/expected`; `unit_id` added to inline maps in `approved-render-coverage`, `analytics-sink-skip`, `composition-spine`, `cast-draft-changelog/run-fixtures.ts`; mpa-navigation fixture config gains the kit's page-map integration.

## Known limitations

- `pre-page` recorded `gate_text_sha256` refreshed by hash update, not a live re-record: `run-internal-gate-function-proof.ts --record` needs live skill sessions; run-pre-page failed to launch (no dispatch receipt) in this environment. Replay verdict and migrated project are green (17/17). If a real re-record is wanted, rerun the proof driver where skill sessions launch.
- `strict` retained in `checkCompositionParity`'s signature, unused — the resolver model makes previously strict-gated branches named findings (flagged at plan).
- `checkCustomPageFileStrategy` keeps `(componentLibraryPath, mockupPath)` params per design FC4 though check 18 reads only the page map (flagged at plan for reviewer judgment).

## 2026-10-29 check.fix (round 1)

Prior reviewed base `5b8293dcfc`, prior reviewed head `c3a748882`; B's repair moved the leaf to `ef71adfa0` before handoff.

### Refresh

- Fetched `origin`, rebased `composition-page-map` onto `origin/main` `27bad176d149` cleanly (14 commits replayed). Handed-off base `27bad176d149`, handed-off head `bae1627565` (was `ef71adfa0` pre-rebase; B's repair commit replayed).
- `AKROGON_BASE` refreshed to `27bad176d1491eafd8d805a81b4edca25d00dc63`.

### Findings disposition

- B F2 / A Fix 1 (shared resolver): already repaired by B in `ef71adfa0`/`bae1627565` — verified in the rebase replay, coverage requires `composition-page-map-resolver.js`.
- B F1 (pre-page recording patched, needs genuine re-record): **blocked — operator grant required.** The required repair is a real `bun .claude/workflow/scripts/run-internal-gate-function-proof.ts --record` run, which launches two `claude -p` skill sessions pinned to paid model `claude-sonnet-5-5` (`PIN` at run-internal-gate-function-proof.ts:48). `akrogon config` prints `grants: []` — no grant covers a paid model launch, and the seat rules route any operation outside `grants[]` to the operator. Launching anyway is not permitted; patching meta.json again is what F1 forbids.

### Operator blocker

- Input: `grants[]` entry covering paid model launches for the internal-gate-function proof driver.
- Attempted operation: `bun .claude/workflow/scripts/run-internal-gate-function-proof.ts --record` (also attempted during implement; run-pre-page produced no dispatch receipt).
- Identity: this seat's akrogon leaf session (pi harness, slot A).
- Observed error: no grant covers the operation; the driver's stage launcher requires a `claude -p` session on `claude-sonnet-5-5`.
- Owner: operator.
- Exact operator action: grant a paid-model launch covering the proof driver (or run `bun .claude/workflow/scripts/run-internal-gate-function-proof.ts --record` with an authorized `claude` session from the leaf worktree, then re-prompt `implement-issue composition-page-map slot=A phase=check.fix` to land the exported recording and driver alignment).

## 2026-10-29 check.fix (round 2) — B F1 repair attempt, grant consumed

Operator grant granted the `--record` runs (readiness.yaml: `claude -p` sonnet-5-5, max 2 driver runs). Scoped to B F1 per operator note.

### Done

- Driver aligned with the page-map contract: `run-internal-gate-function-proof.ts` `stagePrePageInputs` now stages `.page-map.json` (route `/`, unit_id `homepage`, `data_file src/data/pages/home.json`, `sources [src/pages/index.astro]`) so the coverage re-verify reaches the marker-warning lane instead of `PAGE_MAP_MISSING`. Commit `4439109b2a`.

### Record attempts (grant operations run: 2 of max 2)

- `check fix-A-record2: 1 implementation/check-fix-A-record2-1793275054076-807951.log` — fidelity stage `non-blocking` (reverify exit 0, `[FINDING]` marker captured); pre-page session failed at launch: `session bb00b8fc... made 1 Skill call(s) but none produced a dispatch receipt` (manifest read back at `/var/tmp/akr-1000/6855/bf69e7ab/igf-proof-record/stages/run-pre-page/manifest.json`).
- `check fix-A-record3: 1 implementation/check-fix-A-record3-1793275218720-965007.log` — identical failure on the retry with `--out-dir` retained for diagnosis: `verdict=failed`, same `no dispatch receipt` launch_error. Third failure overall of the same mechanism (implement-era run failed the same way). Record stage refused; fidelity stray export reverted (`git restore`), worktree clean.

### Operator blocker (unchanged class, now evidenced)

- Required repair is a genuine pre-page recording; the driver's pre-page `claude -p` Skill session launches but produces no dispatch receipt in this environment, deterministically across 3 attempts spanning implement and check.fix. A third `--record` run exceeds the grant's `at most 2 --record runs` bound.
- Attempted: `bun .claude/workflow/scripts/run-internal-gate-function-proof.ts --record[ --out-dir]` under the operator grant. Identity: leaf seat A on this host, operator's local `claude` login.
- Observed: `session-trace: session <id> made 1 Skill call(s) but none produced a dispatch receipt`.
- Exact operator action: either approve one more `--record` run after confirming skill-session dispatch receipts work in this environment (the driver harness's dispatch capture), or run `bun .claude/workflow/scripts/run-internal-gate-function-proof.ts --record` where Skill dispatches produce receipts, then re-prompt `implement-issue composition-page-map slot=A phase=check.fix`. The driver alignment commit `4439109b2a` is already landed and need not be redone.

## 2026-10-29 check.fix (round 3) — admission fixed, verdict contract blocked

### Done

- Operator diagnosis confirmed and repaired in `a229ff5035`: the pre-page handoff inputs lacked `workspace`, `project_name`, `business_data_path`; `prep/forms-provision`'s `outputs_written` (`/.spec/workspaces/[workspace]/context/development/[project_name]/unit-specs/form-keys.yaml`) made the handoff-schema hook refuse the Skill dispatch with `subroutine-output-placeholder-unresolved`.
- Admission proven without a model launch: `check fix-A-handoff-schema3: 0 implementation/check-fix-A-handoff-schema3-1793275761628-1315550.log` — `validateHandoffSchema` on the driver-shaped handoff inside a real acceptance consumer returns `valid: true`, errors `[]`, only two parent-dir warnings.
- Driver also stages `.page-map.json` (`4439109b2a`, round 2).

### Third (final) granted --record run

- `check fix-A-record4: 1 implementation/check-fix-A-record4-1793275975359-1315939.log`. Dispatch admitted and the session ran. Fidelity: `non-blocking`. Pre-page: coverage reverify `exit=0 ok=true` marker `"custom/homepage: Structured section \"hero\" missing required sectionId field"` — the exact non-blocking gate behavior the proof exists to capture. Manifest at `/var/tmp/akr-1000/6855/bf69e7ab/igf-proof-record2/stages/run-pre-page/manifest.json`.
- Refusal: session log `status: partial`, driver expects `success`. The session honestly ran only the entries its objective names (layouts, analytics ×4, pre-page-gate) and listed the rest as `coverage.residue` (`phases/plugin-dependency-setup`, `prep/forms-provision`, `prep/compute-batch-assignments`). The captured project, transcript, and gate-report.txt are genuine and retained at the out-dir.

### Blocker — driver verdict contract vs scoped objective, no runs left

- Two repairs possible: (a) accept `partial` as the pre-page stage's expected status in `runVerdict`/stage config — the proof's subject (gate non-blocking + marker warnings) is already proven by `reverify.ok`, or (b) widen the handoff objective to the full route so the session logs `DONE` — heavier, needs more staged inputs, unproven. Either requires a 4th `--record` run beyond the consumed grant bound of 3.
- Attempted: `bun .claude/workflow/scripts/run-internal-gate-function-proof.ts --record --out-dir $TMPDIR/igf-proof-record2` under the grant. Identity: leaf seat A, operator's local `claude` login.
- Observed: `record refused: run-pre-page verdict=failed (session log status "partial")`.
- Exact operator action: pick (a) or (b) — recommend (a): a scoped objective producing an honest `partial` is correct behavior; the gate's non-blocking proof lives in `reverify` — then approve one more `--record` run and re-prompt `check.fix`. All three driver fixes are committed (`4439109b2a`, `a229ff5035`) and genuine evidence for both stages is retained at `/var/tmp/akr-1000/6855/bf69e7ab/igf-proof-record2/`.
- Stray fidelity export from the refused record stage reverted; worktree clean at `a229ff5035`.

## 2026-10-29 check.fix (round 4) — B F1 repaired

Operator chose option (a) and raised the grant bound to 4 (1 run remained).

### Repair

- `488a156aa` — pre-page stage admits `status: partial` only when every `coverage.residue` entry is `phases/plugin-dependency-setup`, `prep/forms-provision`, or `prep/compute-batch-assignments` (the entries the objective does not scope); absent/unparseable/other residue, or a non-partial status, still fails; fidelity still requires `success`; non-blocking proof stays on `reverify.ok`.
- Offline unit matrix for the verdict change: `check fix-A-verdict-unit2: 0 implementation/check-fix-A-verdict-unit2-1793277551241-2260972.log` — 15/15 (promote, subset, outside, absent, missing coverage/file, verdict matrix, halt precedence, status/result reads). No model launch.

### Final --record run (4 of 4 used)

- `check fix-A-record5: 0 implementation/check-fix-A-record5-1793277801749-2264392.log` — PASS. Fidelity `non-blocking` (session 83c86dda); pre-page `non-blocking` (session 78add667, `PARTIAL` log with allowed residue, reverify `exit=0` marker `"hero missing required sectionId field"`). Report: `/var/tmp/akr-1000/6855/bf69e7ab/igf-proof-record3/report.md`.
- `12ff7698f` — genuine recordings exported for both stages (`meta.json` session/agent ids, transcripts, gate reports, captured projects, index). B F1 repaired: no hash-patched recording remains.

### Targeted retest

- `check fix-A-internal-gate-test: 0 implementation/check-fix-A-internal-gate-test-1793277816972-2413557.log` — 17/17 including "recording pre-page replays its recorded non-blocking verdict" and both gate-text hash assertions. Per operator scope, no other suites rerun; earlier green evidence stands (B's repair run P1–P7 + `akrogon verify` green at `ef71adfa0`, re-verified on current head below).

## 2026-10-29 check.fix (round 5) — merge-attempt red disposition

Merge attempt `0fe8156c` failed verify at head `930c6438e0` (post-rebase `12ff7698f` onto target `a6e02d5fc4`). B's review-B records the failed member `hooks:selftest`: 2 fails / 4,792 pass.

### M1 — unwired criterion test (leaf-caused)

- Cause: `composition-page-map.test.ts` was tracked but reached by no `framework:verify` step; `verify-aliases`' closure assertion named it in `unwired`.
- Repair `71bf222be`: new `test:sb-composition-page-map` (`bun test --isolate`), joined into `test:sb-arch-selftests`, reached via `framework:verify:rest-c`.
- Evidence: `check fix-A-m1-aliases: 0 implementation/check-fix-A-m1-aliases-1793280343306-3691297.log` — verify-aliases 29/29 including the closure preservation assertion.

### M2 — `seo/` checkout-entry in capture pair watch (not reproduced)

- `capture-failure-mode.test.ts:230` watches `git status --porcelain --ignored` around a spawned capture pair; a `seo/` entry appeared mid-run once. No leaf file is in the capture driver or any `seo/`-writing test; repro isolation and a parallel-8 run with the heaviest `seo/` workspace writers are green:
  - `check fix-A-m2-repro: 0 implementation/check-fix-A-m2-repro-1793280291913-3650687.log` (3/3).
  - `check fix-A-m2-parallel: 0 implementation/check-fix-A-m2-parallel-1793280327551-3684214.log` (78/78 across 8 files incl. satellite-trial, site-state, step-commit, resolve-gate, manual-gate-entry, network-paths).
- Disposition: retry green — marked `inconsistent` per the shared-context retry rule; most plausible source is a transient ignored `seo/` write from a concurrently running suite in the 4,794-test batch. If it recurs on the next merge attempt, it needs its own leaf-cause investigation.

### Verify

- `akrogon verify` run e8cce8c4: `verify leaf 71bf222bef: green` (cheap lane on committed head; merge_checks rerun at merge).
