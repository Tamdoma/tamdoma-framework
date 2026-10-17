# Review B: href-gate

Date: 2026-10-16
Phase: check.review
Base: 38985e4ad26ea9d38d1ce58960d946a208e66f69
Reviewed head: 8c630fd8f746db40b1f16569c5db504ea4d196ce
Verdict: fix

## Findings

### F1 — Static getStaticPaths families incorrectly become server patterns

Fix. `.claude/skills/dev-build-astro/scripts/verify-href-gate.js:220-221` adds every dynamic page without an explicit frontmatter `prerender = true` to the server-pattern tier, even when the project uses `output: 'static'` or Astro's default static output. Static getStaticPaths routes do not require that export. A real source in this repository is `test/declared-surfaces/src/pages/[slug].astro`, whose getStaticPaths returns only `surface`, with `output: 'static'` in its config and no prerender export. Installed Astro's `dist/prerender/utils.js` supplies the static prerender default.

Consequence today: a body or breadcrumb href to an unbuilt member of such a family exits 0 and reports UNPROVEN instead of MISSING. This violates brief criteria 1 and 3 and design Href gate 2a, which require prerendered families to resolve as files and missing members to fail. Plan D4's explicit-export heuristic cannot override that outcome.

Proof: copy the existing `getstaticpaths-family/project` fixture to a temporary directory, change its config from server to static, remove only `export const prerender = true;` from `src/pages/products/[slug].astro`, and invoke the real CLI with that project's dist. Its getStaticPaths still returns only widget-a and its built index still links to `/products/zz`. Expected exit 1 naming that missing href. Actual exit 0:

```text
HREF_TARGET_UNPROVEN:/products/[slug]:1:/products/zz
```

Correct pattern classification using the project's effective rendering mode and explicit prerender settings. Preserve explicit server-route reporting. Add a reproduction that catches the default/static getStaticPaths case.

### F2 — Absolute same-site redirect terminals bypass verification

Fix. `verify-href-gate.js:88-92` classifies every absolute or protocol-relative redirect target as external using URL syntax alone. `followRedirect` then returns ok at line 119 without checking its host or terminal path.

Consequence today: an emitted href to `/dead` passes when `_redirects` sends it to `https://<same-site>/gone`, even though `/gone` has no built file, redirect or server pattern. Brief criterion 2 explicitly requires a redirect chain with a missing final target to fail. Same-site absolute URLs are an accepted form, not evidence that their target exists. The design allows these small negative fixtures as criterion proof.

Proof: copy the existing `redirect-missing-terminal/project` fixture to a temporary directory. Keep `/old /real 301`, but change `/dead /gone 301` to `/dead https://fixture-href-gate.test/gone 301` using the site's recorded origin. Run the real CLI with that project's dist. Expected exit 1 with `HREF_TARGET_MISSING:/:/dead:redirect-terminal-missing`. Actual exit 0 and `href-gate: ok`.

Classify parsed redirect destinations by site identity, follow same-site absolute and protocol-relative destinations through the existing tiers, and retain the no-fetch behavior for other sites.

## Verification evidence

