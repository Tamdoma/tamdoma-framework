# Review B: satellite-renderer-1-11-2

Date: 2026-10-24. Phase: check.review. Verdict: **fix**.
Base: `89cec7291cc8107c3fcca6f66991a64593c8451c`.
Reviewed head: `64da542242b5a1878a9ac44fc19a4dd35bb19e91`.
Initial blind review. Debate was disabled, so no positions/rebuttal artifacts exist. No peer review was read. Worktree was clean. No code changes or commits made.

## Fixes

### F1: Older frozen files changed, and the preservation test cannot detect committed changes

Source: commit `a278cb011` appends Bun 1.4.4 to 30 pre-1.11.2 `renderers/*/runtimes.json` files. The base comparison lists all 30, including `renderers/1.0.0/runtimes.json` and `renderers/1.10.3/runtimes.json`. These are inside the explicitly frozen directories. Criterion 5 requires **every file** there to match the branch base, and the design excludes edits to every earlier bundle. The consequence today is a violated release immutability contract and a wider runtime admission policy for existing pins.

`test/renderer-release-1-11-2.test.ts:89` uses `git ls-files -s`, which compares disk against the current index. Once edits are committed, their changed blobs become the expected values. The current test passes with all 30 prohibited changes present, so it provides no branch-base preservation guarantee and misses deletions too.

Restore earlier frozen files to the base. Make the criterion-5 proof compare the complete older-version tree against the recorded base rather than the current index, with a deliberate committed change shown to fail. Do not widen the locked design to admit runtime updates. Any resulting proof-command correction follows F3's correction rule.

Evidence, read back with `akrogon log`:
- `check review-b-base-comparison: 0 implementation/check-review-b-base-comparison-1792848026831-3572972.log` lists 30 older frozen files changed.
- `check review-b-current-targets: 0 implementation/check-review-b-current-targets-1792847980763-3529652.log` shows the preservation assertion passes on that same committed tree (19 tests pass overall).
- `check review-b-line-refs: 0 implementation/check-review-b-line-refs-1792848056231-3598199.log` records the index-based assertion and reviewed head.

### F2: Criterion 3 has no double-quoted YAML escape proof

`test/site-dist-frontmatter.test.ts:168` claims to exercise double-quoted escapes, but its quote-containing input is passed through `serializeMarkdownDocument` and becomes single-quoted YAML: `meta_description: 'He said "fix it": today'`. Those inner double quotes are ordinary characters, not YAML escapes. The other inputs cover quoted number/date strings and consecutive apostrophes, but none exercises decoding an escaped double-quoted scalar.

Criterion 3 explicitly requires a double-quoted value with escapes to render as decoded text. The parser implementation uses the correct YAML boundary, but the required scenario has no test that would catch failure of that arm. Add that case through the existing site-dist fixture and record current red/green evidence. Keep the real-writer apostrophe round-trip already present. This is missing criterion coverage using existing machinery, not a request for a new runner.

Evidence, read back:
- `check review-b-writer-yaml: 0 implementation/check-review-b-writer-yaml-1792847991481-3541445.log` prints the actual writer output for the existing test value.
- `check review-b-proofs: 0 implementation/check-review-b-proofs-1792847962668-3514826.log` records the case list and fixture flow.

### F3: Planned proof commands were replaced without the required correction evidence

The criterion-1 command in `plan.md` uses `-t "opaque viewport surface"`. Running it on the reviewed head exits 1 with `matched 0 tests`, skipping all 822 tests. The report instead cites `-t "opaque surface"`, which does match. The other planned filters (`open-surface foreground`, `closed and desktop chrome`, `front matter decodes`) likewise do not match the names in the checked-in test files. Whole-file green runs provide useful outcome evidence, but do not supply the required proof-command correction record.

The report does not record old command, replacement, reason, and the equivalence guard required by plan.synthesis. It also supplies no recorded deliberate wrong-alias or emitted-colour break for criterion 2. The existing allowlist self-test tests its validator's negative fixtures, while the planned foreground assertions were green before the new rules. A green run alone does not show those criterion proofs reject a deliberate break of the renderer behavior.

Have A correct the planned commands and record equivalent cases and deliberate-break evidence beside the affected criteria in the implementation report. Preserve the configured runner scope. This is a proof-command correction, not a product defect or an operator blocker.

Evidence, read back:
- `check review-b-proof-gaps: 1 implementation/check-review-b-proof-gaps-1792847990995-3540783.log` includes the exact planned criterion-1 command's zero-match failure. This red is directly caused by the leaf's command/test-name mismatch, so the unrelated-red retry rule does not apply.
- `implementation/check-chrome-surface-1792843499211-3996317.log` shows four matching surface tests pass with the implementation's replacement selection.
- `implementation/check-chrome-foreground-1792843050844-3945947.log` and `implementation/check-chrome-foreground-1792843503307-3999234.log` show the foreground/parity proofs green before and after implementation.
- `implementation/check-colour-allowlist-1792843548300-4011095.log` shows a green allowlist and its self-test, with no renderer mutation recorded.

## Verification and contracts

Reviewed the source parser change, CSS rules and header/topbar carriers, new freeze closure, changed tests, plan, brief, design and report. Read `docs/reference-index.md`, `.claude/skills/AREA.md`, the renderer's `SKILL.md` and quickref. No documented behavior changed beyond the outcomes already authorized by this leaf, and no doc contract requires an edit. No AREA.md is changed. No lessons are removed. No live account action, grant, secret or operator action is needed.

