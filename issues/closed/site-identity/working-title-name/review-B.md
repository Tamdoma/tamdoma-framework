# Review B: working-title-name

## Re-check after check.fix: 2026-11-06

Verdict: **ready**. F2 is **closed**. F1 remains closed as operator-accepted. No blocking findings, operator actions or handoffs remain.

Prior reviewed/rejected head: `dc444643b9be74abf1fdf2eb44b0c3cee92e505d`. Reviewed repair head: `0b131a4f88e7a7cec1ed92fb1cd0280b4a679dc1`. Both bases: `577dc588b2d0744f3b46e66462395493e8166420`. Computed `git range-diff 577dc588b2..dc444643b9 577dc588b2..0b131a4f88` myself. It shows all 22 previously reviewed commits unchanged and only three added repair commits. Reviewed those three commits and their supporting source, not main's commits. Clean worktree. No code changes or commits by B.

F2 repair `7a8c80b8b5` validates the current manifests and independently validates the historical ID-bearing recordings at the existing fixed `BASE_REV`. It preserves the positive population assertion and the judgment-ID checks, so the #519 regression remains covered without requiring new recordings to contain optional IDs. The rejected-head reproduction is red (`check fix-f2-red: 1 implementation/check-fix-f2-red-1793970796302-3503771.log`), the corrected test is green, and switching its historical read back to HEAD is deliberately red (`check fix-f2-break: 1 implementation/check-fix-f2-break-1793970816928-3505659.log`). Read those logs with `akrogon log`.

The other repairs address failures also present in the original merge log. `291dd06f20` aligns the recorder test's grant and copy-repair expectation with the existing operator-approved shared pool, and keeps a closing quote intact when normalizing the real L5 frontmatter in a temporary test copy. The recorder implementation is unchanged. Its deliberate old-guard break is red. `0b131a4f88` moves the two old-pin favicon scenarios to site-2; their behavior assertions remain intact. The actual contact briefs confirm site-1 changed from `standard` to `split_message`, while site-2 still uses the supported `detailed` field profile. Both old renderer versions are still exercised. Each changed test has a real source and its own commit/trailer.

Read the report's rejected merge attempt, exact failing command/output, rejected base/head, repair base/head, rerun commands and results. No proof-command correction was needed. Final runs postdate all three test edits. Read back the current proofs:

- **E1:** `check fix-rerun-f2: 0 implementation/check-fix-rerun-f2-1793971211479-3541502.log`, the exact named schema-test reproducer on the repair head.
- **E2:** `check fix-rerun-satellite-content: 0 implementation/check-fix-rerun-satellite-content-1793971228574-3541630.log`, configured `bun run test:satellite-content`, 765 pass.
- **E3:** `check fix-rerun-render-satellite: 0 implementation/check-fix-rerun-render-satellite-1793971257968-3544705.log`, configured `bun run test:render-satellite`, 272 pass.
- **E4:** `check fix-rerun-recorders: 0 implementation/check-fix-rerun-recorders-1793971273571-3558845.log`, both recorder test files, 16 pass.
- **E5:** `check fix-rerun-hooks-selftest: 0 implementation/check-fix-rerun-hooks-selftest-1793971324019-3561889.log`, configured `bun run hooks:selftest`, 4996 pass.

The original merge log's unrelated settle-time case failed at 2297 ms against its 1800 ms bound. Its unchanged-file retry, `check fix-cf-deploy-retry: 0 implementation/check-fix-cf-deploy-retry-1793971195726-3533330.log`, passes all 417 tests, including that exact case. Read both logs and confirmed no dev-cf-workers-deploy diff. Accept the report's **inconsistent** disposition. No base-red filing applies to a green retry.

`akrogon verify` returned exit 0, reusing green leaf receipt `13542b06-7867-4c48-af73-f822cf5da474` for tree `53d2fe8628a9451154bb61260a85a842b38380b5`. Full merge verification remains the merge turn's responsibility. The repair changes only three tests, with no runner/configuration skips or filtering changes. No documented product behavior changed and no AREA.md changed. No paid operation launched. Existing C6 acceptance and 100/102 session use stand. No new Nits or reusable B Nits held.

Range-diff and trailers: `check recheck-b-repair-diff: 0 implementation/check-recheck-b-repair-diff-1793971412601-3631055.log`, read back with `akrogon log`. Accepted all three new trailers against the original merge failures, L5 output and grants[2]; earlier trailers remain listed below:

```text
Test-Change: .claude/skills/write-satellite-content/test/content-batch-schemas.test.ts expectation corrected per real L5 recording e4de963765 (live manifests carry 0 session ids, 10/17/15/29 pages on base); id-bearing coverage kept on BASE_REV recordings
Test-Change: .claude/hooks/tests/fixture-weave-recorder-repair.test.ts grant literal per readiness grants[2] and recorder GRANT; normalizer terminal match per real L5 frontmatter ("…Environmental Protection Agency.'"); B-F3 expectation per grants[2] shared pool (operator commit ca131f5711)
Test-Change: .claude/skills/dev-render-satellite/test/favicon-e2e.test.ts old-pin cases move to site-2 per real L5 recording e4de963765 (site-1 contact field_profile standard -> split_message); assertions unchanged
```

## Merge attempt: 2026-11-06, red verification

Attempt: `09606706-20f2-495b-8aac-fe9f469b1b66`. Wake: `red`, run `ba417ed5-20c8-4c5c-94b1-f255052fa1ff`.
Rebase target and base: `577dc588b2d0744f3b46e66462395493e8166420` (`origin/main`).
Recorded top and rejected tested head: `dc444643b9be74abf1fdf2eb44b0c3cee92e505d`.
The command applied this top, identical to the reviewed head. B did not fetch, rebase, change code, commit or push. F1 remains closed under the operator's explicit C6 ruling. No paid run is needed or authorized in this pass.

### F2. The refreshed manifests invalidate the schema test's population assumption (closed after check.fix, 2026-11-06)

Current disposition: repaired and verified in the re-check above. The original failure and handoff below are historical evidence.

The command's merge verification ran `akrogon verify --attempt 09606706-20f2-495b-8aac-fe9f469b1b66`, whose configured merge command was exactly `bun run framework:verify`. That command invokes `bun run framework:verify:core`, then `framework:verify:rest-d`, then `bun test --isolate ./.claude/skills/write-satellite-content/test/ ./.claude/skills/_shared/libraries/ranked-window.test.ts` via `test:satellite-content`. Exit: 1.

Failing test: `recorded fixture manifests carrying session/tool ids still validate`, `.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts:220`. Output:

```text
expect(idBearing).toBeGreaterThan(0)
Expected: > 0
Received: 0
764 pass, 1 fail, 7055 expect() calls
Ran 765 tests across 37 files.
```

Real source: C6's L5 recorder output replaces the four live fixture manifests consumed by this existing regression test. On the base they contain 10, 17, 15 and 29 generation session IDs respectively. On the rejected head the same 75-page population contains zero. The schema permits omitted IDs, and the writer instructions say assembly copies IDs only when the draft already carries them. The test validates each new manifest successfully before failing its additional requirement for at least one historical ID-bearing page. The changed real recording therefore makes the full merge suite red today, blocking C7. This is a stale test-population assumption, not evidence that IDs must be fabricated in the recordings.

Evidence: `verify verify: 1 implementation/check-verify-1793970578453-3282566.log`, read with `akrogon log`; run metadata at `/home/ivan/.akrogon/verify-passes/ba417ed5-20c8-4c5c-94b1-f255052fa1ff/record.yaml` lists the exact command, base and rejected head. `check merge-b-manifest-id-source: 0 implementation/check-merge-b-manifest-id-source-1793970700175-3496628.log`, read back with `akrogon log`, compares the real base/head manifest populations and the optional judgment IDs. The schema test itself documents that generation IDs are optional.

The red has a direct cause in the leaf's changed fixture files. It is not an unrelated/base-red candidate, so no unchanged full-suite retry or known-red run is warranted. B makes no test-expectation correction at merge. Preserve the regression coverage for ID-bearing manifests when correcting its dependence on the mutable fixture population. No new recording or hand-patched provenance is required.

### Handed to A

- F2: correction of an existing test expectation, excluded from B's merge repairs. Use the existing schema test and validators. Narrow reproducer on the rejected head: `bun test --isolate ./.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts -t "recorded fixture manifests carrying session/tool ids still validate"`. A must record its red result, correct the expectation with its real-recording source in a `Test-Change:` trailer, and record the same command green on the repair head. Retain coverage that ID-bearing historical output validates. The report must carry the rejected merge command, output, base and head, plus the rerun command, arguments, repair base/head and result.

Disposition: move this attempt to `check.fix` for A. No merge gates or push attempted while verification is red.

## check.repair completion: 2026-11-06, operator ruling

Verdict: **ready**. F1 is **closed as operator-accepted**. No open Fixes, operator actions or handoffs to A remain.

The operator's explicit ruling in the resumed check.repair prompt (2026-11-06, watch pane) accepts the existing C6 recording, L5 at `ca131f5711`, despite the later writer quickref change from `577dc588b2`, and directs: "No new paid recording run." The standing instruction is "just make it pass, not so much strict testing. Good enough is good enough". This ruling supersedes F1's former requirement for a new capture or renewed grant. Recorded the acceptance directly under plan C6. The original recording provenance remains unchanged.

