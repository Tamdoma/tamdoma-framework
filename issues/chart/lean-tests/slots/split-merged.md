# Split merged (A, B, C), with D's review as pending corrections

Sources: split-A.md, split-B.md, split-C.md (main a68771f027), review-D.md. D1-D4, T1, T2 and M1 from review-D.md are before the operator now (asked 2026-12-04, unanswered); A recommends accepting all. Where a line below depends on them it says "if D accepted".

## Agreed

- Owner: one epic `lean-tests` (A,B,C). Order: verify-aliases unlock first, spine trims and the new technical-SEO spine with no blocked-by, one class leaf alone, area audit leaves in parallel, one collapse leaf last blocked-by everything (A,B,C).
- Collapse leaf criteria (B,C): wiring check in `cheap` (every tracked test file in exactly one root, serial list or on-demand list), every root ran more than zero tests via Bun's own exit with no `--pass-with-no-tests` (K1, B,C observed exit 1 on zero matches), kept names stay, release build still strips `test:stop-census` from `:cheap`, `framework:rerun` reruns a named failure from a root and from the serial group, size check fails a planted 600 KB test-data file, no-`run-*-proof.ts` check fails a planted file, before/after verify wall time recorded with no gate.
- Audit leaves: verdict per test case with reason code, second agent against each delete, planted defect for every redundancy claim and risk-area delete, protected files byte-unchanged, rescued tests deleted under the plant rule or fixed at cause, custom runners judged with the same codes and kept as written, orphan fixtures gone by a deletion run, one `Test-Change` line per file by script (B,C).
- Spine leaves: each kept outcome red on a broken copy, before/after per-case output differs only by ledgered cases, no byte-identical copies or unread files, step-bench capture scripts and their inputs unchanged, recordings stamped (B,C). No paid run except possibly one technical-SEO capture under the standing grant if a stage has no recording (B); C found existing inputs enough.
- Every proof is a record in the implementation report while akrogon #187 is unlanded; only the technical-SEO spine and the `cheap` brakes are new permanent checks (A,B,C).

## Differ

