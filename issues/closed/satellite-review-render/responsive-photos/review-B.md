# Review B: responsive-photos

Date: 2026-10-27. Phase: check.review. Verdict: **fix**.

Base: `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c`.
Reviewed head: `7fa08a5e52aa1746354c00797075ad00e964e0df`.

## Fixes

### F1. The renderer skill now incorrectly rejects supported 1.12.0 pins

Location: `.claude/skills/dev-render-satellite/SKILL.md:141`.

The changed paragraph says: `New sites use 1.12.1. A package pinned below it halts SITE_PACKAGE_VERSION_UNSUPPORTED`. The antecedent of “it” is now 1.12.1, so this describes a package pinned to 1.12.0 as unsupported.

Realistic source: an agent executing dev-render-satellite reads this skill to rebuild an existing package site whose build record or upgrade intent pins 1.12.0. Consequence today: the execution instructions falsely classify that supported rebuild as a version error and direct troubleshooting toward an unnecessary renderer upgrade. This contradicts brief criterion 3 and the design's explicit unchanged `PACKAGE_MIN_RENDERER = 1.12.0` and B-built lock.

The live contract is `render-sites.ts:84` and its package pre-pass at lines 625-645: only versions below `PACKAGE_MIN_RENDERER` are refused. `resolveRendererVersion` keeps the recorded or intended version. The saved expectations sweep actually renders 1.12.0 successfully: `[PASS] expectations 1.12.0 reproduce on Bun 1.4.3`.

Repair: retain “New sites use 1.12.1” and explicitly name 1.12.0 as the unsupported-version boundary. No product or test-expectation change is needed.

## Scope and contracts reviewed

- Traced validated photo bytes through `loadPhotos`, `copyPhotosToAssets`, package `heroFigures`/`bodyWithPhotos`, and `photoImg`. Derivatives use widths strictly below the source, emit WebP files, and populate srcset only when a derivative exists. Eager/lazy attributes match the locked values. Section backgrounds still read `href` through CSS.
- Reviewed the 1.12.1 release artifacts and schema closure. All five closure hashes match the actual files. The diff changes no renderer directory at 1.12.0 or earlier. `PACKAGE_MIN_RENDERER` and design-prep are unchanged.
- Opened the changed behavior's live documentation in `SKILL.md`, `kit/quickref.md`, `.claude/skills/AREA.md`, and the reference index. F1 is the sole documentation defect found. A single root-relative listing resolves every concrete AREA source pointer; shorthand filenames resolve to their owning directories. Runtime artifacts, package names and generic patterns are not missing repository files. No dead-pointer Fix.
- No `learnings/LESSONS.md` change. No reusable Nit retained. No operator actions or live grants needed. No peer review read or peer contacted.

## Test-Change trailers in base..HEAD

`3ffbb736fdec991a2b202bcdd2d0def22cf16d71`:

1. `.claude/skills/dev-render-satellite/test/site-dist-photos.test.ts` — new responsive photo cases cite criteria 1-2 and the design's decode rule. Accepted: adds real decoded-image render assertions without deleting old assertions.
2. `.claude/skills/dev-render-satellite/test/package-freeze.test.ts` — repin and recordless resolve/render assertion cite criterion 3. Accepted: the current-release test follows the new current version; earlier frozen versions remain covered by the sweep.
3. `.claude/skills/dev-render-satellite/test/render-pinned-runtime.test.ts` — `versionDirFor(RENDERER_VERSION)` cites criterion 3. Accepted: checks the new release under the repository-pinned Bun.
4. `.claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts` — build-record expectation follows `RENDERER_VERSION`, citing criterion 3. Accepted: the recordless chain now targets 1.12.1, so the old 1.12.0 expectation is outdated.

`7fa08a5e52aa1746354c00797075ad00e964e0df`:

5. `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.12.1.json` — generated frozen expectations cite criterion 3. Accepted: new version's recorded output, not a rewrite of existing expectations.

Applied the path rule from akrogon's `src/test-files.ts`. The two JPEG fixtures are new files. No existing test is skipped, filtered, disabled, or deleted. The renderer suite's reported `--parallel=4` changes scheduling only: the complete directory runs 194 tests across 25 files, including the old pin tests and frozen-byte identity check. The other planned proof commands are represented directly in the report and logs.

