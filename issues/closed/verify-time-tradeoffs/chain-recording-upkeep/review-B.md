# Review B: chain-recording-upkeep

Date: 2026-10-28. Phase: `check.review`. Verdict: **fix**.

Base: `1520752bf8e56add2b151b84834f834e4c9d1147`.
Reviewed head: `c3c60c7c994f2222f12c18ecb2565764a32f0f92`.
Initial blind review of the whole diff. No peer review was read and no code was changed or committed.

## Fixes

### F1: The advertised capture command cannot repair a missing recording

Source: a developer deletes or loses a committed recording, then follows the replay check's `re-capture with: bun run chain-evidence:capture` instruction. This is the existing missing-recording refusal scenario, also named in the brief's cheap-check behavior.

Trace: `assertChainEvidence` refuses a missing `v1/site-1/lighthouse.json`, but `planChainCapture` checks only manifest keys (`chain-evidence.ts:97-107`). With unchanged inputs its result is still `live=[]`. The capture's early branch (`capture-chain-evidence.ts:340-360`) reports that capture was skipped, updates provenance, and exits without restoring the missing file. The next cheap check remains red. The previous whole-set capture did not have this skip path.

Boundary probe: in an isolated repo created with the existing linked-repo harness, remove that actual committed file and execute the real `chainRunBuild`. It throws `CHAIN_EVIDENCE_MISSING` with the capture command. Passing the manifest's unchanged keys to the actual selector then produces `{"live":[],"replay":["site-1","site-2","site-2-repair"]}`. The isolated repo and run root were removed. See E1.

Consequence today: the checker recommends a recovery command that returns without repairing the recording set. This breaks the documented capture/replay recovery contract and leaves the cheap lane blocked. Make the capture restore missing recordings for the affected state, with a boundary regression covering refusal followed by successful recovery.

### F2: An unchanged capture writes the manifest and launches Blepsis

Source: a developer reruns `bun run chain-evidence:capture` on the already matching committed set.

Trace: the zero-live branch unconditionally calls `writeJson`, replaces `captured_at`, and evaluates `chromeVersion()` (`capture-chain-evidence.ts:345-359`). That function executes `blepsis quit`, `blepsis launch`, then `blepsis quit` (`:266-279`). No comparison of provenance versions precedes the write. See E2.

Consequence today: an unchanged capture dirties the committed manifest and starts a browser even though no state needs capture. Plan D1 explicitly requires no writes when all states and versions match. Return without writing or launching a browser in that case. This is a concrete repeat invocation of the product command, not an input-shape concern.

### F3: The recorded timing result does not meet the plan's base comparison

Criterion: brief done-criterion 3 requires cheap plus core to be below both 240.6 seconds and this leaf's measured base total.

The plan selects base cheap **14.50 s** and base core's longest lane **211.27 s**, totaling **225.77 s**. The report's selected post-change runs measure cheap **14.362018589 s** and core **213.093467550 s**, totaling **227.455486139 s**. This is about **1.69 s slower** than that base. The first saved base core run's longest lane is 209.75 s, so it does not support the claimed improvement either. See E3 and the original timing logs read through `akrogon log`.

Consequence today: `All six done-criteria green` and the claim that 227.45 s is below the recorded base are unsupported. The 240.6-second ceiling and the cheap-only bound pass, but the separate below-base condition does not. Correct the comparison and provide a measurement that actually satisfies the locked result. If the move cannot meet it, follow the brief's explicit stop instead of claiming completion. No conclusion about a stable performance regression is inferred from this small timing difference.

### F4: Criterion 1 lacks a completed selective-capture proof

Criterion: after a state-exclusive byte change, capture must run tools only for that state's pages and preserve every other state's recording bytes and manifest entry.

The only saved selective product invocation, `check-capture-selective-1793208727743-481517.log`, contains the selection line and then SIGTERM. It contains no completed collection or manifest write. It is incomplete evidence under the review rule. The successful `check-capture3` invocation captures all three states, so it does not exercise preservation of replayed states.

