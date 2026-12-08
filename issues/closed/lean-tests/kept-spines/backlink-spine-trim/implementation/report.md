# Implementation report: backlink-spine-trim

## Scope and base

- Base: `731cdf04a876a6430e3aa5c07cfd8aaea2fb4932` (`origin/main` at implement start; branch was already exactly at base, no rebase needed).
- Owned files edited: `.claude/hooks/tests/backlink-audit-spine.test.ts`, `.claude/hooks/tests/fixtures/backlink-audit-spine/` (including its `README.md` and `replay.ts` header), and the owned script line `test:backlink-audit-spine` in `package.json`. Nothing outside owned files/folders changed (T4).

## What changed and why

1. `package.json` — `test:backlink-audit-spine` gains `--timeout=30000 --isolate` (plan D1). Cause-fix for the rerun-rescued spine failure: the `version-2 brand counting > the branded-share finding` case timed out at bun's default 5000 ms under parallel load, and the `zero-link clean traces` case was rescued by the same cause (unloaded whole-file floor ~4.2 s, worst ~3.2 s, parallel load pushes either past 5 s). 30 s sits far above the unloaded floor while still bounding a hung recording. This is the brief's flaky-1a cause fix; no case was deleted as flaky.
2. `backlink-audit-spine.test.ts` — four ledgered cases removed per plan D3/D7; `review-promote` input-listing case rebound to analysis-happy's input+output union after sha256-verifying byte-identity of the dropped tree (plan D6); unused constants dropped with the cases. No other expectation changed.
3. `fixtures/backlink-audit-spine/` — trimmed from 324 files / 11,026,293 bytes to 218 files / 4,426,015 bytes:
   - transcripts stripped to Bash tool-use JSONL (the only lines any assertion reads — token presence, Bash execution counts, tier metadata); attachments, thinking, text bodies and tool results dropped (plan D6);
   - `captures/`, `return.txt`, `tech-pack/findings.json` trees deleted (written on capture, read by nothing);
   - `analysis-happy/output/analysis/surge-findings.json` deleted with its case (plan D7 resolution: overlaid but read by nothing in the first-audit replay);
   - `recordings/review-promote/input/` deleted (byte-identical duplicate union, sha256-verified all 40 files);
   - `analysis-prior-ask/ask/{input,output}/`, ask/reuse `session.json`+`handoff.json` residue, `analysis-happy/handoff.json` deleted (never read; ask evidence lives in transcript token counts and prior-place snapshots — plan 2026-12-05 note);
   - `README.md` rewritten to the new layout with the re-trim rule for re-captures.

## T1 — every kept outcome red under a deliberate broken copy

Method (plan 2026-12-05 note): pipeline outcomes are proven red by a defect in the stage script copy the replay drives; recording-fact assertions are proven red by tampering the committed recorded file they read. Each run: defect applied to the worktree copy, whole spine run (`bun test --timeout=30000 --isolate`), byte-exact restore. All runs captured via `akrogon run-check`; the defect scripts were never committed — the tree is verified clean after each defect.

### Script defects

