# implementation report: satellite-chain-trim-area

Base: b7a05dd315b7bc43bbf438f284f68a254d2379e9 (origin/main, refreshed twice: first onto 6d6d14c107, then onto b7a05dd315 after main moved during the pass)
Committed head: 07732bc82fefda331e9c044e95b5f9f51a3033e1 (same tree as verified head 04a2ef6d0e72f5705531f86e0cbdf57fa539d85d; the last commit adds trailers only)
Lane proof: `bun test --isolate` over the satellite test dir with the four
deferred heavy files ignored: 157 pass / 0 fail / 31 files on the final head,
captured by implementation/check-satellite-network-dir3-1796603758773-2961379.log
(first run on the pre-rebase head: check-satellite-network-dir2-1796603278985-2368888.log,
same 157/0 result).

Verify: `akrogon verify` on the committed head — setup 0
(implementation/check-setup-1796603775164-3183770.log), cheap 0
(implementation/check-cheap-1796603819859-3183770.log), receipt
"verify leaf 04a2ef6d0e72f5705531f86e0cbdf57fa539d85d: green".
Wall time: directory lane run about 3 minutes each (two runs); verify about 7 minutes total.

## Keep rule (2026-12-05)

A test file or case stays only with a keep reason: lint/types/schemas/
contracts:verify surfaces; protection negatives; money/spend, data loss,
outside-service contracts, crash/recovery, races, migrations; kept end-to-end
spines; step-bench dependencies; walk-control replays; the renderer sweep;
flag-C regression catchers. Any other case stays only when its wrong result is
silent and reaches a deliverable or outside system. A redundant case is
deleted with the surviving catcher named.

## Judgment summary

- 4 whole test files deleted: v2-resume, unit-outcomes-declared,
  chain-design-close, three-theme-network.
- 10 owned files trimmed case by case: chain-evidence (6→3), body-binding (11→10),
  rework-content-review (2→1), run-fixture-network (3→2), site-design-chain
  (4→2), v2-entry-phases (5→4), ledger-schema (18→16), update-cycle (21→20),
  fixture-network-bookstore (2→1), homepage-chain-review (9→7).
- The additional homepage-chain-spine edit (8→7) is outside the 38-file owned
  list. Review F1 requires A to restore it. It is excluded from owned totals.
- 4 files deferred unjudged per operator decision 7a2b975724 (browser/server/
  build files belong to the cut-heavy leaf): chain-capture-font-gate,
  chain-capture-private-browser, chain-capture-refresh, chain-recorded-audit.
- 1 fixture file deleted: three-theme-network/theme-map.json (orphaned by the
  test deletion; the rest of the tree stays because record-topic-ownership.ts
  and its hooks test consume it).
- No product behavior added, no new test files, no new test steps.
- run-fixture-network.ts and chain-test.ts both kept: 10 in-area and several
  out-of-area test files import the former, 5 import the latter. No package
  script line named a deleted file, so no script lines changed.

## Per-file ledger

Columns: file, verdict, trailer (the scripted Test-Change reason text,
pipe-free), detail, evidence.

