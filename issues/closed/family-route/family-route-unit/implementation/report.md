# implement report — family-route-unit

slot A, serial-solo run (every wave holds exactly one unit), worktree `/home/ivan/.akrogon/worktrees/framework/family-route-unit`.

## Base and refresh

- Plan base `044c006479ff`; refreshed at implement start onto `be02b87fab` (`test(compositions): share the committed Stage 10 derivation goldens`). Rebase clean, one in-scope overlap on `derive-page-data.md` context (`page_plan_path` addition on main) resolved keeping both sides.
- No further main movement during the pass; head at implement end `482fc9093b`, base `be02b87fab`, 7 commits.

## Commits

1. `d7c912230e` — tests and inputs (carried from plan.synthesis, rebased).
2. `dabb85707a` — wave 1: worker contract and prep prose (`compute-batch-assignments.md`, `schema-graph-rendering.md`, `page-assembly.md`, `page-assembly-finalize.md`, `dev-assemble-batch/SKILL.md`).
3. `21b99bc5f2` — wave 2: batch-lane inline schema-facts transport deleted (schema_unit_ids check, schema_facts copy, repair join, SCHEMA_FACTS_MISSING refusals; extraction test updated keeping the lane-manifest targeting proof through source_paths).
4. `3f795da4ac` — harness corrections after first capture (see failures below).
5. `e0adc57e4c` — worker recording session c806d85e.
6. `1144c5059d` — final worker recording session 0b5be93c, DONE.
7. `482fc9093b` — recordings README.

## Paid usage

- Grant: standing 2026-11-23 item 3b, budgeted 2 sessions / ≥6 minutes at plan time.
- `akrogon run-check fru-worker-recapture`: session `c806d85e-b3f1-45fa-87b9-2a6babf5122b` (capture `68d7dd02-d597-4637-9ec7-e8634dd3b63e`).
- `akrogon run-check fru-worker-recapture-2`: session `0b5be93c-8b5a-423c-8324-addc62fabffb`, result DONE, coverage complete, all four units done.
- Total 2 of 2 budgeted sessions. The second became necessary only because the fixture member data files were authored in the wrong shape at plan time (failure 3 below); a clean first capture would have spent one.

## Criterion evidence

| # | Criterion | Result | Evidence |
|---|-----------|--------|----------|
| 1 | 150-member family create/fit beside custom hub | green | `check-fru-final-lane` (24/24 batch-lane-fixtures) |
| 2 | route-keyed lookup trailing-slash-insensitive in recorded page | green | `check-fru-final-spine` (37/37), recording `[...service].astro` `routeKey` on both sides |
| 3 | composition-listed member carries JSON-LD, log binds it | green | `check-fru-final-spine`; deliberate break `check-fru-break-c3-binding-removal` red with `binding rows for member pipe-repair: []` |
| 4 | one facts-file edit reaches only its own member on rebuild | green | `check-fru-final-spine`; deliberate break `check-fru-break-c4-exact-lookup` red with `drain-cleaning emits the edited row / Expected to contain MUTATED-DRAIN-ROW` |
| 5 | repair stages schema findings without facts, still stages | green | `check-fru-final-lane` + `check-fru-final-spine` stage 10 mirror (`SCHEMA_FACTS_MISSING` is silent since the branch no longer exists) |
| 6 | unplanned member passes gate with non-blocking review finding | green | `check-fru-final-spine` stages 8–9: pipe-repair builds with no JSON-LD, gate exit 0 with `SCHEMA_REVIEW:GRAPH_PACKAGING` |
| 7 | spine suite green over wholesale-replaced recording | green | `check-fru-final-spine` 37/37 |

## Verify

- Full verify pass through `akrogon verify`: cheap 20.7s exit 0, core 374.7s exit 0 (run `fru-verify-full-2`, then) — leaf `482fc9093b` reported green; receipt `3c735b99-a7da-4975-afdd-f9bfbd825301 tree=635c083f699ed2e7c32663e5a200c8aec3baee76`.
- Changed-input proofs after final state: `fru-final-lane` exit 0, `fru-final-spine` exit 0.

## Failures and fixes during implement