| defect | what it breaks | red outcomes (exact case names in the log) | log |
|---|---|---|---|
| d01 | `pull-rebuild.ts` classification counts off by one | main byte binding, promote byte binding, diff outcomes, refusals, null-side, no_longer_flagged, coverage-baseline, counting cases (16 red) | `check-t1-d01-1796502234760-1673883.log` |
| d02 | raw CSV header validation neutered | `rebuild stage: a corrupted seeded raw CSV refuses and names the file` | `check-t1-d02-1796502288961-1683307.log` |
| d03 | coverage output corrupted (`crawl_date` suffixed) | `coverage stage runs for real …`, main byte binding (2 red) | `check-t1-d03-1796502292902-1686410.log` |
| d04 | `MISSING_CLUSTER_CSV` renamed | `service-page-coverage stage: missing cluster.csv refuses with MISSING_CLUSTER_CSV` | `check-t1-d04-1796502344143-1725543.log` |
| d05 | analyst gate forced true | `analyst-taxonomy seed gate …` | `check-t1-d05-1796502302486-1691525.log` |
| d06 | disavow uploadable entries corrupted | main byte binding (disavow writer surface) | `check-t1-d06-1796503838624-3501848.log` |
| d07 | malformed-input crash swallowed (`try/catch` around `link-grades` load) | `disavow-build stage: a malformed agent-written input file goes red naming the file` | megabatch |
| d08 | cumulative prior lines dropped | `prior-list: cumulative carries the fixed-place prior and ignores run folders`, `prior-ask: absent place asks once, records the supplied list, and a later run reuses it`, main byte binding (3 red) | megabatch |
| d09 | completion gate exit neutered | both completion-check refusal cases, main completion binding, five promotion cases whose runs gate on the completion refusal state (9 red) | megabatch |
| d10 | `verify-promotion-map.ts` map entries swapped | `promotion writes exactly the mapped nine artifacts byte-equal …`, `the promote script reproduces the recorded review session's pack byte-for-byte` | megabatch |
| d11 | missing-source refusal reworded | `a missing mapped source refuses naming its path before any destination change` | megabatch |
| d12 | unexpected-destination check neutered | `a destination entry outside the promoted nine refuses and restores the pack` | megabatch |
| d13 | rollback neutralized | `a failure after a destination change restores the prior pack`, `a destination entry outside the promoted nine refuses and restores the pack` | megabatch |
| d14 | manifest identity check neutered | `a manifest whose path disagrees with its recorded identity refuses with the destination unchanged` | megabatch |
| d15 | diff `brand_share.current` zeroed | `the script reproduces the recorded diff byte-for-byte and consolidation embeds it`, `the branded-share finding, benchmark diff, and shares.json hold one value` | megabatch |
| d16 | diff refusals exit 0 | all seven refusal cases except the crawl_date baseline arm (7 red) | megabatch |
| d17 | `no surge detected` skip removed | `zero-link clean traces on either side do not abort or become surges`, diff byte binding | megabatch |
| d18 | one-sided null counts defaulted to zero | `a cluster missing on one side reports null for that side, never a defaulted state`, diff byte binding | megabatch |
| d19 | coverage baseline never set | `a prior pack without crawl_date marks the run the coverage baseline` | megabatch |
| d20 | counting_changed disclosure suppressed | `a version-1 prior pack discloses the counting change rather than refusing`, `the recorded diff carries counting_changed and the real rerun reproduces it` | megabatch |
| d21 | imported competitor brands dropped | `replayed extraction reaches the manifest and competitor branded matching runs on it` | megabatch |
| d22 | `no_longer_flagged` emptied | `a host absent from current flagged_hosts lands in no_longer_flagged, never clean`, diff byte binding | megabatch |

### Recording tampers

