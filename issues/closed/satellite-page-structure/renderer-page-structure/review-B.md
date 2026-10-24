# Review B: renderer-page-structure

Date: 2026-10-22
Phase: check.review (initial, blind)
Base: bd38d7ecc6b7b9396f22243058f51517670cab28
Reviewed head: 102cc7d61e15a21ec98eed5e063eee6857f31b6e
Verdict: fix

## Fixes

### F1: C3 no longer checks the previous recorded output

Locations: `test/fixture-ctx.ts:410`, all 26 existing `test/fixtures/renderer-expectations/*.json` files, and plan D8/C3.

Real source: `record-expectations.ts` calls `buildFixtureSites`, which now strips h1s from its shared seed for every version. The expectation sweep renders those changed inputs through the older frozen bundles and compares them to replacement hashes. For the actual previous version 1.9.2, site-1's recorded dist hash changes from `6c44098975957643a9b10be5ca1f3ffbd78400a283625f5b4433285f8f153e2d` to `5b91b1e49cbfd1b8518a23d929498e568b7ed34d3e9dc1b22a41837f8f92a29d`; all four site hashes change.

Consequence today: the green sweep proves reproduction of replacement baselines, not byte identity with the previously recorded expectation required by brief done-criterion 3. `render-frozen-tight-list.test.ts` checks tight-list markup and does not compare recorded tree hashes, so C3a does not supply the missing proof either. Old bundle files themselves are unchanged; this finding concerns the lost acceptance proof, not a claim that deployed pinned sites changed.

The requirement for h1-free new-version inputs does not contradict the old-version expectations. Plan D8 and the trailer's reference to stripping explain the new hashes but do not authorize replacing the criterion's reference output. Keep original recorded expectations and exercise the previous renderer against its original inputs, while repairing the inputs used by the new renderer. Record a current passing C3 proof. Existing expectation corrections belong to A under the repair split.

Evidence: `check review-b-expectation-diff: 0 implementation/check-review-b-expectation-diff-1792620020673-54048.log`; `check c3sweep: 0 implementation/check-c3sweep-1792619890634-31491.log`, both read back with `akrogon log`. The implementation report also explicitly acknowledges the old expectations were replaced.

### F2: The halt reports the wrong post-frontmatter body line

Locations: `scripts/site-dist.ts:802`; frozen `renderers/1.10.0/render.js:18299`; `test/page-structure-render.test.ts:248-249`.

Real source: `write-satellite-content/scripts/content-weaver-contract.ts`'s `serializeMarkdownDocument` emits `---\n\n` before the body's first content line. `parseFrontmatter` retains the blank line in its body and `collectSources` passes that body unchanged. The new `.replace(/^\s*\n/, "")` removes leading body lines before detection without adding their count back. An upgraded page authored in that normal format therefore reports line 1 for a heading actually on body line 2. Additional leading blank lines increase the error.

Consequence today: the operator's required repair location is wrong. This violates done-criterion 1 and the design's explicit definition of body line as the detector line within the post-frontmatter body passed by `collectSources`. The committed test encodes the same wrong line, so it cannot catch the defect.

A boundary reproduction reused the committed fixture builder and called `renderSiteDist`, then compared the actual post-frontmatter heading line with the halt. It printed `actual post-frontmatter home heading line: 2` followed by `/ body line 1: A Second Title In The Body` and failed. The temporary script and generated fixture were removed.

Evidence: `check review-b-body-line: 1 implementation/check-review-b-body-line-1792620061813-54909.log`, read back with `akrogon log`. This is caused directly by the leaf diff, so no unrelated-red retry applies. Pass the original body to the detector, correct the assertions using the real serialized-page source above, and regenerate the frozen bundle. The existing expectation correction belongs to A under the repair split.

### F3: The planned C2 command runs no cases

Locations: plan C2 command and `implementation/report.md` criterion proofs.

The exact planned invocation is `bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/page-structure-render.test.ts -t "once per hero variant"`. At the reviewed head it exits 1: `regex "once per hero variant" matched 0 tests`, skipping all seven tests. This is the criterion's named proof command and blocks independently of a realistic-source requirement.

