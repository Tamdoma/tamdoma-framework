# Review B: network-copy-review

Date: 2026-10-26
Base: `142f61e9e6a3bc75c9e0b5a97a49987c3348ecd8`
Reviewed head: `82124dd3af94679c8ebfe5a3ff3d02c7ea23e657`
Verdict: **fix**

Reviewed the whole initial diff against brief criteria 1–7, design, plan (including N1–N4), implementation report, writer injection, assembly, verify, ledger and repair consumers. No peer review was read. No tracked file was changed and no commit was made.

## Fixes

### F1. Bind the verdict to every compared body, including read-only peers

Location: `.claude/skills/write-satellite-content/scripts/verify-network.ts:1307–1322`.

Source and consequence: the paragraph repair worker changes a page body, refreshes assembly evidence and the manifest, then verify runs again. Collection retains `page.body` internally but hashes only headings, opening paragraph, client mentions, heading sequence and exemptions. A changed middle paragraph outside those fields leaves the hash identical, so the old passing verdict accepts the changed body. Read-only peer changes have the same problem. This breaks brief criterion 6 and the locked exact-body binding, and contradicts the freshness claim in `subroutines/phases/verify.md`.

Proof: using the existing fixture helpers and real `verifyMain` boundary, collect two distinct article pages, write a hand-written bound pass verdict and accept. Change only the second paragraph from `Original middle notes for site-1.` to `Rewritten middle copy for site-1.`, refresh evidence and manifest, then run once without replacing the verdict. Repeat with site-2 excluded from config but present in the ledger as a read-only peer. Both runs produced `sameEvidenceHash:true, exit:0, repairs:[]` instead of STALE.

`check review-b-body-proof: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-copy-variety/network-copy-review/implementation/check-review-b-body-proof-1793038222181-544503.log` — two freshness cases red, actual ledger persistence case green. Read back with `akrogon log`.

Repair the binding at collection, with a body hash for every compared page or an equivalent binding of the complete bodies. Preserve the collection fields needed for judgment. Add the middle-paragraph and peer cases to the committed criterion proof.

### F2. The four-word cutoff exempts authored prose by length

Location: `.claude/skills/write-satellite-content/scripts/verify-network.ts:1332–1345`.

Source and consequence: authored non-About article prose such as `Compare written estimates.` is silently omitted from comparison solely because it has three words. It is neither a quotation, required factual passage nor interface label. Two sites can carry that exact sentence and accept with no repair. Brief criterion 1 and the design's authored-prose floor require this repeat to produce paragraph repairs. N3 adds an exemption the locked rule does not permit. The existing chrome threshold does not establish that body prose is an interface label.

Proof: two article pages have different openings followed by that identical unmarked sentence. Collect, bind a hand-written pass verdict, and rerun. Result: `collectExit:1, finalExit:0, repairs:[]`, expected two paragraph repairs naming the collision.

`check review-b-floor-proof-corrected: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-copy-variety/network-copy-review/implementation/check-review-b-floor-proof-corrected-1793038318336-553097.log`. Read back with `akrogon log`.

Remove the blanket length exemption for authored body sentences and cover a short authored repeat. Continue identifying conventional labels by their role.

### F3. A bound factual passage containing two sentences is falsely repaired

Location: `.claude/skills/write-satellite-content/scripts/verify-network.ts:1198–1199,1221–1234`.

Source and consequence: the writer records a required factual passage in `topic_bindings[].passage`. The schema and real `assertTopicBindings` contract permit a passage containing multiple sentences and require its fact id to exist and its text to appear in the body. Collection normalizes the whole passage as one exemption but splits the body into individual sentences. Neither sentence matches the exemption. Verify consequently requests that both sites rewrite permitted factual copy, violating brief criterion 2.

Proof: the two-site fixture supplies one topic fact with excerpt `The report records one inspection per month. The schedule covers the whole year.` and binds that entire, present passage to its supplied fact id on both article pages. Fresh evidence and manifests, followed by a bound hand-written pass verdict, yield two paragraph repairs, each containing both `cross_site_sentence_repeat` findings. Expected no repair.

Evidence: the same `check review-b-floor-proof-corrected: 1` log cited under F2. The independent quotation-only control in that run passes, so this failure is specifically the factual-passage comparison.

Apply the same sentence comparison to factual exemption passages and body prose while retaining the page's own evidence requirement. Add a committed multi-sentence factual-passage case. The current C2 test also does not exercise its claimed quotation arm: its body contains the falls fact, but `quotations` names `A certified instructor reviewed this material.`, which is absent. Keep an independent quotation-only case so removing quotation handling cannot leave the C2 proof green.

### F4. The actual writer prompt never receives the shared exemption definition

Locations: `.claude/skills/write-satellite-content/kit/quickref.md:41–44`, `.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts:35–40`.

Source and consequence: a create article unit reaches `write-satellite-batch`, whose context builder injects the parent's quickref and the selected article subroutine. Neither includes or reads `shared/cross-site-copy-rule` or its exemption definition. The worker is instructed to read only paths named in `work.items`. The new SKILL.md table row does not inject the shared rule. The writer therefore receives an unconditional repeat prohibition without the verifier's supplied-fact, conventional-label and topic/provider exemption rules. The agreement test compares only `rulesSection` against the writer, so it misses this difference. This fails brief criterion 7.

Proof: call the existing `buildContext` with a create article work item and inspect its actual returned prompt. It succeeds and includes `targeted/page-kind-article`, but `hasSharedRule:false` and all three checked exemption statements are absent.

`check review-b-writer-rule-proof: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-copy-variety/network-copy-review/implementation/check-review-b-writer-rule-proof-1793038359299-557116.log`. Read back with `akrogon log`.

Ensure the writer consumes the shared rule and exemption definition through its real context path. Extend agreement verification to that writer surface and the exemptions, not only the prohibition bullets.

## Verification and scope

Existing evidence was retained on the unchanged reviewed head. Read back the following logs with `akrogon log`:

- `check fix-verify-network: 0 implementation/check-fix-verify-network-1793037968142-512499.log`: 64 pass, 0 fail.
- `check fix-copy-rule-agreement: 0 implementation/check-fix-copy-rule-agreement-1793037966173-512434.log`: 4 pass, 0 fail.
- `check fix-batch-neg: 0 implementation/check-fix-batch-neg-1793037930087-507237.log`: 5 pass, 0 fail.
- `check fix-readable-links: 0 implementation/check-fix-readable-links-1793037938451-508266.log`: 10 pass, 0 fail.
- `check fix-chrome-e2e: 0 implementation/check-fix-chrome-e2e-1793037960325-508992.log`: 1 pass, 0 fail.
- `check cheap: 0 implementation/check-cheap-1793037997679-514171.log`: configured cheap checks, including scans and typechecks, reported green by the implementation's `akrogon verify`.

The report ran the planned test files, with all planned named cases present in the full verify-network run. No diff changes runner configuration, skips, filters or disables a planned case. The latest cited runs follow the latest changes to those tests and exercised inputs. No proof-command correction is recorded. The passing cases do not cover the violated C1/C2/C6/C7 conditions identified above.

Review proofs used a temporary copy of the existing fixture test file, with relative imports resolved back to the worktree, plus additional cases run using `bun test --isolate <temporary-file> -t "review B"`. No production module was mocked or edited. The existing helpers created the fixtures and ran real verify/emit/ledger consumers. Temporary test files and fixture roots were removed. Dependency setup first ran under the configured install lock.

The body proof also verified a real first emit writes both sites' `copy_repairs` rows and a second emit after a body change reports `VERIFY_COPY_REPAIR_LIMIT`. Single-sentence quotation-only exemption passed separately. No live model, external service or paid operation was run. The design's operator-live judgment limitation remains.