- X1 Granularity. B: 22 leaves (3 wiring: `verify-pin-unlock`, `renderer-sweep-trigger`, `verify-root-collapse`; 7 spine: seo-planning, client-voice, backlink, site-build, satellite, `walk-replay-fixture-trim`, `technical-seo-spine`; 1 class; 11 audits of 38-99 files each, hooks split into guard, cli and lane by import shape, satellite split into chain, render, plan, content). C: 12 leaves (unlock and sweep in one; 2 grouped spine leaves plus technical-SEO; 1 class; 6 audits, satellite 159 files and 83k lines in one, hooks 238 files in one; collapse). A: B's split, because each spine trim is an independent outcome, a smaller audit leaf unblocks on only the spine it cites, and C's satellite and hooks leaves are too large for one review.
- X2 Class package. B: 46 files, 5,820 lines (P1 pins 26, P2 runners 4 with 6 held as capture commands or imported by verified tests, P3 unrun 16; P4-P6 empty), `hooks-selftest-hermeticity` moved to step 2 by hand. C: 61 files, 11,941 lines plus 3 script-line dedups (`test:script-execution-gate` already run by `scratch-root-inventory`; `emdash-kit/e2e.spec.ts` and `motion-probe.spec.ts` loaded by both a `bun test` root and Playwright), Formspark runner, helper and six unwired checks deleted in step 1, `run-excluded-worker-proof.ts` deleted, `vendored-skill.test.ts` judged a wording pin. A: B's predicates plus C's three dedups. If D accepted: D2 removes `vendored-skill.test.ts` (it checks `LICENSE.txt` ships) and any file checking a real artifact, parsed contract or digest from P1; D4 holds capture-command runners (B's six, which include `run-excluded-worker-proof.ts`). Formspark: B moves it to step 2 as risk-flagged (outside service); C keeps it in step 1 by kept-set 2a. A: kept-set 2a says "under the cut rule", and the cut rule sends outside-service files to step 2, so B.
- X3 PNGs in `fixtures/unit-outcome`. C deletes all 940 as unread (C probe: no code reads `.png` bytes). B deletes only PNGs no test reads. D3 (A verified): four `seeded-files.json` manifests name 470 PNGs and a replay hashes them. A: B's rule; if D accepted, the 470 stay until lean-walk-control.
- X4 Renderer sweep. B: separate leaf after the unlock; runs when the diff from `AKROGON_BASE` touches `renderers/` or the sweep's own files, when the running Bun is missing from a version's `runtimes.json`, or when base is unset or the diff fails. C: one leaf with the unlock; committed Bun stamp. A: B's leaf and rule; if D accepted, the trigger names the sweep's inputs (`record-expectations.ts`, expectation JSONs, fixture builders, seeds).
- X5 N1-pending blueprints. B: `test-audit-live-site`, `test-audit-journey-strategy` (8 files). C: also `dev-create-pitch`, `write-data-led-pr-campaign`, `arch-design-landing-wireframe` (12 files, 3 pitch runners). Operator question.
- X6 Waves. C: leaf waves (4 first, door reviews yield, then 2). B: per-leaf yield after its first batch (rescued, then often-changed never-red). A: B, which matches cut-rule 1a's file waves.
- X7 Walk-control exclusion: B 153 files by one regex, C 147. Both pull `unit-verdict-blocks.test.ts` (8 rescues) in for a cause fix only. The lean-walk-control chart owns the true list.
- X8 Recording rules. C adds to spine leaves: one `meta.json` schema and today's prep validator over committed inputs at spine start (fixtures Findings, LESSONS 2026-11-20). B has stamps only. A: C, taken in fixtures 1a.
- X9 Root shape. C observed: Bun needs `./` before dot folders and loads `*.spec.*` unless ignored. A: collapse criteria carry both.
- X10 Class leaf blocked-by unlock: C yes (its dedup drops a script whose file stays, which today's pin refuses); B only if it trips. A: C, once the dedups are in.
- X11 C's question on dropping `GOOGLE_OAUTH_*` from `issues/config.yaml`: not in this chart's forks. A: off route.

## Pitfalls (B R1-R14, C table) kept as written in the returns; A adds

- P1 A leaf branch touching `issues/` is refused by `akrogon phase`: ledgers live in implementation reports (C).
- P2 Deletions publish to consumers on every push to main (D M1, A verified `.github/workflows/release-branch.yml`, `RELEASE_DROPS` keeps tests): operator question 3 in D's round.

## Open questions for the operator

- X1 leaf granularity, X5 N1 list, and the class package approval at handoff (cut-rule 1a).

## After rebuttals (B, D; C's send did not start, 2026-12-04)

- B1: P2 holds 8 of 12 runners, not 6 (adds the Formspark runner read by `removal-pins.test.ts:96` and `run-offer-reservation-proof.ts` imported by a risk-flagged test). A accepts.
- B2, B3: runner double runs are 7 true cases plus one `bun test` rerun, each second run inside a hooks hygiene test; the two spec "double runs" are loads skipped under Bun and save nothing. A accepts B: double runs become audit verdicts in the leaf owning the hygiene test, with the hygiene case protected; the class leaf deletes whole files with their own lines only and has no blocker (X10 reverts to B). `dev-build-emdash/test/e2e.spec.ts` never runs in verify and joins `emdash-test-audit` as unrun.
- B4: N1 difference is only `.claude/workspaces/seo/data-led-pr-campaign/tests/` (3 files); pitch and landing folders hold no tests. Operator question narrows to that.
- B5: stamps carry model, date, commit and capture command in whichever stamp file a recording has (244 `meta.json`, 12 `evidence.json`, 5 `PROVENANCE.md`); no single schema, no hand-patching; C's prep validator at spine start stays. A accepts.
- B6, D1: the sweep trigger computes the import closure of `record-expectations.ts` plus `renderers/` and the expectation files; no hand list. A accepts.
- B7, D R2: in `walk-replay-fixture-trim` the rule is "no file that no manifest names and no test reads": the 470 manifest-named PNGs stay (358 distinct), the other 470 copies go after a deletion run. `unit-outcome` keeps at least 32.1 MB until lean-walk-control; the fixtures total is reported measured, not held to 15-25 MB. A accepts.
- D R3: the no-`run-*-proof.ts` check passes a runner a tracked recording stamp names as its capture command and fails any other (also B Q2). A accepts.
- D R1, B8: if the operator holds releases, the hold comes before the first merge that deletes a shipped file, as an operator step on the workflow or one small first leaf owning `release-branch.yml`; adding tests to `RELEASE_DROPS` is ruled out (consumer `:cheap` would name missing files). If the operator ships as they merge, the approval is recorded once at handoff.
- D R4: the post-cut merge-rate comparison (first-run red, final red, rescued, same population and windows as `lean-scoreboard/baseline/fix-loop.md`) is a door step after the epic lands, reported unmeasured until a comparable window exists.
- Class package with D2 and D4 (B rerun, `classes.py --accept-d`): P1 17 files, 967 lines (7 leave by D2; hermeticity scan to `hook-guard-test-audit`; live-site pin to the N1 wait); P2 4 files, 1,816 lines; P3 16 files, 1,979 lines (14 if the walk-control wait covers unrun tests: `retirement-retry`, `check-residue-acceptance`). Step 1 deletes 37 files (35), about 4,760 lines. Samples: P1 fresh draw 8 right, 1 wrong, 1 misplaced; P2 4 of 4; P3 10 of 10.
