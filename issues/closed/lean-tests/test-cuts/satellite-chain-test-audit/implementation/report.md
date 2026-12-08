# Implementation report: satellite-chain-test-audit

## Refreshes

- 2026-12-04 implement start: prior base a68771f027 (old main), new base and head e6e6ec18ec (`origin/main`, fast-forward rebase — the leaf branch carried no commits yet). The rebase window 2aa27fdba9..e6e6ec18ec touched `package.json` only for the renderer-sweep-trigger lines, no leaf-area conflict. Verified: `test:satellite-network` in core-lane-b, `test:satellite-fixture-network` in cheap lane, the three `test:satellite-ledger-*` lines in no lane.

## Paid-test budgets

None. This leaf has no paid or live run: every satellite test replays committed recordings headlessly; `grants: []` empty; no worker command reaches a paid session.

## Waves

### Wave 1 — audits U1, U2, U3 (2026-12-04, landed)

Worker returns:

- U2 (`9a903964f3`, picked as `52d3b6c284`): 56 live cases across 9 v2 files, 53 KEEP / 1 DUP / 2 TEXT. Cause fixes on both R files (rework-content-review, body-binding): rescue cause was bun's default 5000ms test timeout expiring mid-subprocess under parallel verify load (first-run rows 5118/5025/5353ms, rerun exit 0), never a product failure; explicit 30000ms per-test budgets added with forced-red/pass-after pairs (`check-u2-fix-rework-forced-red` 1 / `check-u2-fix-rework-pass-after` 0; `check-u2-fix-bodybinding-forced-red-200` 1 / `check-u2-fix-bodybinding-pass-after` 0). Plant triad for the one DUP (v2-entry-phases shape-pin vs same-file resolver case): candidate red `check-u2-plant-entry-phases-candidate` 1, catcher red `check-u2-plant-entry-phases-catcher` 1, control green `check-u2-plant-entry-phases-control` 0. Known limitation recorded by worker: forced cause uses a constrained --timeout budget rather than recreated parallel load; mechanism signature exact.
- U3 (no commit, audit-only): 113 live cases across 20 files, 105 KEEP / 6 CAUGHT / 2 DUP / 2 TEXT. Six plant triads, all candidate-red/catcher-red/control-green: chainorder, varmode, negleg, accleg, negpair, lock — citations in `implementation/check-u3-plant-*.log`. Baselines green on all 20 files before verdicts. Criterion-5 double-run note recorded for the three `test:satellite-ledger-*` lines. Worker limitations: catcher-red runs prove the fixture-level defect class; per-content-property plants not run individually; inventory counts for homepage-chain-review (15) and client-target-url (7) exceed design static counts because nested describes/test.each register live cases — counted live.
- U1 (`1cb61e09cc`, picked as `70894bc678` then amended `ed5b969` — see trailers note): 41 cases across 10 chain-replay files, ALL KEEP; one DUP candidate investigated and disproven by a live plant (font-gate exits through the unloaded-status violation first — no single-defect catcher exists). Cause fixes on all six R files, mechanism proven: every chain-replay rescue row is a deadline kill at exactly the kill value under merge-train load. R1 chainTest kill family forced red at 12,008ms under CPUQuota=25% pre-fix (`check-u1-fix-chaintest-red-throttled` 1), pass after at 18,516ms same throttle (`check-u1-fix-chaintest-green-throttled` 0). R2 script case forced red at 75,090ms under CPUQuota=20% pre-fix, pass after at 186s same throttle. R3 planning cases proven via compressed-deadline probe. R4 capture-plan deadlines same class. R5 private-browser: inferential fix (historical failure logs gone), deadline structure widened, post-fix validation green 6/6 in 86s — limitation recorded. Chain-test kill limits raised 8-75s to 240s, script case to 420s, child watchdog 75s to 150s, planning cases explicit 120s, capture-plan 15s to 120s, private-browser deadlines forwarded at 60s.

Trailers note: U1's worker commit missed Test-Change trailers for `run-fixture-network.ts` and `chain-test.ts` (both match akrogon src/test-files.ts by the `test` path segment). A amended the cherry-picked commit adding the two trailers; final picked commit carries 8 trailers, one per touched test-classified file (5 `.test.ts` + 2 helpers + the count check: `git log -1 --format='%(trailers:key=Test-Change,valueonly,unfold)'` = 8 lines).