The kept implementation C2 log does show all four variants passing, and `implementation/brief-2.md` instead names `-t "the not-found message appears once"`. That narrower command is plausible, but the report never records the proof-command correction, its reason, or the equivalence/deliberate-break evidence required by plan.synthesis. A should record that correction and current proof, showing all four cases run and the duplicate-lede break fails. Do not change the criterion. This is handed to A under the proof-command correction exception.

Evidence: `check review-b-planned-c2: 1 implementation/check-review-b-planned-c2-1792620084402-55914.log`; existing `check c2: 0 implementation/check-c2-1792619863307-29320.log`; original red `check c2: 1 implementation/check-c2-1792619323764-3864687.log`. All read back with `akrogon log`. No unrelated-red retry applies: the mismatch is between this leaf's planned filter and its own new test names.

## Verification and scope

Read brief, design, plan, implementation report, skill and ponytail reference before inspecting the diff. Debate is disabled, so no positions/rebuttal files are expected. Did not read the peer review or contact the peer. No grants or external operations are required.

Read the changed behavior's current documentation in `dev-render-satellite/SKILL.md` and `subroutines/phases/run.md`, following `docs/reference-index.md` and `.claude/skills/AREA.md`. The documented halt-code addition is consistent. No AREA.md is changed or deleted. No lesson removal appears in the diff.

Diff inspection: `check review-b-inspect: 0 implementation/check-review-b-inspect-1792619996151-51222.log`, read back with `akrogon log`. Reviewed source changes, fixture transformation, tests, expectation replacements and frozen output. Worktree was clean before and after review; no code changed or committed.

Existing passing evidence, all read back with `akrogon log`:

- C1: `check c1: 0 implementation/check-c1-1792619861314-28293.log` (2 cases). Halt, clean render and no dist/preview creation pass except the incorrect line contract in F2.
- C2: `check c2: 0 implementation/check-c2-1792619863307-29320.log` (4 cases). Every hero variant has one visible not-found message and retains meta/og copy. Command correction remains F3.
- C3a: `check c3a: 0 implementation/check-c3a-1792619870979-30430.log` (tight-list markup regression).
- C3b: `check c3b: 0 implementation/check-c3b-1792619874824-30662.log` (upgrade intent/version recorded).
- C3 sweep: `check c3sweep: 0 implementation/check-c3sweep-1792619890634-31491.log` (27 versions, current-source drift, old-pin and removed-module scenarios). F1 limits what this proves.
- C4: `check c4: 0 implementation/check-c4-1792619863868-29466.log` (builtin imports, runtime pin, frozen detector halt). Source uses `SATELLITE_MARKDOWN_OPTIONS`; the frozen bundle inlines the detector.
- Required checks: implementation's `akrogon verify` result `check cheap: 0 implementation/check-cheap-1792619922824-34776.log`. No product/helper/test changes followed that run, only an empty trailer commit. Reused this evidence. Contrary to the report's limitations paragraph, `framework:verify:cheap` does not include `test:render-satellite`; that suite is in `framework:verify:core`/merge verification.

Original C1/C2/C4 red logs were read back: `check-c1-1792619319161-3864389.log`, `check-c2-1792619323764-3864687.log`, `check-c4-1792619333212-3865967.log`. They show the absent halt, duplicate visible copy on three variants, and old frozen bundle accepting an h1 body respectively. Current proof logs postdate the latest changes to their exercised source, fixtures and tests. No planned check or runner configuration was removed or disabled.

## Test-Change trailers

The trailers in base..HEAD are reproduced below. The path rule in akrogon's `src/test-files.ts` includes the `test` and `fixtures` segments, so the old expectation JSONs, fixture helper and repinned title test qualify.

The fixture-helper citation maps to the new halt's required input precondition. The title-test citation maps to the shipped new version and preserves the same title assertions. New 1.10.0 expectations are authorized by the new freeze. The 26 older-expectation citations do not justify discarding C3's original reference output (F1). The empty final commit supplies parseable citations but does not change this judgment.