An initial floor proof accidentally wrote literal backslash-n sequences and was discarded. Only `review-b-floor-proof-corrected`, which uses actual Markdown paragraph breaks, supports F2/F3. `review-b-freshness-proof` ran no cases because run-check did not forward the heredoc, so it is not evidence. The corrected body proof is `review-b-body-proof`. These review-harness corrections changed no planned proof or tracked file.

No AREA.md is in the diff. Changed behavior docs were opened, including the live verify phase, shared rule, writer quickref, batch worker contract and repair instructions. F1 and F4 cover the inaccurate freshness claim and missing writer rule consumption. No removed area file, lesson removal or affected human documentation pointer is present.

## Test-Change trailers

Listed from `142f61e9e6a3bc75c9e0b5a97a49987c3348ecd8..HEAD`, judged using the installed `src/test-files.ts` path rule:

- `b05938673`: `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts adds the six copy-review criterion cases plus the two-pass verdict wrapper, rewrites the obsolete unmarked-non-About case to expect the new flag (brief criteria 1-6)`. Valid source: criterion 1 explicitly extends the floor to non-About pages, and criterion 6 requires a verdict before acceptance.
- `b05938673`: `Test-Change: .claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts is new: rule-statement agreement between the shared rule file, quickref, verify.md and repair-paragraphs.md (brief criterion 7)`. New file, no old expectation removed. Criterion 7 is the correct source. Its coverage defect is F4.
- `82124dd3a`: `Test-Change: .claude/skills/write-satellite-content/test/content-batch-negative.test.ts the full-lane case now runs verify twice and writes a pass verdict bound to the collected evidence — brief criterion 4 makes the bound verdict mandatory on accept`. The stated behavior is authorized by brief criterion 6. The trailer's criterion number is inaccurate, but the clean-verify fixture correction has a real source.
- `82124dd3a`: `Test-Change: .claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts same two-run verdict wrapper in the AC5.1/AC5.3 clean path — brief criterion 4`. Same judgment: brief criterion 6 authorizes the change.
- `82124dd3a`: `Test-Change: .claude/skills/dev-render-satellite/test/chrome-copy-e2e-run.ts runVerify gains the verdict bind-and-rerun path — brief criterion 4`. Same judgment: brief criterion 6 authorizes the change.

No other old test file changed without a trailer.

## Operator actions

None.

## Nits

None. The four Fixes above block the verdict. No reusable Nit requires a lesson entry.

## check.repair — 2026-10-26

Entry head: `82124dd3af94679c8ebfe5a3ff3d02c7ea23e657`.
Repair head: `e120befdec53d9e390ff00ea9e6f15d04408972e`.
Base remains `142f61e9e6a3bc75c9e0b5a97a49987c3348ecd8`.

Read both initial reviews. A/F1 and B/F1 describe the same defect and share one repair. Implemented the four product fixes in separate commits, each preceded by its own committed red reproduction. B added only those reproduction tests and changed no existing assertion or fixture.

### Repairs and evidence

- F1 (also A/F1): reproduction `6d981069e`, product fix `f76d4cfb8`. The serialized page evidence now includes the complete body's sha256, so middle-copy changes stale verdicts for affected sites and read-only peers. Verify instructions list the field. The regression failed before the fix and passed after. The original planned `copy verdict gate` proof also passed after the fix.
  - `check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1793038599016-740684.log`
  - `check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1793038609186-743519.log`
- F2: reproduction `d473c420f`, product fix `08ccd7f10`. Removed the word-count cutoff and its now-unused special repeat marks. Authored sentences of every length participate in the same comparison. The short-repeat regression failed before the fix and passed after. The original planned non-About authored-repeat proof passed too. Old plan note N3 no longer describes the repaired implementation.
  - `check repair-b-f2-red: 1 implementation/check-repair-b-f2-red-1793038640293-752835.log`
  - `check repair-b-f2-green: 0 implementation/check-repair-b-f2-green-1793038653631-756469.log`
- F3: reproduction `1f3e41bf8`, product fix `94a2a5c13`. Exemption passages use the existing sentence extractor before normalization, matching body sentence comparison. The bound two-sentence factual passage failed before the fix and passed after. The product repair is implemented, but acceptance under A's planned C2 proof remains pending the fixture correction handed to A below. B's own passing reproduction does not replace that planned proof.
  - `check repair-b-f3-red: 1 implementation/check-repair-b-f3-red-1793038671822-763073.log`
  - `check repair-b-f3-green: 0 implementation/check-repair-b-f3-green-1793038673289-764045.log`
- F4: reproduction `e02368954`, product commits `c0b8ef268`, `174986b29`, `e120befde`. Final implementation is one `kit.contracts` entry pointing at the canonical shared rule. The existing context builder injects it for the parent and batch writer without new loading machinery or inventory changes. The actual article-writer prompt now includes every rule and exemption. The original four planned agreement cases also pass.
  - `check repair-b-f4-red: 1 implementation/check-repair-b-f4-red-1793038702769-774316.log`
  - `check repair-b-rule-final: 0 implementation/check-repair-b-rule-final-1793038899543-827137.log` — 5 pass, 0 fail.

Every cited log in this repair entry was read back using `akrogon log`; relative log paths are under this leaf. Each reproduction commit carries a `Test-Change` trailer citing its review finding, realistic flow and brief criterion. No earlier test expectation was changed. No design decision, live grant or external action was widened.

### Verification

The original plan commands for C1–C6 were rerun with their exact `--isolate` and `-t` arguments:

- `check repair-b-c1: 0 implementation/check-repair-b-c1-1793038745197-785373.log`
- `check repair-b-c2: 1 implementation/check-repair-b-c2-1793038745201-785376.log`
- `check repair-b-c3: 0 implementation/check-repair-b-c3-1793038745152-785375.log`
- `check repair-b-c4: 0 implementation/check-repair-b-c4-1793038745213-785374.log`
- `check repair-b-c5: 0 implementation/check-repair-b-c5-1793038745197-785385.log`
- `check repair-b-c6: 0 implementation/check-repair-b-c6-1793038745180-785377.log`

C7's exact planned command is the unfiltered agreement file, latest result `repair-b-rule-final` above. The later SKILL.md edits affect context injection, not page comparison; C7 was rerun after the final edit. No verify-network test, helper, body-comparison code or fixture changed after the C1–C6 runs.

The full verify-network file is **61 pass / 6 fail**:
`check repair-b-all-copy: 1 implementation/check-repair-b-all-copy-1793038714204-777092.log`.
All three new verify reproductions pass in that full run. The six failures come from pre-existing fixture prose now correctly participating in F2's floor. They are causal to the leaf, not known-red or inconsistent failures.

Previously affected integration proofs remain green:
- `check repair-b-batch-negative: 0 implementation/check-repair-b-batch-negative-1793038772805-796146.log` — 5 pass.
- `check repair-b-readable-links: 0 implementation/check-repair-b-readable-links-1793038772771-796145.log` — 10 pass.
- `check repair-b-chrome-e2e: 0 implementation/check-repair-b-chrome-e2e-1793038784377-796147.log` — 1 pass.

The first configured verification at `c0b8ef268` was red because the provisional required-library declaration lacked its loading metadata:
`verify cheap: 1 implementation/check-cheap-1793038769433-787633.log`.
A later inventory check exposed the extra target declarations that approach would require:
`check repair-b-context-coverage-before: 1 implementation/check-repair-b-context-coverage-before-1793038872436-824410.log`.
Both were resolved by replacing that approach with the existing `kit.contracts` injection. No inventory file was edited.
`check repair-b-context-coverage-final: 0 implementation/check-repair-b-context-coverage-final-1793038899340-827049.log` proves the existing coverage remains valid.

Final `akrogon verify` on committed `e120befdec53d9e390ff00ea9e6f15d04408972e` is green:
`verify cheap: 0 implementation/check-cheap-1793038919514-827373.log`.
This is the configured checks receipt, not a claim that the separately run verify-network file is green. No merge_checks were run.