| t-prov-meta | happy meta revision replaced with a non-revision string | `meta.json records source, revision, date, model, effort and the capture command` | `check-t1-provmeta-fix-1796522243767-3138016.log` (an earlier `0`-filled variant passed silently — recorded here as the proof the wrong tamper shape evades; the fixed tamper reds) |
| t-prov-session | happy session.json dispatch duplicated | `the recorded session dispatched the audit skill once at the pin it was recorded at` | megabatch |
| t-entries | rebuild token stripped from happy transcript | `the recorded transcript shows the deterministic entries were invoked` | megabatch |
| t-input-delete | happy input manifest deleted | `recorded input covers the seeded run tree and output holds agent artifacts`, `input manifest is the pre-session seed and output holds the session-written manifest` plus the 16 downstream replay/promotion cases that seed from it | megabatch |
| t-manifest-seed | `toxicity_summary` injected into the input manifest | `input manifest is the pre-session seed and output holds the session-written manifest` | megabatch |
| t-vocab-stray | stray file added to `site-input/` | `the recording carries the site vocabulary before and after the session` (a delete evades the loop vacuously — the stray-file tamper is the valid proof) | `check-t1-vocab-stray-1796522292030-3141973.log` |
| t-vocab-input | `site-input/target-vocabulary.yaml` deleted | `an operator-authored competitor_brands entry survives the session verbatim` (vacuous-evades case 37, see t-vocab-stray) | megabatch |
| t-vocab-output | extracted entry dropped from output manifest | `replayed extraction reaches the manifest and competitor branded matching runs on it`, `an operator-authored competitor_brands entry survives the session verbatim` | megabatch |
| t-operator | operator entry brands overwritten in input manifest | `an operator-authored competitor_brands entry survives the session verbatim` | megabatch |
| t-ask | fake `record-prior-list.ts` Bash execution injected into reuse transcript | `prior-ask: absent place asks once, records the supplied list, and a later run reuses it` | megabatch |
| t-rec2-prov | analysis-second handoff.json deleted | `analysis-second carries meta, session, handoff, transcript, prior pack and diff outputs` | megabatch |
| t-rec2-pack | run_id corrupted in prior-pack findings.json | `the recorded prior pack is the promoted nine artifacts the diff reads`, diff byte binding | megabatch |
| t-rec2-transcript | diff token stripped from second transcript | `the recorded transcript shows the diff script ran for real on the second audit` | megabatch |
| t-rec2-input | competitor_brands dropped from rec2 input manifest | `the second audit's seeded manifest reuses saved brands with no re-extraction` | megabatch |
| t-rec3 | v1 prior findings schema_version upgraded to 2 | `the recorded prior pack reports schema_version 1 and the session metadata is complete`, `the recorded diff carries counting_changed and the real rerun reproduces it` | megabatch |
| t-rec3-report | `count` strings corrupted in report-team.md | `the recorded reports render the disclosure with both numbers and no gained/lost reading` | megabatch |
| t-review | promote token stripped from review transcript | `the recorded review session dispatched the skill once, invoked the script and produced the mapped pack` | megabatch |

### Coverage ledger

All 46 kept outcomes went red under at least one defect or tamper. Megabatch log: `check-t1-megabatch-1796522215763-2387218.log` (exit 0, all 33 defect/tamper sections red, each 45 pass / 1-2 fail within ~4 s wall per run). One tamper required a fix: the first t-prov-meta filled the revision with forty zeros, which satisfies the hex regex; the fixed non-revision string reds the case (`check-t1-provmeta-fix-1796522243767-3138016.log`). The t-vocab-input delete vacuously evades case 37's file-list loop, so case 37 is proven by the stray-file tamper instead. Every script copy and fixture file was restored byte-exact after each run; `git status` over `.claude/skills` and the fixture tree is clean.

## T2 — before/after case diff

- Baseline: `check-spine-baseline-1796499038443-3052575.log` — 50 cases green (pre-trim, on base).
- After trim: `check-spine-after-trim-1796501228151-76363.log` — 46 pass, 0 fail, 457 expects, ~4 s.
- `t2-cases-before.txt` / `t2-cases-after.txt`: diff is exactly the four ledgered deletions:
  1. `deliberate breaks > findings-consolidate stage: recorded findings diverging from fresh coverage go red` — ledgered in plan D3/D7: findings-consolidate is not a pipeline stage; the binding it tested is the byte-compare already inside the main replay case.
  2. `second-audit recording provenance > the first-audit recording transcript shows the diff script and surge file too` — ledgered in plan D7: `analysis/surge-findings.json` in the first-audit output is overlaid but read by nothing; `run-diff.ts` is its only product reader and runs only in second-audit recordings.
  3. `diff boundary deletions > the agent-run comparison procedure is gone and the stage doc names the script` — ledgered in plan D3: doc-grep case, not a pipeline outcome.
  4. `diff boundary deletions > the fixture-only verifier and its fixture tree are deleted` — ledgered in plan D3: doc-grep case, not a pipeline outcome.
- No skipped cases in the after-trim run (grep for `(skip)` empty).

## T3 — fixture folder holds no unread file