- Read brief, design, complete plan including implementation notes, report, ponytail and lesson rule. Debate is disabled, so no positions/rebuttal artifacts exist. Reviewed the whole diff blind, without reading slot A's review.
- Read the changed behavior's docs: `validation.md`, `canonical-data-sources.md`, `post-build-gate.md`, `typed-nav-rendering.md`, and `emdash-runtime-guide.md`. Both gate entries match nav-closure's routes/phases and explain the defect and accepted variations. No AREA.md changed. The removed nav-closure finding name is absent from affected live code/docs.
- Confirmed nav-closure's change removes only its dangling-target loop and self-test row. Its orphan and intent checks remain.
- Read back the current self-test evidence with `akrogon log`: `check href-gate-selftest: 0 implementation/check-href-gate-selftest-1792168112551-3527550.log`. All 14 cases pass after the latest helper change. The existing family case tests an explicit prerender export, so it misses F1. Redirect cases use relative destinations, so they miss F2.
- Read back `check nav-closure-after: 0 implementation/check-nav-closure-after-1792168112553-3527552.log` and `check href-gate-gate-equality: 0 implementation/check-href-gate-gate-equality-1792168115658-3528727.log`.
- Read back the planned red proof: `check href-gate-plan-red: 1 implementation/check-href-gate-plan-red-1792167717987-3485667.log`. The stub fails the missing-target, redirect, pattern and dangling-target expectations. Current green proof exercises the implemented resolver.
- Read back `check href-gate-walltime: 0 implementation/check-href-gate-walltime-1792168123430-3532166.log`: 0.039 seconds real on mpa-navigation. Its real `dist-mpa/.build-origin.json` records six routes and build time 2026-10-16T16:28:40.595Z.
- Reused the implementation's green `akrogon verify` receipt on the reviewed head and read its `check-cheap-1792168154515-3533584.log`. This is the cheap check set. The report's claim that cheap also runs rest-a is inaccurate, but current separate href/nav logs provide the required criterion evidence.
- Before dependency-using probes: `check review-b-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/internal-link-check/href-gate/implementation/check-review-b-setup-1792168246767-3573260.log`, running the configured locked setup.
- F1/F2 real CLI probes: `check review-b-resolution-cases: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/internal-link-check/href-gate/implementation/check-review-b-resolution-cases-1792168276735-3615200.log`. Read back with `akrogon log`. Both assertions fail because the CLI returns 0. No retry applies: the defects trace directly to the new resolver. Temporary fixture copies and probe script were removed. An earlier stdin-based run produced an empty log and proves nothing.
- No code or tests changed during review. No operator action is required. No additional Nits.

## Test-Change trailers

The target is main at the recorded base. Trailers in `38985e4ad..HEAD`:

1. `b77a5ea8f`: `Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/dangling-target/project/dist/index.html adds the emitted <a href="/missing"> anchor the typed navigation renderer produces for every spec item (dev-build-astro/libraries/typed-nav-rendering.md), per design.md criterion 5`. Accepted. The cited typed rendering contract requires the anchor and design explicitly requests the fixture change. The new href case replaces the removed nav-closure dangling-target case before retirement.
2. `e442f7208`: `Test-Change: .claude/skills/dev-build-astro/scripts/verify-href-gate.js corrects a wrong expectation in the planned self-test: expectCase compared the bare pattern field against entries still carrying the HREF_TARGET_UNPROVEN: prefix, so no emitted line could ever match; the table and every expected output are unchanged`. Accepted. Inspected the commit: it removes the prefix before comparing the emitted pattern field. It changes no expected outcome, and the subsequent current run passes. The script itself does not match `src/test-files.ts`'s path rule, but the explanatory trailer is valid.

No other Test-Change trailers. The changed old fixture matched by the path rule has its source recorded. New fixture files need no existing-expectation citation. No planned test or runner was filtered, skipped or disabled in the diff.

## 2026-10-16 check.repair

Starting head: 8c630fd8f746db40b1f16569c5db504ea4d196ce.
Repaired head: c2befa2086db316ca723028d95b8add939c50ee9.
All four Fixes in the initial reviews are repaired. Finding references below use the review seat to disambiguate their repeated F1/F2 labels.

| Finding | Reproduction commit | Fix commit | Result |
|---|---|---|---|
| B-F1: static families | 579a65339 | 74bb9b910 | Static output uses Astro's prerender default. Explicit boolean exports override it for dynamic and literal routes. Missing static-family members fail. |
| A-F2: commented export | 11e2e59ed | 832c7a4ef | The already-installed Babel parser reads exported boolean declarations from Astro frontmatter or TS endpoint code. Comments and strings cannot act as prerender exports. No new dependency. |
| B-F2: same-site redirects | 7897d306a | 8c050a201 | Parsed target hosts distinguish same-site redirects from external targets. Absolute and protocol-relative same-site targets follow the existing resolution tiers. |
| A-F1: malformed inputs | defe26c57 | c2befa208 | Invalid href URLs and pathname escapes produce named page/href findings. Invalid redirect entries produce named line/rule findings. Other links are still scanned, and unrelated errors still propagate. Validation docs name the new reasons. |

Each behavior Fix has its own reproduction commit followed by its own fix commit. Each reproduction was red on its pre-fix head, with the expected product cause, and green after repair. Existing expectations and fixtures were not changed. New fixture copies and their self-test case are the one reproduction per Fix. Test commits carry source/reason trailers. No changed old test-file path matched `src/test-files.ts`; the self-test dispatcher is a script path outside that rule.