1. First capture dropped the worker log: `capture.ts` cleaned the consumer before copying `.spec/development/logs/...`. Fixed `capture.ts` to copy the log through the handoff's `outputs.log_path` before cleanup (root cause: ordering, not the copy).
2. `parseBindings` missed quoted flow-mapping values. Replaced regex extraction with YAML parsing; then extended for the second session's backticked prose serialization after inspecting both real outputs — the contract fixes the binding shape, not its serialization.
3. Fixture member data carried `sections.service-body.items` while ContentBlock reads `blocks` — plan-time authoring error the first recording's residue exposed honestly. Rewrote both member data files to the blocks shape and re-recorded within budget.
4. Literal per-member import assertion demanded one implementation means; the recorded worker used `import.meta.glob`, which is contract-conformant, and member-data loading is proven downstream by the build. Corrected the wrong expectation citing the real capture output per the implement exception rule.
5. `test:drip-cadence` criterion-6 test failed once inside the parallel verify run (5030ms vs 483ms isolated, passes alone). Zero leaf files touch that area; rerun `fru-verify-full-2` green. Pre-existing parallel-load flake, recorded here per the red-check judgment; no leaf action.

## Residual risks

- Worker-never-Reads-the-facts-file remains docs-enforced; observable in the recorded transcript, not a scripted assertion (accepted at plan time).
- The recordings README re-record trigger narrows worker-stage invalidation to worker-facing inputs; producer-stage triggers unchanged.

## 2026-11-26 check.fix (slot A) — F2, F3 handed from B's check.repair

Prior reviewed base/head: `be02b87fab` / `98f3a55875`. Handed-off base/head: `be02b87fab` / `06cab2607b` (base unchanged, no refresh needed — main did not move).

### F2 — library branch-contract contradiction

Commit `b09c038a74`. `schema-graph-rendering.md` Branch Contract now names the two assembly paths: batch assembly consumes the prep-written facts file and never the producer artifact (a missing facts file fails the page import at build, which is the halt); direct assembly reads the artifact as before with the SCHEMA_SPEC_UNCONSUMED halt; the unbound `seo-structured-data.md` fallback now applies to batch runs too, so a worker without the binding never imports a file prep never wrote. The Selection contract is scoped to bound batch assembly.

### F3 — read boundary + re-capture

- `513ca91f8b` — transcript-scan test added per the check.fix exception: scans the recorded transcript for Read/Glob/Grep path arguments and shell content extraction of the facts file or its directory. Red on the violating recording (`check fru-fix-f3-test-red-on-violating-recording`, exit 1) — the real violation is the proof the case catches the failure mode.
- `b09c038a74` — the never-open rule extended to shell commands, globs and loops, with the reason; capture objective states import-only consumption.
- `83f7b29cc3` — scan corrected per-statement (an `ls` of the directory and research into `inject-schema-facts.ts` are not consumption); validated against the preserved violating transcript of session 0b5be93c (exactly 1 hit, the for-loop) and session d69830cf (0 hits). Same commit: bindings pinned to the log body under `## Bindings` (capture d69830cf produced clean pages with no bindings anywhere).
- `f0b8caa4bd` — one serialization pinned (YAML flow mapping) after three recorded sessions invented three variants; parser narrowed to it.
- Captures: `d69830cf` (scan clean, no bindings), `c4fad43c` (scan clean, bindings in key=value prose), `d19a9568` acceptance: DONE, scan clean, bindings in the pinned serialization, 38/38 spine green (`check fru-fix-f3-spine-acceptance`).

### Paid usage this pass

3 capture sessions (`fru-fix-f3-recapture{,-2,-3}`), sized n=5 minutes from timings history (longest green 2.35 min ×2), m planned 1 + spare. The sequential captures each produced a new observation (missing bindings, then unpinned serialization) — the grant's paid-launch chain held: no launch repeated a known failure. Combined implement+fix total: 5 capture sessions, all inside the standing grant's count-widening rule.

### Deliberate breaks re-proven on the acceptance recording

- `check fru-fix-break-c4-exact-lookup` exit 1 — exact-match lookup, mutation test red.
- `check fru-fix-break-c3-binding-removal` exit 1 — pipe-repair binding row removed, binding test red naming it.

### Final verification

- `check fru-fix-final-spine` exit 0 (38/38), `check fru-fix-final-lane` exit 0 (24/24) on the committed head.
- `akrogon verify` on `06cab2607b`: cheap exit 0, leaf reported green.