The parser catches only YAMLException and preserves the original body capture. Surface CSS is phone/open-only, uses scheme variables and removes the two alignment overrides. The existing browser matrix exercises the requested variants, behaviours, menu kinds, brands and widths. No additional product defect found in these source changes.

Current targeted run: 19 pass, 0 fail, including front-matter decoding/halts, photo-hash/body parity and release checks, with the F1/F2 limitations above. Setup used the configured locked install before this dependency-using proof.

Configured cheap evidence was read from `implementation/check-cheap-1792847828343-3309334.log`, the reported successful `akrogon verify` on `b07e0c233`. The only later commit adds a commit trailer with no tree change. No configured check was changed, disabled or filtered. The recorded expectations log `implementation/check-record-expectations-1792843642016-4018897.log` reproduces each frozen version, source agreement and old-pin. The earlier surface and front-matter red logs were read and show the reported transparent-surface and YAML-decoding/typed-key failures. No merge checks were run by this seat.

Current whole-file phone proof: 822 pass, 0 fail, including surface matrix, light/dark foreground, closed/desktop parity, tap-close, Escape, focusout, JS-off and longest-brand fit. `check review-b-phone: 0 implementation/check-review-b-phone-1792848207567-3548812.log`, read back with `akrogon log`. All cited review logs are under this leaf. No stopped or incomplete run remains.

## Test-Change trailers

The target-to-head log contains these trailers, judged against `src/test-files.ts` in the installed akrogon repository:

- `499ea4573`: `test/phone-chrome.test.ts` cites brief criteria 1–2 (#382). Valid source for the added matrix, foreground/parity tests and version bump.
- `499ea4573`: `test/site-dist-frontmatter.test.ts` cites brief criteria 3–4 (#383). New file, valid criterion mapping, subject to F2.
- `499ea4573`: `test/renderer-release-1-11-2.test.ts` cites brief criterion 5. New file, valid mapping, defective base comparison covered by F1.
- `978822147`: `test/site-dist-frontmatter.test.ts` cites `render-page.ts:547/560` escAttr output and the intentional stylesheet-hash change. Valid correction: HTML attribute escaping is expected and body parity must normalize the changed CSS filename.
- `b07e0c233`: `test/site-dist-frontmatter.test.ts` cites the real frozen bundle's VARIANT_ASSIGNMENT_INVALID pin check. Valid fixture correction for rendering the same fixture through 1.11.1.
- `b07e0c233`: `test/design-render.test.ts` cites the RENDERER_VERSION bump. Valid update to the current frozen-version assertion under criterion 5.
- `64da54224`: `test/fixtures/renderer-expectations/1.11.2.json` cites freeze-renderer generation and criterion 5. Valid new recorded fixture.

Paths above are relative to `.claude/skills/dev-render-satellite/`. No unsupported deletion or weakening of an old regression assertion found.

## Nits and operator actions

None. Verdict: **fix**. Request `check.repair`; F2 is missing case evidence using existing fixtures and F3 is a proof-command correction, so the repair split routes those items to A as specified by the skill. F1's frozen-file restoration remains doable by B.


## 2026-10-24 check.repair

Starting reviewed head: `64da542242b5a1878a9ac44fc19a4dd35bb19e91`. Re-read both reviews, brief, design, plan and report. A had no Fixes. No operator actions are open.

F1's frozen-file restoration is committed as `3c10aef592f37484dfb9fd17cc4311f8e7d8a3c7`. Restored all 30 changed older `runtimes.json` files to the recorded base. No source, test, new freeze or design was edited. The base comparison checks the complete older frozen tree, so it covers deletions and committed changes as well as modified bytes.

Before/after evidence (same command, no assertion authored into the test suite by B):
`git diff --exit-code 89cec7291cc8107c3fcca6f66991a64593c8451c -- .claude/skills/dev-render-satellite/renderers ':(exclude).claude/skills/dev-render-satellite/renderers/1.11.2'`.

- Before: `check repair-b-f1-base: 1 implementation/check-repair-b-f1-base-1792848255690-3798752.log`.
- After restoration: `check repair-b-f1-base: 0 implementation/check-repair-b-f1-base-1792848278824-3824762.log`.
- After commit: `check repair-b-f1-tree: 0 implementation/check-repair-b-f1-tree-1792848296768-3842261.log` also compares base against HEAD and confirms a clean worktree.
- Commit: `check repair-b-f1-commit: 0 implementation/check-repair-b-f1-commit-1792848279188-3825174.log`.

The runner's existing `verifyVersion` appends a previously unregistered Bun only after expectations reproduce. Therefore host-Bun direct invocation can recreate F1. The planned `bun run test:renderer-expectations` uses the repository's installed Bun via its script PATH, which is already registered in older base manifests. Keep that planned invocation. This finding is not permission to change runtime policy or the locked design. The preservation-test correction remains handed to A.

### Handed to A

- F1 (remaining test part): correct `test/renderer-release-1-11-2.test.ts`'s expected source from the current index to the recorded branch base, including deleted paths. Exception: correction of a test expectation. The 30 manifest edits themselves are repaired by B.
- F2: criterion 3 lacks a double-quoted YAML escape case. Existing tool: `renderSiteDist` and `makeSite` in `test/site-dist-frontmatter.test.ts`, with the real-writer apostrophe case preserved. Exception: missing case using existing runner/helpers, not missing machinery.
- F3: correct the mismatched planned filters and record old/new commands, reason, case equivalence and deliberate-break evidence. Existing tools: `bun test`, phone-chrome fixtures and colour allowlist. Exceptions: proof-command correction and missing criterion-2 break recording using existing tools.

No additional tests were written by B. F1 is release metadata restoration, with the real violated tree and repaired tree recorded above. No reusable Nit is held by B. A's timing-only Nit is not needed for this repair.


### Repair verification

`check repair-b-criterion5: 0 implementation/check-repair-b-criterion5-1792848335701-3825714.log`, read back with `akrogon log`: the planned release test passes 5/5, all 33 frozen expectation sets reproduce on Bun 1.4.3, current source reproduces frozen 1.11.2, and both old-pin and removed-module scenarios pass. Setup ran the configured locked install before the proof. These are planned A-authored proofs, not tests introduced by B.

`check repair-b-final-tree: 0 implementation/check-repair-b-final-tree-1792848342231-3876847.log` confirms the expectations sweep left the working tree clean and all older frozen files still match the branch base. Read back with `akrogon log`.

Only older runtime manifests changed in this repair. Criterion 5 was rerun because it reads them. Criteria 1–4 retain their earlier green evidence: their source, cases, helpers, fixture inputs and the 1.11.1 baseline bundle are unchanged. The missing cases/correction evidence remain explicitly handed to A above, so this pass does not claim those findings closed.


`akrogon verify` on committed head `3c10aef592f37484dfb9fd17cc4311f8e7d8a3c7` completed green: `verify cheap: 0 implementation/check-cheap-1792848391710-3876112.log`. Read back with `akrogon log`. No merge checks run. B-owned restoration is complete. F1's test correction, F2 and F3 remain under Handed to A, so the requested destination is `check.fix`.


## 2026-10-24 re-check after check.fix round 1

Verdict: **ready**. Previous reviewed head: `64da542242b5a1878a9ac44fc19a4dd35bb19e91`. Base remains `89cec7291cc8107c3fcca6f66991a64593c8451c`. Reviewed repaired head: `0b7c6496d218f061c095da86b1ecb5a7e74608d8`.

Reviewed only the repair delta: B's `3c10aef59` restoration and A's `c199fa285` and `0b7c6496d` test repairs, plus the leaf's plan/report corrections. The report records origin/main unchanged and no rebase; the current merge base agrees, so no range-diff is needed. No merge-rejection run is involved. No code edited or committed in this re-check.

### Findings confirmed closed

- F1 closed: all older frozen files still match the recorded base. The preservation test now diffs the older renderer tree against `git merge-base HEAD origin/main`, including committed modifications and deletions, rather than the current index. Read `check fix-f1-red: 1 implementation/check-fix-f1-red-1792848805487-54050.log`: the deliberate committed runtime-file change is named by the failing assertion. Read `check fix-c5-green: 0 implementation/check-fix-c5-green-1792849017884-252291.log`: all 5 release tests pass after restoration.
- F2 closed: the added test supplies escaped double quotes in actual double-quoted YAML through the existing render fixture, then checks decoded/HTML-escaped meta text and absence of backslash-quote output. The real-writer apostrophe round-trip remains. Read `check fix-c3-escape-red2: 1 implementation/check-fix-c3-escape-red2-1792848935489-163188.log`: the new escape case fails for the deliberately re-escaped decoded value. Read `check fix-c3-green: 0 implementation/check-fix-c3-green-1792849014490-249033.log`: all 3 decoding tests pass. The syntax-error attempt is excluded from evidence as the report states.
- F3 closed: plan and report record the old/replacement filters, reason, intended cases and deliberate-break evidence. The replacements run the full intended cases without changing configured checks. Read the corrected surface command's red/green pair (`check-fix-c1-red-1792848866613-69729.log`, `check-fix-c1-green-1792848988180-190687.log`, exits 1/0), the wrong foreground alias red (`check-fix-c2-alias-red-1792848894950-111585.log`, exit 1 with both schemes failing), and the emitted literal red (`check-fix-c2-literal-red-1792848907701-137104.log`, exit 1 naming `.site-menu[open]` and `#101418`). Green corrected foreground/parity/colour logs are `check-fix-c2-foreground-green-1792848998839-226116.log`, `check-fix-c2-parity-green-1792849007358-235647.log` and `check-fix-c2-colour-green-1792849018611-253058.log`, all exit 0. Counts are 4 surface, 3 foreground-describe (including parity), 1 separately selected parity, and 3 decoding tests. Criterion 4's unchanged selection passes 12 tests in `check-fix-c4-green-1792849016534-250439.log`.

The report's old foreground-filter selection description is imprecise, but the actual corrected command and counted logs establish all intended cases and failures. It does not change the equivalence judgment or leave a verification gap.

### Evidence and scope

All logs cited here were read back through `akrogon log`. `check recheck-b-diff: 0 implementation/check-recheck-b-diff-1792849128350-351349.log` records the repair diff, trailers, clean worktree and head. `check recheck-b-final: 0 implementation/check-recheck-b-final-1792849154604-369714.log` confirms the unchanged merge base, older frozen tree and clean worktree. Both changed test commits predate the final green proof runs (commit timestamps 1792848801, proof logs 1792849014/1792849017), with no later test/helper changes in the repair delta.

Read the configured cheap log `implementation/check-cheap-1792849087838-257978.log`, recorded by `akrogon verify` as exit 0 on `0b7c6496d218f061c095da86b1ecb5a7e74608d8`. This is a current-head green receipt. Retain B's prior frozen expectations/source agreement/old-pin proof because those inputs did not change after B's repair. No missing evidence or new concern requires rerunning checks. No merge checks run in this re-check.

Additional Test-Change trailers:
- `c199fa285`: `.claude/skills/dev-render-satellite/test/renderer-release-1-11-2.test.ts` cites review-B F1 and the current-index defect. Valid expectation-source correction required by criterion 5.
- `0b7c6496d`: `.claude/skills/dev-render-satellite/test/site-dist-frontmatter.test.ts` cites review-B F2 and criterion 3's double-quoted escapes. Valid additional case using the existing boundary. No existing expectation removed or weakened.

Reopened the renderer SKILL.md menu contract. No documented behavior changed in the repair. No AREA.md or lesson changed. No new product defect, open Fix, reusable Nit or operator action remains. Request merge with verdict ready.

## 2026-10-24 merge attempt f2fbdde8-c0d4-49ae-afac-b0dfd794ceba

Applied top and tested head: `06a5dbf206c7d8120da4137fc9e0cd4461703c2d`. Rebase target: `aed2348e24d64dfa9d1a62ea726aefa6c3e6e004`. Worktree clean. No fetch, rebase, code edit or commit by B.

Command-owned red run: `1b2a5961-220e-4413-b4dd-d36a48dffcc8`. Read `implementation/check-verify-1792852360205-2860703.log` with `akrogon log`. Failing command, exactly as recorded in the verify receipt (the config display includes the check wrapper):

```sh
bun run framework:verify
```

Exit 1. The only failed test was `test:drip-cadence`: `(fail) (unnamed) [6309.72ms]`, followed by `a beforeEach/afterEach hook timed out for this test.` The cadence suite finished 29 pass, 1 fail, and the complete runner finished with `framework:verify:rest-d` exit 1. Renderer checks passed. The leaf changes no cadence code or fixture; `check merge-b-cause-owner: 0 implementation/check-merge-b-cause-owner-1792852518070-4188084.log` records an empty cadence diff against the rebase target. Judgment: unrelated timeout, with no causal change in this leaf. Started the required unchanged-head full rerun with `akrogon verify --attempt f2fbdde8-c0d4-49ae-afac-b0dfd794ceba`.

The unchanged-head rerun also exited 1: `verify verify: 1 implementation/check-verify-1792853113594-4182369.log`, read with `akrogon log`. It invoked the same configured command above and completed the whole runner. Cadence now passed. Failures were a 5-second Python subprocess timeout in `test:ahrefs-env-runner`, five timeout/process-status failures in `hooks:selftest`, a 120-second timeout extracting `source.tar` in the existing freeze retry test, and three `test:satellite-network-plan` failures (two 5-second timeouts and `HALT: LEDGER_ALREADY_EXISTS` in `seedFitted`). The renderer suite otherwise passed 1157 tests, including all new menu/front-matter/release cases. The archive extraction failed before the freeze script ran. `check merge-b-failure-sources: 0 implementation/check-merge-b-failure-sources-1792853134827-1323211.log`, read with `akrogon log`, confirms none of the failing test sources or non-renderer owning areas changed from the rebase target. These varying failures suggest execution timing, but are not a passing receipt. Started `akrogon verify --attempt f2fbdde8-c0d4-49ae-afac-b0dfd794ceba --known-red` to compare the completed red head run with a fresh base run.

Known-red result: **fail**, exit 1. Base run `aee49fa8-e49a-46f7-aaeb-0470fb5f9351` tested `aed2348e24d64dfa9d1a62ea726aefa6c3e6e004`, explicitly comparing head run `1637846a-768f-4960-b636-16e5fe1d1279`. Base command `bun run framework:verify` exited 1, log `implementation/check-verify-1792853818140-1319285.log`. Read both command logs with `akrogon log` for failures and runner completion. The base completed all stages, reproducing the network-plan timeouts/ledger collision and multiple hook timeouts, with an additional emdash fixture hook timeout. Its renderer suite passed all 1131 tests, including the freeze retry. The head-only freeze extraction and Python smoke-check timeouts were not reproduced on the base, so the command cannot certify known-red coverage. Timing instability remains the likely cause, but this evidence does not authorize a merge or a test expectation correction. No merge gate or push was attempted.

`check merge-b-comparison-record: 0 implementation/check-merge-b-comparison-record-1792853850712-2387062.log`, read back with `akrogon log`, records both completed runs, command strings, head/base hashes and a clean unchanged worktree. No advisory failures. Return to A through `check.fix` as required after the failed known-red comparison. A must resolve the failing verification evidence without weakening expectations or changing locked outcomes. Any needed proof-command correction follows the `plan.synthesis` proof-command rule.

## 2026-10-24 re-check after check.fix round 2

Verdict: **fix**. Rejected merge base/head: `aed2348e24d64dfa9d1a62ea726aefa6c3e6e004` / `06a5dbf206c7d8120da4137fc9e0cd4461703c2d`. Handed-off base/head: `2e5311f99c4a36354f5e5970a5c35340f8dd79c9` / `767c995e9a61114a2080d7e0d97a6645451121b0`.

Computed `git range-diff aed2348e24d64dfa9d1a62ea726aefa6c3e6e004..06a5dbf206c7d8120da4137fc9e0cd4461703c2d 2e5311f99c4a36354f5e5970a5c35340f8dd79c9..767c995e9a61114a2080d7e0d97a6645451121b0`: all 12 commits are equal. No repair commit, conflict resolution, source/test/config change or expectation change. Main's issue-document changes are outside this repair review. Worktree clean. `check recheck2-b-diff: 0 implementation/check-recheck2-b-diff-1792855616190-2150027.log`, read back with `akrogon log`. Reopened the renderer SKILL.md menu contract: no documented behavior changed. No AREA.md or lesson changed. F1–F3 remain closed.

### F4 — rejected merge command lacks the required passing rerun or accepted correction

Source: the real merge attempt's rejected `bun run framework:verify`, recorded in report round 2 and the merge receipts above. The repair report substitutes selected component suites for that command and then substitutes filtered isolated cases for the still-red `bun run hooks:selftest`. Consequence today: the rejected full runner remains unproven on the rebased head, while the proposed completion relies on a green cheap receipt that does not exercise that runner. This hits check-issue's explicit re-check requirement after a red merge ending: record the rejected command/output/base/head and a green rerun, or a proof-command correction satisfying the plan.synthesis equivalence guard.

The report records the rejected command and hashes correctly, but has no green full rerun. It also has no correction record proving that the same tests/cases still run and a deliberate break still fails. `check-fix-merge-selftest-1792855314144-635268.log` finishes 4575 pass / 3 fail. The isolated retry log `check-fix-merge-st-narrow-1792855391232-1472634.log` runs only five cases, filters other cases, and reports Bun 1.4.4 rather than the pinned runner's 1.4.3. Those passes cannot establish a green retry of the same command and scope. Both logs were read with `akrogon log`.

The old base's failing test names are useful causal evidence, but the previous known-red command explicitly failed. Comparing selected names in prose does not create an accepted known-red receipt on this head. `check recheck2-b-evidence: 0 implementation/check-recheck2-b-evidence-1792855641015-2250317.log`, read back with `akrogon log`, confirms the only current-head verify record is leaf-scope cheap, exit 0, log `implementation/check-cheap-1792855559773-1925929.log` (read back, completed normally).

Required repair: A must provide the required rerun evidence for the rejected command, or record and prove a lawful proof-command correction with the same tests/cases and deliberate-break evidence. Retain the configured checks and known-red requirements. This is missing verification evidence, not evidence for changing a product assertion or widening this leaf into unrelated test fixes. No new product defect is claimed. B has not rerun the whole merge suite during review.

### Retained evidence and trailers

Read `check-fix-merge-c5-1792855423284-1653999.log`: 5/5 release tests pass on pinned Bun. Read `check-fix-merge-expectations-1792855445826-1674866.log`: all frozen versions reproduce, source agrees with 1.11.2, old-pin and removed-module scenarios pass. These current proofs preserve criterion 5. Criteria 1–4 retain prior evidence because the range-diff and the empty `.claude`, package.json and bun.lock delta show unchanged inputs. No new test or helper needs a fresh proof.

Test-Change trailers in target..HEAD are the already-reviewed citations, unchanged by rebase: `a446d93b4` cites criteria 1–2 for phone-chrome, criteria 3–4 for frontmatter and criterion 5 for release tests; `1151cfb0d` cites real escAttr emission and the stylesheet hash; `ae3877b29` cites the frozen assignment pin and current version; `4eaf0bf47` cites generated 1.11.2 expectations; `e1e79ccc8` cites F1's incorrect index-relative comparison; `767c995e9` cites F2's missing double-quoted escape case with no existing expectation changed. All remain valid against their sources. No new trailer is needed because this pass added no commit or test change.

No reusable Nit or operator action. Request `check.repair` for F4; any needed proof-command correction belongs to A under the repair exception.

## 2026-10-24 check.repair after round 2 re-check

Head remains `767c995e9a61114a2080d7e0d97a6645451121b0`, base `2e5311f99c4a36354f5e5970a5c35340f8dd79c9`, worktree clean. Re-read the brief, design, plan, report and latest B findings. F4 is the only open Fix. F1–F3 remain closed. No operator actions or missing machinery.

`check repair2-b-context: 0 implementation/check-repair2-b-context-1792855708075-2461408.log`, read back with `akrogon log`, confirms the unchanged head and the report's remaining verification gap. The earlier pass missed F4 because it replaced the rejected full runner with selected suites and then replaced the still-red hooks suite with isolated cases. The latest report contains no full-run green result or accepted command-equivalence record. The existing runner and all test machinery are present.

### Handed to A

- F4: supply the missing passing recording of the rejected `bun run framework:verify` through the configured runner on the current head, or an accepted proof-command correction under plan.synthesis, recording old/new commands, reason, the same tests/cases and deliberate-break evidence. Existing tool: the configured framework verification runner. Missing evidence: a passing rerun or accepted correction after the red merge ending. Exceptions: missing recording using existing machinery and any needed proof-command correction belong to A; B runs no merge_checks during check.repair. Keep configured check and known-red receipt requirements.

No B-owned product or test repair is indicated. No code, test, plan or design edited, and no commit created. No changed proof input requires another criterion run; the current green cheap receipt and criterion evidence remain as recorded above, without claiming F4 is closed. No reusable Nit. Move to `check.fix` for A to complete this recording/correction.

## 2026-10-24 re-check after check.fix round 3

Verdict: **fix**, F4 remains open. Base `2e5311f99c4a36354f5e5970a5c35340f8dd79c9`, reviewed head `767c995e9a61114a2080d7e0d97a6645451121b0`, unchanged from the preceding review. The repair adds report evidence only. No refresh, code/test change, new commit, new trailer, AREA.md change or documented behavior change. Earlier F1–F3 and criterion proofs remain closed/retained. `check recheck3-b-diff: 0 implementation/check-recheck3-b-diff-1792857069530-1471240.log`, read back with `akrogon log`, confirms the unchanged head, empty repair diff, clean worktree and current verify receipt.

A now records the exact rejected command's full rerun: `bun run framework:verify`, current base/head above, exit 1, `implementation/check-verify-1792856559047-3051614.log`. Read with `akrogon log`: renderer 1158 pass, all non-hook suites green, hooks 8 failures, runner completed with framework:verify:core/framework:verify exit 1. This closes the missing exact-command invocation part of F4, but not the required passing result or accepted correction.

The report's `akrogon verify --known-red` exit 0 reused receipt `375cd803-099a-4212-8cc9-578a56ac9d82`. The receipt is explicitly leaf scope and contains only `bun run framework:verify:cheap`, exit 0. It contains neither the rejected full command nor a fresh base comparison. Installed verify.ts selects leaf scope in check.fix and returns immediately when it finds that green receipt, before entering its known-red comparison. `check recheck3-b-run-evidence: 0 implementation/check-recheck3-b-run-evidence-1792857078981-1475680.log`, read back with `akrogon log`, records this control flow. A successful reuse of cheap checks therefore cannot clear the failed full command.

The report's manual claim that head failures are a strict subset of the older base failures is also unsupported. Read both the new head log above and `implementation/check-verify-1792853818140-1319285.log` through `akrogon log`. On the new head, one `(unnamed)` hook timeout occurs under `.claude/hooks/tests/write-lane-reachability.test.ts` (36848ms). The cited base run has no failure in that file. Its generic unnamed hook failures occur in other fixtures, including check-shape-inline-trace and satellite-live-replay-cases. Matching the generic string `(unnamed)` across unrelated fixtures does not establish causal fit. Several named hook failures do recur, supporting timing instability, but that does not prove coverage of every failed unit.

F4's consequence remains the same: the real rejected runner is still red and has no applicable accepted known-red comparison or lawful proof correction. Do not treat the reused cheap receipt as full-run acceptance or defer the missing evidence to the next merge attempt. A must supply a passing full rerun, or a permitted correction/known-red result whose scope and causal evidence actually cover the failed command. No product assertion change or unrelated test repair is justified by this finding.

No new product defect, reusable Nit or operator action. No check rerun by B during this review, because the new log and receipt already establish the unresolved evidence gap. Request `check.repair` for the remaining F4 recording/correction, which follows the same A-owned exception recorded above.

## 2026-10-24 check.repair after round 3 re-check

Re-read the brief, design, plan, report and latest review. Head `767c995e9a61114a2080d7e0d97a6645451121b0` remains unchanged and clean. F4 is the only remaining Fix. `check repair3-b-context: 0 implementation/check-repair3-b-context-1792857136535-1696481.log`, read back with `akrogon log`, records the current artifacts and worktree. F1–F3 remain closed.

The prior recording did run the full command, but its result was red. Its attempted clearance then reused a different scope's green cheap receipt and matched generic unnamed failures across different fixtures. That is why the preceding handoff did not close F4. The latest report contains no later passing full run or accepted correction. No B-owned source defect is identified, and B is explicitly excluded from rerunning merge_checks in this phase.

### Handed to A

- F4: complete the missing passing recording or a permitted proof-command correction using the existing framework runner. Exception: missing recording with existing machinery and any needed proof-command correction are A-owned. Keep every required suite/case and configured runner semantics; record old/new command, reason and deliberate-break evidence if correcting execution. If using known-red, the comparison must cover the failed full command and current head/base, and causal matching must include fixture identity rather than treating every `(unnamed)` failure as the same unit. A reused leaf-scope cheap receipt does not cover this command. Preserve configured checks and their receipt requirements. Do not change unrelated assertions to obtain green.

No proof machinery or operator permission is missing. No code, test, plan, design or configuration edited; no commit or new test. No verification rerun because this pass changes no proof input and hands the remaining recording/correction to A. Current criterion proofs and cheap receipt remain retained, without claiming F4 resolved. No reusable Nit. Move to `check.fix`.

## 2026-10-24 re-check after check.fix round 4

Verdict: **ready**. F4 closed. Base `2e5311f99c4a36354f5e5970a5c35340f8dd79c9`, reviewed head `767c995e9a61114a2080d7e0d97a6645451121b0`. Head, code, tests and proof inputs remain unchanged from the prior review. No branch refresh or repair commit, so no new range-diff is needed. Worktree clean. `check recheck4-b-context: 0 implementation/check-recheck4-b-context-1792858285236-2735855.log` and `check recheck4-b-proof-metadata: 0 implementation/check-recheck4-b-proof-metadata-1792858297623-2741652.log`, both read back with `akrogon log`, confirm the unchanged head/base, empty repair diff and recorded check exits.

The report now carries the required full green rerun of the rejected command, `bun run framework:verify`, on the reviewed head and base. Read `implementation/check-verify-1792858090005-2230737.log` with `akrogon log`: cheap stage exit 0 (28.6s), core stage exit 0 (407.3s), hooks 4577 pass, renderer 1158 pass, and normal runner completion. The log shows the original configured cheap stage and parallel core suite invocation, with no case filtering or replacement runner. Check timing record `ee01f099-62a5-4b0d-9fc4-f045c1aaac5b` confirms `check verify: 0` and 436065ms duration. This is A's authorized rejected-command rerun in check.fix, not a merge receipt manufactured by B.

Mark the full command **inconsistent**: prior same-head red log `implementation/check-verify-1792856559047-3051614.log` versus green `implementation/check-verify-1792858090005-2230737.log`, both read through `akrogon log` across this review and the preceding review. The separate hooks retry also completes green: `check fix-merge-selftest-r2: 0 implementation/check-fix-merge-selftest-r2-1792857469489-2093304.log`, read back, 4577 pass / 0 fail. The report acknowledges that the earlier leaf-scope cheap reuse did not clear the full command. Acceptance now rests on the exact full green rerun, not that reuse or the rejected manual unnamed-failure comparison. No proof-command correction or deliberate-break evidence is needed because the command and tested implementation did not change.

The configured leaf receipt `375cd803-099a-4212-8cc9-578a56ac9d82` remains green for this tree and current cheap command; read `implementation/check-cheap-1792855559773-1925929.log` again. F1–F3 and all criterion proofs remain accepted. No code, helper, fixture or expectation changed, so no current-case evidence was invalidated and B ran no additional tests. Previously reviewed Test-Change trailers remain unchanged and valid as listed in the round-2 re-check; no new trailer is required. Reopened the renderer SKILL.md contract: no documented behavior changed. No AREA.md or lesson changed.

No open Fix, reusable Nit or operator action. Request merge. Merge still owns verification of its rebased top and its own scoped receipt.

## 2026-10-24 merge attempt 0d0e4584-5aea-45f4-905f-9007d0c9980d

Applied top/tested head `18d652db32850ef3651f127ba669bace541f18f4`, rebase target `22bd7438b278ce4b0fee4be295bf68995b9e7f57`. Worktree clean. B has not fetched, rebased, edited code or committed. Re-read the locked artifacts, report and both reviews. `check merge2-b-context: 0 implementation/check-merge2-b-context-1792863957417-3062195.log`, read back with `akrogon log`, records the current attempt and original red receipt.

Command-owned run `3070f088-8149-4b3f-8df9-87fc09df2a6f`: `bun run framework:verify`, exit 1, `implementation/check-verify-1792863917712-1933889.log`, read through `akrogon log`. The complete runner finished with four hooks:selftest timeouts: capture-failure-mode's failing second prepareRun (154721ms, expected forced setup failure but received git-status subprocess failure), phase-capture captureStage hook (44392ms), satellite-live-replay-cases hook (35617ms), and check-shape-inline-trace's fresh shallow checkout case (30012ms). Hooks finished 4575 pass / 4 fail. Renderer and other suites passed. No cause in the leaf diff: all changed paths are renderer-owned and the hook-source diff against the recorded target is empty, recorded in `check merge2-b-evidence: 0 implementation/check-merge2-b-evidence-1792863977325-3064123.log`, read back with `akrogon log`. Judgment: unrelated execution timeouts. Started the required unchanged-head rerun with `akrogon verify --attempt 0d0e4584-5aea-45f4-905f-9007d0c9980d`.

Unchanged-head rerun `8f5d43bc-4451-4a28-bd8f-e298df36412c`: the same `bun run framework:verify` exited 1, `implementation/check-verify-1792864478697-3063056.log`, read with `akrogon log`. The four hook failures recur, plus effort-guard-export's receipt replay (130123ms, child status null); hooks finish 4574 pass / 5 fail and the whole runner completes. The remote-image stage also prints `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443` and `remote-image: 1 assertion(s) failed`. None of these source areas changed in the leaf. Started `akrogon verify --attempt 0d0e4584-5aea-45f4-905f-9007d0c9980d --known-red` on the unchanged head for the mandatory fresh base comparison.

Known-red **fail**, exit 1. Fresh base run `d178a953-f31f-45ea-9c5e-e7142012d8db` explicitly compares head run `8f5d43bc-4451-4a28-bd8f-e298df36412c`, testing base `22bd7438b278ce4b0fee4be295bf68995b9e7f57`. Its exact command `bun run framework:verify` exits 0: `implementation/check-verify-1792864944467-3794723.log`, read with `akrogon log`. Both stages finish green (cheap 35.1s, core 420.5s); hooks pass 4577, renderer passes 1131. The remote-image diagnostic also prints on this green base, so it is not a head-only failure. Both complete command logs were read for runner completeness and causal fit. The base does not reproduce any of the five failing head hook units. Timing instability remains plausible, but this comparison cannot clear them. No green receipt for the tested head and no basis for a mechanical merge-seat repair. No code, tests, expectations, config or locked artifacts changed by B.

`check merge2-b-comparison: 0 implementation/check-merge2-b-comparison-1792864955862-287645.log`, read back with `akrogon log`, records both scoped receipts, commands, SHA identities and the clean unchanged worktree. No advisory failures. No merge gate or push attempted. Return to A through `check.fix` under this attempt. A must resolve the rejected full command on head `18d652db32850ef3651f127ba669bace541f18f4` against base `22bd7438b278ce4b0fee4be295bf68995b9e7f57`; any proof-command correction follows plan.synthesis and must preserve the tests/cases and deliberate-break guard. The previous F4 closure remains valid for its earlier head; this is new rebased-top evidence.

## 2026-10-24 re-check after check.fix round 5

Verdict: **ready**. Rejected merge base/head: `22bd7438b278ce4b0fee4be295bf68995b9e7f57` / `18d652db32850ef3651f127ba669bace541f18f4`. Refreshed base/head: `9095fdc4417cc612f93d8c309d36aef2cf560daf` / `54bfb8fb9e1ce5ff54fefa8e01b6f77c0d0ce45b`.

Computed `git range-diff 22bd7438b278ce4b0fee4be295bf68995b9e7f57..18d652db32850ef3651f127ba669bace541f18f4 9095fdc4417cc612f93d8c309d36aef2cf560daf..54bfb8fb9e1ce5ff54fefa8e01b6f77c0d0ce45b`: all 12 leaf commits are equal, with no added/changed repair commit or conflict resolution. Main's fixture fixes are not reviewed as leaf repair. Worktree clean. `check recheck5-b-diff: 0 implementation/check-recheck5-b-diff-1792876174341-4101750.log`, read back with `akrogon log`, records the range comparison, trailers and current receipt. Re-read brief, design, plan, latest report and own merge rejection. Reopened the renderer SKILL.md contract: no documented behavior changed. No AREA.md or lesson changed by the repair.

The report includes the rejected exact command `bun run framework:verify`, failing output, rejected base/head, refresh identities, subsequent incomplete/red runs and the current green rerun. Read `implementation/check-verify-1792875930446-3261310.log` through `akrogon log`: exact configured runner, cheap exit 0 (35.1s), parallel core exit 0 (386.6s), hooks 4579 pass, renderer 1158 pass, source reproduces frozen 1.11.2, old-pin and removed-module scenarios pass. Timing record `4b4e230c-8c13-440e-be7c-0db2e3f2fbea` confirms `check verify: 0` and 421833ms. The report's approximate cheap-stage time is 28s; the kept log's 35.1s is authoritative and does not affect correctness.

Mark the full command **inconsistent**, not known-red: the preceding same-head run `implementation/check-verify-1792875452369-2412840.log` failed on hook timeouts and freeze-retry extraction, while the latest run passes without a leaf code change. Both logs were read with `akrogon log`. The aborted run remains incomplete evidence and is not used for acceptance. No assertion or command correction was made, so no product repair reproduction or new deliberate-break evidence is required. The green exact-command rerun resolves the latest merge rejection.

Configured leaf verify receipt `afec46c2-4fb7-41cd-8047-41ffbe37fd75` is current for `54bfb8fb9e1ce5ff54fefa8e01b6f77c0d0ce45b`, setup 0, cheap 0, completed. Read `implementation/check-cheap-1792876026272-4008545.log` with `akrogon log`. All older frozen renderer paths still match the refreshed base: `check recheck5-b-preservation: 0 implementation/check-recheck5-b-preservation-1792876190258-4123047.log`, read back, compares the entire older tree including deletions and confirms a clean worktree. F1–F4 remain closed. The latest complete renderer/expectations suites refresh their integration evidence after the base changes.

Test-Change trailers remain valid, unchanged by rebase: `a986e7a9e` cites criteria 1–2 (phone-chrome), 3–4 (frontmatter) and 5 (release); `feade3b51` cites actual escAttr output and stylesheet hash normalization; `1dd29cfa8` cites frozen assignment-pin validation and the renderer-version bump; `9c6eb7b45` cites generated 1.11.2 expectations; `146c2ee05` cites F1's index-relative comparison defect; `54bfb8fb9` cites F2's added double-quoted escape case without changing an existing expectation. No new test or helper change invalidates those proofs.

No open Fix, reusable Nit or operator action. B edited no code and ran no merge check during this review. Request merge; its rebased top still requires its own merge-scope verification.

## 2026-10-24 merge attempt 40ee568e-7cd3-4fa7-84d6-dfd7460629d3

Applied top and tested head `819b59d10a8deb82eb1d17b56091f1579a62e8f8`, rebase target `5c6b67be54df8da23a45fe1022c75ebc90aaa8e4`. Worktree clean. B has not fetched, rebased or changed code. Re-read brief, design, plan, report and both reviews. Command-owned red run `425bf763-1ce6-49f4-8664-01a1e69f8b58` invoked `bun run framework:verify`, exit 1, log `implementation/check-verify-1792877472935-1275694.log`, read with `akrogon log`. Sole failure: satellite-live-replay-cases.test.ts's unnamed beforeEach/afterEach hook timed out after 51926ms. Hooks completed 4579 pass / 1 fail; the full runner completed with core exit 1. Other suites passed. No cause in the leaf diff: the changed paths are renderer-owned and the entire hook-source diff against the rebase target is empty. `check merge3-b-cause: 0 implementation/check-merge3-b-cause-1792877505146-2039044.log`, read back with `akrogon log`. Judgment: unrelated fixture execution timeout. Started the required unchanged-head rerun, `akrogon verify --attempt 40ee568e-7cd3-4fa7-84d6-dfd7460629d3`.

Unchanged-head rerun completed **green**: `verify verify: 0 implementation/check-verify-1792877873899-2040992.log`, `verify merge 819b59d10a8deb82eb1d17b56091f1579a62e8f8: green`. Read the kept log with `akrogon log`; all stages complete successfully. Mark the original red **inconsistent**, using the original and rerun logs above. No code repair or expectation change. No advisory failure. Proceed to merged --check with this attempt's scoped green receipt.

`akrogon phase satellite-renderer-1-11-2 merged --slot B --check --attempt 40ee568e-7cd3-4fa7-84d6-dfd7460629d3` returned `ok`. Completion owner satellite-render-defects has this single leaf; its brief has been gathered above for the completion broadcast.