| file | verdict | trailer | detail | evidence |
|---|---|---|---|---|
| chain-evidence.test.ts | trimmed | trimmed 6 to 3 cases: shape scan, key recompute and matching-capture redundant with the chain-evidence-replay protected catcher and capture refusals | kept cases: live collection start (flag C, rescued, cause fixed a780a140de), selective-capture plan, one-input key sensitivity (flag C) | bun test 3 pass, implementation/check-chain-evidence-trimmed-1796601088648-1440142.log |
| body-binding.test.ts | trimmed | trimmed 11 to 10 cases: the CLI-prints-absolute-path case pins a wiring detail whose failure is loud at first use, no keep reason | kept staleBodyBindings negative matrix (post-edit flags in silent content corruption surface), assemble parity cases including the rescued swap-reassembly (cause fixed 52d3b6c284) | bun test 10 pass green at trim time |
| rework-content-review.test.ts | trimmed | trimmed 2 to 1 cases: the predecessor-handoff case pins orchestration wiring whose failure is loud at first use, no keep reason | kept the satellite lane rerun end-to-end (rescued case, cause fixed 52d3b6c284): assemble refusal, evidence convergence, finalize and verify gates on real CLIs over a planted network | bun test 1 pass green at trim time |
| run-fixture-network.test.ts | trimmed | trimmed 3 to 2 cases: the executeSteps aggregation case tests harness reporting whose failure is loud and agent-decidable, no keep reason | kept both rescued planning-binding cases (PLAN_FIT_STALE/DILUTOR_FIT_INELIGIBLE and corrupted-binding refusals, silent stale deliverables), cause fixed a780a140de | bun test 2 pass green at trim time |
| site-design-chain.test.ts | deferred-no-judgment | restored to base and deferred unjudged under the dated operator waiver: the file's chain executes chain-per-site-site-render through execChainSiteRender and the real renderSites, so it builds sites and belongs to its cut-heavy leaf; the two cases deleted at implement reappear in verify-runs history as timeout-shaped load failures (run 9602beed missing-package 5046ms timeout, run c487c4ba positive ordering), not regression catches, and that disposition now passes to the owning leaf with the file | F2 repair: original judgment omitted the history match and the waiver; restored file runs 4 pass | bun test 4 pass at repair (restored base content) |
| v2-entry-phases.test.ts | trimmed | trimmed 5 to 4 cases: the content-writing entry case is a row inside the every-declared-entry loop, redundant; wip timeout additions reverted as unjustified (sub-second idle, no rescue, not flag R) | kept every-declared-entry resolution, undeclared refusal, the live-network byte-preservation walk (data loss surface) and the checkpoint-gate clear | bun test 4 pass green at trim time |
| v2-close-order.test.ts | kept | kept unchanged: both close-order cases are flag C catchers (protected), the disposition cases pin operator-acceptance gate binding (silent deliverable consequence); wip timeout additions reverted as unjustified (sub-second idle, no rescue rows for this file) | all four cases kept unchanged per criterion 4 | bun test 4 pass green at judgment time |
| ledger-schema.test.ts | trimmed | trimmed 18 to 16 cases: the plain-0.4.0 acceptance is a subset of the with-cycles acceptance, the paired group acceptance is redundant with the two rejection cases pinning the same invariant | schema keep reason; purchase-approval caps cases kept as money surface | bun test 16 pass green at trim time |
| satellite-ledger-core.test.ts | kept | kept unchanged: upstream leaf X-T2-batch-2 (1345f54eab) already rewrote this file down to ledger primitive cases; every surviving case guards write atomicity, version lock, schema refusal and halt codes on the money-and-ledger store (data loss surface) | file materially differs from what the audit-triage assumed; no redundancy visible among the twelve surviving cases | bun test 12 pass green at judgment time |
| update-cycle.test.ts | trimmed | trimmed 21 to 20 cases: the 0.3.0-schema-refusal case is redundant with satellite-ledger-core schema-invalid-mutate and ledger-schema 0.3.0-with-cycles cases | state machine cases kept: first-deploy gating, deploy debt and reset markers are money-spend surfaces (a wrong gate reruns paid deploys) | bun test 20 pass green at trim time |
| fixture-network-bookstore.test.ts | trimmed | trimmed 2 to 1 cases: the draw-pin case tested a test-side reimplementation of the draw (production uses generatePersona internally), so it pins mirror code not product behavior | the research-pass case keeps the real buildProviders/buildPools pipeline over the consumed fixture, exercised by no other test | bun test 1 pass green at trim time |
| homepage-chain-spine.test.ts | restored-out-of-ownership | restored to base unchanged: the file is absent from the design's authoritative 38-file owned list (it is the excluded kept spine) and the design permits out-of-list edits only for recorded cause fixes, script-lane tokens and orphaned proof runners, none of which applies | F1 repair: the registration-scan trim was an ownership expansion, the file's judgment belongs to its own leaf; restored file runs 8 pass | bun test 8 pass at repair (restored base content) |
| homepage-chain-review.test.ts | trimmed | trimmed 8 to 7 cases: the negative/accept homepage_photos scans are redundant with the protected replay consuming those fixtures on every run, same argument the file already applies to the existence and coverage scans | favicon leg scans kept (replays nowhere), accept-lattice consistency, favicon verdict planting and the s5-deletion pins kept | bun test 7 pass green at trim time |
| v2-resume.test.ts | deleted | whole file deleted: the two retired-route scans guard nothing live, the v1 blueprint name no longer resolves through any production path and the original blueprint-route copy it patrolled was trimmed out by the upstream audit leaf | deleted whole test file, no keep reason; no risk-area coverage involved, so criterion 2 plant does not apply | grep shows no live production reference to the retired v1 id |
| unit-outcomes-declared.test.ts | deleted | whole file deleted: its surviving case tests evaluateAttempt missing-file accounting through a synthetic dispatch, a contract re-enforced by every v2-close-order outcome close running the real evaluator end-to-end | deleted whole test file; evaluateAttempt stays covered by hooks/tests and the close-order spines | v2-close-order passes through evaluateAttempt on every one of its four cases |
| chain-design-close.test.ts | deleted | whole file deleted: redundant with v2-close-order manifest/completion closes which exercise the same advance-phase --manifest machinery end-to-end; its only delta was staging real audited packages as outputs, pure fixture decoration with no distinct defect coverage | deleted whole test file | v2-close-order cases cover manifest close, completion close and the refusal ordering on the real CLI |
| three-theme-network.test.ts | deleted | whole file deleted: redundant with arch-discover-providers topic-ownership.test.ts which covers owner-filtered pool builds, the shared preview, refusal matrix and under-stocked-short-site refusal over the same machinery, and topic-ownership-check/absent covering the frozen-record and live-network behavior | deleted whole test file; owned fixture tree partly kept because record-topic-ownership.ts and its hooks test consume control, 00-network inputs and recording/ | arch-discover-providers topic-ownership suite covers criterion-for-criterion the same invariants |
| three-theme-network/theme-map.json | deleted | orphaned fixture: only the deleted test read it | swept under criterion 9 | grep shows no other reference |
| audit-ttl-reader.test.ts | kept | kept unchanged: audit TTL state machine has config-bounded clamping, ceiling validation and state transitions whose defects silently mis-route paid audit runs | fast pure cases, each distinct branch | dir run green |
| chain-capture-font-gate.test.ts | deferred-no-judgment | deferred unjudged per operator decision 7a2b975724, belongs to the cut-heavy leaf | chain file, browser lane | not run by this leaf |
| chain-capture-private-browser.test.ts | deferred-no-judgment | deferred unjudged per operator decision 7a2b975724, belongs to the cut-heavy leaf | chain file, browser lane | not run by this leaf |
| chain-capture-refresh.test.ts | deferred-no-judgment | deferred unjudged per operator decision 7a2b975724, belongs to the cut-heavy leaf | chain file, browser lane | not run by this leaf |
| chain-evidence-replay.test.ts | kept | kept unchanged: protected flag C catcher, both audited passes replay the committed set without live tools | protected class per criterion 4 | dir run green |
| chain-recorded-audit.test.ts | deferred-no-judgment | deferred unjudged per operator decision 7a2b975724, belongs to the cut-heavy leaf | chain file, render lane | not run by this leaf |
| chain-timeout.test.ts | kept | kept unchanged: probes the chainTest watchdog killing the child tree, without it a hung chain stalls the whole lane undiagnosed | harness safety probe, two cases | dir run green |
| client-target-url.test.ts | kept | kept unchanged: validation matrix keeping client URLs out of satellite content (silent deliverable corruption reaching client sites); hash-stability case pins ordering hygiene | protection negatives kept whole | dir run green |
| deployed-snapshot.test.ts | kept | kept unchanged: crash-recovery interleaving, corruption refusal and exclusion rules of the deployed snapshot store, data-loss class protection | crash/recovery keep reason | dir run green |
| legacy-config-compat.test.ts | kept | kept unchanged: migration keep reason, every case freezes a historical config shape against resolver drift | schema/migration pins | dir run green |
| page-records.test.ts | kept | kept unchanged: distinct-branch validation matrix over four independent checks, protection negatives | protection matrix, cheap | dir run green |
| phases-run-fixture-network.test.ts | kept | kept unchanged: DELETE-shape refusal rows and batch-completion ordering through the real advance-phase CLI in one case | no redundancy inside the single case | dir run green |
| pool-paths.test.ts | kept | kept unchanged: upstream audit already trimmed the archive-pin case; survivors pin slugify/geoKey fold rules and region composition the pools depend on | distinct pure logic | dir run green |
| satellite-ledger-cli.test.ts | kept | kept unchanged: migration keep reason, 0.3.0/0.4.0 fixture ledgers through the real CLI | migration class | dir run green |
| satellite-ledger-concurrency.test.ts | kept | kept unchanged: concurrency keep reason, atomic writer interleavings on the money-and-ledger store | race class | dir run green |
| satellite-ledger-write-paths.test.ts | kept | kept unchanged: single-writer enforcement scan, data-loss class protection; no other test catches a new ledger-writing script | invariant scan | dir run green |
| satellite-tokens-modes.test.ts | kept | kept unchanged: mode-set validation negatives feed every paid run; upstream audit already removed the loader scan | distinct schema/mode branches | dir run green |
| site-nav-routes.test.ts | kept | kept unchanged: seeded nav_routes emitted on every rendered page inside the audited chain run, silent deliverable defect surface | chain-consumer check | dir run green |
| topic-ownership-fixtures.test.ts | kept | kept unchanged: ownership-fixture binding hash and pre-leaf selected-pages pin guard the inputs the ownership replay chains consume | input-honesty gate | dir run green |
| v2-bindings.test.ts | kept | kept unchanged: satellite-network-v2-specific binding enforcement (network_id required, extras refused); binding-checks covers the generic machinery, this pins the blueprint wiring that routes every write | protection negative kept whole | dir run green |
| v2-blocked-entry.test.ts | kept | kept unchanged: the blocked-versus-unfinished distinction is the file's purpose and neither case covers the other | entry-admission semantics | dir run green |
| v2-parallel.test.ts | kept | kept unchanged: the every-phase dispatch loop with the live control is one protection pair with no redundancy inside | validator protection pair | dir run green |

