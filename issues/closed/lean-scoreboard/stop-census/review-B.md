# Review B — 2026-12-04

Verdict: **fix**

Base: `8ca0e66d85d6a1ce37428870992ae106dab40e05`
Reviewed head: `8588d80a17fd9e80643d3b09bfeb5563593925c5`

Reviewed the complete initial diff against the brief, design, plan, implementation report and live reader/release contracts. No peer review was read and no branch file was changed.

## Fixes

### F1 — Cross-consumer pooling defeats stop deduplication

Location: `.claude/scoreboard/census.ts:250` and consumer assignment at lines 160–170, 214–216.

Source: real session `b765ba19-6a05-4e0e-84a5-3b6ea370b1ad`, stop `toolu_0184Vog1GFcMbeZjCsecFUH1`, exists in both its archived worktree transcript and the framework common-dir ledger. Its deleted cwd puts the transcript in the unresolved pool, while the ledger goes into the framework pool. Deduplication searches only within one pool, so it cannot match these twins. Live worktrees with distinct toplevel paths have the same pooling problem.

Consequence: the real-file reproduction returns **2 stops instead of 1**. The saved machine scan contains **18 repeated non-null stop IDs** across its 545 stops. This inflates the committed baseline and can sample one refusal twice. It violates criterion 2 and plan D4, making the criterion-4 artifact inaccurate. Match transcript/ledger identity across pools before counting, retaining the intended release attribution, then refresh affected artifacts. The existing dedupe tests use one resolved root and miss this case.

Evidence: `check review-b-real-dedupe: 1 implementation/check-review-b-real-dedupe-1796346739378-3552587.log`; cache audit: `check review-b-cache-audit-2: 0 implementation/check-review-b-cache-audit-2-1796346703732-3550485.log`. Both read back with `akrogon log`. The reproduction copies the actual transcript unchanged and reads the actual ledger. Its temporary directory was removed in `finally`.

### F2 — Usage deduplication keeps an incomplete token snapshot

Location: `.claude/scoreboard/scan.ts:268`.

Source: real Claude transcript session `95931125-1516-4d9b-8808-4219e73920ea`, subagent `a024491e6ff932a5d`. Multiple assistant rows share a message ID while output usage grows. For example, `msg_011Cfmd43Mwi4CBdFQx24hwb` records output snapshots 10, 10, 299. `seenMessages` permanently keeps the first snapshot.

Consequence: the exported reader reports **1,024 output tokens instead of 12,365** over this file's 16 messages. The scan audit found the same changing-snapshot shape in three real files. This breaks the design's step-bench reader contract and plan D10 today. Count each message's completed usage once. The existing usage test repeats identical snapshots, so it does not catch this failure.

Evidence: `check review-b-real-token-count: 1 implementation/check-review-b-real-token-count-1796346739134-3552481.log`, read back with `akrogon log`. This directly compares `scanSessionFile` with the last recorded usage per message in the actual file.

### F3 — Released verification invokes a test directory the release removes

Location: `package.json:195`, `package.json:219`, `.claude/skills/admin-factory-update/scripts/release-build.ts:15`.

Source: `buildReleaseCommit` on the reviewed HEAD removes `.claude/scoreboard` but retains the new `test:stop-census` script and its call from `framework:verify:cheap`. The updater merges release scripts through `root-files.ts`.

Consequence: on an actual temporary release checkout with dependencies available, `bun run test:stop-census` exits 1 with `Test filter "./.claude/scoreboard/" had no matches`. Consumers running the shipped verification command now fail. Keep the framework-only proof outside the shipped verification dependency chain. Criterion 6's directory exclusion passes, but the release integration is broken. The release-drop test checks tree absence without executing the retained command.

Evidence: `check review-b-release-command-with-deps: 1 implementation/check-review-b-release-command-with-deps-1796346783170-3557456.log`, read back with `akrogon log`. The temporary clone used the installed project dependencies and was removed in `finally`.