### Repeated-defect note

F3's root pattern repeated twice inside this pass (missing bindings, then serialization variance) because the contract fixed the binding shape without its location or serialization. The second capture's miss motivated pinning both; the parser now accepts nothing else, so a future non-compliant recording fails by absence rather than being absorbed.

---

## check.fix round 2 (2026-11-26) — F7/F8 repair, entry appended after B's second fix verdict

Head `f1dec62e23`, base `be02b87fab` unchanged. Zero base refresh.

- **F7 repaired** (`52633bfaf8` reproduction red on head, `59504cb969` fix): `batch-lane.ts create` now carries the manifest's top-level `schema_recommendations_path` into every emitted handoff's `inputs` — the selection signal the branch contract reads — and `repair` joins it from the lane manifest the way `source_paths` already join. Prep step 4.5 documents the copy. The capture fixture manifest declares the binding (so the spine exercises the real passthrough end-to-end), and the objective quotes the branch contract verbatim as the fixture's library-injection stand-in instead of prescribing the import outcome — the input now selects the branch. A typecheck hole (`HandoffFields` missing the field, caught by `akrogon verify`'s cheap suite at `9809515933`) closed in `f1dec62e23`; root cause was an edit script that asserted its replacement but skipped the write.
- **F8 repaired** (`59504cb969`): page-assembly's binding contract drops the imposed heading and YAML-flow serialization; what stands is the functional requirement — all five fields per row, what finalize gathers into `.page-bindings.json` and the page-map writer consumes. The spine parser reads bindings serialization-tolerantly (keyed lines or positional pipe tables) and asserts the five fields functionally. Validated against all four real serializations the sessions have produced — `c4fad43c` key=value, `0b5be93c` backticked, `d19a9568` YAML flow, `e5e86634` pipe table — plus the missing-sources negative (`check fru-fix2-f8-four-forms`).
- **Capture** (`check fru-fix2-recapture`): paid session 4 this pass, budget unchanged (5 min, n=5). Session `e5e86634`: DONE, read-scan clean, inputs carry the binding through the real passthrough, bindings complete in pipe-table form. The preceding broken launch (`session.json` empty, lease never acquired) was discarded; the investigation cost nothing further — the lease line was the lease-release step, and the rerun captured cleanly.
- **Evidence**: spine 38/38 on the acceptance recording (`check fru-fix2-spine-acceptance-2`), both deliberate breaks red with the right causes and restored (`fru-fix2-break-c4-exact-2` — exact lookup misses the slash-keyed drain row in the mutation test; `fru-fix2-break-c3-removal` — pipe-repair table row removal fails the binding test), lane 25/25 (`fru-fix2-lane-after-typefix`), spine re-run green on final head (`fru-fix2-final-spine-head`). `akrogon verify` green: cheap exit 0, leaf `f1dec62e23` green. Note: `check fru-fix2-break-c4-exact` (first attempt) targeted the equality test where slash-invariance is invisible — documented so a future reader doesn't read it as a break failure; the corrected `-2` run targeted the mutation test where the strip is load-bearing.
- **F8's presentation lesson recorded**: four sessions produced four serializations of the same five fields; the contract now pins what the consumer reads, nothing more.

---

## check.fix round 3 (2026-11-26) — F10 repair, the only handoff

Head `cdf145e690`, base `be02b87fab` unchanged. Zero paid launches — B's handoff explicitly notes no fresh capture is needed because `fit` is preflight sizing and the emitted worker handoff is unchanged.

- **F10 repaired** (reproduction `0aaf1a932d` red, fix green): standalone `fit` destructured the manifest but dropped `schema_recommendations_path`, so its preflight measurement was smaller than the handoff `create` emits — both bound and unbound fixtures measured 162541 red at head (`check fru-fix3-f10-repro-red`). `fit` now threads the binding like create; bound measures larger than unbound (`check fru-fix3-f10-green`), lane 26/26 (`fru-fix3-lane-full`), spine re-confirmed 38/38 (`fru-fix3-final-spine`). `akrogon verify` green: cheap exit 0, leaf `cdf145e690` green.
- B's own repairs this round (F11 exact-path sources assertion, F12 citations) verified by acceptance: spine green at head carries them.