```text
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.0.0.json re-recorded through record-expectations --record; stripBodyH1s changed the rendered fixture body bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.0.1.json re-recorded through record-expectations --record; stripBodyH1s changed the rendered fixture body bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.1.0.json re-recorded through record-expectations --record; stripBodyH1s changed the rendered fixture body bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.1.1.json re-recorded through record-expectations --record; stripBodyH1s changed the rendered fixture body bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.2.0.json re-recorded through record-expectations --record; stripBodyH1s changed the rendered fixture body bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.3.0.json re-recorded through record-expectations --record; stripBodyH1s changed the rendered fixture body bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.4.0.json re-recorded through record-expectations --record; stripBodyH1s changed the rendered fixture body bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.5.0.json re-recorded through record-expectations --record; stripBodyH1s changed the rendered fixture body bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.0.json re-recorded through record-expectations --record; stripBodyH1s changed the rendered fixture body bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.1.json re-recorded through record-expectations --record; stripBodyH1s changed the rendered fixture body bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.2.json re-recorded through record-expectations --record; stripBodyH1s changed the rendered fixture body bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.3.json re-recorded through record-expectations --record; stripBodyH1s changed the rendered fixture body bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.0.json re-recorded through record-expectations --record; stripBodyH1s changed the rendered fixture body bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.1.json re-recorded through record-expectations --record; stripBodyH1s changed the rendered fixture body bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.2.json re-recorded through record-expectations --record; stripBodyH1s changed the rendered fixture body bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.3.json re-recorded through record-expectations --record; stripBodyH1s changed the rendered fixture body bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.0.json re-recorded through record-expectations --record; stripBodyH1s changed the rendered fixture body bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.1.json re-recorded through record-expectations --record; stripBodyH1s changed the rendered fixture body bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.2.json re-recorded through record-expectations --record; stripBodyH1s changed the rendered fixture body bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.3.json re-recorded through record-expectations --record; stripBodyH1s changed the rendered fixture body bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.4.json re-recorded through record-expectations --record; stripBodyH1s changed the rendered fixture body bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.7.json re-recorded through record-expectations --record; stripBodyH1s changed the rendered fixture body bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.8.json re-recorded through record-expectations --record; stripBodyH1s changed the rendered fixture body bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.9.0.json re-recorded through record-expectations --record; stripBodyH1s changed the rendered fixture body bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.9.1.json re-recorded through record-expectations --record; stripBodyH1s changed the rendered fixture body bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.9.2.json re-recorded through record-expectations --record; stripBodyH1s changed the rendered fixture body bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.10.0.json new expectation file recorded by freeze-renderer for the new frozen version.
Test-Change: .claude/skills/dev-render-satellite/test/render-frozen-titles.test.ts repins VERSION_DIR 1.9.1 -> 1.10.0 so the shipped current version is the one proven; assertion shape unchanged.
Test-Change: .claude/skills/dev-render-satellite/test/fixture-ctx.ts stripBodyH1s added so rendered fixture bodies satisfy the new render halt; no test expectation changed
```

## Nits and operator actions

None. No reusable Nit is retained. The sibling writer's assembly refusal is a locked cross-leaf delivery dependency already disclosed in the report, not an additional criterion for this renderer leaf.

## Disposition

Request check.repair with verdict fix. F1 and F3 require A's expectation/proof-command work. F2 also requires correcting a locked test expectation before its source/frozen fix can be accepted. The repair seat owns the split and phase routing.


## 2026-10-22 check.repair

Reviewed both initial reviews and reread brief, design, plan, implementation report, check-issue and ponytail. Head remains `102cc7d61e15a21ec98eed5e063eee6857f31b6e`; no code or working-tree changes since initial review. Evidence: `check repair-b-state: 0 implementation/check-repair-b-state-1792620263074-60549.log`, read back with `akrogon log`.

No Fix is independently repairable by B under this skill's exception for correcting existing test expectations or proof commands. No code changed, no commits were made, and no tests were rerun because there are no changed proof inputs. Previous evidence remains subject to the three open findings. No operator action or missing proof machinery blocks this handoff. A's F1 duplicates B's F2 and is one repair, not a fourth finding.