### F4 — The committed mixed read discards each label's source identity

Location: `.claude/scoreboard/mixed-read.md:6` onward.

Source: the generated sample records contain `ts`, `sessionId` and `toolUseId`, but all 89 committed labels retain only a code, label and reason. Their only mapping to source stops is the positional order of untracked `.temp/stop-census-sample` files.

Consequence: the committed record cannot identify which actual refusal a label judged once samples are regenerated or the worktree is removed. F1 already requires resampling, so the association is immediately fragile. This breaks the design's binding requirement that “each sampled label keeps its reason and source stop” and prevents the criterion-5 review from being reproduced from its saved record. Preserve a client-free source identity per label, such as timestamp plus opaque session/attempt ID, and check references/coverage mechanically. This is a record defect, not disagreement with a model's label.

Evidence: direct comparison of the committed artifact with its sample records; `check review-b-mixed-inputs: 0 implementation/check-review-b-mixed-inputs-1796346827435-3560169.log`, read back with `akrogon log`, records representative sample identities. The existing artifact test checks code coverage and label/reason counts but no source references.

### F5 — Round normalization never matches emitted JSON handoffs

Location: `.claude/scoreboard/census.ts:278–281`.

Source: `batch-size-fit.ts:65` creates round/batch IDs and `batch-lane.ts:187` writes them with `.json`. A real session, `3b1c7061-d985-437f-a0c4-53da791f3c4e`, dispatches `meta-batch-slot-1` in rounds 1 and 2 at `2026-11-19T19:05:22.127Z` and `2026-11-19T19:10:43.467Z`. The regex anchors the round suffix after the entire basename, so `.json` prevents normalization.

Consequence: those later rounds are omitted from repeat dispatches. Running the actual session through the collector gives **33 repeats**, while D7's round-normalized key gives **120**. Plan D7 explicitly says round-2 batch redispatches count here too. The implementation comment and report's deliberate-exclusion explanation contradict that result. Correct normalization for real emitted handoffs, keep the separate batch-round metric, and refresh the census. The render fixture includes round changes but expects only the exact-path repeat, so its expectation needs correction against D7 and the real source.

Evidence: `check review-b-real-round-repeat-2: 1 implementation/check-review-b-real-round-repeat-2-1796346869671-3562139.log`, read back with `akrogon log`. The reproduction copies the actual session unchanged and removes its temporary directory in `finally`.

## Verification and scope

Reused the current implementation evidence rather than repeating the full suite: `check-stop-census-final-tests-1796346379226-3469602.log` has 29 pass, 0 fail after the latest test/helper changes. The configured leaf verify on reviewed HEAD is recorded green, with `check-cheap-1796346441458-3472106.log` running the same 29 tests, hooks typecheck and lint. Read the kept final-test, typecheck, lint, live-census and release-suite output. The live census output matches the committed artifact, but F1/F5 invalidate its counts. The release exclusion has real fail-before/pass-after evidence. No planned test was skipped, filtered or disabled by the branch changes.

The focused red reproductions above are leaf-caused defects, not known-red candidates. They do not replace configured checks. Setup was run under the configured install lock before dependency-using proofs. All proof-created directories were cleaned on success/failure. No paid sessions or covered live mutations were launched.

Two preliminary probes are not acceptance evidence: `review-b-cache-audit` received empty stdin and produced no observations; `review-b-release-command` lacked clone dependencies and was superseded by the dependency-complete run. The first round-search probe found a non-round argument difference and was superseded by `review-b-real-round-repeat-2`.

Opened `docs/reference-index.md`, `.claude/docs/architecture.md` (Verification), and the unchanged `admin-factory-update/SKILL.md` describing release snapshot updates. F3 is the changed behavior that breaks this documented verification/update surface. No AREA.md changed. No lesson files changed. The mixed-code labels were read as recorded model choices, with no expected-label or wording gate added.

## Test-Change trailers