## Plants

Review F3 identified the removed `update-cycle.test.ts` case `a 0.3.0 ledger
fails schema validation when update_cycles is set` as a data-preservation
case. B supplied its missing plant on 2026-12-07. The earlier claim that no
deleted case touched a risk area was wrong.

Scratch worktree: a fresh detached checkout of
`07732bc82fefda331e9c044e95b5f9f51a3033e1` under the repair seat's `$TMPDIR`.
Only in that scratch checkout, B restored the deleted case's base file and
removed the `assertLedgerSchemaValid(next, ledgerPath)` call immediately
before `writeJsonAtomic` in `scripts/satellite-ledger.ts`. This permits an
invalid legacy-ledger mutation to reach disk. The named surviving catcher is
`satellite-ledger-core.test.ts` case `updateNetworkLedger refuses a mutate
result that fails schema validation and still unlocks`.

Command, run from that scratch checkout through `akrogon run-check`:

```sh
bun test ./.claude/workspaces/seo/satellite-network/test/satellite-ledger-core.test.ts ./.claude/workspaces/seo/satellite-network/test/update-cycle.test.ts -t "updateNetworkLedger refuses a mutate result that fails schema validation and still unlocks|a 0.3.0 ledger fails schema validation when update_cycles is set"
```

- Control: 2 pass, 31 filtered, 0 fail, 5 assertions.
  `check plant-ledger-control-B: 0 implementation/check-plant-ledger-control-B-1796604329193-3580639.log`.