### Handed to A

- B F1 (C3): restoring the original old-version recorded expectations is an existing-expectation correction. Use the existing `record-expectations.ts`/fixture helpers to exercise the previous frozen version on its original inputs and compare its original recorded hashes. Correct the C3 proof record as needed under the proof-command rule, retaining h1-free new-version inputs.
- B F2 / A F1 (C1): the required fix includes correcting existing `body line 1` assertions to the actual post-frontmatter line. This meets the test-expectation exception. Pass the unmodified body to the detector, correct those assertions with the serializer source cited above, regenerate the frozen bundle, and record red-before/green-after evidence and current affected criterion proofs.
- B F3 (C2): correcting the planned filter is a proof-command correction. Record old/new commands, reason, all four cases, deliberate-break evidence, and a current passing result in `implementation/report.md` under the plan.synthesis rule.

No reusable Nit is retained. A N1 is a report-only factual correction, not a blocking Fix or a reusable mechanism. Request `check.fix` for A to complete the listed exceptions.


## 2026-10-22 check.review: repair re-check

Verdict: ready
Prior reviewed base/head: `bd38d7ecc6b7b9396f22243058f51517670cab28` / `102cc7d61e15a21ec98eed5e063eee6857f31b6e`.
Handed-off base/head: `a1cad6b63d8b6250ecb6fb45f705f66f7aa5c77b` / `9df4297790f03655c7b4406cd2524dc6a5f466cb`.

Reread the skill, ponytail, brief, design, corrected plan and implementation report. Computed the required range-diff independently: `check recheck-b-range: 0 implementation/check-recheck-b-range-1792620608428-93336.log`. All six original commits are unchanged by rebase; only four repair commits are added. Reviewed those repairs from rebased prior head `fd025e01b`, not main's ranked-list changes. Evidence: `check recheck-b-diff: 0 implementation/check-recheck-b-diff-1792620608628-93335.log`. Both logs read back with `akrogon log`. Worktree clean, no review code changes or commits.

### Findings closed

- F1: closed. `d533eeb52` restores all 26 pre-existing expectation files and feeds their renderers the original fixture bodies. The new frozen version and source-drift proof use the repaired seed. Both `--record` and the sweep select the seed consistently. Independently verified every older expectation and frozen renderer is byte-identical to the original reviewed base: `check recheck-b-baselines: 0 implementation/check-recheck-b-baselines-1792620639921-95901.log` (empty `git diff --exit-code`, excluding only the new 1.10.0 files). The current sweep proves all 27 versions, including the previous 1.9.2 against its original expectation, plus both pinning scenarios.
- F2 / A F1: closed. `a2f2e1751` corrects both expected lines using the cited writer serializer's actual blank-line body shape. `78ea31391` passes the original body to the detector. `9df429779` regenerates the unshipped bundle and closure hash with that same fix. The corrected C1 test fails before the product fix (`f2-red`, expected line 2, received 1) and passes afterward (`f2-fix`), with current C1/C4 and source-vs-frozen output proofs passing after the refreeze.
- F3: closed. The plan and report now identify the old zero-match filter, corrected command, reason and equivalence evidence. The corrected filter executes all four intended hero cases. The cited original red C2 run exercises those same four cases and fails on the three duplicate-lede variants. The current corrected command passes all four. No criterion or case was removed and no live action widened.

### Verification evidence

Read all following logs back with `akrogon log`. Reused current proof runs because the reviewed head and proof inputs have not changed since them.

- `check f2-red: 1 implementation/check-f2-red-1792620450620-78159.log`; `check f2-fix: 0 implementation/check-f2-fix-1792620454433-78339.log`.
- `check c1: 0 implementation/check-c1-1792620517157-80815.log` (halt with correct lines, clean pages, no dist/preview on halt).
- `check c2: 0 implementation/check-c2-1792620517418-80903.log` (all four hero variants). Equivalence break: `implementation/check-c2-1792619323764-3864687.log`, 3 fail / 1 pass.
- `check c4: 0 implementation/check-c4-1792620517987-80985.log` (self-contained new frozen bundle, runtime pin and detector halt).
- `check c3a: 0 implementation/check-c3a-1792620523570-81129.log`; `check c3b: 0 implementation/check-c3b-1792620525374-81228.log`; `check c3titles: 0 implementation/check-c3titles-1792620525937-81567.log`.
- `check c3sweep: 0 implementation/check-c3sweep-1792620545747-81779.log` (original expectations for old versions, new-version expectation, source drift and both scenarios).
- `akrogon verify` on the repaired committed head: `check cheap: 0 implementation/check-cheap-1792620577010-84598.log`. The full merge check remains the merge phase's responsibility.