Before the B-F1 repair, appended one dated implementation note to plan.md connecting effective prerender defaults to brief criterion 3 and design Href gate 2a. No other plan text or design decision changed. No live action or grant was needed.

### Kept evidence

All logs below are under this leaf's `implementation/`, and each was read back using `akrogon log` with its absolute path. The commands for the four individual reproductions are `node .claude/skills/dev-build-astro/scripts/verify-href-gate.js --self-test <case>` with the case named below.

- Setup: `check repair-b-setup: 0 implementation/check-repair-b-setup-1792168443422-3764212.log`. Ran the configured install under its lock before dependency-using proofs.
- B-F1, `static-family`: `check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1792168458082-3770548.log`, then `check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1792168468653-3771935.log`.
- A-F2, `commented-prerender`: `check repair-a-f2-red: 1 implementation/check-repair-a-f2-red-1792168482173-3774328.log`, then `check repair-a-f2-green: 0 implementation/check-repair-a-f2-green-1792168491968-3778156.log`.
- B-F2, `same-site-redirect`: `check repair-b-f2-red: 1 implementation/check-repair-b-f2-red-1792168504069-3779296.log`, then `check repair-b-f2-green: 0 implementation/check-repair-b-f2-green-1792168511153-3780096.log`. The single reproduction includes missing and built absolute/protocol-relative targets, a same-site chain, and an external target.
- A-F1, `malformed-targets`: `check repair-a-f1-red: 1 implementation/check-repair-a-f1-red-1792168551137-3793359.log`, then `check repair-a-f1-green: 0 implementation/check-repair-a-f1-green-1792168570888-3798420.log`. The red run crashes in redirect parsing. The green run names the malformed redirect, malformed href URL and percent escape, and also reports the later `/gone` href, proving the scan continued.
- Planned proof retained from A, rerun after the final source changes: `node .claude/skills/dev-build-astro/scripts/verify-href-gate.js --self-test`, `check repair-href-gate-all: 0 implementation/check-repair-href-gate-all-1792168606467-3811261.log`. All original 14 cases and the 4 reproductions pass. This reruns C1–C5 outcomes affected by the resolver changes, including pattern grouping/counts, missing static members, redirects, missing/empty dist, and emitted navigation anchors. The original proof logic and expectations were written by A and remain unchanged.
- C6 gate parity and nav-closure's orphan/intent proofs retain their initial green evidence: neither their inputs, code nor dependencies changed in this repair. The lockfile and gate entries are unchanged.
- Updated C7 timing on the existing real six-page Astro build: `time node .claude/skills/dev-build-astro/scripts/verify-href-gate.js .claude/skills/dev-build-astro/test/mpa-navigation --dist-root .claude/skills/dev-build-astro/test/mpa-navigation/dist-mpa`, `check repair-href-gate-walltime: 0 implementation/check-repair-href-gate-walltime-1792168618578-3815299.log`, 0.050 seconds real, href-gate ok. The build inputs are unchanged.
- `akrogon verify` on committed head c2befa2086db316ca723028d95b8add939c50ee9: `verify cheap: 0 implementation/check-cheap-1792168645685-3815415.log`, `verify leaf c2befa2086db316ca723028d95b8add939c50ee9: green`. No merge_checks ran.
- Final diff whitespace check passes and the code worktree is clean. No temporary helpers or fixtures remain outside the four intended regression fixtures.

No Fix is handed to A and no operator action remains. A's N1–N3 remain nonblocking concerns without present consumer failures or a new reusable lesson held by B. No lesson files changed.

### Frozen-path citations

The first merge transition refused because its frozen-path rule also requires citations for the new repair fixtures and the last touch of the script. Added the exact requested paths and their finding sources in metadata-only commit `92097ef2f` (`chore(href-gate): cite frozen repair paths`). The four behavior repairs remain separate. This commit changes no files. The final head is `92097ef2f`; its tree is unchanged from c2befa208.

Ran `akrogon verify` again on that final head. The command returned `reuse receipt da171460-d8ef-495c-94e9-21c9dc067f69 tree=76557ab9edfd9db08ea261bd407710f80f015ffc`, preserving the green check result for the identical tree. All criterion proofs above remain current. The temporary commit-message file was deleted.

## 2026-10-16 merge