Re-read both reviews and the current leaf contracts. Head remains `dc444643b9be74abf1fdf2eb44b0c3cee92e505d`, tree `50ed6760d13bd85096be269077b53569f9bfe4d1`, with a clean code worktree. There are no code or test repairs and no new commits. Prior green criterion proofs remain applicable to the unchanged tree, with C6 accepted by this ruling. No paid sessions launched, so usage remains 100 of 102. No reusable B Nits remain to record. A's Nits stay deferred as recorded in review-A.md.

Evidence: `check repair-b-ruling-state: 0 implementation/check-repair-b-ruling-state-1793970262719-3279283.log`, read back with `akrogon log`, records both reviews, the unchanged head/tree, clean worktree and resumed check.repair state. `akrogon verify` returned exit 0 and reused green receipt `d59bf479-d292-49c5-8581-eef3c62e446a` for tree `50ed6760d13bd85096be269077b53569f9bfe4d1`. Ready for the merge move.

## check.repair: 2026-11-06

Head remains `dc444643b9be74abf1fdf2eb44b0c3cee92e505d`, with a clean worktree. Re-read the current skill and references, brief, design, plan, implementation report, both initial reviews and readiness grants. A has no Fixes. B has only operator action F1. A's two Nits remain deferred and are not repair work.

F1 remains open. No newer grant or specific ruling accepting the changed quickref input is recorded. Grants[2] still allows 102 total sessions, of which 100 are used. The planned recorder's upper bound is 24 sessions, so another planned run cannot fit the remaining 2. Its authorized principal remains the Claude implementer using the operator's local Claude login at the recorded pins. No paid launch, credential access, code edit, commit or test rerun was performed in this pass. There are no doable Fixes and nothing to hand to A in place of the operator action.

Required operator action: renew the recording authorization for the existing Claude principal, keeping the 24-session per-run limit and raising the leaf total to at least 124 for one additional planned run, or explicitly accept the existing C6 recording despite the changed writer quickref. The existing chrome-only ruling does not resolve this input change. No launch was attempted. The observed blocker is the pre-launch bound comparison `100 + 24 > 102`, together with the grant's stop line. Owner: operator.

Evidence: `check repair-b-final-disposition: 0 implementation/check-repair-b-final-disposition-1793969540723-3245946.log`, read back with `akrogon log`; `check repair-b-findings: 0 implementation/check-repair-b-findings-1793969530621-3245534.log` records the unchanged grants and clean reviewed head. Prior green verification remains evidence for the unchanged tree. Per the skill's operator-only rule, stop at `failed` without rerunning checks while only F1 remains.

Date: 2026-11-06. Phase: check.review. Verdict: **fix**.

Base: `577dc588b2d0744f3b46e66462395493e8166420`.
Reviewed head: `dc444643b9be74abf1fdf2eb44b0c3cee92e505d`.
Reviewed tree: `50ed6760d13bd85096be269077b53569f9bfe4d1`.

Reviewed the brief, design, complete plan and implementation notes, implementation report, readiness grants, changed code and tests, fixture provenance, affected skill docs and reference-index pointers. Initial review performed blind. No peer review read or contact made. No code changed or committed.

## Findings

No product-code Fix found. The operator-only verification finding below gates C6 and therefore sets the verdict to fix. No Nits held.

The shared refusal helper uses the existing persona pattern and clash function. Fresh init checks fixed names before hosting traffic and writes, after the unchanged existing-ledger branch. Preview reserves accepted titles before draws, preserves recorded names and implements legacy/ledger-less fallback and update refusal. Name-reason entries precede the completed plan entry in one ledger update. Existing criterion tests cover these outcomes.

## Operator actions

### F1. Authorize a current-input recording after the final rebase (closed as operator-accepted, 2026-11-06)

Current disposition: the operator's explicit ruling in the completion entry above accepts L5 for C6 despite the quickref change. The original finding and prior stop below are historical evidence, not an open action.

**Action and owner:** operator must renew the recording grant for the existing Claude implementer principal, local Claude login and pinned `claude-sonnet-5-5` high sessions before another planned recorder run. One additional run at the existing 24-session bound requires raising the leaf total from 102 to at least 124, because 100 sessions have been used. Keep the existing targets, cleanup and exclusions. The capture belongs with the authorized Claude principal, not an unauthorized launch by this review seat. If the operator instead accepts the existing recording despite the changed writer input, record that specific ruling against C6.

**Real source and trace:** the final refresh rebased the implementation onto `577dc588b2`. That main history changes `.claude/skills/write-satellite-content/kit/quickref.md:48`, adding the category-total writing instruction. `write-satellite-batch/SKILL.md` declares `batch.parent: write-satellite-content`; `context-build.ts:179` selects that parent's frontmatter and `:250` injects its quickref into actual writer sessions. This is a model-facing instruction change, not merely a changed validator. All four L5 recording metadata files still name source and consumer revision `ca131f57114643c40fa9954a77f3de55ec23836e`, before that instruction. Their recording time is `2026-11-06T12:06:29.716Z`. A direct diff from that recorded revision to the reviewed head confirms the changed instruction.