## Verification evidence

Read the implementation logs back using `akrogon log` with their absolute paths. The report's bare filenames require the leaf's `implementation/` prefix when invoked from the worktree.

```text
check c1c2-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-review-render/responsive-photos/implementation/check-c1c2-final-1793132589437-1009283.log
check c3a-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-review-render/responsive-photos/implementation/check-c3a-final-1793132592637-1009629.log
check c3a-chain: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-review-render/responsive-photos/implementation/check-c3a-chain-1793132751326-1009942.log
check c3b-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-review-render/responsive-photos/implementation/check-c3b-suite-1793132777285-1141148.log
check expectations-pinned-bun: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-review-render/responsive-photos/implementation/check-expectations-pinned-bun-1793132580024-1005337.log
check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-review-render/responsive-photos/implementation/check-cheap-1793132799171-1155896.log
check responsive-photos-break-photoimg: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-review-render/responsive-photos/implementation/check-responsive-photos-break-photoimg-1793132329318-993918.log
check responsive-photos-break-upscale: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-review-render/responsive-photos/implementation/check-responsive-photos-break-upscale-1793132255724-979637.log
check review-b-bundle-integrity: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-review-render/responsive-photos/implementation/check-review-b-bundle-integrity-1793132932451-1205254.log
check review-b-area-resolved: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-review-render/responsive-photos/implementation/check-review-b-area-resolved-1793132973910-1210979.log
```

C1/C2: 12 passing tests, including decoded candidate widths, source-only small images and decode failure. C3a: 3 freeze/runtime tests and 4 chain tests pass. C3b: 194 renderer tests pass and all frozen versions reproduce on pinned Bun 1.4.3. The deliberate breaks turn the relevant assertions red for lazy attributes and small-image derivatives.

The final test runs postdate the test/fixture changes, and the committed implementation does not change those files afterward. Verify receipt `05b10cd1-c7ed-419b-8b57-139ce47fa0d9` covers `fb46995999508e19428343aac515a5a515912e0f`; the integrity check independently proves its tree and the reviewed head's tree are identical (`24779283377cdee1e978d0240d1fa816758d1d4b`). The last commit adds only the trailer. Existing green evidence is current, so no full suite rerun was needed for this documentation finding.

No browser or Lighthouse result claimed, consistent with the design. Product criteria have green evidence. F1 must be corrected before merge.

## 2026-10-27 check.repair

Prior reviewed head: `7fa08a5e52aa1746354c00797075ad00e964e0df`.
Repaired head: `04c5de4b4659d22b74757be42440f8a248699c44`.

Read both initial reviews. A/F1 and B/F1 identify the same documentation defect. Both are repaired by the single documentation commit `04c5de4b4` (`docs(renderer): keep package version boundary at 1.12.0`).

Before: “New sites use 1.12.1. A package pinned below it halts”.
After: “New sites use 1.12.1. A package pinned below 1.12.0 halts”.

The same sentence now states that a package-less site at “1.12.0 or newer” halts `SITE_PACKAGE_MISSING`, matching the existing pre-pass. The repair changes only this documentation line. No tests, product code, frozen artifacts, proof commands, or dependencies changed.

Evidence, read back with `akrogon log`:

```text
check repair-b-doc-commit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-review-render/responsive-photos/implementation/check-repair-b-doc-commit-1793133058507-1243476.log
check repair-b-c3a: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-review-render/responsive-photos/implementation/check-repair-b-c3a-1793133063339-1244176.log
```

The first log preserves the before/after diff and commit. The second runs A's planned C3a command unchanged on the repaired head: `bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/package-freeze.test.ts` (2 pass, 0 fail). Dependency setup ran first under the installation lock. No prose-matching test was added.

All other criterion proofs retain their prior green evidence because this documentation line is not an input to their renderer, fixtures, helpers, configuration, or lockfiles. Required `akrogon verify` completed on the committed repaired head: `verify leaf 04c5de4b4659d22b74757be42440f8a248699c44: green`, run/receipt `7a3f9cb3-3d8b-404e-9f06-e17d2a983c89`. No merge checks were run.

