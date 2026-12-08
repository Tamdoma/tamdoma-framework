# Implementation report: satellite-plan-test-audit

Slot A, implement phase. Delegated run (`implement: subagents`), 20 units in 8 waves per plan.md.

## Refreshes

- implement start: rebased leaf branch onto origin/main e6e6ec18ec (prior base/head 21d21e649f, no leaf commits yet — fast rebase). AKROGON_BASE refreshed to e6e6ec18ec0797941731736245c6675730b4d8dc. The 57-file list re-verified on the new base: 0 missing, 24,452 lines exactly.

## Waves

W1 done 2026-12-04 (satpa-t1u1/t52j, satpa-t1u2/t52k, satpa-t1u3/t52m):
- t1-u1.md validated: 120/120 cases verdicted KEEP (protected file), baseline green log confirmed (120 pass, 66.70s), no plants needed, worktree clean. Notable: 3 colliding case titles carry describe-prefix per bun's printed form.
- t1-u2.md validated: 129/129 cases, KEEP 117 (worker reported 116 in prose but table counts 117 — table governs), DUP 4+1, NOFAIL 6, TEXT 2. 4 DUP rows carry exact plant logs (candidate red + catcher red + control green); wildcard citations sent back for completion, fixed and re-verified. Two NOFAIL findings notable: schema self-validation makes one accept case structurally unfailable; normalizeCaptureText applied to both sides of a containment assert.
- t1-u3.md validated: 40/40 cases, KEEP 31, DUP 3, CAUGHT 6. 8 plant rounds each candidate-red/catcher-red/control-green. Two redundancy claims failed empirically and flipped to KEEP (procedure step 6 working as intended). Worker judgment calls L1-L5 left for the objection pass (change-detector byte-pin as catcher, vacuous-membership duplication).
- Worker worktrees u1-u3 removed (audit-only, no commits). W2 launched: satpa-t1u4/t534 (u4), satpa-t1u5/t535 (u5), satpa-t2u1/t536 (u6) at e6e6ec18ec.
W2 done 2026-12-04:
- t1-u4.md validated: 39/39 cases, KEEP 38, DUP 1 (one plant, candidate red + catcher red + control green exact logs). pool-parity 30/30 KEEP — sole coverage of build-pools CLI behavior with regression pedigree; weakest keeps flagged for objection. Worker noted inventory drift vs design annotations (39 actual vs ~31 annotated) — case-density drift only, lines match exactly.
- t1-u5.md validated: 84/84 cases, KEEP 82, GONE 1, NOFAIL 1. GONE: pathWithFirst helper has zero non-test callers. Key wiring finding: both run-satellite-*.test.ts files wired nowhere (no script line exists for them) — recorded for F1. Runner verdict evidence: both replay runners' tests carry fail-first regression history — survivors per wiring 2a.
- t2-u1.md validated: 54/54 cases, KEEP 49, DUP 4, NOFAIL 1. 5 plants; plant 4 candidate stayed green — the empirical NOFAIL evidence (vacuous-by-construction case). 3 rows risk-flagged (account handling) with plant evidence.
- Worker worktrees u4-u6 removed. W3 launched: satpa-t1u6/t53d (u7), satpa-t2u2/t53f (u8), satpa-t2u3/t53g (u9).
W3 done 2026-12-04:
- t1-u6.md validated: 8/8 cases, KEEP 7, NOFAIL 1 per table (prose said 2 — table governs). Notable negative evidence: cap-unenforced plant leaves network-plan 120/120 green — the protected file cannot catch cap defects, so no CAUGHT verdicts exist there. Surfaced product-limitation note: allocator siteTaken reuse bypass untestable in current scenarios.
- t2-u2.md validated: 88/88 cases (design annotated ~71 — case-density drift), KEEP 80, DUP 6, CAUGHT 2. Batch plants: one off-by-one defect reds all four per-type dilutor-count cases in a single run. CAUGHT rows cite protected network-plan cases per D19(c). schema-mapper 25/25 KEEP with per-site-type mapping-cell proofs.
- t2-u3.md validated: 72/72 cases, KEEP 67, DUP 3, TEXT 2. Notable: bun fetch genuinely reads file: URLs once assertHttpUrl is dropped — local-file-read boundary, both path-scope deletes carry risk: data loss rows with plants.
W4 partial: t2-u4 (t53r) and t2-u5 (t53y) audits launched; t2-u5 done — 70/70 rows, KEEP 59, CAUGHT 6, GONE 1, NOFAIL 4. MAJOR FINDING: fixtures-verify.test.ts red at baseline (3 of 6 cases fail) — harness never parks wrangler.real beside the shim copy since layout change 9646c4ba88; the file is wired NOWHERE (test:satellite-update-replay-fixtures is in no lane) so this red never surfaces in verify. The 4 C3 shim cases are NOFAIL/red-by-construction. Also: both e2e specs verdicted KEEP as the verification half of the live-trial pipeline — F1 wires them per D12(b).
O1 done (t53s): 13 objections on t1-u1+t1-u2, 0 reversals; depth confirmed (source-chain traces, exact git commits, plant-log verification). O3 launched t540 (t1-u5+t1-u6+t2-u1). O2 launched t547 (t1-u3+t1-u4).