The committed `capture plan` test checks key classification. It does not execute the capture loop or compare recording files/entries before and after a completed partial run. The manifest tests inspect one final set and its reuse metadata, rather than comparing a replayed state's bytes across such a run. In particular, the report's claimed manifest reuse assertions do not establish that outcome. See E4 and E5.

Consequence today: the central selective-capture result is claimed without a completed proof at the boundary where files are overwritten. Complete the existing capture command with one real state-exclusive input change, record which states collect live, compare all replayed recording bytes and manifest entries, and verify replay against the resulting set. This needs a missing case/capture using existing machinery, not a new runner or dispatcher.

## Verification and scope

- `akrogon verify` at the reviewed head returned `reuse receipt 275819e7-2154-4249-803d-5d544a0b9308 tree=904330705531521feffc2f322bdde840fbedc6b8`. The head differs from the report's `4ae42fd8e` only by an empty trailer-citation commit, so there are no newer test/helper/fixture bytes invalidating the saved green runs.
- Read back the saved `check-chain-all-1793207838808-4157268.log`: 12 pass, 0 fail across the three planned chain test files. The combined invocation runs the planned files without a filter or skipped case. The cheap/core membership diff moves only the fixture-network script and preserves its timeout. No planned test or runner was disabled.
- Read back the real `check-capture3-1793207790041-4093561.log`: all three states captured. Committed Lighthouse pages carry Chromium 153 user agents. E1 also directly exercises the current wrong-major refusal: a 156 user agent against installed 153.0.8010.12 throws `CHAIN_CHROMIUM_MISMATCH`. No live browser or external account was needed for that probe.
- The report's failed core timing run was followed by a green same-scope core run. It is inconsistent evidence, not a base-red exemption. This review launched no red configured check and claims no known-red exception.
- Read `docs/reference-index.md`, the workflow area entry point, the fixture-network README, and the changed capture/replay behavior. The README's per-state entries, pinned Chromium and dates match the implemented shape. F1 concerns the advertised recovery command. No `AREA.md` or lesson file changed in this diff, so no changed-area path listing or lesson retirement applies.
- `readiness.yaml` has `grants: []`. The review used local fixture reads and an isolated local replay/selector probe. It launched no paid model, live capture, external mutation or browser. Temporary scripts and fixture roots were deleted. The worktree remained clean.
- No Nits or operator-only actions are held. F1/F2 are product repairs. F3 needs corrected criterion evidence and F4 a completed existing capture case.

## Evidence

Paths below are under this leaf's `implementation/`. Cited logs were read back with `akrogon log`.

| ID | Kept result |
| --- | --- |
| E1 | `check review-b-boundary-probe: 0 .../check-review-b-boundary-probe-1793209016220-529205.log` — actual missing-file replay refusal, matching-key selection, wrong-major refusal, cleanup. |
| E2 | `check review-b-diff: 0 .../check-review-b-diff-1793208863632-526690.log` and `check review-b-locations: 0 .../check-review-b-locations-1793208951074-528283.log` — zero-live write, browser launch, selector and capture loop. |
| E3 | `check review-b-timing-current: 0 .../check-review-b-timing-current-1793209042995-529671.log` — extracts both base core logs, base cheap and post-change wall times through `akrogon log`; calculates the totals. |
| E4 | `check-capture-selective-1793208727743-481517.log` — selection only, terminated by SIGTERM. `check-capture3-1793207790041-4093561.log` — completed full-set capture. |
| E5 | `check review-b-tests-diff: 0 .../check-review-b-tests-diff-1793208872370-526842.log` and `check review-b-evidence-gaps: 0 .../check-review-b-evidence-gaps-1793208983016-528777.log` — changed tests and absence of a partial-run preservation assertion. |
| E6 | `check review-b-context: 0 .../check-review-b-context-1793208856172-526475.log` — base/head, full changed-file list, clean status, commit bodies. |
| E7 | `check review-b-setup: 0 .../check-review-b-setup-1793208931964-528026.log` — configured dependency setup under the install lock, before the dependency-using probe. |