The repair changes no documented product behavior beyond correcting the body-line contract already specified by design. Reopened the renderer's SKILL.md halt documentation. No AREA.md, lesson, runner configuration or planned test is removed or disabled. Some old report limitation lines still describe the superseded baseline replacement, but the dated check.fix section explicitly records the restoration and current evidence, so this is not a material verification gap. No new blocking finding, retained Nit or operator action.

### Repair Test-Change trailers

The new trailers below supplement the initial list above. Accepted: the line corrections cite the real serializer source (F2), restoration of old recorded bytes cites C3/F1, and fixture/expectation-runner changes preserve those original inputs while repairing new-version inputs. These citations justify the existing-test changes.

```text
Test-Change: .claude/skills/dev-render-satellite/test/fixture-ctx.ts repairBodyH1s flag so old-version expectation inputs keep their recorded bodies; sweep proven green before merge.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.0.0.json restored to the recorded base bytes; review B F1 requires old bundles reproduce their existing recorded expectations.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.0.1.json restored to the recorded base bytes; review B F1 requires old bundles reproduce their existing recorded expectations.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.1.0.json restored to the recorded base bytes; review B F1 requires old bundles reproduce their existing recorded expectations.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.1.1.json restored to the recorded base bytes; review B F1 requires old bundles reproduce their existing recorded expectations.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.2.0.json restored to the recorded base bytes; review B F1 requires old bundles reproduce their existing recorded expectations.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.3.0.json restored to the recorded base bytes; review B F1 requires old bundles reproduce their existing recorded expectations.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.4.0.json restored to the recorded base bytes; review B F1 requires old bundles reproduce their existing recorded expectations.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.5.0.json restored to the recorded base bytes; review B F1 requires old bundles reproduce their existing recorded expectations.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.0.json restored to the recorded base bytes; review B F1 requires old bundles reproduce their existing recorded expectations.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.1.json restored to the recorded base bytes; review B F1 requires old bundles reproduce their existing recorded expectations.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.2.json restored to the recorded base bytes; review B F1 requires old bundles reproduce their existing recorded expectations.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.3.json restored to the recorded base bytes; review B F1 requires old bundles reproduce their existing recorded expectations.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.0.json restored to the recorded base bytes; review B F1 requires old bundles reproduce their existing recorded expectations.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.1.json restored to the recorded base bytes; review B F1 requires old bundles reproduce their existing recorded expectations.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.2.json restored to the recorded base bytes; review B F1 requires old bundles reproduce their existing recorded expectations.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.3.json restored to the recorded base bytes; review B F1 requires old bundles reproduce their existing recorded expectations.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.0.json restored to the recorded base bytes; review B F1 requires old bundles reproduce their existing recorded expectations.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.1.json restored to the recorded base bytes; review B F1 requires old bundles reproduce their existing recorded expectations.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.2.json restored to the recorded base bytes; review B F1 requires old bundles reproduce their existing recorded expectations.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.3.json restored to the recorded base bytes; review B F1 requires old bundles reproduce their existing recorded expectations.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.4.json restored to the recorded base bytes; review B F1 requires old bundles reproduce their existing recorded expectations.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.7.json restored to the recorded base bytes; review B F1 requires old bundles reproduce their existing recorded expectations.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.8.json restored to the recorded base bytes; review B F1 requires old bundles reproduce their existing recorded expectations.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.9.0.json restored to the recorded base bytes; review B F1 requires old bundles reproduce their existing recorded expectations.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.9.1.json restored to the recorded base bytes; review B F1 requires old bundles reproduce their existing recorded expectations.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.9.2.json restored to the recorded base bytes; review B F1 requires old bundles reproduce their existing recorded expectations.
Test-Change: .claude/skills/dev-render-satellite/test/record-expectations.ts per-version input seed via bundleHaltsBodyH1; old versions render the original bodies again.
Test-Change: .claude/skills/dev-render-satellite/test/page-structure-render.test.ts corrected expected body lines 1 -> 2 to match the writer serializer's post-frontmatter body shape (review F2 / B F2); red until the halt fix lands.
```