**Consequence today:** the newly committed fixture content is evidence from the previous writer instructions. The green deterministic replay does not prove a recording through the final writer inputs. Plan C6 explicitly identifies the writer instructions as model-facing inputs and says to rerun after any such input changes. The installed standing-design recorded-output rule also covers changed instructions. This is a material C6 proof gap, not a claim that the generated pages currently contain incorrect category totals.

**Attempt, identity and observed limit:** B audited metadata and the source diff without using credentials or launching a model. No external request was attempted because check.review forbids covered launches. The existing planned recorder has a 24-session upper bound, while grants[2] has only `102 - 100 = 2` remaining, so `100 + 24 > 102`. Its stop line requires renewed approval before such a run. This is separate from the operator's recorded acceptance of old names in chrome, which is honored here and does not address the later quickref change.

**Evidence:** `check review-b-current-recording-input: 0 implementation/check-review-b-current-recording-input-1793969387036-3238572.log`, read back with `akrogon log`; `check review-b-injection-trace: 0 implementation/check-review-b-injection-trace-1793969436076-3240656.log`; plan C6; readiness grants[2]; report Resume 3 and final proof. The relevant standing rule is `/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md`.

No paid operation was launched during review. Do not route grant renewal as a code Fix for the repair seat. Resolve this operator action before accepting a fresh capture or explicitly change the proof requirement.

## Verification

- **V1 Current head:** `akrogon verify` returned exit 0 and reused receipt `d59bf479-d292-49c5-8581-eef3c62e446a` for tree `50ed6760d13bd85096be269077b53569f9bfe4d1`. The final empty trailer commit has the same tree as the implementation's verified head. Read back both retained cheap logs, including `check cheap: 0 implementation/check-cheap-1793969099455-3203124.log`. The fixture network is included. No runner, package, lockfile or check configuration changes skip or filter planned tests.
- **V2 Current assembly and recorder:** `check review-b-current-assembly-recorder: 0 implementation/check-review-b-current-assembly-recorder-1793969230192-3226730.log`, read back with `akrogon log`: 127 pass, 0 fail, 436 assertions. Ran the frozen dependency setup under the install lock before `bun test --isolate` on the two changed suites. This supplies current evidence after main's assembly-test changes.
- **V3 Planned deterministic proofs:** read back `check post-fix-plan-dir: 0 implementation/check-post-fix-plan-dir-1793899983853-481691.log`: 229 tests across 11 files, including C1-C5 and snapshot preservation. The directory invocation matches the configured `test:satellite-network-plan` runner. Reviewed the retained red-before and deliberate-break evidence in the plan and the final fixture/negative-suite output. Test fixture alignment preceded this final plan-suite run. Renderer expectations were recorded before `check u4-expectations-post: 0 implementation/check-u4-expectations-post-1793967118080-2849498.log`, whose log was read back. Earlier sweep reds were followed by the retained passing reruns after title-fixture fixes.
- **V4 Launch audit:** `check review-b-launch-audit: 0 implementation/check-review-b-launch-audit-1793969282137-3232900.log`, read back with `akrogon log`. The seven recorder runs match the timing rows and retained logs. Count is `2 + 11 + 11 + 14 + 16 + 24 + 0 + 22 = 100`. The 2 are the chart proof. L5 metadata has 24 sessions, both pins at the granted tier and $13.7905741 total, repeated per site for the same run, not four costs. Other failed-run costs remain explicitly unknown. Each failed run's log records scratch absence and zero consumer trust keys. L5 records verify acceptance after five rounds and cleanup. No unexplained launch or session overrun found. L6 reached no paid stage. L7's guard refused session 23 before launch.
- **V5 Fixture boundaries:** L5 metadata covers 75 pages plus four chrome units. The control config, homepage-chain seed/recordings and bookstore fixture have no changes. Content changes are in the recorder-output commit. Dists and renderer expectations were refreshed through the existing render path. The four unchanged chrome files are accepted under the explicit operator ruling and are not another finding.

Read-back summaries are retained in `implementation/check-review-b-proof-logs-1793969253122-3230839.log` and `implementation/check-review-b-readback-1793969330814-3236160.log`.

## Documentation and test changes

Opened the changed behavior's planner skill, entity skill, fixture README and the reference-index area entries. Planner documentation describes the implemented refusal, name order and reason entries. No `AREA.md` changed or was deleted, so no changed-area path inventory is required. No lesson line was removed. Checked the two added lesson histories against the paid-run failure/cleanup evidence without using `learnings/LESSONS.md` as review input. There are no reusable review Nits to record.