The first timing-analysis helper used stdin, which `run-check` did not forward and therefore produced no analysis. It is not evidence. E3 supersedes that empty helper run using a temporary file.

## Test-Change trailers

Listed from `1520752bf..HEAD`, judged using `src/test-files.ts` in the registered akrogon repo. Every file below is under `.claude/workspaces/seo/satellite-network/test/` unless its full path is given. No tests are changed outside the brief's per-state, pinning and date outcomes.

| Commit | Exact trailer path | Cited source and judgment |
| --- | --- | --- |
| `9e7e9beb` | `chain-evidence.test.ts` | Per-state shape, Chromium user agent and selection cases. Brief 1/4/6 justify the new expectations. |
| `9e7e9beb` | `chain-recorded-audit.test.ts` | Revision refusal and per-state dates. Brief 5/6 justify these added cases. |
| `10bc8052` | `chain-recorded-audit.test.ts` | New manifest reader and pass parameter. Brief 1/5/6 justify adapting the existing reader. |
| `10bc8052` | `run-fixture-network.ts` | Per-state resolution, capture selection interface and synthesis. Product code under a test directory, justified by brief 1/2/5/6. |
| `10bc8052` | `chain-evidence.ts` | Chromium revision binding and shared manifest/selection functions. Product helper under a test directory, justified by brief 1/4/5. |
| `7c6294b9` | `chain-evidence.test.ts` | User-agent expectation corrected to the real Lighthouse output. Read `check-capture-1793206954844-4022235.log`: `HeadlessChrome/153.0.0.0` appears inside a Mozilla UA. This is a real output source, so removing the incorrect start anchor is justified. |
| `3bb767a5` | `fixture-network/homepage-chain/audit-evidence/manifest.json` | Real pinned-browser capture, per-state fields and dates. Brief 6 and the successful capture log justify replacing the old recording. |
| `4ae42fd8` | `fixture-network/README.md` | Documentation under a test directory, updated for the brief's per-state manifest and pinning. |
| `c3c60c7c` | `fixture-network/homepage-chain/audit-evidence/v1/site-1/lighthouse.json` | Citation to the real pinned capture and added user agent. Supported by brief 6 and `check-capture3`. |
| `c3c60c7c` | `fixture-network/homepage-chain/audit-evidence/v1/site-2/lighthouse.json` | Same real capture source and brief outcome. |
| `c3c60c7c` | `fixture-network/homepage-chain/audit-evidence/v2/site-1/lighthouse.json` | Same capture source, with site-1 materialized from its v1 recording as designed. |
| `c3c60c7c` | `fixture-network/homepage-chain/audit-evidence/v2/site-2/lighthouse.json` | Same real capture source, repaired package state. |

The final four citations were added by an empty commit after the recording commit. Their cited source is supported. No verdict is based on trailer placement or wording.

## Phase result

`akrogon phase chain-recording-upkeep check.repair --slot B --verdict fix` returned `moved check.repair`.

## check.repair — 2026-10-28

Repair start: `c3c60c7c994f2222f12c18ecb2565764a32f0f92`. Read both initial reviews. A has no Fixes, and B F1–F4 are the repair set.

