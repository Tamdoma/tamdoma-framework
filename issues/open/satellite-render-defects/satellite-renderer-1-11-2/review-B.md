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