Attempt: cd3aefd7-138e-475c-86b4-5ce259b19a1a, solo.
Prior reviewed base: 38985e4ad26ea9d38d1ce58960d946a208e66f69.
Prior reviewed/repaired head: 92097ef2f9acc371d4567fea5aae3040f36b1340.
Fetched rebase target origin/main: 3ed8a6cf9a10f3474491c81ecf6d930d7a009f78.
Resolved head: d04c90c623eac25eae22ba05c4db98bfa2fce962.

Rebase conflicted only in package.json's adjacent runner entries. Preserved main's `test:remote-image` in rest-b and this leaf's `test:href-gate` in rest-a. No assertion, fixture or recorded expectation changed during resolution. JSON parsed successfully before continuing.

- `check merge-rebase: 1 implementation/check-merge-rebase-1792168740152-3861884.log`: initial package.json conflict.
- `check merge-rebase-continue: 0 implementation/check-merge-rebase-continue-1792168749762-3865021.log`: completed all 14 commits.
- Command: `git range-diff 38985e4ad26ea9d38d1ce58960d946a208e66f69..92097ef2f9acc371d4567fea5aae3040f36b1340 origin/main..HEAD`; `check merge-range-diff: 0 implementation/check-merge-range-diff-1792168755635-3867125.log`. Only the first commit's package.json context differs, retaining the new main-branch runner entry. The other 13 commits are identical patches.
- Installed lesson re-removal helper: `check merge-retired-lessons: 0 implementation/check-merge-retired-lessons-1792168755788-3867223.log`, result `none`. No retirement commit needed.

### Merge check red: M1 — Historical gate recording compared with current gate list

`akrogon verify --attempt cd3aefd7-138e-475c-86b4-5ce259b19a1a` returned red on base `3ed8a6cf9a10f3474491c81ecf6d930d7a009f78`, tested head `d04c90c623eac25eae22ba05c4db98bfa2fce962`.

Configured failing command, exactly as invoked by verify:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Reproducing command and arguments: `bun run framework:verify`, after the configured locked install and own-modules guard in the worktree at the tested head. The command failed in framework:verify:fast / hooks:selftest before reaching framework:verify:core.