- F1 reproduction: `860f3226c`, with fixture isolation corrected in `317d1d8b9`. The actual capture CLI now has a regression that removes a copied recording and requires an attempted live Lighthouse request. Lighthouse is the external dependency replaced by a stopping marker stub, not the capture under test. `check repair-f1-red-isolated: 1 .../check-repair-f1-red-isolated-1793209418375-536830.log` on the original product, then `check repair-f1-green2: 0 .../check-repair-f1-green2-1793209401745-536353.log` on the repair.
- F1 product repair: `9674c356d`. Capture excludes incomplete state entries before the shared key selector. The missing-file search covered every state's declared passes and all three recording files. Site-1 copies are materialized immediately after its collection, before a second pass can replay them. Mixed capture uses the installed Lighthouse version, so recovery does not require an existing manifest. No prior repair round exists for this finding.
- F2 reproduction: `a57489f07`. The CLI test requires exit 0, identical manifest bytes and no external-tool marker on matching inputs. `check repair-f2-red: 1 .../check-repair-f2-red-1793209452551-537594.log` then `check repair-f2-green: 0 .../check-repair-f2-green-1793209464554-538224.log` (6 pass, 0 fail).
- F2 product repair: `e2d76702b`. Removed the zero-live manifest/provenance refresh. Browser provenance remains recorded on real captures.

The first F1 fixture was insufficiently materialized: removing the linked recording followed a linked parent directory and deleted the source file. Restored that exact file from HEAD, copied it as a real fixture file, and reran the corrected reproduction red before the fix and green after. No expectation changed. The failed `repair-f1-green` attempt is not acceptance evidence.

Planned local proof about to run: `bun run chain-evidence:capture` as local user ivan, against the existing two-site fixture on this host, with one `v1/site-1/lighthouse.json` removed to exercise F1 recovery. `readiness.yaml` has no account/model grants or retained resources. This is the plan's existing local Lighthouse/Blepsis capture, with no paid model or external mutation. The capture owns its temporary project/synth roots and local browser cleanup. An original-file backup under `$TMPDIR` will be removed after success or used to restore that exact missing file if the command fails. Results follow below.

### Handed to A

- F3: criterion 3 requires corrected timing evidence/reporting against the 225.77-second selected base. This is a missing/corrected proof under the skill's proof-command/evidence exception. Existing tools: `bun run framework:verify:cheap` followed by `bun run framework:verify:core`. No locked criterion is changed by B.
- F4: criterion 1 lacks a completed state-exclusive input-change capture and before/after preservation comparison. Existing tool: `bun run chain-evidence:capture`, with the existing input tree and recording files. Only the case/capture is missing, so the skill routes it to A. F1's missing-file recovery run does not replace the input-change case.

### Acceptance evidence on the repaired head

Head: `867f672f99e92e22e2489c2060563b73a6aecaf0`.

- F1 accepted by the existing planned product command, not a proof authored by B: `check repair-capture-recovery: 0 .../check-repair-capture-recovery-1793209680431-576578.log`. It selected only site-1, completed real Lighthouse/Blepsis collection, and restored the deleted recording. `check repair-recording-compare: 0 .../check-repair-recording-compare-1793209766268-590923.log` confirms that both replayed states' entries and all six recording files are unchanged, and site-1's v1/v2 copies match. The recovered file's bytes also match the original recording. Only the real capture's top-level and site-1 dates changed; committed those in `867f672f9` with the manifest's `Test-Change` source. The original-file backup was removed after success.
- F2 accepted by the same planned product command on the now-matching set: `check repair-capture-noop: 0 .../check-repair-capture-noop-1793209792416-594959.log`. No state selected live and no tracked file changed. The regression separately enforces no Lighthouse/Blepsis spawn and identical manifest bytes.
- Current planned tests all pass: `check repair-chain-evidence: 0 .../check-repair-chain-evidence-1793209768330-590994.log` (6 tests), `check repair-chain-recorded-audit: 0 .../check-repair-chain-recorded-audit-1793209786695-590996.log` (7 tests), and `check repair-chain-evidence-replay: 0 .../check-repair-chain-evidence-replay-1793209767828-590995.log` (1 test). These runs follow the latest test/helper/fixture edits.
- `akrogon verify` completed green on this committed head. Its required cheap result is `check-cheap-1793209832004-595422.log`, exit 0. The fixture-network member took 11.63 s and the slowest cheap member took 14.66 s. Functional green does not satisfy F3's separate 14.50-second cheap baseline bound. F3 remains handed to A.
- Configured dependency setup ran under the install lock before dependency-using proofs. `check repair-skills-typecheck: 0 .../check-repair-skills-typecheck-1793209558324-577914.log`. No grants were widened, external account resources created, operator actions found, or proof machinery added. No brief/design or test expectation was changed.