Lane verification after picks: `check lane-changed-tests-u1u2: 0` (14 tests, rework+body-binding) and `check lane-changed-tests-u1-chain: 0` (27 tests across the 5 edited chain files, 150.96s wall) — both on the picked lane head.

Verdict tables: `implementation/verdicts/u1.md`, `u2.md`, `u3.md` (outside git by design).

### Wave 2 — objections O1, O2, O3 (2026-12-05, complete)

- O1 (u1 table): 10 batch objections (u1 is all-KEEP, no per-row work); 8 upheld, 2 sustained-but-unreversed redundancy candidates recorded for the reviewing seat: chain-recorded-audit 'the configured run limit stops the child tree' (dominated by chain-timeout protected probes; mechanism probe `check-o1-timeout-primitive-probe` exit 0) and chain-capture-font-gate 'a face never applied refuses' (the never-applied branch does not exist as such in the product). Material corrections to two reasons recorded in answers. Cannot convert — batch lines carry no reversal power; verdicts unchanged.
- O2 (u2 table): 4 per-row objections (all upheld: 3 TEXT concurrences, 1 DUP challenge lost — catcher's `expect(entries.length).toBeGreaterThan(0)` makes the redundancy structural), 6 batch challenges upheld. Worker side-note: two malformed run-check invocations produced empty logs before the successful `check-o2-completeness-v3` 0; the v2 red log legitimately caught a missing objection pre-fix.
- O3 (u3 table): 9 per-row objections — 8 upheld, 1 REVERSED: `phases-run-fixture-network` runPhases-order case back to KEEP (spine never reads step.group; lane-membership drop is silent in replays — executor code reading at run-fixture-network.ts 1513-1521/1253-1277). 16 batch challenges upheld. Strong residual deletion candidate recorded inside batch-answer: audit-ttl-reader case 2 duplicates case 1's input domain (cannot convert per D8).

Net deletion set after wave 2, verified by grep over the final tables: 13 case-level delete rows across 7 files — rework-content-review c3 TEXT; v2-entry-phases c1 DUP + walk-c8 TEXT; v2-resume admin-satellite-resume TEXT; unit-outcomes-declared c2 TEXT; homepage-chain-review varmode DUP + 5 CAUGHT rows; satellite-ledger-core serialization DUP; satellite-tokens-modes loader-mode TEXT. No whole-file deletions.


### Yield report (A7, after T0 batch)

Executor X, 2026-12-05. Written after T0 commit `a641d98d95`, before every T2 deletion commit, per plan D11 and brief criterion 3.

T0 batch scope: the three unprotected R files `rework-content-review.test.ts`, `body-binding.test.ts`, `run-fixture-network.test.ts` (the other five R files are C-protected and never deletion candidates).

T0 batch outcome:

- Files deleted: none (no T0 file is a whole-file delete; none ever could be, since every T0 file carries KEEP rows).
- Cases deleted: 1 — `rework-content-review.test.ts` case "satellite lane rerun on a built network > the planted before.json matches the recorded tree shape" (TEXT: shape-check asserts on the committed fixture with no product logic; fixture read nowhere else). Expect counts 3→2 tests, 29→26 expect() calls; survivor file green (`check x-t0-rework-after: 0 implementation/check-x-t0-rework-after-1796427476712-3575060.log`).
- Cases kept (T0 files): `rework-content-review` 2 of 3, `body-binding` 11 of 11, `run-fixture-network` 3 of 3 — 16 cases kept of 17 inventory.
- Cases fixed (cause fixes, landed in wave 1 commits `52d3b6c284` and `a780a140de` before execution): `rework-content-review` lane-rerun case + `body-binding` swap-reassembly case — explicit 30000ms per-test budgets against the verify-load default-timeout flake, forced-red/pass-after pairs recorded; `run-fixture-network` planning cases — explicit 120s timeouts replacing bun's 5s ambient default. The five protected R files carry the chain-family deadline fixes recorded in wave 1.
- Skipped/mismatched rows in the T0 batch: none. Inventory re-verified live before deletion (3 cases, exact title match, `check x-inv-rework-before`); no DUP/CAUGHT row exists in T0 so no catcher re-verification was needed.

### Wave 3 — executor X (2026-12-05, landed)

Worker report: 13 delete-verdicted cases removed across 7 files, 3 commits, zero skips, zero mismatches. Picked as `faecf806da` (T0), `314b276a96` (T2 batch 1 TEXT), `1345f54eab` (T2 batch 2 DUP/CAUGHT). Per-file expect-count drops verified green: rework 29→26, v2-entry-phases 59→40, v2-resume 8→6, unit-outcomes 5→3, homepage-chain-review 54→29, ledger-core 54→52, tokens-modes 10→8. Inventory re-verified live before every deletion; all catcher citations re-verified present. Protected files verified absent from the diff. No helper orphaned (run-fixture-network.ts still imported by 10 surviving files). Trailers script-generated from the tables, 7 Test-Change lines across the batch commits. homepage-chain-review leg-loop restructured so the favicon leg keeps its KEEP-verdicted copies. Lane verification after picks: `check lane-changed-tests-x: 0` (34 tests across the 7 edited files).

Worker-noted discrepancy: my wave-2 note in this report briefly said "9 case-level deletes" — corrected before the executor ran; the executed truth is 13 rows across 7 files per the tables. X also left satellite-ledger-core's pre-existing unused `join` import as-is (out of scope).

### Wave 4 — finalization F1 (2026-12-05, landed)

Worker report: one commit, picked as `0dbf48d393` — runner verdicts (`implementation/verdicts/runners.md`): KEEP test:satellite-network + test:satellite-fixture-network; CUT the three unwired single-file ledger lines (double-runners of files inside test:satellite-network, zero readers proven by whole-tree grep `check f1-grep-script-lines: 0`). Orphan sweep: 1 zero-reader fixture deleted (`review/satellite/before.json`, read only by the TEXT-deleted case; all five surviving readers of the folder ran green before and after with unchanged expect counts), README.md inventory row corrected. 512KB rescan green. Trailer verification green: 17 touched test-classified paths = 17 trailer paths, exact set equality. Final yield: 210 cases verdicted across 39 files; 13 deleted (5 TEXT, 3 DUP, 5 CAUGHT), 197 kept, 19 cause-fixed across 7 R files; 0 test files deleted; 3 runner lines cut; 1 fixture deleted; 1 doc line corrected.

### Repair after implement-end proofs (2026-12-05, commit 0bf9811c22)

First `akrogon verify` run was red in the cheap lane — not a leaf-coverage failure but a release-tree typecheck failure: U1's rescue passed `opTimeoutMs` into `launchIsolatedBrowser` (capture-chain-evidence.ts lines 189/284), whose options type `LaunchBoundOptions` carries only `launchTimeoutMs` (page-measure.d.mts:99). The opTimeoutMs property was dead at runtime and red under TS2353. Root cause: wrong API assumption, never load-dependent. Fix: drop opTimeoutMs at both call sites, keep launchTimeoutMs: 60_000 (the actual rescue deadline). `check repair-typecheck: 0`, `check cheap: 0`, leaf verify green (`verify leaf 0bf9811c22: green`). Taught lesson candidate: workers editing cross-library call sites must read the callee's declared options type, not assume shared vocabulary.

### Implement-end proof order record

- A1 parser: `check end-a1-parser: 0` — all 39 files verdicted, codes valid, plants/objections/batch lines per state (supersedes worker/parser runs).
- A4 protected diff: `check end-a4-protected-diff-v2: 0` — spine/chain-timeout/v2-close-order/chain-evidence-replay byte-unchanged; the four cause-fixed protected files diff only in timeout/deadline lines. First run's red was my own too-broad script (flagged legitimately-fixed chain-evidence.test.ts), corrected in v2.
- A5 ordering + A6 512KB: `check end-a5-order-scan: 0` — cause fixes precede all deletion commits, T0 precedes T2 batches; zero files over 512KB.
- A6 runner verdict coverage: `check end-a6-runner-verdicts: 0` — all five package lines verdicted; package.json survivors intact, cut lines absent.
- A8 trailer equality: `check end-a8-trailer-equality-v2: 0` — exact set equality. First run printed an empty log because a stdin-heredoc script swallowed its own output; rerun as a file script, green.
- Cheap proof: `verify cheap: 0` (second run; first red on the capture-chain-evidence typecheck defect, repaired above). No slow/live lanes exist for this repo (no grants).

### Final verify

`verify leaf 0bf9811c22: green` — setup 0, cheap 0, run `ec26243b-171a-434a-b804-1893525a0a28`.


### Wave 3 continued — T2 batches

Executor X, 2026-12-05. T2 batch 1 `314b276a96` (TEXT verdicts): v2-resume admin-satellite-resume SKILL.md regex scan, unit-outcomes-declared record-homepage-chain not.toContain scan, satellite-tokens-modes loader source scan — expect-count drops confirmed per file, each edited file green after. T2 batch 2 `1345f54eab` (plant-proven DUP/CAUGHT): v2-entry-phases shape pin + walk-c8 runbook scan, five homepage-chain-review fixture scans re-enforced by the protected chain-recorded-audit replay (catchers re-verified live at execution), satellite-ledger-core lock burst dominated by the concurrency mixed-writer stress. Inventory re-verification before each batch matched the verdict tables exactly; no mismatched rows. Post-edit green runs: `check x-t2-unit-outcomes-after` 0, `check x-t2-tokens-modes-after` 0, `check x-t2-v2-resume-after` 0, `check x-t2-v2-entry-phases-after` 0, `check x-t2-hcr-after` 0, `check x-t2-ledger-core-after` 0.

### Wave 4 — finalization F1 (2026-12-05), leaf complete

Runner verdicts (criterion 1/2, table in `implementation/verdicts/runners.md`):

- `test:satellite-network` KEEP as written — the directory scan every survivor plus the spine runs under (wiring 2a; spine is another leaf's file so the line was never leaf-only).
- `test:satellite-fixture-network` KEEP — the custom runner is the only execution of the chain-negative replay lane, the favicon-leg replay (the reason u3's three favicon rows are KEEP) and the run-1/run-2 determinism comparison; cutting the lane token would be a real coverage loss. Lane token in `framework:verify:cheap` stays.
- `test:satellite-ledger-write-paths`, `test:satellite-ledger-instructions`, `test:satellite-ledger-concurrency` CUT — unwired single-file lines double-running files that execute inside `test:satellite-network` on every lane run. Reader proof before cutting: whole-tree `git grep` zero hits outside package.json for all three names (`check f1-grep-script-lines: 0`). Their files survive whole with every case KEEP. Cut removes no coverage. No lane tokens existed (verified in lanes). Survivor lines byte-identical (`check f1-packagejson-verify: 0`).

Orphan-fixture sweep (criterion 3):

- Deletions this leaf made: 13 case-level edits in surviving files, zero whole files. Only one fixture became orphaned: `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before.json` (1107 bytes), read solely by the TEXT-deleted rework-content-review case "the planted before.json matches the recorded tree shape" — the surviving lane case records its own `review.before.json` live. Zero-reader proof: `git grep` over the whole tracked tree, no reader (`check f1-orphan-reader-grep: 0`); capture machinery only ever writes it on re-record.
- Deleted: that one file. Before/after green runs over every surviving test reading the `review/satellite/` folder, expect counts unchanged: capture-review.test.ts 1 test/3 expects before (`check f1-before-capture-review: 0`) and after (`check f1-after-capture-review: 0`); client-voice-spine-adaptations.test.ts 4 tests/235 expects before (`check f1-before-adaptations: 0`) and after (`check f1-after-adaptations: 0`); rework-content-review.test.ts 2 tests/26 expects before (`check f1-before-rework: 0`) and after (`check f1-after-rework: 0`); client-voice-spine.test.ts stage-5 satellite lane 9 tests/39 expects before (`check f1-before-spine-satellite-review: 0`, `-t` regex over the exact describe path) and after (`check f1-after-spine-satellite-review: 0`); direction-instructions.test.ts 36 tests/574 expects before (`check f1-before-direction-instructions: 0`) and after (`check f1-after-direction-instructions: 0`).
- Never trimmed: `fixture-network/`, `fixture-network-bookstore/`, `three-theme-network/` — untouched, no orphans found there (no leaf deletion read them exclusively). Files read by out-of-leaf survivors never touched. run-fixture-network.ts keeps its many test importers — no orphaned helpers.

512 KB rescan (criterion 4): green, zero tracked test-data files over 524,288 bytes under the leaf test root and the touched fixture folder (`check f1-size-rescan: 0`).

Doc corrections (criterion 5): `review/satellite/README.md` inventory row naming `before.json` dropped in the same commit. Grep over satellite-network workspace docs and all repo markdown found no other reference to the deleted path (`check f1-doc-grep: 0`).

Trailer verification (criterion 6): exact set equality — 17 executor/F1-touched test-classified paths (akrogon test-files.ts semantics) against 17 Test-Change trailer paths over the leaf range (`check f1-trailer-equality: 0`), no trailer-only repair commit needed. F1's own commit `4e0e6e4369` carries script-generated trailers for the deleted fixture and the README correction.

Implement-end proofs on the final head: A1 parser green — all 39 files verdicted, every delete row carrying objection/answer, protected files KEEP-only (`check f1-a1-parser: 0`); A4 protected diff shows exactly the recorded A5 cause-fix edits in 4 of 7 protected files (15 insertions/15 deletions, deadline constants only) with the spine byte-untouched (`check f1-a4-protected-diff: 0`).

### Final yield totals (leaf whole)

- Cases verdicted: 210 across 39 files (inventory at audit time).
- Cases deleted: 13 (3 TEXT + 1 TEXT-in-pair, 3 TEXT total v2-resume/unit-outcomes/satellite-tokens + rework c3; walk-c8 TEXT riding batch 2; 1 DUP v2-entry-phases; 5 CAUGHT + 1 DUP homepage-chain-review; 1 DUP satellite-ledger-core). Per code: 5 TEXT, 3 DUP, 5 CAUGHT.
- Cases kept: 197 of 210 — one delete verdict reversed to KEEP on objection (phases-run-fixture-network lane-order case), one objection-reversal candidate (audit-ttl-reader) and two redundancy candidates recorded for the reviewing seat inside batch answers (chain-recorded-audit run-limit case, chain-capture-font-gate never-applied case) per D8/D6 limits.
- Test files deleted: 0. Test files edited: 16 (13 case-deletion/cause-fix files + helpers).
- Cases cause-fixed: 19 across 7 R files — rework-content-review 1, body-binding 1, run-fixture-network 2 (explicit timeouts against bun's 5s default under verify load); chain-recorded-audit 5, chain-evidence 2, chain-capture-private-browser 3, chain-evidence-replay 1, site-design-chain 4 (chainTest kill limits and deadline constants raised after measured throttled red/green pairs).
- Runner lines cut: 3 of 5 verdicted; fixture files deleted: 1; doc lines corrected: 1.
- F1 commit: `4e0e6e4369`. Executor commits: `faecf806da` (T0), `314b276a96` (T2 batch 1), `1345f54eab` (T2 batch 2). Cause-fix commits: `52d3b6c284` (U2), `a780a140de` (U1).

### Known limitations (whole leaf, folded)

- U1: forced causes use constrained-timeout budgets rather than recreated parallel verify load; mechanism signature exact. chain-capture-private-browser fix is inferential (historical failure logs gone) — deadline structure widened, post-fix validation green 6/6.
- U3 catcher-red runs prove the fixture-level defect class; per-content-property plants were not run individually (recorded in u3 header).
- Two redundancy candidates and one duplication candidate stay KEEP per the objection pass's no-reversal-power constraint; they are recorded for the reviewing seat inside the tables, not deleted here.
- F1: the client-voice-spine before/after deletion run covers the stage-5 satellite lane cases (the only cases reading the folder) via a `-t` regex over the exact describe path, not the whole 3300-line spine file. The first filter attempt without regex escaping ran zero tests (empty-log precedent per O2's note); the correctly escaped runs are the evidence.


### check.repair B — F2 proof-command correction, 2026-12-05

A1's parser now uses nonblankness instead of an eight-character minimum for the reason field. The plan's dated implementation note and review-B.md record the precise one-line command correction, its standing-design source, the original rejection, and the equivalence guard. Current 39-file records pass. A short nonblank reason passes. A blank reason and an inventory item without a verdict both fail. Evidence: `check repair-b-f2-record-parser-v2: 0 implementation/check-repair-b-f2-record-parser-v2-1796430059814-3943049.log`. The earlier empty stdin-driven invocation is not proof. No branch code changed.


### check.repair B — F1 A5 capture completion, 2026-12-05

The old compressed-deadline labels were inverted, and the original browser diagnostics did not reproduce a launch failure. They are superseded as A5 proof by the matched captures below. No shipped code, test, fixture, helper or lockfile changed.

| R file | Forced condition | Before | After |
|---|---|---|---|
| run-fixture-network.test.ts | same two planning cases at CPUQuota=10%, original ambient 5 s vs reviewed explicit 120 s | repair-b-f1-budget-before-10, both cases timed out at 5 s | repair-b-f1-budget-after-10, both pass at 9.20/7.80 s |
| chain-evidence.test.ts | same three capture-plan cases at CPUQuota=10%, original 15 s vs reviewed 120 s | same before log, both target cases timed out at 15 s; control green | same after log, both target cases pass at 52.21/31.40 s; control green |
| chain-capture-private-browser.test.ts | identical binary-resolution case and existing shim with a 20 s pre-exec delay, original 15 s launch allowance vs reviewed 60 s | repair-b-f1-browser-before, named case refuses with DevToolsActivePort timeout after 15000 ms | repair-b-f1-browser-after, named case passes, all six runtime links removed |

Full citations and exact invocations are in review-B.md. Accepted deadline-pair outputs: `implementation/check-repair-b-f1-budget-before-10-1796430592005-4017535.log` (1) / `implementation/check-repair-b-f1-budget-after-10-1796430706844-4024561.log` (0). Browser pair: `implementation/check-repair-b-f1-browser-before-1796430353777-3981062.log` (1) / `implementation/check-repair-b-f1-browser-after-1796430450310-3991904.log` (0). Final A1 record proof: `implementation/check-repair-b-final-a1-1796430663743-4039138.log` (0).

A diagnostic at CPUQuota=5% also reached the new 120 s capture cap. That diagnostic is retained as red, not claimed as green. The 10% pair proves the tested load envelope, not immunity to arbitrary CPU starvation. The historical browser rescue attribution remains inferential; the new pair proves the startup-specific mechanism that the actual launch option changes. No CDP operation timeout is forwarded. The u1 annotations now name the actual 150 s child watchdog and 120 s capture-test limits. This section supersedes earlier claims that the inverted compressed probes proved A5 or that a launch option changes an operation deadline.

F1 and F2 proof-record repairs are complete. F3's recorded KEEP choice remains for A in check.fix, with its binding inputs and required follow-through in review-B.md. No paid launch or external mutation occurred.

### check.fix pass — F3 (2026-12-06, commit ccd69959f1)

B's check.repair repaired F1 (matched forced-cause captures at CPUQuota=10%, browser slow-launch pair — records-only, no branch change) and F2 (proof-command correction: canonical parser nonblank-reason instead of the length proxy; dated implementation note in plan.md). F3 was handed to A as a recorded model choice.

Redo of the satellite-ledger-instructions KEEP verdict with B's named evidence (design cut-rule 3a, standing design's wording/intent rule, the regex-only case shape): reversed KEEP -> TEXT. The sole case scans SKILL.md/subroutine prose with Write/Edit x ledger-token regexes and prose exemptions, executes no ledger write or CLI operation — keyword co-occurrence is an interpretive proxy for whether prose instructs a ledger write, which the standing design reserves to the model. TEXT deletes need no plant per plan D7.

Executed: whole-file deletion (its only case) in commit `ccd69959f1` with a Test-Change trailer. Pre-delete reader grep: zero references to the file name in the tracked tree outside the file itself, package.json already clean (F1 cut its single-file line). Verdict row in `verdicts/u3.md` updated in place with the reversal reason, B's F3 as the recorded objection, and the redo outcome as the answer — the same in-place pattern as the wave-2 reversal. `verdicts/runners.md` carries a dated note on the ledger-instructions line (CUT verdict unaffected).

Proofs after the deletion: `check fix-f3-scan-after: 0` — full `test:satellite-network` scan green, 203 pass / 1 skip / 0 fail across 39 files (count includes the spine; the deleted file accounted). Corrected A1 parser green (`check fix-f3-a1-corrected: 0`, all 39 verdicted including the reversed row). A8 trailer equality re-run green (`check fix-f3-a8-equality: 0`, exact set equality over the new head range). A4/A5 untouched — no protected file or cause-fix surface changed by this commit.

Before/after commits for the repair: before `0bf9811c22` (B's reviewed head, unchanged through check.repair), after `ccd69959f1`.

Final totals after check.fix: 210 cases verdicted across 39 files; 14 deleted (6 TEXT, 3 DUP, 5 CAUGHT), 196 kept; 19 cause-fixed across 7 R files; 1 test file deleted; 3 runner lines cut; 1 fixture deleted; 1 doc line corrected.

Leaf verify on the check.fix head: `verify leaf ccd69959f1: green` — setup 0, cheap 0, run `69f3f428-2d62-4604-8677-8f27f23405b3`.