Evidence: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/internal-link-check/href-gate/implementation/check-verify-1792168830499-3870836.log`; `verify merge d04c90c623eac25eae22ba05c4db98bfa2fce962: red`. Read back with `akrogon log`. The sole failed test is `.claude/hooks/tests/gate-route-binding-replay.test.ts:147`, `enabled route-bound gates ran exactly once each, in list order`. Expected scripts include `scripts/verify-href-gate.js`, while the recorded transcript lacks it. Hooks result: 3734 pass, 1 fail.

Actual source and cause: this leaf adds the enabled href gate to dev-build-astro's build-verify route. The replay test reads today's verification-gates.json but extracts actual invocations from the committed historical transcript. That recording predates href-gate, like the four previously deferred gates already handled explicitly in this test. Thus adding the required gate makes this historical comparison red. This has a direct cause in the leaf diff, so the unrelated-failure retry rule does not apply.

M1 is handed to A as a test-expectation correction. B changes no expectation at merge. The recording driver needs a live Claude session, while this leaf's locked design says no live run and no model call, so B cannot simply re-record it. A must reconcile the historical recording's scope with the new gate and preserve current gate-list proof, cite the brief outcome for any changed expectation, and provide the rejected-command rerun evidence required by check.fix. No files changed after the rebase, no push occurred, and no broadcast is due.

The check.fix transition first refused the frozen package.json path after conflict resolution. Added a metadata-only `chore(href-gate): cite runner conflict resolution` commit with the requested Test-Change trailer citing plan D12, brief criterion 6 and main's preserved remote-image runner entry. No tree change occurred, and the rejected-run base/head and red evidence above remain exact.

## 2026-10-16 check.review after check.fix

Verdict: ready.
Base: 3ed8a6cf9a10f3474491c81ecf6d930d7a009f78.
Prior rebased head recorded at merge: d04c90c623eac25eae22ba05c4db98bfa2fce962.
Reviewed repair head: 723d146d8d84d96d76e7ffd3033e2d49cb023787.

Scope: d04c90c62..723d146d8, containing metadata-only 0437da7a5 and repair 723d146d8. A's repair did not move the branch to a different base, and no main-branch commits entered this range. The only changed file is `.claude/hooks/tests/gate-route-binding-replay.test.ts`. No AREA.md changed. No documented product behavior changed.

M1 is resolved. The historical recording cannot contain a gate introduced later. Excluding href-gate from that historical comparison preserves its other assertions and follows its existing recording-era treatment of the four deferred gates. The current full gate-list contract remains covered by `gate-route-binding-live-list.test.ts`, which reads the live gate file and runs actual completion dispatch with recording stubs at gate-script boundaries. Its default, build-verify, page-assembly-finalize, split/resumed and following-build tests passed in the rejected full run; its code and inputs are unchanged by this repair. Href resolution itself remains covered by all 18 real resolver cases. No new defect was introduced. Initial A-F1/A-F2/B-F1/B-F2 repairs remain unchanged.

The report records the rejected full command, rejected base/head, the narrowed reproducing command and red outcome, and rerun base/head plus green result. implement-issue's check.fix rule explicitly permits the narrowest command using the recorded runner that reproduces the rejected failure. A full merge-check rerun remains the next merge pass's responsibility.

Evidence, read back with `akrogon log`:

- E1: Independently verified the narrowed command `bun test ./.claude/hooks/tests/gate-route-binding-replay.test.ts` on exact rejected head d04c90c62 in a temporary detached worktree. Ran the configured frozen install under the install lock first. `check recheck-replay-red: 1 implementation/check-recheck-replay-red-1792169069631-4003167.log`: 4 pass, 1 fail, the same missing href-gate invocation in the historical comparison. This expected red directly reproduces M1, so no unrelated-failure retry applies.
- E2: Current repaired head's same command: `check fix-replay-test: 0 implementation/check-fix-replay-test-1792168934423-3963739.log`, 5 pass, 0 fail. The earlier no-files-matched invocation is not proof and was not used.
- E3: Current criterion and required-check evidence: `check href-gate-selftest: 0 implementation/check-href-gate-selftest-1792168960637-3969036.log` (18 cases), `check nav-closure-after: 0 implementation/check-nav-closure-after-1792168960622-3969038.log`, `check href-gate-gate-equality: 0 implementation/check-href-gate-gate-equality-1792168964301-3969483.log`, and `verify cheap: 0 implementation/check-cheap-1792168993367-3969958.log` on 723d146d8. These runs follow the latest test change. No missing current proof requires another run in this review.
- E4: Temporary worktree removed on exit and its directory absence checked: `check recheck-probe-cleanup: 0 implementation/check-recheck-probe-cleanup-1792169093628-4011487.log`. Main worktree is clean. No code or test was edited or committed during review.

Repair-range Test-Change trailers:

- 0437da7a5, package.json: cites plan D12 and brief criterion 6 for href-gate wiring and preserves origin/main 3ed8a6cf9's remote-image runner. Accepted metadata for the previously reviewed conflict resolution, with no tree change.
- 723d146d8, `.claude/hooks/tests/gate-route-binding-replay.test.ts`: cites brief criterion 6, rejected-run log check-verify-1792168830499-3870836.log and the current full-list test as the reason to exclude the later gate from historical expectations. Accepted against the actual red output and the preserved live-list proof.

No open Fix, operator action or new reusable Nit remains. No lesson write is needed for this re-check.

## 2026-10-16 merge, repaired head

Attempt: 1a0beaa4-a978-495a-8bec-15fd20d29db7.
Recorded top and tested head: 723d146d8d84d96d76e7ffd3033e2d49cb023787.
Base: 3ed8a6cf9a10f3474491c81ecf6d930d7a009f78.
Memberless applied top. No fetch, rebase or new commit in this pass.

`akrogon verify --attempt 1a0beaa4-a978-495a-8bec-15fd20d29db7` completed green:
`verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/internal-link-check/href-gate/implementation/check-verify-1792169441944-4031433.log`.
`verify merge 723d146d8d84d96d76e7ffd3033e2d49cb023787: green`.

Read the kept log with `akrogon log`. The formerly failing historical gate replay and href-gate fixtures pass, and both full verification stages complete successfully. No advisory commands are configured. The worktree remains clean.

Completion owner gathered: internal-link-check/ISSUE.md and its sole leaf's brief, href-gate/brief.md. The shipped result checks every emitted page's anchors, names proven missing same-site targets, accepts valid URL/file/redirect forms, reports pattern-only routes as unproven, and replaces only nav-closure's dead-link responsibility. Ready for receipt validation and the command-owned fast-forward push.