All cited proof logs above were read back with `akrogon log`.

Core first run: `check repair-core: 1 .../check-repair-core-1793210049034-605346.log`. The only failing test is `capture waits for a fetch chained off a delayed response at both widths` in `dev-cf-workers-deploy/test/deploy-core.test.ts:10093` (missing recorded response digest). `check repair-core-causality: 0 .../check-repair-core-causality-1793210092563-767566.log` records the entire leaf's changed-file list and this test's real local HTTP input. Neither this test nor its capture implementation is touched by the leaf, and the chain recording/replay changes do not feed that HTTP capture. One same-command/same-scope retry is running. The saved base failures are a different capture test (`capture waits for the current document load after a previous document loads during goto`), so those logs do not establish this exact failure as base red. No base-red exemption is claimed.

Retry completed: `check repair-core-retry: 0 .../check-repair-core-retry-1793210301876-764747.log`. Disposition: **inconsistent**, with both completed logs kept. No known-red exemption or base-red filing applies. `check repair-core-summary: 0 .../check-repair-core-summary-1793210325331-924114.log` reads back the retry log: both new regressions pass under the full core workload, no tests fail, core wall is 210.86045 s, and rest lanes are a=195.12 s, b=194.68 s, c=191.58 s, d=210.85 s. This does not close F3: cheap's current 14.66 s exceeds its 14.50 s bound, and the original report comparison still needs correction. These are measurements for A, not a claim that all criteria are green.

Final verification: `check repair-b-final: 0 .../check-repair-b-final-1793210325517-924222.log` confirms the committed head above, a clean worktree, no whitespace errors, and the separate F1/F2 commits with their `Test-Change` sources. All iteration-created scripts/backups were removed. No Nits or operator-only actions remain with B. F1/F2 are repaired; F3/F4 remain under `Handed to A`. Requested destination: `check.fix`.

`akrogon phase chain-recording-upkeep check.fix --slot B` returned `moved check.fix`.

## Re-check after check.fix — 2026-10-28

Verdict: **ready**. No open Fixes or Nits.

Original reviewed base/head: `1520752bf8e56add2b151b84834f834e4c9d1147` / `c3c60c7c994f2222f12c18ecb2565764a32f0f92`.
Repaired and handed-off head: `867f672f99e92e22e2489c2060563b73a6aecaf0`.
Current reviewed head is identical to the handed-off head. A's pass changed only the leaf's evidence report, with no branch refresh or product/test/fixture commit. Reviewed the repair diff `c3c60c7c..867f672f9`, confirmed the earlier repair evidence, then assessed A's F3/F4 proof. No range-diff is required because no rebase occurred. No new blocking defect was introduced.

### Earlier findings