The appendix lists every `Test-Change:` trailer in `577dc588b2d0744f3b46e66462395493e8166420..HEAD`. Applied the installed `src/test-files.ts` path rule: all 227 changed existing test paths have citations. The 373 trailers are accepted by source as follows: C3 justifies valid/distinct helper titles; C1/C5 and D1 justify legacy restaging and the title expectation; update redraw is unreachable under recorded-name preservation and has the C5 clash successor; C1 limits pool-vocabulary checks to drawn names; real capture output supports the baseline, recorder output, dists and renderer expectations. The schema-stamp case is an added test, with no old expectation changed. The empty commit supplies the four renamed asset paths' citations. These documentary citations do not cure F1's recording-input gap.

## Test-Change trailers


```text
commit dc444643b9be74abf1fdf2eb44b0c3cee92e505d
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/assets/og-card.a4becf8192923fa4.svg removed by the re-render (content hash moved with the working title) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/assets/og-card.fad580d8dd098575.svg removed by the re-render (content hash moved with the working title) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/assets/og-card.a20f9f98fcce1c10.svg removed by the re-render (content hash moved with the working title) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/assets/og-card.2ba439a0454bf827.svg removed by the re-render (content hash moved with the working title) per brief criterion 6

commit d4c056ffe7eb9739bd7c2a022be21d55194f1a20

commit 871d55c18c07c317cc32b7b268433a4c90c5404e

commit 38b5fc809d54909220bd5f63afa115c51cd802be

commit 59720daefda3714dcd7959aa899f185a2ea7d668
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/README.md doc update per plan D13 (grant literal and re-record set), no expectation changed

commit b7a15b1b6633058ef982dca3bf4b6bcca4bed84a
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.0.0.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.0.1.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.1.0.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.1.1.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.10.0.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.10.1.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.10.2.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.10.3.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.11.0.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.11.1.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.11.2.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.11.3.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.2.0.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.3.0.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.4.0.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.5.0.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.0.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.1.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.2.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.3.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.0.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.1.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.2.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.3.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.0.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.1.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.2.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.3.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.4.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.7.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.8.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.9.0.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.9.1.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.9.2.json re-recorded via record-expectations.ts --record after the e4de963765 content re-record (real render output)

commit ad0bb37e4880db1167722801ce64825ce42a6e29
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/build-record.json re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/404.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/appliance-installation/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/assets/og-card.b58f3c042dc19d41.svg re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/awards-and-recognition/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/contact/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/contact/thank-you/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/plumbing-installation-services/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/plumbing-installation-services/poets-square/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/roto-rooter-jingle-turns-67/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/water-heater-services/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/water-heater-services/iron-horse/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/why-you-should-consider-plumbing-as-a-career/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/build-record.json re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/404.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/assets/og-card.7029dbf6a926ce37.svg re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/contact/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/contact/thank-you/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/drain-specialists/catalina-pipe-services/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/drain-specialists/cottonwood-plumbing-drain/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/drain-specialists/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/leak-detection-services/acoustic-vs-infrared-leak-detection/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/leak-detection-services/copper-state-rooter/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/leak-detection-services/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/leak-detection-services/old-pueblo-drain-co/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/licensed-bonded-and-insured/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/tank-water-heater-sizing/desert-line-plumbing/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/tank-water-heater-sizing/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/tank-water-heater-sizing/mission-district-plumbing/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/water-heater-installers/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/water-heater-installers/saguaro-mechanical/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/water-heater-installers/sonoran-flow-works/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/water-heater-installers/standard-vs-high-efficiency-heaters/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/build-record.json re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/404.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/assets/og-card.e7b3c17585ac60c2.svg re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/contact/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/contact/thank-you/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/drain-and-sewer-care-hub/choosing-a-safer-drain-cleaner/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/drain-and-sewer-care-hub/cleaning-the-pop-up-stopper/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/drain-and-sewer-care-hub/decoding-gurgle-sounds/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/drain-and-sewer-care-hub/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/drain-and-sewer-care-hub/reading-a-main-cleanout-cap/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/drain-and-sewer-care-hub/removing-hair-from-a-shower-trap/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/our-story/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/water-heater-upkeep-hub/bleeding-the-radiant-loop/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/water-heater-upkeep-hub/calibrating-a-heater-thermostat/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/water-heater-upkeep-hub/draining-scale-fast/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/water-heater-upkeep-hub/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/water-heater-upkeep-hub/testing-high-limit-switch/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/water-heater-upkeep-hub/testing-the-pressure-relief-valve/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/build-record.json re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/404.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/assets/og-card.415d3873cfa2b4d8.svg re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/bosque-farms/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/contact/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/contact/thank-you/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/corrales/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/kitchen-plumbing/how-do-i-prevent-a-smelly-kitchen-sink/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/kitchen-plumbing/how-to-prevent-my-kitchen-sink-from-getting-clogged/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/kitchen-plumbing/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/kitchen-plumbing/what-can-go-into-the-garbage-disposal/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/kitchen-plumbing/what-to-do-if-kitchen-sink-is-leaking-from-the-faucet-base/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/kitchen-plumbing/why-is-there-water-under-my-kitchen-sink/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/licenses-certifications-and-insurance/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/how-can-i-avoid-clogs-in-my-garbage-disposal/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/how-can-i-extend-the-lifespan-of-my-water-heater/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/how-can-i-prevent-foul-odors-from-my-drains/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/how-can-i-prevent-plumbing-leaks/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/how-do-i-shut-off-the-water-supply-to-my-house/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/how-to-maintain-my-plumbing-system-to-prevent-issues/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/should-i-turn-off-the-water-for-vacations/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/what-are-some-tips-to-conserve-water-at-home/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/what-are-the-signs-of-a-hidden-water-leak/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/whats-the-best-way-to-thaw-frozen-pipes/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/whats-the-importance-of-water-pressure-maintenance/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/torrance-county/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/water-heaters/how-often-should-i-flush-my-tankless-water-heater/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/water-heaters/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/water-heaters/what-is-the-anode-rod-in-a-water-heater/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/water-heaters/why-do-i-not-have-hot-water/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/water-heaters/why-is-my-water-heater-making-strange-noises/index.html re-rendered from the e4de963765 re-recorded content per brief criterion 6

commit 1a346ecdef742577eb958d08fa97a9742860297f
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/briefs/appliance-installation.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/briefs/awards-and-recognition.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/briefs/contact.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/briefs/home.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/briefs/iron-horse.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/briefs/plumbing-installation-services.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/briefs/poets-square.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/briefs/roto-rooter-jingle-turns-67.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/briefs/thank-you.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/briefs/water-heater-services.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/briefs/why-you-should-consider-plumbing-as-a-career.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/evidence/appliance-installation.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/evidence/awards-and-recognition.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/evidence/contact.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/evidence/home.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/evidence/iron-horse.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/evidence/plumbing-installation-services.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/evidence/poets-square.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/evidence/roto-rooter-jingle-turns-67.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/evidence/thank-you.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/evidence/water-heater-services.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/evidence/why-you-should-consider-plumbing-as-a-career.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/pages/appliance-installation.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/pages/awards-and-recognition.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/pages/contact.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/pages/home.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/pages/iron-horse.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/pages/plumbing-installation-services.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/pages/poets-square.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/pages/roto-rooter-jingle-turns-67.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/pages/thank-you.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/pages/water-heater-services.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/pages/why-you-should-consider-plumbing-as-a-career.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/recording-meta.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/weave-manifest.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/briefs/acoustic-vs-infrared-leak-detection.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/briefs/catalina-pipe-services.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/briefs/contact.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/briefs/copper-state-rooter.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/briefs/cottonwood-plumbing-drain.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/briefs/desert-line-plumbing.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/briefs/drain-specialists.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/briefs/home.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/briefs/leak-detection-services.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/briefs/licensed-bonded-and-insured.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/briefs/mission-district-plumbing.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/briefs/old-pueblo-drain-co.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/briefs/saguaro-mechanical.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/briefs/sonoran-flow-works.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/briefs/standard-vs-high-efficiency-heaters.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/briefs/tank-water-heater-sizing.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/briefs/thank-you.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/briefs/water-heater-installers.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/evidence/acoustic-vs-infrared-leak-detection.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/evidence/catalina-pipe-services.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/evidence/contact.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/evidence/copper-state-rooter.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/evidence/cottonwood-plumbing-drain.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/evidence/desert-line-plumbing.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/evidence/drain-specialists.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/evidence/home.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/evidence/leak-detection-services.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/evidence/licensed-bonded-and-insured.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/evidence/mission-district-plumbing.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/evidence/old-pueblo-drain-co.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/evidence/saguaro-mechanical.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/evidence/sonoran-flow-works.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/evidence/standard-vs-high-efficiency-heaters.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/evidence/tank-water-heater-sizing.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/evidence/thank-you.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/evidence/water-heater-installers.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/pages/acoustic-vs-infrared-leak-detection.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/pages/catalina-pipe-services.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/pages/contact.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/pages/copper-state-rooter.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/pages/cottonwood-plumbing-drain.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/pages/desert-line-plumbing.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/pages/drain-specialists.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/pages/home.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/pages/leak-detection-services.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/pages/licensed-bonded-and-insured.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/pages/mission-district-plumbing.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/pages/old-pueblo-drain-co.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/pages/saguaro-mechanical.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/pages/sonoran-flow-works.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/pages/standard-vs-high-efficiency-heaters.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/pages/tank-water-heater-sizing.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/pages/thank-you.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/pages/water-heater-installers.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/recording-meta.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/weave-manifest.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/briefs/bleeding-the-radiant-loop.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/briefs/calibrating-a-heater-thermostat.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/briefs/choosing-a-safer-drain-cleaner.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/briefs/cleaning-the-pop-up-stopper.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/briefs/contact.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/briefs/decoding-gurgle-sounds.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/briefs/drain-and-sewer-care-hub.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/briefs/draining-scale-fast.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/briefs/home.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/briefs/our-story.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/briefs/reading-a-main-cleanout-cap.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/briefs/removing-hair-from-a-shower-trap.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/briefs/testing-high-limit-switch.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/briefs/testing-the-pressure-relief-valve.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/briefs/thank-you.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/briefs/water-heater-upkeep-hub.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/evidence/bleeding-the-radiant-loop.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/evidence/calibrating-a-heater-thermostat.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/evidence/choosing-a-safer-drain-cleaner.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/evidence/cleaning-the-pop-up-stopper.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/evidence/contact.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/evidence/decoding-gurgle-sounds.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/evidence/drain-and-sewer-care-hub.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/evidence/draining-scale-fast.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/evidence/home.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/evidence/our-story.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/evidence/reading-a-main-cleanout-cap.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/evidence/removing-hair-from-a-shower-trap.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/evidence/testing-high-limit-switch.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/evidence/testing-the-pressure-relief-valve.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/evidence/thank-you.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/evidence/water-heater-upkeep-hub.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/pages/bleeding-the-radiant-loop.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/pages/calibrating-a-heater-thermostat.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/pages/choosing-a-safer-drain-cleaner.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/pages/cleaning-the-pop-up-stopper.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/pages/contact.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/pages/decoding-gurgle-sounds.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/pages/drain-and-sewer-care-hub.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/pages/draining-scale-fast.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/pages/home.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/pages/our-story.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/pages/reading-a-main-cleanout-cap.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/pages/removing-hair-from-a-shower-trap.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/pages/testing-high-limit-switch.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/pages/testing-the-pressure-relief-valve.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/pages/thank-you.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/pages/water-heater-upkeep-hub.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/recording-meta.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/weave-manifest.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/bosque-farms.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/contact.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/corrales.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/home.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/how-can-i-avoid-clogs-in-my-garbage-disposal.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/how-can-i-extend-the-lifespan-of-my-water-heater.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/how-can-i-prevent-foul-odors-from-my-drains.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/how-can-i-prevent-plumbing-leaks.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/how-do-i-prevent-a-smelly-kitchen-sink.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/how-do-i-shut-off-the-water-supply-to-my-house.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/how-often-should-i-flush-my-tankless-water-heater.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/how-to-maintain-my-plumbing-system-to-prevent-issues.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/how-to-prevent-my-kitchen-sink-from-getting-clogged.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/kitchen-plumbing.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/licenses-certifications-and-insurance.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/maintenance-and-prevention.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/should-i-turn-off-the-water-for-vacations.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/thank-you.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/torrance-county.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/water-heaters.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/what-are-some-tips-to-conserve-water-at-home.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/what-are-the-signs-of-a-hidden-water-leak.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/what-can-go-into-the-garbage-disposal.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/what-is-the-anode-rod-in-a-water-heater.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/what-to-do-if-kitchen-sink-is-leaking-from-the-faucet-base.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/whats-the-best-way-to-thaw-frozen-pipes.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/whats-the-importance-of-water-pressure-maintenance.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/why-do-i-not-have-hot-water.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/why-is-my-water-heater-making-strange-noises.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/why-is-there-water-under-my-kitchen-sink.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/bosque-farms.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/contact.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/corrales.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/home.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/how-can-i-avoid-clogs-in-my-garbage-disposal.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/how-can-i-extend-the-lifespan-of-my-water-heater.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/how-can-i-prevent-foul-odors-from-my-drains.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/how-can-i-prevent-plumbing-leaks.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/how-do-i-prevent-a-smelly-kitchen-sink.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/how-do-i-shut-off-the-water-supply-to-my-house.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/how-often-should-i-flush-my-tankless-water-heater.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/how-to-maintain-my-plumbing-system-to-prevent-issues.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/how-to-prevent-my-kitchen-sink-from-getting-clogged.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/kitchen-plumbing.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/licenses-certifications-and-insurance.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/maintenance-and-prevention.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/should-i-turn-off-the-water-for-vacations.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/thank-you.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/torrance-county.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/water-heaters.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/what-are-some-tips-to-conserve-water-at-home.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/what-are-the-signs-of-a-hidden-water-leak.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/what-can-go-into-the-garbage-disposal.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/what-is-the-anode-rod-in-a-water-heater.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/what-to-do-if-kitchen-sink-is-leaking-from-the-faucet-base.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/whats-the-best-way-to-thaw-frozen-pipes.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/whats-the-importance-of-water-pressure-maintenance.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/why-do-i-not-have-hot-water.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/why-is-my-water-heater-making-strange-noises.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/evidence/why-is-there-water-under-my-kitchen-sink.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/bosque-farms.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/contact.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/corrales.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/home.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/how-can-i-avoid-clogs-in-my-garbage-disposal.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/how-can-i-extend-the-lifespan-of-my-water-heater.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/how-can-i-prevent-foul-odors-from-my-drains.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/how-can-i-prevent-plumbing-leaks.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/how-do-i-prevent-a-smelly-kitchen-sink.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/how-do-i-shut-off-the-water-supply-to-my-house.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/how-often-should-i-flush-my-tankless-water-heater.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/how-to-maintain-my-plumbing-system-to-prevent-issues.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/how-to-prevent-my-kitchen-sink-from-getting-clogged.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/kitchen-plumbing.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/licenses-certifications-and-insurance.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/maintenance-and-prevention.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/should-i-turn-off-the-water-for-vacations.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/thank-you.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/torrance-county.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/water-heaters.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/what-are-some-tips-to-conserve-water-at-home.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/what-are-the-signs-of-a-hidden-water-leak.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/what-can-go-into-the-garbage-disposal.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/what-is-the-anode-rod-in-a-water-heater.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/what-to-do-if-kitchen-sink-is-leaking-from-the-faucet-base.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/whats-the-best-way-to-thaw-frozen-pipes.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/whats-the-importance-of-water-pressure-maintenance.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/why-do-i-not-have-hot-water.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/why-is-my-water-heater-making-strange-noises.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/pages/why-is-there-water-under-my-kitchen-sink.md re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/recording-meta.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/weave-manifest.json re-recorded by record-fixture-weave.ts L5 (verify accepted) per brief criterion 6

commit 009fd5f3322cc8871fdaab89dbb21136d08f098b

commit f3dffc503483179d8af1b770d14353b59313b49b
Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts added the case "a draft without _schema_version assembles, and the evidence is stamped 1.0.0" in 281f0994b5; no existing expectation changed

commit 7fe77b719b8b5a48bb7297d7a2e354d6f01d0c9d

commit fdaf99a720691a3952afa75ea66715322d3188f5

commit 181f826c99b4791d7509e5ab18516bb8a18efa8c

commit 8686375d6a8dfee9e7cd1ec03c28e6e56eb7eec8
Test-Change: .claude/skills/arch-define-entity/test/editorial-identity-e2e.fixtures.ts brief criterion 3: site-5 clone takes the title 'Sonoran Drain Journal' (its domain), no assertion changed
Test-Change: .claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts brief criterion 3: the 21 pool clones take titles 'Poolsite N', no assertion changed

commit 418580726c436587145b8096e974e4811638d3d0
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/phases/pools-test.ts brief criterion 1 and plan D11: fixture sites now carry their working_title, which draws no pool vocabulary; C4 skips names equal to the site's working_title

commit c52f325ba939979e8622779bf482585c36fa5883
Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json brief criterion 1: real capture output; 12 persona/sitemap/schema hashes moved to the working_title names, file set unchanged

commit a3435d8f8f6e71ed5921eda079c711ef751557b4
Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts brief criteria 1, 3, 5 and plan D1/D11: valid helper titles, legacy restaging of four draw proofs, override test expects the working_title, update-redraw case retired as unreachable

commit e4755a8defd485f48a898a2f3d0fcca9c6a504b0
Test-Change: .claude/skills/arch-plan-satellite-network/test/init.test.ts brief criterion 3: init refuses the lowercase schemaSite title; working_title becomes 'Fixture N', no assertion changed
Test-Change: .claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts brief criterion 3: init refuses the lowercase fixture title; working_title becomes 'Fixture N', no assertion changed

commit 9a7e1750b61546dc24c3a5caf4fae2416da2f81a

commit 7f051eda9c831cfdd4ee7d014fe790b8374d4c60

commit be7c624fb54b60309a41ef6a1837778ce0918b36
Test-Change: .claude/hooks/tests/fixture-weave-recorder.test.ts plan D10: the recorder's GRANT literal names the 2026-11-05 operator grant (readiness.yaml grants[0]); the test's literal follows, no expectation changed

commit ceb61d57e6fe47e9ddb5080ae513d56529bafa8b
Test-Change: .claude/skills/arch-plan-satellite-network/test/init.test.ts working-title-name C3: add five init cases; existing cases unchanged
Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts working-title-name C1 C2 C4 C5: add criterion cases and a legacy-ledger helper; existing cases unchanged
Test-Change: .claude/hooks/tests/fixture-weave-recorder.test.ts working-title-name C6: add a four-handoff case; preload emits a configurable handoff count, default one
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/phases/working-title-test.ts working-title-name C1: new fixture phase asserting persona, home title and rendered home title carry working_title
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/phases/phases.ts working-title-name C1: list the new working-title phase

```