No remaining Fixes, reusable Nits, operator actions, or items handed to A. Repair disposition: ready for merge.

## 2026-10-27 merge: red check handed to A

Attempt: `0b502fc0-00d0-4d21-b60f-c9d0748f006b`.
Rebase target/base: `1fc2ba495eded9333c488c4b4f2565cd29bd8fa0`.
Rejected tested head: `110f76ef51b4e045b6b13104ec5a1d5f34a0f8a4`.
Prior reviewed/repaired head: `04c5de4b4659d22b74757be42440f8a248699c44` on base `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c`.

The command applied the rebase and its land run handed this attempt to B with `wake=red`. HEAD matches the recorded top and the worktree is clean. B did not fetch, rebase, commit, or push. Independent range-diff of the old and new ranges shows all five leaf commits unchanged (`=`), with no conflict resolutions.

Rejected run: `8dd2d629-2f7c-41f4-9672-2dd96378b4f0`. Invocation: `akrogon verify --attempt 0b502fc0-00d0-4d21-b60f-c9d0748f006b`. Configured failing command, exactly: `bun run framework:verify`, exit 1. Its `framework:verify:core` stage completed red after 1233.1 seconds. Read the full kept command log through `akrogon log`, then extracted every actual `(fail)` line and nonzero runner ending:

```text
verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-review-render/responsive-photos/implementation/check-verify-1793140938778-2903689.log
check merge-b-red-failures: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-review-render/responsive-photos/implementation/check-merge-b-red-failures-1793140987025-3167083.log
check merge-b-expectation-handoff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-review-render/responsive-photos/implementation/check-merge-b-expectation-handoff-1793141002289-3167518.log
```

### F2. Current-renderer expectations still hardcode 1.12.0 after integration

Realistic source: the repository's full merge runner executes design-prep and the content chrome gate against the new current renderer. This leaf changes `RENDERER_VERSION` from 1.12.0 to 1.12.1. The integrated design-prep now correctly writes `to_version: RENDERER_VERSION`, and a recordless content gate resolves the same current version. Their old literal expectations reject the intended output, blocking the required merge check.

The only actual failed tests in the completed merge log are:

| File | Failing tests and assertions |
|---|---|
| `.claude/skills/design-satellite-homepage/test/design-prep.test.ts:330` and `:356` | `an admitted below-floor site is listed at RENDERER_VERSION and its chrome migrated`; `a run whose only admissions are never-built emits an empty site_ids`. Both assert `pin.to_version === "1.12.0"` and receive `"1.12.1"`. Suite: 53 pass, 2 fail. |
| `.claude/skills/write-satellite-content/test/chrome-gate.test.ts:386` and `:423` | `a below-floor site design-prep admits is upgraded and its migrated chrome passes the gate` asserts `upgrade.to_version === '1.12.0'` and receives `'1.12.1'`. `each nav contract refusal line names the resolved renderer and its source` expects `renderer=1.12.0` for `source=current`, but receives `renderer=1.12.1`. Suite: 445 pass, 2 fail. |

Representative failing output:

```text
Expected: "1.12.0"
Received: "1.12.1"
CHROME_SET_INVALID: site=site-1 file=site-1/04-content/chrome.json field=nav_routes code=CHROME_COPY_INVALID renderer=1.12.1 source=current
```

The configured failing child commands are `bun test --isolate ./.claude/skills/design-satellite-homepage/test/` and `bun test --isolate ./.claude/skills/write-satellite-content/test/`. A's smallest reproductions should retain the repository-pinned Bun and isolation setting:

```sh
node_modules/.bin/bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts
node_modules/.bin/bun test --isolate ./.claude/skills/write-satellite-content/test/chrome-gate.test.ts
```

No unrelated-red retry or known-red run applies: the failure is directly caused by the leaf's intentional current-version bump meeting the integrated consumers. Repeating the full merge suite cannot repair the literal expectations. No base-red issue is filed.

### Handed to A