- Planted defect: both named cases fail, 0 pass, 31 filtered, 2 fail. The
  surviving catcher reports `schema-invalid mutate should throw`. The
  removed case receives an empty error instead of `HALT: LEDGER_SCHEMA_INVALID`.
  `check plant-ledger-red-B: 1 implementation/check-plant-ledger-red-B-1796604357635-3613007.log`.
- Validation restored: the identical command returns 2 pass, 31 filtered,
  0 fail, 5 assertions.
  `check plant-ledger-restored-B: 0 implementation/check-plant-ledger-restored-B-1796604394933-3660843.log`.

The scratch-only restored test and mutation were reverted. No product code
or permanent test changed on the leaf branch. No paid or outside call ran.

## Structural reconciliation

Per-file test count diff base vs post-trim (source scan, case definitions):

| file | base | now |
|---|---|---|
| chain-evidence.test.ts | 6 | 3 |
| body-binding.test.ts | 11 | 10 |
| rework-content-review.test.ts | 2 | 1 |
| run-fixture-network.test.ts | 3 | 2 |
| v2-entry-phases.test.ts | 5 | 4 |
| ledger-schema.test.ts | 18 | 16 |
| update-cycle.test.ts | 21 | 20 |
| fixture-network-bookstore.test.ts | 2 | 1 |
| homepage-chain-spine.test.ts | 8 | 7 |
| homepage-chain-review.test.ts | 9 | 7 |