Only one trailer exists in `8ca0e66d85d6a1ce37428870992ae106dab40e05..HEAD`, in `3cdf16919154657741e407f91a6c4d04a2f237df`:

> Test-Change: .claude/scoreboard/stop-census.test.ts expectation correction, duplicate object keys removed with zero behavior change, cited by worker e859190382's typecheck/lint evidence

Accepted. The diff removes two shadowed `transcriptLines: []` keys and retains the effective later arrays and all assertions/cases. The cited unit typecheck log reports TS1117 at both sites. This is a syntax correction with unchanged runtime inputs. Final tests, typecheck and configured verify postdate the correction. The path is covered by `src/test-files.ts`'s `.test.` basename rule. Initial test additions are the planned red tests committed before implementation.

## Nits and operator actions

None. Verdict is fix for F1–F5. No operator access is required to repair these findings.

## check.repair — 2026-12-04

Starting head: `8588d80a17fd9e80643d3b09bfeb5563593925c5`. Read both initial reviews. A has no Fixes. Its N1 overlaps F1, whose real deleted-worktree reproduction already establishes a current defect. N2–N4 receive no separate repair.

Routing before edits: B owns F4 as a missing criterion-5 recording and function-check case while scanner, sampler and collector product code remain unchanged by B. The existing Bun artifact test runner can validate the added references. Labels and reasons remain the writer's recorded choices. Before value: no source identities in 89 label records. Required after value: each record carries its original sample's timestamp, session ID and nullable attempt ID, with no path or client text. Source: the design's false-stop binding requirement that each sampled label keeps its source stop.

### Handed to A

- F1: code and accepting proof must change together. Existing tests do not exercise deduplication across consumer pools. B's review reproduction was written by B in this leaf and cannot serve as the independent unchanged proof for B's code repair. Refresh affected census/sample artifacts after the code repair.
- F2: code and accepting proof must change together. Existing usage tests repeat identical snapshots and cannot accept the changing-snapshot repair. B's review reproduction is not an independent proof for B's code repair.
- F3: code/command wiring and accepting proof must change together. The release-drop test proves directory absence, not execution of the retained verification command. Add that integration proof with the wiring repair.
- F5: code and accepting proof must change together. The current render test expects the wrong repeat value and must be corrected against D7 and the real session cited in F5. Refresh the census afterward.

No missing proof machinery or operator actions. B will finish F4 before moving to check.fix for these four pairs.

### F4 repaired

Test commit: `a4d5435ede` adds one source-record case to the existing artifact test file, with its required Test-Change trailer and no existing expectation changed. Repair commit: `4628b87867` adds 89 source records to mixed-read.md. Each records only the original sample's timestamp, session ID and nullable tool-use ID. The audit confirms exact correspondence to all original samples, unchanged labels/reasons and no slash/path text. Scanner, collector and sampler product code are unchanged by B.

The criterion-5 missing recording uses the existing Bun runner and sample records. Before: the added case fails on the original artifact (28 pass, 1 fail), `check repair-b-f4-missing-source-red: 1 implementation/check-repair-b-f4-missing-source-red-1796347406085-3598551.log`. After adding references it passes, `check repair-b-f4-source-green: 0 implementation/check-repair-b-f4-source-green-1796347429826-3599472.log`.

Deliberate break: temporarily removed only the first label's source line. The unchanged full test-file command, `bun test --isolate ./.claude/scoreboard/stop-census.test.ts`, ran all 29 cases and failed only the added source-record case (28 pass, 1 fail): `check repair-b-f4-deliberate-source-break: 1 implementation/check-repair-b-f4-deliberate-source-break-1796347443794-3599959.log`. The source line was restored in finally before committing.

Final evidence on committed head `4628b87867`:

- `check repair-b-f4-final-tests: 0 implementation/check-repair-b-f4-final-tests-1796347456288-3601602.log` — planned full stop-census.test.ts command, 29 pass, 0 fail, all prior cases retained.
- `check repair-b-f4-typecheck: 0 implementation/check-repair-b-f4-typecheck-1796347465131-3601604.log` — `bun run hooks:typecheck`.
- `check repair-b-f4-lint: 0 implementation/check-repair-b-f4-lint-1796347457784-3601603.log` — `bun run lint`.
- `check repair-b-f4-source-audit: 0 implementation/check-repair-b-f4-source-audit-1796347474066-3602477.log` — all 89 references match their original sample; every pre-existing artifact line is unchanged.

Kept evidence was read with akrogon log. Configured setup ran under its install lock. No proof-command correction, case deletion/filter/skip, paid launch, model relabeling or temporary helper file. Earlier release-drop proof is retained because its code and inputs did not change. No full verify was run: this pass hands the four code/proof pairs to check.fix, for which the skill requires no verify. F4 is complete; F1/F2/F3/F5 remain open under Handed to A above. After F1 resampling, preserve these source references for retained labels and record identities for any new samples.

## check.review re-check — 2026-12-04

Verdict: **ready**. F1–F5 are resolved. No defect introduced by the repair was found.

Prior reviewed base/head: `8ca0e66d85d6a1ce37428870992ae106dab40e05` / `8588d80a17fd9e80643d3b09bfeb5563593925c5`.
Handed-off base/head: `d37d1f5fc9631ef4458fa2749e695528c2cfee65` / `6e98a3077e280d81e5dc5e35e1425b9b303200dc`.

B independently ran `git range-diff` across those ranges: all seven initially reviewed commits are patch-identical after rebase; nine commits were added, including B's two F4 commits. Evidence: `check review-b-repair-range: 0 implementation/check-review-b-repair-range-1796351691984-840797.log`. Reviewed the added repair commits and refreshed census, not main's intervening commits. B's F4 commits are now `786b11fffb` / `55271dabf4`; their changes are preserved.

### Finding disposition

| Finding | Repair and evidence |
|---|---|
| F1 | `e334c2a231` compares transcript stops against all ledger pools and deduplicates ledger attempts globally. The recorded reproduction changes from 2 to 1, and its new test passes on the final head. The refreshed cache also contains exactly one event for the original real F1 refusal. |
| F2 | `e334c2a231` retains the last usage snapshot per message and sums once afterward. The reproduction changes from 10 to 299. B reran the original real-file comparison: expected and scanned output tokens both equal 12,365 over 16 messages. |
| F3 | `6e98a3077e` removes the scoreboard script and its cheap-lane token from the release index's package.json when the scoreboard folder is dropped. It leaves the working checkout intact. The actual release checkout's cheap lane executes green; the original folder-exclusion case remains green. |
| F4 | B's source-record repair survives the rebase unchanged. All 89 identities still identify real stops in the refreshed cache, with no repeated sampled non-null refusal ID. Retaining those labels is justified: no label input or recorded judgment changed, and each original sampled refusal remains present. |
| F5 | `e334c2a231` removes the JSON extension before round normalization. The original four-dispatch render fixture now correctly reports 2 repeats while retaining its separate batch-round count. `4f15764aaf` refreshes the machine census using the repaired collector. |

### Proof and report review

Read the kept red reproduction logs: `check-fix-rf1-red-1796348012913-3674101.log`, `check-fix-rf2-red-1796348028130-3675424.log`, `check-fix-rf3-red-1796348071981-3681135.log`, and `check-fix-rf5-red-1796348040782-3677976.log`. They expose the named defects before the product fixes. The F5 correction changes only the wrong numeric repeat expectation from 1 to 2, justified by D7 and the already-recorded real dispatch pair. All existing cases still run in the final proof. No proof-command correction or widened assertion was introduced.

Current head evidence was read with akrogon log:

- `check-fix-final-tests-1796351467120-756233.log`: 31 pass, 0 fail in stop-census.test.ts, including both new reproductions, the corrected repeat expectation and F4's source-record check.
- `check-fix-final-release-drop-1796351499592-756421.log`: 2 pass, 0 fail, including actual release-tree cheap-lane execution.
- `check-fix-release-suite-1796351613288-770312.log`: factory-update and factory-update-proofs complete green after the final repair.
- `check-cheap-1796351650820-810658.log`: configured leaf verify is green on `6e98a3077e`; the scoreboard lane runs 33 cases across both files, 0 fail. This is current evidence after all test, helper and product changes.

B's targeted read-only confirmations:

- `check review-b-repair-real-tokens: 0 implementation/check-review-b-repair-real-tokens-1796351801202-844102.log`: the original F2 real file now returns the correct total.
- `check review-b-repair-artifact-audit-scoped: 0 implementation/check-review-b-repair-artifact-audit-scoped-1796351801086-843988.log`: the committed census is byte-identical to the kept refresh scan, contains 528 stops, counts the original F1 refusal once, preserves all 89 sampled source identities and satisfies artifact privacy.
- `check review-b-repair-sample-audit: 0 implementation/check-review-b-repair-sample-audit-1796351740038-842040.log`: no repeated sampled refusal IDs.

One exploratory audit asserted global uniqueness across all transcript files and failed (`check-review-b-repair-artifact-audit-1796351767231-842885.log`). Its trace identified one retired spec-bash refusal copied into four subagent transcript files, with no ledger twin (`check-review-b-repair-remaining-id-1796351777425-843185.log`). That is unchanged pre-existing transcript-only behavior under D4's per-file dedupe, outside this repair diff and the F1 transcript/ledger defect. It is not a failed configured check or an acceptance condition for this repair. The scoped audit above checks the actual F1 condition and completes the artifact comparison; the broad probe is not cited as passing evidence.

Setup ran under the configured install lock before B's dependency-using proof. No full suite was rerun because current complete green evidence already exists. No paid sessions, covered mutations, branch edits, commits or temporary helper files were made in this review.

### Test-Change trailers after rebase

The original accepted syntax-correction trailer survives as `359cf5edd5`. The added trailers are:

- `786b11fffb`: `.claude/scoreboard/stop-census.test.ts add F4 source-record case required by the design false-stop source-stop contract, with no existing expectation changed` — accepted against the binding source-stop requirement and B's red/break/green evidence above.
- `7cbfb09291`: `.claude/scoreboard/stop-census.test.ts reproduction test for a proven product bug, red before the fix, source: real session b765ba19-6a05-4e0e-84a5-3b6ea370b1ad whose deleted worktree cwd splits its transcript stop from its framework ledger twin; censusFixture helper change only, no existing expectation changed` — accepted. The helper now permits the actual dead-cwd/resolved-ledger combination without deleting existing assertions.
- `8665f6f115`: `.claude/scoreboard/stop-census.test.ts reproduction test for a proven product bug, red before the fix, source: real transcript 95931125-1516-4d9b-8808-4219e73920ea subagent a024491e6ff932a5d where msg_011Cfmd43Mwi4CBdFQx24hwb carries cumulative output snapshots 10, 10, 299 and the reader counted the first` — accepted against the real input and red result.
- `94a54dc56e`: `.claude/scoreboard/stop-census.test.ts expectation correction, the r1/r2 pair in the render fixture repeats per D7's round normalization; cited source: plan D7 and the real session's dispatch pair` — accepted for the numeric correction described above.
- `4ca77784c4`: `.claude/scoreboard/release-drop.test.ts reproduction test for a proven product bug, red before the fix, source: buildReleaseCommit on the reviewed head removes .claude/scoreboard while package.json retains test:stop-census inside framework:verify:cheap, so the shipped verification command exits 1 on a release tree with dependencies` — accepted against the actual release build and execution proof.

Both changed test paths match the existing test-file rule. No tests were removed, skipped or disabled. Reopened the architecture Verification section and release workflow: F3 restores the documented verification result, and the release builder remains compatible with its Node-builtins/git-only execution environment. No AREA.md or lesson file changed. No current Nits held by B and no operator actions remain. Request merge with verdict ready.