- Deletion runs (every reader, all green on the final fixture state):
  - spine itself: `check-t3-spine-final-1796501631714-526197.log` — 46 pass 0 fail;
  - capture seeds (`backlink-capture-seeds.test.ts`): `check-t3-reader-capture-seeds-final-1796501631930-528768.log` — 1 pass;
  - disavow-build suite (includes the CRLF isolated-copy case that itself invokes the spine): `check-t3-reader-disavow-build-final-1796501646316-529204.log` — 23 pass;
  - wiring checks including `verify-aliases.test.ts`: `check-t3-reader-wiring-final-1796501648546-532973.log` — 372 pass.
  - No wait-bucket test names the folder (plan T3 readers list).
- Byte-level unread scan: every file deleted in the two waves was verified read by nothing (capture writes but never reads them; re-captures must re-trim, now documented in the fixture README).
- Inventory: `t3-files-before.txt` (324 files, 11,026,293 bytes) → `t3-files-final.txt` (218 files, 4,426,015 bytes).
- Files over 512 KB: none. The shared-fixture exception is not invoked.
- Duplicate adjudication: 45 byte-identical duplicate groups remain (e.g. `findings.json` 3x across analysis-second/analysis-v1-prior prior-packs and analysis-happy output, `classification.csv` 5x, `unit-outcomes.json.lock` 4x). None is removable: each copy is independently reader-bound in its own recording — input copies seed distinct replays, prior-pack copies are what each recording's diff compares against, output copies byte-bind the deterministic stage outputs, and `unit-outcomes.json(.lock)` copies are overlaid by `overlayLedger` and pinned unchanged by the promotion byte-check of their own recording. Removing any copy breaks its recording's replay, so per T3's parenthetical (a path a reader or capture names stays) every duplicate stays.

## T4 — capture scripts and file scope

- `grep -rn "backlink-audit-spine" .claude/scoreboard/` → no match; `.claude/scoreboard/bench.ts` references capture scripts for client-voice and ia spines only. No step-bench capture script lives in the owned folders (only `capture-audit.ts`/`capture-review.ts` test-harness capture scripts, which the plan lists as capture readers).
- Files edited outside `.claude/hooks/tests/backlink-audit-spine.test.ts` and `.claude/hooks/tests/fixtures/backlink-audit-spine/`: only the owned `test:backlink-audit-spine` script line in `package.json` (owned per the brief).

## T5 — stamps and validator gaps

All five recordings' `meta.json` stamps carry case, capture command, source, revision, recorded date, launch model/effort and Claude version:

| recording | revision | recorded_at | model / effort / claude |
|---|---|---|---|
| analysis-happy | `80fc7e6993470ff923a948b4aed54b776d3ef362` | 2026-10-15T04:14:39.070Z | claude-sonnet-5-5 / medium / 2.1.299 |
| analysis-second | `1da2d53746df11d91321e33f7477afbd010ff968` | 2026-10-15T04:27:55.677Z | claude-sonnet-5-5 / medium / 2.1.299 |
| analysis-v1-prior | `480637b2057170ef6845e851b19c4d5074ed7953` | 2026-10-15T02:46:49.948Z | claude-sonnet-5-5 / medium / 2.1.299 |
| analysis-prior-ask | `0f52c381fc2543e510f111b7c4ff3bdf63a25b63` | 2026-10-14T23:33:26.346Z | claude-sonnet-5-5 / medium / 2.1.299 |
| review-promote | `ea7d956cdd96ece9d0334667d70e61796ee5b465` | 2026-10-15T04:32:18.331Z | claude-sonnet-5-5 / medium / 2.1.299 |

Missing facts: none missing from the stamps as kept — per plan D2 they are hygiene assertions, and their tamper evidence is partial by design while the validator gap is open (listed below). Nothing was patched.