site-design-chain (4→2) trim size was confirmed at runtime (2 pass after
edit). Homepage-chain-review's base is nine, not eight: four outer cases,
two favicon-only cases and one case for each of three legs. Its historical
commit trailer and ledger trailer quote above contain the old wrong count.
The current file has seven cases. Every
edited file scanned for orphaned openers (lines whose only content is an
opening paren or quote): zero. Every file green individually at trim time and
again inside the full-directory run.

## Refresh

Rebased twice: first onto 6d6d14c107 fix(heavy-out) and then onto b7a05dd315
test: generate current hook-lane repair trailers after origin/main moved three
commits mid-pass. Both rebases clean. The rebase surfaced that upstream audit batch
commits (314b276a96, 1345f54eab) had already rewritten satellite-ledger-core,
satellite-tokens-modes, v2-resume, unit-outcomes-declared and
homepage-chain-review: several cases the pre-refresh triage assumed were
already gone or restructured, so every judgment here was made against
post-rebase file contents.

## Report freshness

Implementation state before review repairs. The directory proof run
(check-satellite-network-dir3, 157 pass / 0 fail) and the akrogon verify
receipt both postdate every trim and deletion commit and the final rebase.

## Fixture reader recording, check.repair B, 2026-12-07

F4's changed-folder reader evidence is now supplied. A tracked-test search
for `three-theme-network`, `theme-map` and `record-topic-ownership` finds one
surviving test reader: `.claude/hooks/tests/record-topic-ownership.test.ts`.
It reads the committed recording receipt. The deleted three-theme test is
not a surviving reader. The recorder itself is production capture code,
not an additional surviving test, and was not launched against a model.

In the fresh scratch worktree at the committed head, B first restored both
`three-theme-network/theme-map.json` and the folder README from base. Then B
reapplied the leaf's exact fixture changes: delete theme-map and restore the
head README. Both states ran the identical command through run-check:

```sh
bun test --isolate ./.claude/hooks/tests/record-topic-ownership.test.ts
```

- Before: 6 pass, 0 fail, 43 assertions.
  `check sweep-three-theme-before-B: 0 implementation/check-sweep-three-theme-before-B-1796604416804-3691092.log`.
- After: 6 pass, 0 fail, 43 assertions, the same six case titles.
  `check sweep-three-theme-after-B: 0 implementation/check-sweep-three-theme-after-B-1796604444557-3734299.log`.
- Deliberate break of the reader input: remove only the committed receipt in
  scratch. All six cases still run. The receipt case fails with `the
  recording receipt exists`, leaving 5 pass and 1 fail.
  `check sweep-three-theme-break-B: 1 implementation/check-sweep-three-theme-break-B-1796604523689-3845251.log`.
- Restore the receipt: 6 pass, 0 fail, 43 assertions.
  `check sweep-three-theme-restored-B: 0 implementation/check-sweep-three-theme-restored-B-1796604545548-3866005.log`.

The recorder tests mock paid launches and use local disposable consumers.
No paid session, live service write, build, server or browser ran. No test
expectation or case changed. The scratch changes were restored. F4's
remaining fixture/runner keep decisions stay with A.