- **F1 closed.** The repair selects incomplete states, materializes site-1's later-pass copies before replay, and uses the installed Lighthouse pin during mixed recovery. Retain the recorded red/green regression and successful real missing-file recovery from B's repair pass. No newer code invalidates that evidence.
- **F2 closed.** The zero-live branch returns without a manifest write or browser-provenance query. Retain B's red/green CLI regression and successful real unchanged capture. Both new regressions also pass in A's current full core log.
- **F3 closed.** Read the original logs through `akrogon log`. The passing cheap run spans `1793210651.033879754`–`1793210665.419608576`, **14.385729 s**. The subsequent core run spans `1793210668.413217170`–`1793210876.351926753`, **207.938710 s**. Total **222.324439 s**, below both the selected **225.77 s** base and **240.6 s** ceiling. Cheap is below **14.50 s**. Core has no failing tests, and its lane times are a=199.42 s, b=195.95 s, c=188.80 s, d=207.93 s. The earlier cheap measurement of 14.620780 s is retained as inconsistent timing, not omitted. The appended report explicitly corrects its earlier false comparison. The passing cheap log's fixture-network duration is 11.43 s; the report's 11.68 s belongs to the preceding run and does not affect any acceptance bound.
- **F4 closed.** `check-fix-selective-capture-1793210567837-955263.log` records a completed real capture with only site-1 selected live and collected. A's report records the state-exclusive seed-byte edit and the before/after preservation comparison: both other states' entries and recording bytes unchanged. `check-fix-replay-after-1793210589145-975479.log` then proves the modified set replays successfully, including both chain render/review passes and per-state capture dates. The seed and manifest were restored after the proof, and the current tree is clean and identical to B's handed-off tree. This completed case supersedes the stopped initial probe. The capture's write paths in the unchanged repair diff agree with the recorded comparison: only selected live states collect, and site-1 copies are made only when site-1 is live.

These are completed cases on the existing planned commands, not replacement runners, filtered suites or widened live actions. No proof-command correction under the equivalence guard was needed. No test or fixture edit occurred after the current green evidence. No additional documented behavior changed during A's evidence pass; reread the fixture-network README's capture/replay contract. No `AREA.md` or lesson file changed in the repair diff. No operator actions, reusable Nits, paid model calls or external account mutations are held by this review.

### Repair Test-Change sources

Paths below expand from `.claude/workspaces/seo/satellite-network/test/`. The original trailers remain listed above; these are the additional repair trailers, judged against `src/test-files.ts`.

| Commit | Path | Source and judgment |
| --- | --- | --- |
| `860f3226c` | `chain-evidence.test.ts` | F1's real recovery instruction after a missing committed recording. Adds the CLI reproduction, without weakening an assertion. |
| `317d1d8b9` | `chain-evidence.test.ts` | F1 fixture isolation after the recorded source-file deletion. Copies the fixture file; no expectation correction. |
| `9674c356d` | `run-fixture-network.ts` | F1's missing-recording/manifest recovery. Product helper under a test directory, supported by the real recovery run. |
| `a57489f07` | `chain-evidence.test.ts` | F2's real repeat capture on matching inputs. Adds manifest-preservation/tool-start assertions. |
| `867f672f9` | `fixture-network/homepage-chain/audit-evidence/manifest.json` | F1's completed real capture, with only actual top-level/site-1 dates updated. |

### Verification receipts

- `check recheck-b-context: 0 .../check-recheck-b-context-1793210925583-1158661.log` — heads, clean status, repair scope and trailer bodies.
- `check recheck-b-proof-files: 0 .../check-recheck-b-proof-files-1793210939284-1158999.log` — repair diff, current capture docs and test-file rule.
- `check recheck-b-timings: 0 .../check-recheck-b-timings-1793210970165-1159467.log` — independently reads both cheap logs and the full core log, calculates wall times, extracts all four lanes and confirms zero failing tests.
- `check-fix-cheap-wall2-1793210665427-987553.log`, `check-fix-core-wall-1793210876362-997215.log`, `check-fix-selective-capture-1793210567837-955263.log`, and `check-fix-replay-after-1793210589145-975479.log` were read back as the current planned evidence. Reused earlier valid evidence instead of repeating completed live capture or tests.
- `akrogon verify` at the current committed head returned `reuse receipt 8119204e-a844-499d-be48-3766a24d71d0 tree=63d1d342e423cdf0186ece89393c9751285380a0`.

Requested destination: `merge`, verdict `ready`. Actual phase result follows.

`akrogon phase chain-recording-upkeep merge --slot B --verdict ready` returned `moved merge`.