### Handed to A

- H1, F2 and F3/C2: correct the existing test fixtures or expectations in `test/verify-network.test.ts` for the six cases below, preserving their original hub, client-link and chrome checks. Exception: check.repair reserves correction of existing test expectations to A. The real source for correction is brief criterion 1, which includes short authored prose. Identical unmarked `intro notes.`, `intro paragraph one.` and `middle paragraph two.` are now correctly copy findings. C2 needs distinct ancillary openings so the allowed factual repeat is the behavior under test. Existing `bun:test`, `runVerify`, `writePage` and fixture helpers already support these corrections. Rerun the unchanged planned C2 command and the full file after correction. F3's planned acceptance stays open until C2 passes.
- H2, F3/C2 quotation proof: add the missing independent quotation-only fixture using existing `writeEvidence(..., {quotations:[...]})`, a body actually containing that quotation and distinct ancillary prose. The current committed case's quotation is absent from its body and its repeated falls sentence is already exempt through `topic_bindings`. Exception: a criterion missing only a case runnable by the existing tools is handed to A. No new runner or live action is required.

The six cases for H1, all named in `repair-b-all-copy`:

- T1: `an added child flags the parent hub and the repair brief lists current sitemap children` — repeated fixture prose adds a copy repair and a subsequent repair-limit halt on rerun.
- T2: `D10.1 authored client-link checks follow site_placement: home, rank and footer sites pass clean` — shared fixture bodies add paragraph repairs to a previously clean run.
- T3: `D10.3 authored-link negatives: extra body link, client citation, link-less home, second rank item` — shared fixture bodies add a sixth repair unit.
- T4: `chrome gate: four sites sharing only not_found.body flag it, repair rewrites just that field` — shared page bodies add four page repairs alongside four chrome repairs.
- T5: `chrome gate: sites sharing only short labels produce no chrome_copy_repeat items` — shared page bodies add three copy repairs, despite no chrome collision.
- T6: `copy exemptions: a repeated verified quotation or required factual passage emits no repair; a topic-term-only repeat does` — the unmarked shared opening `intro notes.` produces the two repairs, not the exempt factual passage.

No operator actions remain. No reusable Nit is held by B. The worktree is clean at the repair head. Route to `check.fix` for H1/H2, not merge.

## check.review re-check — 2026-10-26

Verdict: **ready**.

Base: `142f61e9e6a3bc75c9e0b5a97a49987c3348ecd8`.
Prior reviewed head: `82124dd3af94679c8ebfe5a3ff3d02c7ea23e657`.
B's repair handoff head: `e120befdec53d9e390ff00ea9e6f15d04408972e`.
Reviewed head: `8386179c24ecf8e1596baef53c7f67fae0be75e7`.

Reviewed the repair diff only. A's check.fix adds one test-fixture commit after B's recorded repair head and changes no product code. No branch refresh or rebase is recorded, and the merge-base remains the prior base, so no range-diff is required.

### Findings resolved

- F1 (also A/F1): complete body hashes remain in collected evidence for affected pages and read-only peers. The middle-paragraph regression and original verdict-gate case pass in the latest full test run.
- F2: the length exemption remains removed. The short authored-repeat regression and original non-About repeat case pass. H1 is resolved: all six affected hub, client-link, chrome and exemption cases now pass with distinct ancillary fixture prose.
- F3: factual exemption passages still use the same sentence extraction as body prose. The multi-sentence passage regression and A's unchanged planned C2 command both pass. H2 is resolved: the quotation now appears in the body, differs from the separately bound factual passage, and is present only in `quotations`. The factual binding cannot mask a broken quotation exemption.
- F4: `kit.contracts` still points at the canonical shared rule, and the actual-writer agreement regression is unchanged from B's passing proof. A changed no instruction, injection or agreement-test input.

The six fixture repairs preserve their existing assertions and real verify/repair consumers. The helpers vary prose by site and slug and keep client links and hub-child links in the bodies, so their original link/hub/chrome failures remain detectable. No expected repair count, routing assertion or past-regression case was removed or weakened. No new defect was introduced by the repair.

### Evidence

Read back with `akrogon log`:

- `check h1-current: 1 implementation/check-h1-current-1793039063576-937246.log` — before A's correction, 61 pass / 6 fail, matching the handoff.
- `check h1-rerun: 0 implementation/check-h1-rerun-1793039244773-1063209.log` — `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts`, 67 pass / 0 fail. Includes all six repaired cases and the body-binding, short-repeat and factual-passage regressions.
- `check h1-c2-planned: 0 implementation/check-h1-c2-planned-1793039252865-1063997.log` — exact planned `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "copy exemptions"`, 1 pass / 0 fail.
- `verify cheap: 0 implementation/check-cheap-1793039271372-1064188.log` — the report records `akrogon verify` green on reviewed head `8386179c24ecf8e1596baef53c7f67fae0be75e7`; the kept output confirms complete configured scans, contracts, typechecks and tests with no failed command.

The test file's latest saved timestamp is 18:27:21.974 UTC. The full-file proof starts at 18:27:24.773, the C2 proof at 18:27:32.865, and the configured verification follows the committed head. These runs cover the final saved test and helpers. No planned test, runner configuration, skip or filter was changed. No proof-command correction was needed. Retained C7 and integration evidence from check.repair remains valid because their inputs were not changed by A. No suite was rerun in this review without a missing-evidence reason.

### Additional Test-Change trailers

The initial-review trailer judgments above remain in force. These trailers were added in the repair diff, all in the final trailer block and all on files matched by the installed `src/test-files.ts` rule:

- `6d981069e`: `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts review A/F1 and B/F1 trace the paragraph repair loop changing middle copy while extracts remain identical, violating brief criterion 6`. Valid reproduction source, adds the missing body-freshness case.
- `d473c420f`: `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts review B/F2 and brief criterion 1 require repeated authored article sentences to route repairs without a word-count exemption`. Valid source, adds the short authored-repeat case.
- `1f3e41bf8`: `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts review B/F3 traces topic_bindings passages accepted by assertTopicBindings to false copy repairs, violating brief criterion 2`. Valid source, adds the accepted multi-sentence factual-passage case.
- `e02368954`: `Test-Change: .claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts review B/F4 traces a create article through real buildContext without the shared exemptions, violating brief criterion 7`. Valid source, adds agreement verification at the real writer context.
- `8386179c2`: `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts corrects six fixture/expectation cases and adds the quotation-only arm — brief criterion 1 includes short authored prose, so the previously shared sentences are genuine repeats`. Valid source for the six fixture corrections. The quotation case supplies the missing criterion 2 proof and requires no old expectation removal.

No AREA.md or lesson file is changed by the repair. The verify instructions describe the new body hash field, and the writer still receives the canonical rule through kit contracts. No additional documented behavior changed in A's test-only repair.

No open Fix, handoff or operator action remains. No Nit is held by B, so no reusable Nit lesson is required. The live model-judgment limitation remains the design's recorded operator-live proof boundary. Worktree clean at the reviewed head. Request merge.

## merge wake=red — 2026-10-26

Attempt: `af31c545-9aef-472c-9010-0a75a64b16a7`.
Rejected merge run: `f6d7097c-b145-490d-be22-c7ccef8aea2e`.
Prior reviewed base/head: `142f61e9e6a3bc75c9e0b5a97a49987c3348ecd8` / `8386179c24ecf8e1596baef53c7f67fae0be75e7`.
Rebase target: `9a1a71726e53a89bb27b356143702338fcde0011`.
Applied and tested top: `1924e68cf1ea100678e7cf1c7ba8bf70fc4a1049`.
Tested tree: `b3b4258a49607ae7eb4f373f97c0498976442a9b`.