## Count correction, check.fix A, 2026-12-07 (supersedes B's pre-repair counts)

Counts of the committed tree after the F1/F2 restorations and the
accepted-records/appended-observations deletions.

| Owned test files | Count |
|---|---:|
| Deleted whole | 4 |
| Trimmed | 9 |
| Kept unchanged | 20 |
| Deferred without judgment under the waiver | 5 |
| Total on the design list | 38 |

| Cases in the 33 non-deferred owned files (B's runtime-registration counting method) | Count |
|---|---:|
| Base registrations | 168 |
| Removed with whole files | 7, including one already skipped case |
| Removed from trimmed files | 13 |
| Retained in trimmed files | 64 |
| Retained in unchanged files | 84 |
| Current registrations | 148 |

The whole-file deletions contain v2-resume 2, unit-outcomes-declared 1,
chain-design-close 1 and three-theme-network 3 (2 active, 1 already skipped).
The 13 removed cases in trimmed owned files: chain-evidence 3,
body-binding 1, rework-content-review 1, run-fixture-network 1,
v2-entry-phases 1, ledger-schema 2, update-cycle 1,
fixture-network-bookstore 1, homepage-chain-review 2.
Cases in the five deferred files are outside these totals.
The excluded spine (homepage-chain-spine, restored unmodified) is outside
all owned totals.

| Fixtures, runners, script lines | Count |
|---|---:|
| Fixture data files deleted | 3 (theme-map, accepted-records, appended-observations) |
| Fixture files kept whole | 775 of the 778-file nested inventory minus 3 deleted = 775 |
| Fixture files trimmed in content | 0 |
| Companion README edited | 1 (three-theme-network/README.md) |
| Helper/runner files kept | 4 (chain-evidence.ts, chain-font-fixture.ts, chain-test.ts, run-fixture-network.ts) |
| Helper/runner files deleted | 0 |
| package.json script lines kept unchanged | 5 area lines; none added, removed or modified |

No file in the inventory exceeds 512 KiB.

## Fixture and runner sweep verdicts, check.fix A, 2026-12-07 (F4 completion)

Reader evidence for the changed three-theme-network folder: B's before/after
runs over the sole surviving reader (record-topic-ownership.test.ts) and A's
confirming pair on the final deletion state — before A's extra deletions
`check sweep-recorder-before-A: 0
implementation/check-sweep-recorder-before-A-1796605074150-289442.log` (6 pass,
43 assertions), after them `check sweep-recorder-after-A: 0
implementation/check-sweep-recorder-after-A-1796605081347-293777.log` (6 pass,
43 assertions, identical case titles).

| fixture / runner / line | verdict | reason |
|---|---|---|
| fixture-network/ (750 files) | kept unjudged | shared/excluded: read by the excluded spine (homepage-chain-spine) and the deferred chain files; the shared-fixture rule assigns its trim to the spine-owning leaf, never this one |
| fixture-network-bookstore/ (5 files) | kept whole | every file has a surviving reader: config, observations and operator-ranking are consumed by arch-discover-providers build-providers.test.ts (test.each row) and the kept bookstore research-pass case; README is read by that same case |
| fixtures/frozen-configs/ (2 files) | kept whole | input of kept legacy-config-compat.test.ts migration pins |
| fixtures/blueprint-integration-fixture/ (11 files) | kept unjudged, excluded ownership | read only by test-satellite-network-blueprint, whose script line is an excluded double-run line owned by hook-lane-trim-area |
| three-theme-network/control + 00-network | kept | capture inputs the recorder script record-topic-ownership.ts reads (config, pool-observations, provider-observations, about-titles-research) |
| three-theme-network/recording/receipt.json | kept | read by surviving record-topic-ownership.test.ts receipt case |
| three-theme-network/recording/meta.json | kept | the recording's stamp file; the fixtures fork's stamp-file correction requires model/date/commit provenance on every kept recording |
| three-theme-network/recording/topic-ownership-judgments.json | kept | input: record-topic-ownership.ts reads it to rerun the owned build when re-recording |
| three-theme-network/recording/accepted-records.json | deleted | write-only output of the recorder; its only reader ever was the deleted three-theme-network.test.ts; review meaning it carried is duplicated by the judgments file |
| three-theme-network/recording/appended-observations.json | deleted | write-only output of the recorder; its only reader ever was the deleted three-theme-network.test.ts replay merge; the session evidence the receipt attests does not depend on it |
| three-theme-network/README.md | kept edited | documents the kept capture fixture; edited only to drop references to the deleted test and theme-map |
| chain-test.ts | kept | imported by 5 surviving test files (chain harness) |
| run-fixture-network.ts | kept | imported by 10 in-area and several out-of-area test files; flagged render-heavy, its own cut decisions belong to the cut-heavy leaf but deletion is impossible while readers survive |
| chain-evidence.ts | kept | imported by chain-evidence.test.ts, capture-chain-evidence.ts, dev-render-satellite home-display-freshness.test.ts and the deferred capture files |
| chain-font-fixture.ts | kept | imported by the deferred capture files and run-fixture-network.ts |
| test:satellite-network | kept unchanged | runs the folder including the excluded spine (D3: not owned, not edited) |
| test:satellite-network:serial, test:satellite-fixture-network, test:audit-satellite-network:fixtures | kept unchanged | already reduced to true by heavy-out upstream; tokens stay in lanes |
| chain-evidence:capture | kept unchanged | capture command of the chain evidence replay set; the capture script's stamps name it |
| test:satellite-network-blueprint | kept unchanged | excluded double-run line owned by hook-lane-trim-area |


## check.fix round 1 record, 2026-12-07

Reviewed head before repair: 07732bc82fefda331e9c044e95b5f9f51a3033e1.
Committed head after repair: cc5e416bf2a96ded1fd7b2559888bc9ea3f73729.
Base unchanged: b7a05dd315b7bc43bbf438f284f68a254d2379e9 (refresh at repair
time confirmed no movement; no rebase needed).

Repairs (slot A, inline):

- F1 spine restore: commit 9ccd86787f. homepage-chain-spine.test.ts restored
  byte-identical to base; restored file runs 8 pass. The trim is deleted from
  the branch, and its ledger row records restored-out-of-ownership.
- F2 site-design-chain restore and defer: same commit (pre-staged together),
  citations carried in cc5e416bf2. The two verify-runs history rows were
  matched and read: run 9602beed (missing-package case, 5046ms timeout under
  full-lane load) and run c487c4ba (positive ordering) are timeout-shaped,
  not regression catches; the file's chain executes chain-per-site-site-render
  through execChainSiteRender into the real renderSites, so the dated operator
  waiver (do not judge, run, fix or rerun files that build sites) applies and
  the file is deferred unjudged to its cut-heavy leaf with this history
  attached. No fresh heavy run was launched.
- F3: resolved by B's plant record in check.repair (no A action needed); the
  update-cycle deletion verdict stands with the plant evidence B supplied.
- F4: fixture/runner/script verdicts completed in the sweep table above.
  Two additional deletions resulted: recording/accepted-records.json and
  recording/appended-observations.json (write-only recorder outputs, no
  surviving reader). Reader equivalence proven by sweep-recorder-before-A and
  sweep-recorder-after-A: identical 6 pass / 43 assertions over
  record-topic-ownership.test.ts before and after the deletion state.
- F5: counts refreshed for the repaired tree in the count table above.

Proof after repair, on the committed head cc5e416bf2:

- Directory lane: 160 pass / 0 fail / 31 files, 123.44s —
  `check satellite-network-fix1: 0
  implementation/check-satellite-network-fix1-1796605394412-445810.log`.
  The delta from the pre-repair 157 is exactly the three restored cases
  (one spine registration delta, two site-design-chain cases).
- `akrogon verify` on the committed head: setup 0
  (implementation/check-setup-1796605414889-460250.log), cheap 0
  (implementation/check-cheap-1796605438565-460250.log), receipt
  "verify leaf cc5e416bf2a96ded1fd7b2559888bc9ea3f73729: green".
  Wall time about 3 minutes total.

No product code changed in the repair round; no new test file, no new case,
no permanent test added. The restored files are byte-identical to base.