## Changed files and reasons

(pending)

## Commands run with results

(pending)

## Done-criterion proofs

(pending — see plan.md proof commands; parser appendix recreated at implement end)

## Known limitations and unverified criteria

(pending)

## Objection pass results (O1-O3)

- O1 (t1-u1+t1-u2): 13 objections, 0 reversals. Depth confirmed: exact source-chain traces, git commits, plant-log verification.
- O2 (t1-u3+t1-u4): 12 objections, 2 REVERSALS in dilutor-fit.test.ts: (1) criterion-1 DUP→KEEP — fresh page-drop plant left the oracle catcher green while the case failed its sitemap-coverage assert; the oracle never diffs dilutors.json against the sitemap. (2) criterion-2 CAUGHT→KEEP — cap-removal plant leaves the byte-pin byte-identical because no natural fixture draw reaches the 3-site cap; the auditor's plant only proved the tightening direction. Both are exactly the evidence quality the objection pass exists for; O2 ran 7 fresh plant re-runs in scratch.
- O3 (t1-u5+t1-u6+t2-u1): 14 objections, 1 REVERSAL in init.test.ts: 'partly unfinished ledger' DUP→KEEP — the only mixed-terminal/non-terminal input of the allTerminal computation; input-partition analysis shows the redundancy claim false for the defect class the case exists to catch.
- Housekeeping: one stray malformed duplicate file-header line removed from t1-u5.md (worker artifact flagged by O3); one inventory header count corrected in t2-u4.md (25→26 matching actual case lines). Parser re-verified: A1 COMPLETE all 57 files.

## Deletion execution

W6 launched: satpa-o4/t549 (t2-u2+t2-u3 objections), satpa-o5/t54b (t2-u4+t2-u5 objections), satpa-x1/t54c (T1 deletions).

## A7 yield report — first batch (T1, after X1 landed)

X1 commit 74463c16a2 cherry-picked to the leaf lane as 13d5da9956 (10 files changed, 6 insertions, 393 deletions; network-plan.test.ts and package.json byte-untouched).

T1 batch yield (16 T1 files): files deleted 0 (no T1 file was uniformly delete-verdicted), files edited 10, cases deleted 24, cases kept 276 of the 300 verdicted non-protected T1 cases (corrected at F1 from 265/289 by recount over the final tables — the protected network-plan.test.ts adds its forced 120/120 KEEP outside these numbers; 0 fixed — no R files existed so no cause fixes), verdicts reversed-to-keep by objections within T1: 2 (dilutor-fit criterion-1 and criterion-2, correctly not executed; the third reversal in init.test.ts is a T2 file and belongs to the X2 batch). Per file: build-pools 3 removed, build-providers 8, topic-facts-snapshot 1, topic-facts 1, dilutor-fit 2, site-draws-preview 2, appended-page-records-e2e 3, editorial-identity-e2e 1, dilutor-site-cap 2, run-satellite-update-replay 1. Expect-count deltas exactly matched removed cases; surviving cases byte/behavior unchanged, all 10 post-edit runs green (x1-exec-* citations).

T2 batch and final totals follow after X2/X3.

## Objection pass results (O4-O5) and execution progress