The command already applied this rebase. No fetch, rebase, code edit, commit or push was performed by B. The worktree remains clean at the tested top. B computed `git range-diff 142f61e9e6a3bc75c9e0b5a97a49987c3348ecd8..8386179c24ecf8e1596baef53c7f67fae0be75e7 9a1a71726e53a89bb27b356143702338fcde0011..1924e68cf1ea100678e7cf1c7ba8bf70fc4a1049`: all 15 leaf commits match unchanged.

### Rejected command and evidence

The merge receipt records the exact failing command as `bun run framework:verify`, name `verify`, exit 1. It was launched by `akrogon verify --attempt af31c545-9aef-472c-9010-0a75a64b16a7` on the applied top.

Kept log, read back with `akrogon log`:
`verify verify: 1 implementation/check-verify-1793040785324-1631052.log`.

The complete command ran cheap and core stages. Core failed in the subordinate commands listed below. This is a real integration failure caused by the new verdict gate, so the whole failed command does not meet the unrelated-red retry rule. No configured merge suite was rerun merely to reproduce this already-established failure. No known-red or inconsistent disposition is claimed.

### M1. Four existing verify consumers omit the required copy verdict

The leaf's new acceptance gate correctly returns:

```text
VERIFY_COPY_VERDICT_MISSING: 00-network/copy-verdict.json
Expected: 0
Received: 1
```

These fixtures still expect a one-call clean verification. This is the same integration contract as the earlier clean-fixture corrections, backed by brief criterion 6. Their bodies/evidence assemble and finalize, then their real verify invocation refuses the missing verdict.

Failing subordinate commands, exactly as configured:

- `bun test ./.claude/workspaces/seo/satellite-network/test/`
  - `rework-content-review.test.ts`: `edited body blocks assemble, refreshed evidence converges, finalize and verify pass`, at the final `expectOk(verify, 'verify-network')` near line 380.
- `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests`
  - `client-voice-spine.test.ts`: stage 4 satellite `(e) recorded bodies and evidence assemble, finalize and verify with links and allowlist intact`, near line 1597.
  - Same file: stage 5 satellite `(h) real verify-network.ts exits 0 on the recorded post-review network`, through `expectSatelliteVerifies` near line 1726.
- `bun test ./.claude/skills/arch-plan-satellite-network/test/`
  - `one-client-link-e2e.test.ts`: `one-client-link e2e: six-site network, mixed placements, real verify and audit`. The runner's real verify call at `one-client-link-e2e-runner.ts:573` reports `E2E_FAIL: verify-network exit 1: VERIFY_COPY_VERDICT_MISSING`.

The incidental gate-repairs ENOENT after the missing-verdict halt does not explain the expected-pass failure. The named missing-verdict refusal already establishes the cause.

Hand to A: update these fixture consumers to collect, bind a hand-written verdict to the current evidence and rerun, preserving their existing assembly, link, review and audit assertions. Exception: B corrects no test expectation at merge. This is neither a product-gate relaxation nor a new live proof.

Narrow reproducing commands for A to run on the rejected top before correction, through `akrogon run-check` rather than the whole merge suite:

```bash
bun test --isolate ./.claude/workspaces/seo/satellite-network/test/rework-content-review.test.ts -t "edited body blocks assemble"
bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts -t "recorded bodies and evidence assemble, finalize and verify|real verify-network.ts exits 0 on the recorded post-review network"
bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts
```

### M2. Separate storefront image-evidence mismatch

Failing configured subordinate command:
`bun test ./.claude/skills/test-verify/test/ && bun .claude/skills/test-verify/scripts/test-meta-content-coverage-cases.ts`.

The test `scroll-0 evidence is identical with and without card measurement` fails at `storefront-evidence.test.ts:266`, comparing `b.images` with `a.images`. The kept output shows the gallery image loaded in one run but unobserved in the other:

```text
- "current_src": "/assets/gallery-640w.png", "loaded": true, "state": "loaded"
+ "current_src": "/product", "loaded": false, "state": "unobserved"
```

No test-verify image/capture path is changed by this leaf. This failure is recorded separately and is not waived or attributed to copy review. A should apply the unrelated-red retry/known-red rule if it remains after M1's real integration failures are corrected.

Narrow command:
`bun test --isolate ./.claude/skills/test-verify/test/storefront-evidence.test.ts -t "scroll-0 evidence is identical with and without card measurement"`.

### Ending

The rejected merge command is red for a causal leaf contract change requiring fixture/expectation corrections, which belongs to A. B made no mechanical repair and requested no merge or push. Route to `check.fix` under this attempt. A's report must retain this rejected target/head/run and record its narrow reproductions, corrections and current green proof, as required for a red-merge repair.

## check.review re-check 2 — 2026-10-26

Verdict: **ready**.

Base remains `9a1a71726e53a89bb27b356143702338fcde0011`.
Rejected/applied merge head: `1924e68cf1ea100678e7cf1c7ba8bf70fc4a1049`.
Reviewed repair head: `8bdc72d6053750d65675b536e1860a73dd7fbeda`.
Rejected run/attempt: `f6d7097c-b145-490d-be22-c7ccef8aea2e` / `af31c545-9aef-472c-9010-0a75a64b16a7`.

Scope is the one repair commit after the rebased head B recorded at merge. There is no further branch refresh and the merge-base is unchanged, so no additional range-diff is required. Three test/fixture files changed; no production code changed.

### M1 resolved

The rework consumer, both voice-spine consumers and the six-site link runner now collect evidence, write a hand-written passing verdict bound to that evidence, and rerun the real verifier. Existing assembly, body-evidence, review, link-placement, repair and audit assertions remain. Non-copy-verdict errors still fail, and the final verification result is still checked. No unit under test is mocked and no content or recorded expectation was relaxed.

The report records the rejected `bun run framework:verify` command, its `VERIFY_COPY_VERDICT_MISSING` output, rejected base/head, narrow reproductions and repaired base/head. B read the following kept red/green logs with `akrogon log`:

- `check m1-rework: 1 implementation/check-m1-rework-1793041050038-1952269.log` — one selected case fails on the rejected head.
- `check m1-voice-spine: 1 implementation/check-m1-voice-spine-1793041055937-1952825.log` — both selected cases fail on the rejected head.
- `check m1-one-client-link: 1 implementation/check-m1-one-client-link-1793041076327-1953701.log` — the real six-site runner fails on the rejected head.
- `check m1-rework-green: 0 implementation/check-m1-rework-green-1793041222611-1998864.log` — complete file, 3 pass / 0 fail.
- `check m1-voice-spine-green: 0 implementation/check-m1-voice-spine-green-1793041230728-2000092.log` — complete file, 185 pass / 0 fail, including both rejected consumers.
- `check m1-one-client-link-green: 0 implementation/check-m1-one-client-link-green-1793041245395-2002668.log` — exact unfiltered one-client-link test command, 1 pass / 0 fail.

The report associates its narrowed reproductions with green results whose rework/voice logs actually run their complete files. To verify the exact stated selectors as well, B ran these commands on reviewed head `8bdc72d6053750d65675b536e1860a73dd7fbeda`, base `9a1a71726e53a89bb27b356143702338fcde0011`, after the configured locked dependency setup:

```bash
bun test --isolate ./.claude/workspaces/seo/satellite-network/test/rework-content-review.test.ts -t "edited body blocks assemble"
bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts -t "recorded bodies and evidence assemble, finalize and verify|real verify-network.ts exits 0 on the recorded post-review network"
```

Results, read back with `akrogon log`:

- `check recheck2-b-rework-narrow: 0 implementation/check-recheck2-b-rework-narrow-1793041395312-2046127.log` — 1 pass, 2 filtered, 0 fail.
- `check recheck2-b-voice-narrow: 0 implementation/check-recheck2-b-voice-narrow-1793041397547-2046126.log` — 2 pass, 183 filtered, 0 fail.