Request merge with verdict ready. All original Fixes are resolved; no required review work remains.


## 2026-10-22 merge attempt e21c2162-4d20-41db-971f-e0a12d0194b8

Wake: red run `e81275ff-4c2b-47fd-9881-2a25ade84851`. Rebase target `a1cad6b63d8b6250ecb6fb45f705f66f7aa5c77b`; rejected tested head `9df4297790f03655c7b4406cd2524dc6a5f466cb`. The command had already applied this top; no fetch/rebase performed by B.

Failing merge command exactly as the receipt records: `bun run framework:verify`, exit 1. Evidence: `implementation/check-verify-1792620952379-97668.log`, read through `akrogon log`. Its renderer stage printed only its parallel-runner banner and the parent ended with `error: script "framework:verify:core" exited with code 1`. The full log did not name the renderer's failing case.

Specific reproduction: `akrogon run-check --name merge-b-render-suite -- bun run test:render-satellite` on the rejected head. `check merge-b-render-suite: 1 implementation/check-merge-b-render-suite-1792621064278-283080.log`, read back with `akrogon log`: 258 pass, 1 fail. The failing case is `favicon e2e > exhausted upgrade leaves the ledger and all artifacts unchanged`, `favicon-e2e.test.ts:395`: expected `FAVICON_MARKS_EXHAUSTED`, received `VARIANT_SPREAD_EXHAUSTED`.

Cause in this leaf: the renderer bump makes the existing fixture's literal `to_version: "1.9.2"` differ from current `1.10.0`. `planFavicons` selects only current-version targets, so this fixture bypasses its intended favicon exhaustion gate and continues into variant spreading over the fabricated held-site network. Plan D9 already requires repinning this test; the initial implementation report incorrectly treated upstream's 1.9.2 repin as sufficient. This is a deterministic leaf-related mechanical version mismatch, not an unrelated red or a reason for a known-red comparison.

Mechanical repair `610fc39cf`: change only that upgrade input version to `1.10.0`. All expected values and byte-safety assertions remain unchanged. This is the merge skill's permitted mechanical version bump, not a correction of a test expectation. The commit carries a Test-Change trailer citing D9 and the preserved assertions.

After evidence: `check merge-b-favicon-repin: 0 implementation/check-merge-b-favicon-repin-1792621117386-300585.log`, same case passes with all four assertions. Read back through `akrogon log`. Supplemental C4 proof `check merge-b-c4: 0 implementation/check-merge-b-c4-1792621030355-282779.log` also read back. State/diff trace: `check merge-b-state: 0 implementation/check-merge-b-state-1792620978521-280902.log`, read back. No other code changes.

Rerunning the required full merge command via `akrogon verify --attempt e21c2162-4d20-41db-971f-e0a12d0194b8` on committed head `610fc39cf` (run `adaeb58a-5a69-4715-bfeb-021a901d6c7b`). Final result will be appended before any merge call.


Merge verification result: green on `610fc39cf99424b14af02b39a04d0f27424960bf`. `verify verify: 0 implementation/check-verify-1792621391948-300884.log`; read back with `akrogon log`. Actual verify receipt ID is `f8d584b8-7447-464f-b329-e4bfb187e069` (the earlier `adaeb58a-5a69-4715-bfeb-021a901d6c7b` is the setup run ID). The required `bun run framework:verify` completed with exit 0 on the mechanically repaired head. No advisory failure or retained Nit. Gathered all four completion-owner leaf briefs under satellite-page-structure and its ISSUE.md before the merge gate.