- F2: test-expectation correction, which merge-issue explicitly reserves to A. Update only current-renderer expectations to the current-version contract, with source citations to brief criterion 3 and the integrated design-prep contract. Keep explicit 1.12.0 build-record/upgrade-intent fixtures and their pinned-version assertions intact. Reproduce both files red on the rejected head, record the red logs, correct the expectations, record current green runs and `Test-Change` trailers, and rerun the required checks under the lifecycle rules. No proof-command correction or product behavior change is requested.

No operator action is needed. Merge remains uncompleted. Requested next phase: `check.fix` for slot A under the recorded attempt.

## 2026-10-27 check.review: F2 repair re-check

Verdict: **ready**.

Reviewed base: `1fc2ba495eded9333c488c4b4f2565cd29bd8fa0`.
Prior rejected merge head: `110f76ef51b4e045b6b13104ec5a1d5f34a0f8a4`.
Reviewed repaired head: `49b2ba5a1751b04cb6060fd77fe6db5353c48b59`.

Independently computed the report's original-reviewed range (`4d6c1ff..7fa08a5`) against its handed-off range (`1fc2ba49..49b2ba5`). The original four commits are unchanged. The added commits are the already-reviewed F1 documentation repair (`110f76ef5`) and F2's expectation repair (`49b2ba5a1`). Also compared the previous repaired range ending `04c5de4b4`: all five prior commits match, leaving only F2 new. Reviewed the direct `110f76ef5..49b2ba5a1` diff. No main commits or unrelated files are included in this repair review.

F1 remains fixed in the live skill documentation. F2 is fixed: exactly four current-renderer expectations now use `RENDERER_VERSION`, with imports in the two test files. The design-prep command writes that constant, and recordless resolution returns it, so these expectations preserve their intended contracts. Explicit 1.12.0 upgrade-intent, build-record and pinned-resolution assertions remain unchanged. No cases, assertions, runner settings, or fixtures were deleted, skipped, or disabled. No documented behavior changed in this repair, and no AREA file changed.

New `Test-Change` trailers in `49b2ba5a1`:

- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts`: current-version `to_version` assertions cite criterion 3 and the real merge-red source in F2. Accepted.
- `.claude/skills/write-satellite-content/test/chrome-gate.test.ts`: design-prep target and `source=current` expectations cite criterion 3 and F2. Accepted. The separately seeded upgrade-intent assertion remains at 1.12.0.

Read both rejected-head reproduction logs and the final committed-head green log through `akrogon log`. The red logs reproduce the same four named failures as merge run `8dd2d629-2f7c-41f4-9672-2dd96378b4f0`, under pinned Bun 1.4.3-canary.1. The final green runs the same two complete files with `--isolate`: 37 pass, 0 fail. Its timestamp follows commit `49b2ba5a1`; no helper, fixture, or test changed afterward. The implementation report records the rejected base/head, failing command and F2 output reference, narrow reproduction command, repaired base/head and green result. No proof-command correction was needed.

```text
check fix-design-prep-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-review-render/responsive-photos/implementation/check-fix-design-prep-red-1793141092371-3205884.log
check fix-chrome-gate-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-review-render/responsive-photos/implementation/check-fix-chrome-gate-red-1793141099425-3218096.log
check fix-both-green-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-review-render/responsive-photos/implementation/check-fix-both-green-final-1793141168112-3315213.log
verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-review-render/responsive-photos/implementation/check-cheap-1793141186740-3319417.log
check recheck-b-repair-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-review-render/responsive-photos/implementation/check-recheck-b-repair-diff-1793141216879-3334747.log
check recheck-b-report-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-review-render/responsive-photos/implementation/check-recheck-b-report-range-1793141251759-3344486.log
```

Verified receipt `7e0771a6-5cd4-4e83-8188-2c12f165504c`: completed, exit 0, leaf scope, exact reviewed head `49b2ba5a1751b04cb6060fd77fe6db5353c48b59`, base `1fc2ba495eded9333c488c4b4f2565cd29bd8fa0`. Read its kept cheap-check log. Current evidence is sufficient, so B did not repeat the tests or full checks. The worktree is clean.

No new defects, remaining Fixes, reusable Nits, or operator actions. Both F1 and F2 are closed. Ready to return to merge, where the rebased top receives its required full merge check.