Prep validators (plan D4): none exists for any committed capture input this spine replays; no validator is built. The spine gains no validate-inputs describe. Inputs and their gaps:
- `recordings/{analysis-happy,analysis-second,analysis-v1-prior,analysis-prior-ask/{ask,reuse}}/input/` pull-slice trees and manifests — validator: none, gap.
- `recordings/{analysis-happy,analysis-second,analysis-v1-prior}/site-input/target-vocabulary.yaml` — validator: none, gap.
- `recordings/analysis-prior-ask/prior-place/`, `supplied-prior.txt` — validator: none, gap.
- `recordings/{analysis-second,analysis-v1-prior}/prior-pack/` — validator: none, gap.
- `recordings/review-promote/pack/` — validator: none, gap.
- Service-answer stamp clause: no instances — recordings hold no raw service answers (plan D5).

## Wall time

- Spine whole-file runs: ~4 s each (baseline and defect runs).
- T3 reader deletion runs: capture-seeds ~30 s, disavow-build ~2 min, wiring-checks ~15–20 min.
- Megabatch (33 defect+tamper spine runs): minutes of compute behind hours of admission-lane waiting (host saturated by concurrent leaf land verifies; the run waited on `satellite-content-test-audit`'s land).
- `akrogon verify` on the committed head: setup ~1 min + cheap ~6 min (`check-setup-1796522328050-3148523.log`, `check-cheap-1796522365806-3148523.log`).

## Known limitations

- Recording-fact (provenance) tamper evidence is partial by design while the prep-validator gap is open (plan D2/D4).
- `unit-outcomes.json` duplicates: the recorded files are hook-ledger bytes; they survive only because replay pins them.
- None beyond the above.

## verify

`verify leaf be584a6dadf113f2cd13b2cfb545d975851382bf: green` — receipt log `check-cheap-1796522510393-3185567.log` under `implementation/`. (An earlier verify on pre-rebase head `9ea9c8322f` was also green; the trailer commit was then amended to replace the invalid `ledger:` trailer with per-file trailers — the base file it named lives in the registered checkout, not on the branch — and the branch rebased onto `origin/main` `6faad18f6d`, which had advanced 22 commits during implementation. The rebase was clean: main touched `package.json` in an unrelated hunk. Prior base `731cdf04a8`, prior head `9ea9c8322f`+`18fa0f992a`+`571eb1779a`; new base `6faad18f6d`, new head `be584a6dad`.)

Final green spine runs: `check spine-final-green: 0` — `check-spine-final-green-1796522324437-3145851.log` (pre-rebase head), and post-rebase `check spine-green-rebased: 0` — `check-spine-green-rebased-1796522470114-3183152.log`, both 46 pass 0 fail.

## Changed files and reasons

- `package.json` — owned `test:backlink-audit-spine` line gains `--timeout=30000 --isolate` (flaky-1a cause fix, plan D1).
- `.claude/hooks/tests/backlink-audit-spine.test.ts` — four ledgered cases removed, review-promote listing rebound, constants dropped.
- `.claude/hooks/tests/fixtures/backlink-audit-spine/` — 106 files deleted, 6 transcripts stripped, README and replay header updated.
- `plan.md` — implementation notes appended (timeout choice, D7 resolution, D6 rebind, transcript strip shape, T1 defect-run method, T3 scan resolution).

Commits (post-rebase): `e10102eca7` (trim), `865da78cf7` (never-read trees), `be584a6dad` (test-change trailers).

## Known limitations

- Recording-fact (provenance) tamper evidence is partial by design while the prep-validator gap is open (plan D2/D4).
- The reviewer should note: case 37's file-list assertion is vacuous if the vocabulary file is entirely absent (the stray-file tamper proves the mechanism, the delete does not).

## B check.repair — 2026-12-06

F2: removed the unread `recordings/analysis-prior-ask/reuse/session.json` in `23cf015d2b9af72eabb3cbaa60e73c2ccd10f4b1` (reviewed parent `2224772db142bc2d761d05ddf44ce272fa2860aa`). The final fixture inventory is now **217 files, 4,425,103 bytes**, with no file over 512 KiB, saved in `t3-files-f2-final.txt`. This supersedes the earlier inventory and the plan note claiming the reuse session file was replay-bound.

The T3 absence check is red before (`check-repair-b-f2-before-1796522900978-3317864.log`) and green after (`check-repair-b-f2-after-1796522927840-3325331.log`). The unchanged reader commands all pass on the repair commit in `check-repair-b-f2-readers-1796522953970-3325534.log`: spine 46 cases/457 assertions, capture seeds 1/5, disavow build 23/145, wiring 372/2062, zero failures. Inventory: `check-repair-b-f2-inventory-1796522936673-3329828.log`. No stage, test or retained recording changed, so existing T1 red proofs still apply. Full commands and ownership routing are in review-B.md.

F1 remains handed to A: remove the standalone model-prose grading case, correct the planner's classification and record the reading of the existing reports. A must refresh the final case ledger and evidence after F1. No full-suite receipt is claimed for the F2 commit. No paid call was made.

## check.fix — 2026-12-06

Review verdict `fix` with two findings. Base `6faad18f6d`, reviewed head `2224772db1`, handoff head after B's F2 repair `23cf015d2b`.

### F2 (repaired by B before handoff)

B deleted `recordings/analysis-prior-ask/reuse/session.json` in `23cf015d2b` with before/after proofs `check-repair-b-f2-before/after` and unchanged reader proof `check-repair-b-f2-readers` (spine 46/0/457 at that time). Final inventory `implementation/t3-files-f2-final.txt`: 217 files, 4,425,103 bytes, none over 512 KiB, superseding the 218-file inventory. The 2026-12-05 plan note's claim that the reuse replay binds this session file was wrong and is corrected in plan.md.

### F1 (this pass)

The case `the recorded reports render the disclosure with both numbers and no gained/lost reading` was removed in commit `b898c6dba1` under cut rule 3a: its assertions are keyword/number-format regexes over model-written prose — `/count/i` plus five formatted variants of each number, and a negative gained/lost regex — with no literal report-marker contract anywhere in the plan or the diff-stage contract. The mechanical proof (recorded diff carries `counting_changed`; real rerun reproduces it byte-exact) stays in the preceding case, unaffected.

Reading of the recorded reports, recorded here as F1 orders: both reports disclose the counting change correctly with both numbers. `report-team.md` states "the prior pack was written under schema_version 1, before the brand-share counting rules changed. Brand share reads 0.1667 (16.67%) now and 0.1798 (17.98%) in the prior pack, but each side is counted under its own rules, so the difference is not a like-for-like change", and again at its bucket table: "the -0.0131 difference mixes the counting change with any real movement, so it should not be read as a change in the number of branded referring domains". `report-client.md` states "Brand share cannot be compared directly with the previous audit, because the way brand share is counted changed between the two audits" and "the 17.98% and 16.67% figures are not a like-for-like comparison". Neither report presents a gained/lost reading anywhere. This reading confirms what the deleted regexes happened to match, but no assertion in the suite depends on it.

### Post-F1 proof state

- T1: unchanged — every remaining kept outcome's red evidence still stands (the deleted case's `t-rec3-report` tamper is moot with the case).
- T2: `check spine-after-f1: 0` — `check-spine-after-f1-1796523082207-3354309.log`, 45 pass 0 fail, no skips; `implementation/t2-cases-after-f1.txt`. The sorted diff against `t2-cases-after.txt` is exactly the F1 case; the sorted diff against the 50-case baseline is exactly the five ledgered deletions (four plan-D3/D7 plus F1).
- T3: `check t3-disavow-after-f1: 0` — `check-t3-disavow-after-f1-1796523114937-3360165.log`, 23 pass 0 fail (the only reader that copies and runs the spine file itself). Capture-seeds and wiring never read spine bytes (one names only file paths, the other imports capture scripts); their green proofs stand per the implement-end rerun rule, their inputs unchanged. Inventory after F2: 217 files / 4,425,103 bytes.
- T4/T5: unchanged.

### Commits this pass

- `b898c6dba1` — F1 case deletion with `Test-Change:` trailer.

### akrogon verify

`verify leaf b898c6dba1bc3d4059d77f11cdf1031b4140481b: green` — receipt `check-cheap-1796523200850-3369916.log` under `implementation/`.