- O4 (t2-u2+t2-u3): 13 delete-row objections, 0 reversals. Recorded doubts outside its mandate: artifact-contracts loader-row duplication (8 of 16 rows retest shared machinery), topic-ownership STALE-axis uniformity — noted verbatim for downstream readers.
- O5 (t2-u4+t2-u5): 32 delete-row objections, 3 reversals — two in the keep direction (provider-contract shared-check CAUGHT→KEEP: parity catcher covers only 4 of 7 ranking clauses; question-records missing-group DUP→KEEP: fresh field-isolated plant proved candidate red/sibling green) and one in the delete direction (edge-cases deploy_pending case KEEP→DUP: vacuous scaffolding proven by fresh plant). O5 also re-verified the fixtures-verify red baseline (3 fail/3 pass exactly as auditor found).
- X2 done: 12 cases removed across init.test.ts (4) and link-allocator.test.ts (8), commits cherry-picked (376e54f30c). Zero whole-file deletes. Note: ~30min infrastructure serialization behind another leaf's land — no action needed.
- X3 launched t54k with explicit caution about the three O5 reversals.

## Deletion execution complete — totals

- X3 done: 37 cases removed across 13 files, zero whole-file deletes, f7e0f3835a cherry-picked. fixtures-verify.test.ts now green (the permanently-red broken-harness cases are gone: 1 pass/0 fail). bun run skills:typecheck green over the edited tree.
- Combined leaf totals across X1+X2+X3: 73 cases removed across 25 edited files (10+2+13, disjoint — corrected from 24 by F1's recount over the leaf diff), 0 whole-file deletions (no file was uniformly delete-verdicted), 3 commits with script-generated Test-Change trailers, protected network-plan.test.ts byte-untouched in every commit, package.json untouched by executors (F1 owns it).
- Reversed verdicts correctly not executed: 5 (dilutor-fit criterion-1, dilutor-fit criterion-2, init partly-unfinished-ledger, provider-contract shared-check, question-records missing-group). One objection reversal in the delete direction (edge-cases deploy_pending) was executed in X3.
- F1 finalization launched t54t: package.json lane wiring, verify-on-demand.txt, fixture deletion sweep (none expected — zero whole-file deletes), doc edits, trailer verification, A7 final totals, A6 final size scan.

## F1 finalization — fold (wave 8, done 2026-12-05)

### Script-line verdict matrix (package.json: zero edits, zero cuts)

No owned script line was cut. Evidence: zero whole-file deletions anywhere in the leaf (no dir-scan line's directory lost its files), every runner/spec verdict is KEEP, and the pre-cut reader grep showed the two e2e spec lines are load-bearing for their live runners.

| script line | verdict | evidence |
|---|---|---|
| `test:satellite-network-plan` | KEPT | dir-scan; leaf files survive in `.claude/skills/arch-plan-satellite-network/test/` (zero files deleted); lane token in `framework:verify:rest-c` untouched |
| `test:satellite-anatomy` | KEPT | dir-scan; anatomy test files survive; lane token in `rest-a` untouched |
| `test:provider-discovery` | KEPT | dir-scan; providers test files survive; lane token in `rest-b` untouched |
| `test:entity-identity` | KEPT | dir-scan; entity test files survive; lane token in `rest-d` untouched |
| `test:satellite-update-discard` | KEPT | dir-scan; discard test files survive; lane token in `rest-d` untouched |
| `test:satellite-network-decommission` | KEPT | run-fixtures + dir-scan; `run-fixtures.ts` runner verdict KEEP (t2-u5 table row), dir files survive; lane token in `rest-c` untouched |
| `test:satellite-shutdown-proof` | KEPT | `shutdown-proof.ts` runner verdict KEEP (t2-u5 table row, green baseline 2s); lane token in `rest-c` untouched |
| `test:satellite-update-replay-fixtures` | KEPT | `fixtures-verify.test.ts` survives with its KEEP case (drip-proposal validation); the line is in no verify lane (unchanged, wiring finding W2 below) |
| `test:e2e:satellite-live-replay` | KEPT | spec verdicts KEEP (t2-u5, 2/2); `run-satellite-live-replay.ts` invokes the script per trial — cutting the line would break the runner contract; in no lane (unchanged) |
| `test:e2e:satellite-update-replay` | KEPT | spec verdict KEEP (t2-u5, 1/1); `run-satellite-update-replay.ts` invokes it as its AC9 evidence step; in no lane (unchanged) |
| `replay:satellite-update` | KEPT | runner verdict KEEP per t1-u5 table prose: dense criterion coverage, three fail-first regression reproductions, the only executable correctness evidence of the runner |
| `replay:satellite-cadence` | KEPT | runner verdict KEEP per t1-u5 table prose: sole automated check of the seam guard and final-stage verdict logic, three fail-first fixes |

Pre-cut reader grep (criterion 2, run over the whole repo before any edit): `test:e2e:satellite-live-replay` is read by `.claude/workflow/scripts/run-satellite-live-replay.ts` and the spec file itself; `test:e2e:satellite-update-replay` by `run-satellite-update-replay.ts`; `replay:satellite-update` by `run-satellite-update-replay.ts` and `workspaces/seo/satellite-network/runbook.md`; `replay:satellite-cadence` by `run-satellite-cadence-capture.test.ts`. No other-line readers exist for the eight test: dir-scan/runner lines. No line was cut, so no `verify-root-collapse` reader-preservation entries arise.

`verify-on-demand.txt`: zero entries added. The wiring rule (criterion 1) fires only for a surviving-but-unwired file *whose script line was cut*; no line was cut, so the precondition never engaged. Nothing listed, nothing deleted — the file is byte-unchanged.

### Wiring findings (recorded, not fixed — plan N3/D14 leaves wiring to verify-root-collapse)

- W1: `.claude/workflow/scripts/run-satellite-update-replay.test.ts` (36 cases, all KEEP) and `.claude/workflow/scripts/run-satellite-cadence-capture.test.ts` (15 cases, all KEEP) are run by no script line and sit in no lane and no on-demand list. They predate AKROGON_BASE, so the `unwiredNewTests` guard never fires on them. Runnable manually via `bun test --isolate`. Not wired here: the verdict tables say only "recorded for F1/D12", F1 has no brief mandate to wire never-wired files (D12(b) requires a cut line), and plan N3 reserves silent wiring.
- W2: `test:satellite-update-replay-fixtures` is defined but in no verify lane — its surviving case (the drip-proposal schema validation) never runs in verify. Same non-action as W1: the verdicts do not direct a lane move and lanes belong to verify-root-collapse.
- W3: both `test:e2e:satellite-*` lines are in no lane and in no on-demand list, matching their U flags — by design, since the specs need live-trial evidence env vars. Verdicts KEEP on runner-contract grounds; the wired-nowhere state is the D14 finding itself.
- W4 (positive): with the broken-harness NOFAIL cases gone, `fixtures-verify.test.ts` is green for the first time since layout change 9646c4ba88 — but remains laneless per W2.

### Shared-fixture sweep (criterion 3): zero deletions

Method: enumerated every tracked file under the five leaf-owned fixture dirs (157 files total: arch-plan 5, arch-discover-providers 14, arch-anatomy 33, decommission 115 minus none — counts per `git ls-files`; satellite-update-replay 3), then `git grep`d the whole repo for each file's basename and parent-dir fragment, excluding hits inside fixture trees themselves. Every file resolves to at least one live (surviving) reader. The only files with zero textual references anywhere outside the fixture tree:

- `arch-differentiate-satellite-anatomy/test/fixtures/personas/persona-02..10.json` (9 files) — read by constructed paths in `acceptance.test.ts` line 260 (`persona-${String(index+1).padStart(2,'0')}.json` inside the Jaccard sweep, all KEEP cases).
- `shutdown-proof/network-0-2-0/sites/site-1/04-content/pages/new-article.md` and `network-0-3-0`.../site-3/`best-drain-cleaners.md` — members of fixture trees copied wholesale by `shutdown-proof.ts` (route assertions at lines 81-83 name exactly these slugs); tree members travel with the copy.

Cross-leaf reader confirmed surviving: `write-satellite-content/test/verify-network.test.ts` reads `observations-two-cities.json` and `config-two-review-cities.json` out of `arch-discover-providers/test/fixtures/` — untouched either way. The `satellite-update-replay` fixture dir keeps all three entries: `wrangler-kill-shim` is read by surviving cases of `run-satellite-update-replay.test.ts` and by `run-satellite-update-replay.ts` itself (KILL_SHIM_REL line 2610); `proposals/cycle-1/drip-proposal.json` is read by the surviving KEEP case of `fixtures-verify.test.ts`.

Since zero deletions were executed, the before/after deletion-run pairs (criterion 3) are vacuous — there is nothing to prove green across. No fixture file exceeds 512 KB and no trims happened (criterion 4 vacuous). `.claude/workflow/scripts/fixtures/pilot-trials/` was not touched, per plan.

### A6 final size scan

`check f1-a6-size-final: 0 implementation/check-f1-a6-size-final-1796435302720-1036593.log` — "A6 SIZE OK: no test-data file over 512 KB" over the six leaf test roots + the satellite-update-replay fixture dir, the planning scan recreated. No exception-list entries for lean-walk-control/N1.

### Trailer verification (criterion 5): exact equality, no fix commits needed

`git log --format=%(trailers:key=Test-Change,valueonly,unfold) e6e6ec18ec..HEAD` yields exactly 25 `Test-Change:` paths; the executor-touched test-classified paths from `git diff --name-status e6e6ec18ec...HEAD` under akrogon `test-files.ts` semantics (segment in test/tests/fixtures/e2e/spec... or `*.test.*`/`*.spec.*` basename) are exactly the same 25 paths. Set equality verified by python one-liner: 0 touched-without-trailer, 0 trailer-without-touch. No trailer-only fix commits were needed. Note: the two runner scripts `run-fixtures.ts`/`shutdown-proof.ts` were never touched, and `verify-on-demand.txt`+`package.json` carry no edits, so no F1-side trailers are owed.

### Doc lines per D18: zero edits

Grep of `.claude/workflow/AREA.md`, `.claude/workflow/scripts/fixtures/pilot-trials/snapshot/README.md`, `.claude/README.md` for `run-satellite-live-replay`, `satellite-live-replay`, `satellite-update-replay`: two hits — `AREA.md` line 6 (the `run-satellite-live-replay.ts trial` command) and the pilot-trials README line 27 (the `--record-snapshot` command). Both describe the unowned runner `run-satellite-live-replay.ts`, which the leaf never touched and whose spec pair survives verbatim. Nothing the leaf did stales either line; zero doc edits, no other matches.

### A7 yield — final totals after X2/X3 (T1 batch reported above stands)

Final leaf totals: 802 verdict rows across 59 audited sections (57 design files + 2 D13 runner files). Verdict counts by code: KEEP 729, DUP 24, CAUGHT 18, TEXT 13, NOFAIL 16, GONE 2. Per unit (rows / KEEP / delete-codes / breakdown, final post-objection tables):

| unit | rows | KEEP | deletes | breakdown |
|---|---|---|---|---|
| T1-U1 | 120 | 120 | 0 | KEEP 120 |
| T1-U2 | 129 | 117 | 12 | DUP 4, NOFAIL 6, TEXT 2 |
| T1-U3 | 40 | 33 | 7 | CAUGHT 5, DUP 2 |
| T1-U4 | 39 | 38 | 1 | DUP 1 |
| T1-U5 | 84 | 82 | 2 | GONE 1, NOFAIL 1 |
| T1-U6 | 8 | 6 | 2 | NOFAIL 2 |
| T2-U1 | 54 | 50 | 4 | DUP 3, NOFAIL 1 |
| T2-U2 | 88 | 80 | 8 | CAUGHT 2, DUP 6 |
| T2-U3 | 72 | 67 | 5 | DUP 3, TEXT 2 |
| T2-U4 | 98 | 78 | 20 | CAUGHT 5, DUP 4, NOFAIL 2, TEXT 9 |
| T2-U5 | 70 | 58 | 12 | CAUGHT 6, DUP 1, GONE 1, NOFAIL 4 | Executed: 73 cases removed across 25 edited files (10 T1 + 2 T2-U1-family + 13 X3), zero whole-file deletions, zero files `git rm`ed, zero fixture deletions, zero package.json or on-demand changes. Whole-delete files: 0. Partial files: 25 (all edited, 73 cases total). All-keep files: 32 of 57 design files (378 cases) plus both runner files (2 cases); the 25 partial files keep their other 349 cases. Objection reversals: 5 in the keep direction (correctly not executed), 1 in the delete direction (executed). Protected `network-plan.test.ts` byte-untouched — verified: `git diff e6e6ec18ec...HEAD --stat -- .../network-plan.test.ts` empty, zero `D` lines in the leaf diff (A4 holds).

T2 batch detail (X2+X3, since the T1 yield above): files edited 15 (init, link-allocator, path-scope, provider-paths, acceptance, contact-fallback, maps-read, about-title-catalog, business-name, generate-persona, select-identity, discard-update, edge-cases, link-resolution, fixtures-verify), cases deleted 49, cases kept in T2 design files per final tables: 331 of 380 verdicted; T2 objection reversals: 3 in the keep direction (init partly-unfinished-ledger, provider-contract shared-check, question-records missing-group — none executed) plus 1 in the delete direction (edge-cases deploy_pending — executed). Fixed: 0 (no R files; fixtures-verify's red baseline was deleted-case garbage, not a fix).

### Disposition recommendations

- `run-satellite-live-replay.ts` (NOT leaf-owned): KEEP as-is. Its spec `satellite-live-replay.spec.mjs` verdicted KEEP as the verification half of the trial pipeline; both spec invocations are wired through `test:e2e:satellite-live-replay` which the runner calls per trial. No orphaning occurred — nothing in the live-trial web died. For verify-root-collapse: the runner+spec pair is live-only tooling with no committed-input reproducibility; it belongs in whatever serial/live-run classification the collapse leaf keeps for live tooling, never in an offline lane.
- `check-satellite-live-replay.ts` and `lib/satellite-trial*.ts`: outside ownership, unedited, no disposition needed beyond the same live-tooling classification.
- `wrangler kill-shim` verification gap (new finding for verify-root-collapse or a follow-up leaf): the four shim-behavior cases deleted from `fixtures-verify.test.ts` were the only verification of the kill-shim's parent-kill behavior, and they were permanently broken by the harness layout defect (real binary parked in `real-bin` where the shim requires it beside itself). The shim behavior is now verified nowhere in the repo. A repair leaf could fix the harness layout in a five-line change and restore the four cases — recorded, not done (no-new-tests rule).
- For verify-root-collapse — serial membership annotations (D17) live in the verdict-table file headers (`| resources:`): browser+server on both e2e specs, server on probe-source, build on network-plan and one-client-link-e2e. The pilot-trials gap (plan N5) stands unowned by any leaf.

### Proofs and lane sanity

- `check f1-cheap-probe: 0 implementation/check-f1-cheap-probe-1796435364531-1041467.log` — `bun run framework:verify:cheap` green over the final leaf head (includes `test:wiring-checks` with verify-aliases: zero orphaned files, zero missing names, zero unwired — confirming the no-edit package.json state is wiring-clean).
- `check f1-fixtures-verify-final: 0 implementation/check-f1-fixtures-verify-final-1796435704816-1162548.log` — the surviving fixtures-verify case green standalone (1 pass, 0 fail): the file red since 9646c4ba88 is green on the leaf head.
- A1/A2/A3 parser proofs stand per the tables (final state re-verified at F1: all 59 sections carry scriptline annotations, 0 missing).
- Commits added by F1: none — every F1 outcome was a zero-edit verdict backed by evidence. The worktree is byte-identical to f7e0f3835a.

## Final implement proof (run by seat A after F1)

- A1: parser run over final verdict tables — A1 COMPLETE: all 57 files verdicted (+ 2 runner rows in t2-u5).
- A2: every delete-verdict row carries non-blank objection+answer inline; every all-keep file section carries its file-level pair — 0 issues by scan.
- A3: git diff e6e6ec18ec..HEAD -- network-plan.test.ts is empty (0 lines) — protected file byte-unchanged.
- A5: git diff on verify-on-demand.txt is empty — no entries, correct because no script line was cut (all 12 kept).
- A6: check f1-a6-size-final: 0 — no test-data file over 512 KB.
- A7: yield report above (first batch) + F1 fold final totals: 802 verdict rows over 59 sections; KEEP 729 / DUP 24 / CAUGHT 18 / TEXT 13 / NOFAIL 16 / GONE 2; 73 cases executed across 25 edited files; zero whole-file deletions, zero fixture deletions.
- Trailer verification: 25 executor-touched test-classified paths = 25 Test-Change trailers exactly (0 missing each direction).
- akrogon verify on leaf head f7e0f3835a: GREEN (verify setup 0, verify cheap 0; check-setup/check-cheap citations).
- Closing hygiene: all worker worktrees removed, worker terminals exited, no scratch roots left by workers (workers confirmed deletion each).

## Budget compliance notes

- Wave caps honored after W3's 4-worker deviation (recorded); phase finished under 8 total commits (3 executor commits, 0 F1 commits).
- Notable infra note: two ~30min stalls were cross-leaf land serialization, not defects.

## check.fix pass (2026-12-05, seat A)

review-B handed four recorded-choice findings. Dispositions redone; three commits on the leaf branch.

### F1 — wrangler-kill-shim C3 NOFAIL deletions reversed (commit 1c1d89bc3b)

Redo with the live contract: the shim requires wrangler.real parked beside it (wrangler-kill-shim:11-12; the live runner installs exactly that layout at run-satellite-update-replay.ts:2654-2659). The obsolete harness parked the real binary at real-bin/wrangler, so the shim exited 127 before any behavior under test — the permanent redness was a harness artifact, affirmative evidence against NOFAIL. The live update replay still uses this shim in its crash-window exercise; the deletion had removed its only direct behavior verification. All four C3 cases restored with the harness corrected to the live contract (real binary as wrangler.real beside the shim, obsolete realDir scaffolding removed); the substring trap is unreachable in the corrected layout because exit 127 cannot occur. Evidence: check-fix-f1-restored-green (5 pass 0 fail), check-fix-f1-plant-kill-disabled (kill path disabled — exit-0-kills-parent case red, both negative cases green). Verdict table t2-u5 updated: 4 rows NOFAIL→KEEP with redo notes. Verdict counts shift: NOFAIL 16→12, KEEP 729→733, net executed deletions become 69 after this pass (73 original minus 5 restorations plus 1 new deletion).

### F2 — site-draws 5/10-site DUP redone, deletion stands (no commit — tables only)

The input-identity premise was false: configHash() hashes the complete config including the sites array, so count changes every seed (site-draws.ts:1048); recorded plant outputs confirm divergent draws. The redone evidence: the surviving CONTACT_PAIRS_EXHAUSTED case runs identical machinery and identical assertions at exact capacity and at capacity+1 — a strictly larger count plus boundary behavior the small runs never reach. The draw loop is count-independent per-site; the only count-dependent branch in the machinery is the exhaustion comparison itself (site-draws.ts:747), which the boundary case exercises. The 5/10-site counts therefore discriminate nothing the surviving pair does not. Deletion stands on corrected evidence; redo notes appended to both rows in t1-u3.md. No code change.

### F3 — sibling-exclusion case restored (commit db7661b2b9)

The NOFAIL substance is correct (proven unfailable under any single defect — the foreign-row usage count keeps c1 non-least-used regardless of scan state), but brief A2 forbids vacuous deletes in credential/account-handling risk areas with no NOFAIL exemption, and no compliant red/red plant pair can exist for an unfailable case. Retention is the only compliant disposition, exactly as review-B stated. Case restored byte-for-byte with its sole-use helper. Evidence: check-fix-f3-restored-green (42 pass 0 fail). A deliberate-break proof is impossible for this case by its proven vacuity — the vacuity is the reason the brief requires retention. Verdict table t2-u1 updated: NOFAIL→KEEP with redo note.

### F4 — hashIndex source-shape scan deleted (commit b6f47c1033)

The case reads TypeScript files as strings and regex-pins a declaration, a path and an import without executing hashIndex or testing draws — squarely cut-rule 3a's whole-case text scan, with no regression pedigree cited. Deleted. Evidence: check-fix-f4-schema-mapper-green (24 pass 0 fail, down from 25). Verdict table t2-u2 updated: KEEP→TEXT with redo note. Parser re-verified over final tables: A1 COMPLETE all 57 files.

### Corrected final totals

Original 73 removals; restored 5 (4 shim + 1 init); added 1 removal (hashIndex) = 69 cases net removed across 26 file edits, 0 whole-file deletions. KEEP 734, DUP 24, CAUGHT 18, TEXT 14, NOFAIL 11, GONE 1.