Thus the rejected cases pass both in complete files and under the original narrow selectors. Their final saved file timestamps precede A's green runs. No later fixture/helper change makes that evidence stale. No proof-command correction, test skip or disabled runner is involved.

### M2 disposition

B reread the rejected merge log `implementation/check-verify-1793040785324-1631052.log`, which contains the real storefront `scroll-0 evidence is identical with and without card measurement` failure. The image/capture inputs remain untouched.

A's unchanged-head narrow retry is green:
`check m2-storefront: 0 implementation/check-m2-storefront-1793041104047-1959146.log`, 1 pass / 0 fail, read back with `akrogon log`. Its command is `bun test --isolate ./.claude/skills/test-verify/test/storefront-evidence.test.ts -t "scroll-0 evidence is identical with and without card measurement"`.

Record M2 as **inconsistent**, retaining both the original red and retry green. The evidence does not establish a repaired image/capture defect, and no such repair is claimed. The next merge turn still runs its configured full verification.

### Checks and trailer judgment

`akrogon verify` is recorded green on reviewed head:
`verify cheap: 0 implementation/check-cheap-1793041272392-2007015.log`.
B read its kept output and confirmed configured scans, contracts, typechecks and tests complete without a failed command. This is a leaf-check receipt, not a green full-merge receipt.

Commit `8bdc72d60` carries all required final-block trailers for its three existing test paths, judged against brief criterion 6:

- `Test-Change: .claude/workspaces/seo/satellite-network/test/rework-content-review.test.ts verify call gains the collect/verdict/rerun path — brief criterion 6 requires a bound verdict for acceptance`. Valid source for adapting the clean verification fixture.
- `Test-Change: .claude/hooks/tests/client-voice-spine.test.ts both verify calls route through a new expectVerified helper doing the same — brief criterion 6`. Valid source, with all original downstream assertions retained.
- `Test-Change: .claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts verify step binds a hand-written pass verdict on a MISSING/STALE collect exit — brief criterion 6`. Valid source. The code also handles INVALID consistently with earlier fixture wrappers; this adds no production fallback.

F1–F4 and H1/H2 remain resolved; their implementation and criterion-proof inputs were not changed by this repair. No new defect was introduced. No AREA.md, lesson or instruction file changed. The live verify procedure was reopened and still describes collect, judgment, bound verdict and rerun. No documented product behavior changed in this test-only repair.

No open Fix or operator action remains. B holds no Nit requiring a lesson entry. Worktree clean at the reviewed head. Request merge.

## merge attempt 2 — 2026-10-26

Attempt: `f71a7186-1156-45f8-9920-b331d69e2622`.
Base/rebase target: `9a1a71726e53a89bb27b356143702338fcde0011`.
Reviewed and applied top: `8bdc72d6053750d65675b536e1860a73dd7fbeda`.
Tree: `c7e9d489dd00b9aed5bec6ba7a4ebbf509cffd90`.
Initial red merge run: `ca801b13-b218-4b08-a3d1-3cfd15416759`.

The initial receipt records `bun run framework:verify`, name `verify`, exit 1:
`verify verify: 1 implementation/check-verify-1793041834817-2078064.log`.
B read it with `akrogon log`. The only failing test is `an ignored freeze output can be corrected and retried without a partial freeze` in `dev-render-satellite/test/freeze-renderer.test.ts`: it exceeded its 120000ms timeout (reported duration 141989.35ms). The rendered-test unit reports 1166 pass / 1 fail.

B traced that case through its real git archive, renderer freeze and expectation-recording subprocesses. The leaf changes neither that test nor the freeze/renderer implementation or inputs it asserts. No plausible causal change in the leaf explains this timeout. The verdict-dependent consumers that failed the prior merge all pass in this initial run.

Under the unrelated-red rule, B started one full `akrogon verify --attempt f71a7186-1156-45f8-9920-b331d69e2622` rerun on the unchanged top. No code edit, commit, fetch, rebase or push was performed. The completion owner's ISSUE.md and all four leaf briefs were gathered while the rerun runs. The rerun outcome is recorded below when complete.

### Unchanged-head retry red

The full retry finished red as run `4056e549-1e9c-4f40-9140-fc1eadd5ca81` on the same head/tree. Its only failure is again `an ignored freeze output can be corrected and retried without a partial freeze`, reported at 129155.35ms against a 120000ms test timeout. The `test:render-satellite` unit again reports 1166 pass / 1 fail.

Exact failing command remains `bun run framework:verify`:
`verify verify: 1 implementation/check-verify-1793042365108-2325138.log`, read back with `akrogon log`.

B then started the required `akrogon verify --attempt f71a7186-1156-45f8-9920-b331d69e2622 --known-red` comparison on unchanged head `8bdc72d6053750d65675b536e1860a73dd7fbeda`. No repair or state move has been made while that comparison runs.

### Known-red result and handoff

`akrogon verify --attempt f71a7186-1156-45f8-9920-b331d69e2622 --known-red` finished **exit 1**, printing `verify known-red 8bdc72d6053750d65675b536e1860a73dd7fbeda: fail`.

Comparison run `30ecbb55-e267-4690-a773-e55c7dc07b27` compares red head run `4056e549-1e9c-4f40-9140-fc1eadd5ca81` with base `9a1a71726e53a89bb27b356143702338fcde0011`. The base command `bun run framework:verify` is green and reused from completed merge receipt `2b2b26f7-fa92-4719-b7bb-7c36815457be`.

B read both command logs for runner completeness and causal fit:

- Head: `verify verify: 1 implementation/check-verify-1793042365108-2325138.log`. The actual freeze test name is present and times out after its 120000ms limit, reported duration 129155.35ms.
- Base: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-generated-design/site-design-contract/implementation/check-verify-1793040426885-1361691.log`. The same real test is present and **passes**, reported duration 104439.67ms.

Both runners reached the relevant test. The base does not share the head's failure, so this is not an accepted known-red result. B's judgment agrees with the comparison's failing exit. The image-evidence mismatch and missing-verdict cases do not recur in these head runs; the sole remaining red is the freeze timeout.

### M3. Renderer-freeze verification timeout blocks merge

Exact failed merge command, on both initial and retry runs:
`bun run framework:verify`.

Exact failed subordinate command from package.json:
`bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/`.

Observed failure:

```text
(fail) an ignored freeze output can be corrected and retried without a partial freeze
^ this test timed out after 120000ms.
```

Rejected head/top: `8bdc72d6053750d65675b536e1860a73dd7fbeda`.
Rejected base/rebase target: `9a1a71726e53a89bb27b356143702338fcde0011`.
Initial and retry run IDs: `ca801b13-b218-4b08-a3d1-3cfd15416759`, `4056e549-1e9c-4f40-9140-fc1eadd5ca81`.

No product defect or precise cause of the elapsed-time difference has been established. The configured merge check nevertheless remains red and cannot be waived. B made no code change or expectation/budget correction. This is not a mechanical generator, lint, schema or version repair B can apply at merge.

Hand to A: reproduce and resolve M3 while preserving the ignored-output refusal, successful retry, frozen-version refusal and cleanup assertions. Begin with the actual single-file boundary using the configured flags:

```bash
bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/freeze-renderer.test.ts
```

If that isolated case passes, use the configured `test:render-satellite` command above to retain the concurrency context. Reproduce through `akrogon run-check`, not the whole merge suite. A needed proof-command correction belongs to A under the plan.synthesis equivalence guard, preserving the same cases and a deliberate break that still fails. A's report must retain these rejected base/head/run IDs, the reproducing command and output, and corrected-command or repair evidence as appropriate.

The branch is unchanged and clean. No `merged --check` or push was attempted. Route to `check.fix` under attempt `f71a7186-1156-45f8-9920-b331d69e2622`.

## check.review re-check 3 — 2026-10-26

Verdict: **fix** — F5, verification evidence for M3.

Base: `9a1a71726e53a89bb27b356143702338fcde0011`.
Rejected and prior reviewed head: `8bdc72d6053750d65675b536e1860a73dd7fbeda`.
Reviewed repair head: `be49704d11a5db88e4ce5ce15961a132f121659a`.

Reviewed only the M3 repair diff. There is no branch refresh; the merge-base remains unchanged. The one commit changes the freeze test's outer timeout from 120000 to 300000 milliseconds and adds an explanation. All assertions, the three real freeze calls, their 90000ms per-process limits, and fixture cleanup remain unchanged. No product defect was found in that change.

### F5. M3's passing proof runs use a different runtime from the rejected merge

Actual source: configured merge verification runs the project's pinned Bun 1.4.3 canary, enforced by `.claude/hooks/scripts/verify-bun-pin.ts`. The freeze test launches its real freezer subprocesses through `process.execPath`, so its runtime is also an input to the behavior and duration under test. The rejected pinned-runtime merge runs timed this case out twice.

The repair report's passing single-file runs use global Bun 1.4.4. Its broader renderer run is also on Bun 1.4.4 and exits 1 with nine real test failures, including explicit refusals that frozen renderer expectations support Bun 1.4.3. Calling those results environment-only does not supply a successful proof under the configured runtime or a recorded proof-command correction.

Consequence: the current passing evidence does not exercise M3's repaired case with the runtime used by the failed merge. The broader validation is still red and has neither the retry/known-red disposition nor a corrected-run equivalence record. This is a material verification gap in the repair, not a new asserted product defect.

Required correction: A should use the repository's configured/pinned runner for the same freeze case or renderer unit, and record the old and corrected invocation, runtime reason, same-case coverage and the plan.synthesis equivalence guard. Keep all existing freeze assertions and subprocess limits. No production change or new proof machinery is requested. Proof-command corrections belong to A under check.repair's exception.

### Evidence read back

- `check m3-freeze-file: 0 implementation/check-m3-freeze-file-1793042586535-2661345.log`: Bun 1.4.4, original single-file case passes at 15249.25ms.
- `check m3-freeze-after: 0 implementation/check-m3-freeze-after-1793043194918-3020772.log`: Bun 1.4.4, repaired single-file case passes at 9770.39ms.
- `check m3-render-suite-long: 1 implementation/check-m3-render-suite-long-1793043125119-2862024.log`: Bun 1.4.4, 1158 pass / 9 fail. The freeze case passes at 91797.77ms, but this run precedes the final saved timeout change at 19:33:03.356 UTC and is not a current green unit run.
- `verify cheap: 0 implementation/check-cheap-1793043227550-3024209.log`: configured leaf checks pass on `be49704d11a5db88e4ce5ce15961a132f121659a`. Those checks do not run the freeze test and cannot replace its repaired-head proof.

The renderer-unit log explicitly reports:

```text
bun test v1.4.4 (38afee6c8) 4x PARALLEL
PhotoGateHalt: renderer 1.9.1 has no expectations on Bun 1.4.4 (tested: 1.4.3)
1158 pass
9 fail
```

The report retains the rejected merge command, failure output, base/head and run IDs, and describes the narrow rerun command and repaired base/head. The remaining gap is the successful corrected-run evidence and its equivalence record. B did not repeatedly run a command already proven to use an unsupported runtime, or perform the proof-command correction reserved to A.

### Trailer and scope judgment

Commit `be49704d1` carries:

`Test-Change: .claude/skills/dev-render-satellite/test/freeze-renderer.test.ts outer timeout 120s to 300s so the configured suite stops timing out the same passing work — red merge run evidence on leaf head (real source: merge receipt check-verify-1793042365108)`.

The cited real merge run authorizes adjusting the outer test budget, and no functional assertion was removed. The trailer is valid. Acceptance still requires F5's verification correction.

No AREA.md, lesson or product instruction changed. The freezer's live source documentation was reopened; its bundle/expectation-recording behavior is unchanged. F1–F4, H1/H2 and M1 remain resolved. M2 retains its prior inconsistent disposition. M3 remains pending because F5 is open. No operator action or separate Nit is held by B. Worktree clean at the reviewed head. Request check.repair.

## check.repair 2 — 2026-10-26

Entry and handoff head: `be49704d11a5db88e4ce5ce15961a132f121659a`.
Base: `9a1a71726e53a89bb27b356143702338fcde0011`.

Read the latest re-check and implementation report. F5 is the only open Fix. It requires a proof-command correction and its verification record, which check.repair explicitly reserves to A. No product, test or design edit is needed from B, and no new machinery, operator permission or live action is missing. B made no code change or commit.

`akrogon verify` returned exit 0, reusing current leaf-check receipt `8e94e225-41d4-46d6-bb26-adb0572e73e2` for unchanged tree `f223a7ae82c13a3cc7de8152c8c18593501da5ff`. This preserves the existing green configured checks. It does not replace F5's missing pinned-runtime freeze proof. No unchanged criterion proof or unsupported-runtime unit was rerun.

### Handed to A

- F5: exception — needed proof-command correction under plan-issue plan.synthesis. Replace the global-Bun 1.4.4 proof invocation with the existing repository/pinned runner for the same M3 freeze case or renderer unit. Record old/new invocation, runtime identity and reason, same tests/cases, and deliberate-break evidence under the equivalence guard. Record a green run after the latest saved timeout repair on head `be49704d11a5db88e4ce5ce15961a132f121659a`, base `9a1a71726e53a89bb27b356143702338fcde0011`. Retain the original rejected merge command/output and head/base already in the report. Keep every freeze assertion, all three real calls and the 90000ms subprocess limits. The prior Bun 1.4.4 renderer-unit run's nine failures must not be represented as a green configured-runtime result.

No other Fix, operator action or Nit is open. Route to `check.fix` for A's proof correction.

## check.review re-check 4 — 2026-10-26

Verdict: **ready**.

Reviewed head remains `be49704d11a5db88e4ce5ce15961a132f121659a`, base `9a1a71726e53a89bb27b356143702338fcde0011`. No code, test, fixture, runner configuration or branch ancestry changed since re-check 3. This pass reviews A's F5 proof-command correction and fresh evidence only. No range-diff or additional Test-Change trailer is required.

### F5 resolved

The report now records the old global-Bun invocation, corrected invocation, runtime reason and equivalence evidence. The corrected renderer-unit proof is:

```bash
env PATH="$(pwd)/node_modules/.bin:$PATH" node_modules/.bin/bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/
```

The explicit binary and PATH ensure both the test runner and nested PATH-based Bun spawns use the same pinned canary as configured merge verification. Test scope, parallelism, timeout flags, real consumers and all 1167 cases remain. No unsupported-runtime renderer run is represented as successful proof.

B read the following kept logs with `akrogon log`:

- `check m3-freeze-pinned: 0 implementation/check-m3-freeze-pinned-1793043682522-3087692.log`: `bun test v1.4.3-canary.1 (620b50f6a) 4x PARALLEL`, freeze case passes at 48615.49ms.
- `check m3-render-suite-pinned-path: 0 implementation/check-m3-render-suite-pinned-path-1793044126115-3206748.log`: the same pinned runtime, **1167 pass / 0 fail** across 37 files in 206.32s. The freeze case passes at 16725.59ms. This observed duration supersedes the report's approximate “~6s” description; the result is unambiguous.
- `check m3-freeze-pinned-120s: 0 implementation/check-m3-freeze-pinned-120s-1793043707087-3101053.log`: the solo old-budget control passes at 13835.18ms. It is not red evidence and is not treated as such.

Equivalence is accepted at the functional boundary: the same cases run under the intended runtime, including deliberate ignored-output and already-frozen inputs that must return nonzero, successful retry, unchanged frozen bytes and cleanup. Their status/content assertions and the three 90000ms subprocess limits remain intact. The earlier rejected pinned-runtime merge logs retain the actual red budget violation under suite load; the passing solo 120s control does not erase that evidence or establish a new red.

The final test file is restored to its committed 300000ms budget and the worktree is clean. Its final saved timestamp, 19:45:09.641 UTC, precedes the corrected unit run. The green proof therefore exercises the final saved test and helpers. No test or input changed afterward.

### M3 and remaining state

M3's timeout repair now has a passing proof under the configured runtime. F5 and M3 are resolved. The earlier red-merge command, base/head, run IDs and output remain in the report, together with the repaired base/head and corrected command/results. No product-code repair is being claimed.

The current leaf-check receipt `8e94e225-41d4-46d6-bb26-adb0572e73e2` remains green for unchanged tree `f223a7ae82c13a3cc7de8152c8c18593501da5ff`. It was not substituted for the renderer proof above. The next merge turn must still obtain its own full-merge receipt.

F1–F4, H1/H2 and M1 remain resolved. M2 retains its recorded inconsistent disposition. No new defect, open Fix, operator action or Nit remains. No AREA.md, lesson or product documentation changed in this report-only correction. Earlier trailer judgments remain valid. Request merge.

## merge solo attempt 3 — 2026-10-26

Attempt: `e7f40d66-252b-44e9-9856-953aa6b05100`.
Prior reviewed base/head: `9a1a71726e53a89bb27b356143702338fcde0011` / `be49704d11a5db88e4ce5ce15961a132f121659a`.
Fetched rebase target: `92702840eeb64e09b7a9e495794c41f131d338ed` (`origin/main`).
Resolved head: `553e7989612e6d461b2115465f4cbcdf786675d9`.

B fetched origin and rebased the existing leaf branch. The sole conflict was in `client-voice-spine.test.ts`: main moved post-review verification inside an untouched/compatibility loop. Resolution retains main's original-capture refusal assertions and compatibility path, then applies this leaf's `expectVerified` helper only where that compatibility path previously expected a clean verification. The duplicated out-of-loop block from the old leaf context was discarded. No assertion, fixture, recorded output or product expectation was corrected by B.

Before checks, B computed `git range-diff 9a1a71726e53a89bb27b356143702338fcde0011..be49704d11a5db88e4ce5ce15961a132f121659a 92702840eeb64e09b7a9e495794c41f131d338ed..553e7989612e6d461b2115465f4cbcdf786675d9`. The range retains all 17 leaf commits. Two changed entries differ only in surrounding context from main's voice/brief helpers; the remaining changed entry is the recorded conflict adaptation. The test-change trailers survive the rebase.

Kept outputs:
- `check merge3-b-rebase: 1 implementation/check-merge3-b-rebase-1793045191924-3845976.log` — stops at the one conflict.
- `check merge3-b-resolve: 0 implementation/check-merge3-b-resolve-1793045217604-3850928.log` — rebase completes.
- `check merge3-b-range-diff: 0 implementation/check-merge3-b-range-diff-1793045244400-3855342.log` — range comparison, resolved head and clean status.
- `check merge3-b-retired-lessons: 0 implementation/check-merge3-b-retired-lessons-1793045244066-3855243.log` — installed retirement helper prints `none`, so no retirement commit is needed.

Worktree clean at the resolved head. B now runs `akrogon verify --attempt e7f40d66-252b-44e9-9856-953aa6b05100` on that head.

### Merge attempt e7f40d66: repeated red, base comparison, Fixes

Rebased head `553e7989612e6d461b2115465f4cbcdf786675d9` on target `92702840eeb64e09b7a9e495794c41f131d338ed`. Exact check command on both head runs: `bun run framework:verify`, invoked only through `akrogon verify --attempt e7f40d66-252b-44e9-9856-953aa6b05100`. Both returned exit 1 on the unchanged head.

First run `48f64b01-0009-440b-8950-f03a8adc1bbc`: `implementation/check-verify-1793045756507-3860475.log`. Hook runner completed with 4570 pass / 3 fail: effective-phases setup/teardown timed out at 37.316s; research `print-plan builds the recorded research inputs before planning` timed out at 300.035s (subprocess exit null); default-root effort-guard execution reached its 280s subprocess timeout (status null).

Retry `4fbfbaf3-7d68-483f-82eb-ad6e033e0513`: `implementation/check-verify-1793046305372-4129118.log`. Hook runner completed 4572/1, meta-content coverage 67/2, satellite network 136/1. Research print-plan and effort-guard passed on retry. Both full renderer runs passed 1167/0, including the repaired ignored-freeze-output test at 209.201s and 214.956s. Both full logs were read with `akrogon log`.

`akrogon verify --attempt e7f40d66-252b-44e9-9856-953aa6b05100 --known-red` exited 1: `verify known-red 553e7989612e6d461b2115465f4cbcdf786675d9: fail`. Base comparison run `396bcea4-4421-4cd2-9c9b-037ce8c99d92` compared the retry against base `92702840eeb64e09b7a9e495794c41f131d338ed`, reusing green receipt `b91a2c48-f885-432e-ad90-e6673ff2df60` for the identical command. Base log `../editorial-direction/implementation/check-verify-1793045046020-3567024.log` was read with `akrogon log`. All affected base runners completed and all named cases passed: parity 18.083s, image evidence, scroll-0 equality 18.779s, effective-phases tests, research print-plan 189.263s, effort-guard 151.025s. A green base does not establish known red. Resource-sensitive failures are plausible, but a leaf regression is not proven.

Fixes before the next merge attempt:

- M4: `hooks:selftest` repeats the `hook-state.test.ts` effective-phases setup timeout on both head runs (37.316s, 35.773s). Setup at lines 960-974 copies global, extensions, schemas, skills and workflow trees. Reproduce the narrow failing setup, identify the slow work, and preserve phase-transition assertions. Research print-plan and effort-guard failures are inconsistent across these two runs.
- M5: `test:meta-content-coverage` on retry fails `storefront-evidence.test.ts:173` with `srcset image not recorded`, and :266 with unequal scroll-0 evidence with/without card measurement. Both pass on the first head run and base. Investigate the narrow storefront-evidence runner and actual evidence. Do not change expected image or equality behavior merely to pass.
- M6: `test:satellite-network` on retry times out in `body-binding.test.ts:348`, `assemble parity (criterion 4) > assembled pages and evidence drafts are byte-identical to the pre-extraction assembler`, at 70.911s against a 60s budget. It passes on the first head run and base. Reproduce through the narrow parity test and preserve byte-equality proof. No expected body/evidence correction is authorized by this finding.

A reproduces narrow failing units via `akrogon run-check` with the repository's pinned Bun and PATH. The whole merge command runs only through `akrogon verify`. No code, test expectation, or proof command was changed by B in this pass. Existing copy-verdict consumers and both true sides of the rebase conflict passed integration coverage.

Evidence:
- `check merge3-b-red-evidence: 0 implementation/check-merge3-b-red-evidence-1793045777933-4125869.log`
- `check merge3-b-red-cause: 0 implementation/check-merge3-b-red-cause-1793045786962-4127036.log`
- `check merge3-b-retry-evidence: 0 implementation/check-merge3-b-retry-evidence-1793046312376-187827.log`
- `check merge3-b-base-comparison: 0 implementation/check-merge3-b-base-comparison-1793046348585-193984.log`

Phase call `akrogon phase network-copy-review check.fix --slot B --attempt e7f40d66-252b-44e9-9856-953aa6b05100` succeeded: `moved check.fix`. Evidence: `check merge3-b-return-to-a: 0 implementation/check-merge3-b-return-to-a-1793046392449-202215.log`. No merge or push was attempted. Worktree was clean after rebase/checks.

## check.review re-check 5 — 2026-10-26

Verdict: **ready**.

Base `92702840eeb64e09b7a9e495794c41f131d338ed`; prior reviewed/rejected merge head `553e7989612e6d461b2115465f4cbcdf786675d9`; reviewed repair head `b9071fb75d15355a5ed600cc3cbee5eb50d5aabb`. Reviewed only the single added repair commit. No branch refresh occurred, so no new range-diff is needed. The worktree is clean and `git diff --check` passes.

### M4 resolved: fixture setup preserves the tested contract

The repair replaces the effective-phases setup's full skills-tree copy with copying only each SKILL.md, retaining workspaces/global, extensions, schemas and workflow. Traced live `skill-registry.ts:106-124,275-325`: registry discovery and parsing consume SKILL.md files. The setup retains the skill metadata the checkpoint/phase resolver requires. Module imports continue to use the unchanged source modules. Every phase-transition, gate-clearance, lock and state-scoping assertion in the file is unchanged. No case, timeout, runner flag or expectation was removed or weakened.

The real rejected full checks provide the before-repair red evidence (37.316s / 35.773s setup timeouts); the isolated old setup passed in 10.11s, so it is not represented as a narrow red reproduction. This is a test-fixture I/O repair, not a claimed product-code fix. The smaller fixture removes the unnecessary copying responsible for the exhausted setup budget. Full merge concurrency still needs the next turn's verification.

Read with `akrogon log`:
- `check m4-hook-state: 0 implementation/check-m4-hook-state-1793046512055-294546.log`: pinned Bun 1.4.3 canary, 8x parallel, old setup's effective-phases case passes; 1 pass / 33 filtered.
- `check m4-hook-state-narrow: 0 implementation/check-m4-hook-state-narrow-1793046655061-396031.log`: same runtime/parallelism, repaired case passes; 558ms total.
- `check m4-hook-state-full: 0 implementation/check-m4-hook-state-full-1793046666894-397877.log`: same runtime/parallelism, all **34 pass / 0 fail**, 123 assertions, 7.75s. This full-file run follows the final saved test modification at 20:30:51.912 UTC. No test/helper input changed afterward.

### M5 and M6: inconsistent checks, unchanged consumers

M5's unchanged storefront file passes all 9 tests / 146 assertions under pinned Bun: `check m5-storefront: 0 implementation/check-m5-storefront-1793046606760-327036.log`. Both failed image/srcset and scroll-0 equality cases are present and pass. Compare with the retained rejected retry log `implementation/check-verify-1793046305372-4129118.log`. The first head merge run and base also passed these cases. Mark **inconsistent**, with no image expectation or product repair claimed.

M6's unchanged parity boundary passes both assembly/evidence checks under pinned Bun: `check m6-body-binding: 0 implementation/check-m6-body-binding-1793046628952-369658.log`, 2 pass / 6 filtered / 0 fail, 17 assertions; byte-equality case 19.457s. Compare with the same rejected retry log's 70.911s timeout. Filtering selects the parity describe and retains both its cases. The first head merge run and base passed it too. Mark **inconsistent**, without changing the byte-equality proof.

The report retains the rejected attempt/runs, command, failures, base/head and narrow rerun scopes, pinned invocation prefix, results and repaired base/head. Its linked kept logs identify the actual executed cases and runtime. Research print-plan and effort-guard retain their previous inconsistent disposition because they passed the unchanged head retry. No unrelated production code is changed to address any of these observations.

### Configured checks and trailer judgment

Current leaf receipt `a7c71669-8686-458d-a0e7-b1c1ea3bc0ef` is green for head `b9071fb75d15355a5ed600cc3cbee5eb50d5aabb`, tree `bd054235f038c94bf39481bc1aa12d6dbaed90df`. Command `bun run framework:verify:cheap`, exit 0; log read back: `implementation/check-cheap-1793046693570-404022.log`. This receipt follows the final repair. Unchanged product criterion proofs remain valid. No full merge check is run during this re-check; the next merge attempt requires its own receipt.

Current `92702840e..HEAD` Test-Change trailers, listed from the live range and judged against their sources:

- Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts adds the six copy-review criterion cases plus the two-pass verdict wrapper, rewrites the obsolete unmarked-non-About case to expect the new flag (brief criteria 1-6)
- Test-Change: .claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts is new: rule-statement agreement between the shared rule file, quickref, verify.md and repair-paragraphs.md (brief criterion 7)
- Test-Change: .claude/skills/write-satellite-content/test/content-batch-negative.test.ts the full-lane case now runs verify twice and writes a pass verdict bound to the collected evidence — brief criterion 4 makes the bound verdict mandatory on accept
- Test-Change: .claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts same two-run verdict wrapper in the AC5.1/AC5.3 clean path — brief criterion 4
- Test-Change: .claude/skills/dev-render-satellite/test/chrome-copy-e2e-run.ts runVerify gains the verdict bind-and-rerun path — brief criterion 4
- Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts review A/F1 and B/F1 trace the paragraph repair loop changing middle copy while extracts remain identical, violating brief criterion 6
- Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts review B/F2 and brief criterion 1 require repeated authored article sentences to route repairs without a word-count exemption
- Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts review B/F3 traces topic_bindings passages accepted by assertTopicBindings to false copy repairs, violating brief criterion 2
- Test-Change: .claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts review B/F4 traces a create article through real buildContext without the shared exemptions, violating brief criterion 7
- Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts corrects six fixture/expectation cases and adds the quotation-only arm — brief criterion 1 includes short authored prose, so the previously shared sentences are genuine repeats
- Test-Change: .claude/workspaces/seo/satellite-network/test/rework-content-review.test.ts verify call gains the collect/verdict/rerun path — brief criterion 6 requires a bound verdict for acceptance
- Test-Change: .claude/hooks/tests/client-voice-spine.test.ts both verify calls route through a new expectVerified helper doing the same — brief criterion 6
- Test-Change: .claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts verify step binds a hand-written pass verdict on a MISSING/STALE collect exit — brief criterion 6
- Test-Change: .claude/skills/dev-render-satellite/test/freeze-renderer.test.ts outer timeout 120s to 300s so the configured suite stops timing out the same passing work — red merge run evidence on leaf head (real source: merge receipt check-verify-1793042365108)
- Test-Change: .claude/hooks/tests/hook-state.test.ts effective-phases setup copies SKILL.md files instead of the full skills tree — red merge run evidence (check-verify-1793045756507, -1793046305372) and the registry's SKILL.md-only reads

Earlier trailer judgments remain accepted: criterion cases/wrappers and clean-verdict consumers follow the brief's mandatory acceptance gate; F1-F4 repros cite their reachable copy-review defects; distinct fixture prose follows the all-kinds floor; the freeze budget cites real merge timeouts and preserves every inner bound/assertion. The new hook-state trailer cites the two real merge setup failures and the actual registry reads. It authorizes this setup-only correction. No existing expectation or recorded output changes.

No documented product behavior changed. No AREA.md or lesson file changed. F1-F5, H1/H2, M1, M3 and M4 are resolved. M2, M5 and M6 have retained inconsistent dispositions with passing narrow evidence. No open Fix, operator action or reusable Nit remains.

Review evidence:
- `check review6-b-diff: 0 implementation/check-review6-b-diff-1793046735971-436000.log`
- `check review6-b-proof-logs: 0 implementation/check-review6-b-proof-logs-1793046736643-436266.log`
- `check review6-b-live-contracts: 0 implementation/check-review6-b-live-contracts-1793046766767-447311.log`
- `check review6-b-receipts: 0 implementation/check-review6-b-receipts-1793046766918-447446.log`
- `check review6-b-trailers: 0 implementation/check-review6-b-trailers-1793046791538-451839.log`

Request merge with verdict ready.
