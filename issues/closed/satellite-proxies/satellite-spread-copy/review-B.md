# Review B: satellite-spread-copy

Verdict: **fix**

Base: `84fd038548b945a3491554f1ed97479836eb27d2`.
Reviewed head: `5c257523db9a28c1a19c8ffa856007659bc6b4ee`.
Initial blind review, `check.review`, 2026-11-17. No peer review read or peer contacted. Product worktree unchanged.

## Fixes

### F1 [P1] Judge accepts bind to filtered outcome positions and can suppress an unrelated affected finding

Location: `.claude/skills/write-satellite-content/scripts/verify-network.ts:2702`, `:2732`.

Source: the documented copy-verdict recheck/decisions workflow. A verdict can contain an operator-accepted bound finding followed by a peer residual carrying the judge's disposition. `routeCopyVerdict` omits accepted findings, so `outcomes.entries()` no longer has the verdict's indices. The new consumed entry uses that filtered index as `snapshot_reference` even though the persisted snapshot contains the full verdict.

Concrete trace through the real verify main, using the existing fixture helpers:

1. Reach round 2 and `COPY_BOUND` with affected finding `f0` on site-1/site-2.
2. Change the peer's opening and collect its evidence. Recheck with the kept affected `f0` plus new peer residual `f1`; give the operator's accept for `f0` and the judge's accept for `f1`.
3. The gate closes, but the persisted judge entry is `reference: f1, snapshot_reference: 0`. The operator entry also binds snapshot 0.
4. Change site-1's opening, collect, and re-present both findings using references 0 and 1. The affected-page change correctly voids the operator's accept, but the unchanged peer accept still points at snapshot 0. Routing skips the affected finding. The run exits 0 and writes zero repairs instead of halting `COPY_BOUND`.

Consequence today: a legitimate peer disposition can accept an affected-page collision that neither the judge nor the operator accepted for its current content. It also produces duplicate peer consumed records on subsequent passes. This breaks brief criterion 2's bound halt and valid persisted decision references, and plan D4's verdict-index binding.

Required repair: bind judge entries to their original verdict position, preserving that identity through filtering/rebasing. Add the regression at the existing verify boundary, including the later affected-page edit and expected bound halt.

Evidence, read back with `akrogon log`:

`check b-index-binding: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-spread-copy/implementation/check-b-index-binding-1794955300502-1183058.log`

Short observed result: `{"code":0,"stdout":"WRITTEN .../repairs.json 0\n","stderr":""}` where `VERIFY_COPY_BOUND` was required. The log includes both incorrect persisted bindings and the later duplicate.

### F2 [P2] Judge consumption leaves an existing residual awaiting an operator

Location: `.claude/skills/write-satellite-content/scripts/verify-network.ts:2714`, `:2738`, `:2752`.

Source: a valid `copy-judgment-state.json` written by the pre-change verifier while a content-verify cycle is halted at `COPY_RESIDUAL`. The state schema/version remains compatible, so an in-progress cycle resumes with its existing `awaiting` entries.

Concrete trace: run the base revision's actual verify main to collect, route an affected/peer collision, and then keep only the peer subset. It writes the real residual awaiting record `f0`. Run the reviewed verifier against that same state with a kept residual and valid judge disposition. The new loop finds the awaiting record and writes its generation into `consumed`, but never removes it from `cycle.awaiting`. `awaitingNow` therefore still contains it, and the verifier halts `VERIFY_COPY_RESIDUAL: unanswered f0`. The persisted state contains the same generation in both awaiting and consumed. Following the printed operator-decisions recovery also encounters the consumed-generation conflict check.

Consequence today: an existing valid residual cannot complete through the judge's recorded decision. This directly breaks brief criterion 2's no-operator-wait outcome and plan D4's matched-awaiting consumption. The fixture state was produced by the real old implementation, not handwritten JSON.

Required repair: consuming a residual through the judge must clear the matching awaiting generation while preserving unrelated bound/voided entries. Cover an existing residual state and a no-op replay at the existing verify boundary.

Evidence, read back with `akrogon log`:

`check b-existing-residual-fixed-harness: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-spread-copy/implementation/check-b-existing-residual-fixed-harness-1794955367807-1268887.log`

Observed: `VERIFY_COPY_RESIDUAL: unanswered f0 "peer colliding framing": peer-9/page-01 "peer notes"`, exit 1 instead of 0. The log includes the old producer's awaiting record and the new persisted state.

The preceding `b-existing-residual` run was a temporary harness import-path error before any test ran (`ENOENT` resolving the copied base module's schema). Its kept log was read, the base module's original file URL was restored in the harness, and the corrected run above reached the actual product defect. It is not product or known-red evidence.

## Verification and criteria

Read the brief, design, full plan and report, lifecycle rules, ponytail and lesson rules before the diff. Followed `docs/reference-index.md` into the skills area, affected skill contracts, the verify phase, writer instructions, directions plan and fixture-network recording contract. No `AREA.md` changed. No lesson lines changed.

The implementation's latest green proofs were read through `akrogon log`. They postdate both reviewed commits and match the six planned scopes:

| Proof | Current evidence under `implementation/` | Result |
| --- | --- | --- |
| C1 directions | `check-c1-directions-1794955100042-1145842.log` | 30 pass, 0 fail |
| C1 instructions | `check-c1-instructions-1794955101315-1146373.log` | 20 pass, 0 fail |
| C2 copy cycle | `check-c2-copy-cycle-1794955106675-1146813.log` | 187 pass, 0 fail, misses F1/F2 |
| C3 caps | `check-c3-caps-1794955111434-1147097.log` | 51 pass, 0 fail |
| C3 frozen render | `check-c3-render-1794955114765-1148001.log` | 16 pass, 0 fail |
| C3 context | `check-c3-context-1794955114948-1148299.log` | 4 pass, 0 fail |
| Configured cheap | `check-cheap-1794955137915-1148452.log`, setup `check-setup-1794955118271-1148452.log` | green from `akrogon verify` on reviewed head |

The two timeout additions in the report's C2/render invocations do not filter or skip any test. Same files/cases ran, with their full runner summaries. No planned test or runner configuration was disabled. Plan records the fail-first cases and deliberate breaks. No further full-suite rerun was needed on the unchanged reviewed head.

The changed `package-nav-groups.test.ts` was not among the report's proof files or the cheap check's test scopes. B ran it to verify the long-label shared fixture and preserved old-bundle behavior:

`check b-package-nav: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-spread-copy/implementation/check-b-package-nav-1794955397142-1299800.log`

Read back: 7 pass, 0 fail, 55 assertions. This closes that current-run evidence gap.

C1's count output, retained enum/duplicate failures, C3's long-label/four-line frozen renderer and blank-label refusal are covered. The `coverage: string[]` result differs from the planned structured `axis_counts`, but the report names it, the CLI supplies the required counts, and the only other caller (`design-prep.ts`) reads `directions`/`violations`, so no current caller contract is broken.

C2's choice itself remains unproven, as the brief explicitly permits when no real recording exists. The test fixture is a handwritten verdict, not model-choice evidence. The report states this limitation and names the peer-only catch gap. The new record's mechanical reference behavior fails F1/F2 even though its basic shape tests pass.

No paid call or covered live operation was launched in review. Readiness grants are empty. The report's zero paid-call count is consistent with the leaf's kept check logs and timing entries. Its chain-evidence capture is a reported local browser/Lighthouse recapture, not a paid model recording. None was replayed here. All four B run-check launches have completed check lines and timing entries. Temporary harnesses and their fixture roots were removed after the runs. No operator actions, Nits or reusable lessons recorded in this review.

## Test-Change trailers

Listed below from `84fd038548..HEAD`, judged using the path rule in akrogon's `src/test-files.ts`.

```text
Test-Change: .claude/skills/design-satellite-homepage/test/homepage-directions.test.ts spread-refusal cases rewritten as pass+count-printing assertions (axis lockup/pinning and per-kind arrangement counts); new identical-record+invalid-enum still-fails case — the validator learns counts-on-valid
Test-Change: .claude/skills/design-satellite-homepage/test/design-instructions.test.ts pin tests repointed from *_RULE to DIRECTION_SPREAD_NOTE/ARRANGEMENT_SPREAD_NOTE via lazy constant access
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts seedResidual replaced by seedBound (operator surface is the bound awaiting entry); residual verdicts now carry judge disposition (choice/reason/evidence) consumed into cycle state; un-disposed residual expects COPY_VERDICT_INVALID; three replay cases rewritten for disposition consumption; non-string-label chrome variant
Test-Change: .claude/skills/_shared/libraries/chrome-copy.test.ts cap cases removed — a label past the retired 22-char cap parses; blank still fails
Test-Change: .claude/skills/write-satellite-content/test/home-display.test.ts four display lines validate — the 3-line cap is retired
Test-Change: .claude/skills/write-satellite-content/test/chrome-gate.test.ts a 30-char nav label passes the chrome gate
Test-Change: .claude/skills/write-satellite-content/test/chrome-label-context.test.ts Label-limit and Chrome-facts assertions removed; base-build shim rewrites the retired import
Test-Change: .claude/skills/dev-render-satellite/test/home-display-render.test.ts new frozen-renderer case asserts 4 display lines and the 30-char nav label; old-bundle case renders the pre-cap chrome copy
Test-Change: .claude/skills/dev-render-satellite/test/package-nav-groups.test.ts 1.13.5 renders the pre-cap chrome copy
Test-Change: .claude/skills/dev-render-satellite/test/fixture-ctx.ts labelOf drops the cap import and budget arithmetic
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-1/04-content/chrome.json nav label lengthened past the retired cap
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-1/chrome-pre-cap.json pre-cap chrome copy for frozen-bundle tests
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.18.0.json recorded expectations for the new release
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/manifest.json recaptured under renderer 1.18.0 — versions.renderer updated and site-1's evidence key rehashed over the lengthened seed chrome label
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v1/site-1/contrast.json recaptured — rendered nav label now exceeds the retired cap
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v2/site-1/contrast.json byte-copy of v1 per the capture manifest's reused_from rule
```

Judgment by changed batch:

- T1 Directions and instruction tests: criterion 1 explicitly replaces spread refusals with acceptance/count evidence and keeps enum/identical-record refusals. Renamed notes update the existing static instruction contract. Accepted.
- T2 Copy-cycle tests: criterion 2 retires fresh-residual operator waits. Moving operator tests to the still-required bound surface and changing residual tests to persisted judge records follows that outcome. Existing bound/stopped/discard/voided checks remain. Accepted changes, but F1/F2 require new regression coverage.
- T3 Chrome, display and context tests: criterion 3 and design D5/D7 explicitly retire the two caps. Blank/shape checks remain. Removing cap-owner mutation tests removes tests of the retired behavior. Accepted.
- T4 Renderer tests, helper, expectation and seed: criterion 3 requires the long label and new frozen release. The actual shared seed now has that label. Giving old immutable bundles the original chrome preserves their old behavior rather than changing an old bundle's expected acceptance. The grouped-nav expected text follows the actual seed label. Accepted and current package-nav run green.
- T5 Audit evidence: the changed label and renderer version change the fixture audit inputs. The manifest and contrast excerpts reflect those inputs; the implementation report identifies the real capture command and the configured fixture replay is green. Accepted.

## Disposition

Both Fixes are product behavior defects within the current design and existing proof machinery. They belong to B's `check.repair`, with one reproduction/fix pair per finding and the planned C2 proof rerun after repairs. Requested destination: `check.repair`, verdict `fix`.


## check.repair — 2026-11-17

Result: all three Fixes repaired. Ready for merge.
Starting reviewed head: `5c257523db9a28c1a19c8ffa856007659bc6b4ee`.
Repaired head: `5538ac02040acb7af981af1b0f2e8d5132a3aad1`.

Read both reviews and re-read the skill/references, brief, design, plan and implementation report. No locked decision, existing test expectation, proof command or live scope needed changing. No item is handed to A and no operator action remains.

### Repairs and commits

| Finding | Reproduction commit | Fix commit | Change |
| --- | --- | --- | --- |
| B F1 | `218a482de4` | `460a350c6a` | Bind judge accepts to the original verdict index already encoded in `outcome.ref`, rather than the filtered outcome position. The regression also changes affected content and confirms the round-bound halt survives. |
| B F2 | `ddce907467` | `f3168f642a` | Remove the matched awaiting entry when its residual is consumed by the judge. The reproduction stages the compatible old residual state demonstrated with the real base producer during review, verifies consumption at the same generation, and verifies an unchanged replay. |
| A F1 | `45deb2d3a3` | `5538ac0204` | Exclude judge accepts from the operator-dispositions source. The reproduction completes a peer residual, introduces a later affected finding reusing f0, reaches COPY_BOUND, supplies the actual operator decision, and verifies only that decision is emitted, including replay. |

Each behavior Fix has a separate reproduction commit and fix commit. The only tests added are those three reproductions, inside the existing verify-network test file. Each test commit has a final `Test-Change:` trailer citing its realistic source and reason. Existing expectations are unchanged.

The reference/binding search covered all `snapshot_reference` writes, the sole `outcomes.entries()` use, every awaiting removal and the operator-dispositions source in `verify-network.ts`. The judge writer now uses the same original-ref convention as operator decisions. Awaiting removal uses the matched record, preserving other generations and bound entries. Role filtering is applied at the one disposition output source. No unrelated code changed.

### Fail-before and pass-after evidence

All logs below were read back through `akrogon log`. Each red run ended with the runner's own failing assertion against its finding, not a harness/load failure. Each corresponding green uses the same command and regression case.

```text
check b-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-spread-copy/implementation/check-b-f1-red-1794955574728-1420860.log
check b-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-spread-copy/implementation/check-b-f1-green-1794955586602-1426105.log
check b-f2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-spread-copy/implementation/check-b-f2-red-1794955625186-1453649.log
check b-f2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-spread-copy/implementation/check-b-f2-green-1794955635026-1458782.log
check a-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-spread-copy/implementation/check-a-f1-red-1794955670419-1473143.log
check a-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-spread-copy/implementation/check-a-f1-green-1794955685536-1483047.log
```

Common command: `akrogon run-check --name <label> -- bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts --test-name-pattern '<B F1:|B F2:|A F1:>'`, selecting the corresponding single prefix, not the displayed alternatives as a regex. Before those dependency-using runs, setup ran under the configured install lock (`check-b-repair-setup-1794955571063-1419620.log`, exit 0).

Observed red causes: B F1 stored f1 at snapshot 0 instead of 1; B F2 halted `VERIFY_COPY_RESIDUAL: unanswered f0`; A F1 emitted the judge's reason as an extra operator disposition. Each fixed case passes. No known-red disposition was needed.

### Planned proofs on the final committed head

All six exact proof commands from plan.md were rerun. C2 changed directly; the remaining proofs were rerun conservatively for shared fixture/import dependencies. No paid/model/live action was launched. These are the existing planned proofs, authored before B's repairs, including the full C2 suite with its pre-existing bound/voided/stopped/discard and residual cases.

| Proof | Kept log under `implementation/` | Result |
| --- | --- | --- |
| C1 directions | `check-c1-directions-1794955704305-1486395.log` | 30 pass, 0 fail |
| C1 instructions | `check-c1-instructions-1794955705413-1486394.log` | 20 pass, 0 fail |
| C2 copy cycle | `check-c2-copy-cycle-1794955707793-1486397.log` | 190 pass, 0 fail |
| C3 caps | `check-c3-caps-1794955709259-1486400.log` | 51 pass, 0 fail |
| C3 frozen renderer | `check-c3-render-1794955705407-1486401.log` | 16 pass, 0 fail |
| C3 context | `check-c3-context-1794955704125-1486399.log` | 4 pass, 0 fail |

Read all six through `akrogon log`: 311 passing tests in total. No filtering or test changes followed these runs.

`akrogon verify` on `83e2a88bdeb7a3721d35f7c65b7ff27149ae19ea` completed green and wrote the leaf receipt. It ran configured `checks` only, not `merge_checks`. Setup: `check-setup-1794955734774-1510040.log`, exit 0. Cheap: `check-cheap-1794955756472-1510040.log`, exit 0. Both logs were read back and show completed runners with no failing command. Product worktree is clean.

### Remaining notes

A's N1/N2 are local comment/plan-interface discrepancies with no behavior consequence. N3/N4/N6 concern unspecified edits or future staging, and N5 is covered by the brief's explicit permission to state the real choice unproven. B holds no reusable Nit from these, so no lesson or unrelated cleanup was added. The actual judge choice remains unproven as reported originally. No paid call was made and no grant was consumed. Test fixtures used the existing afterEach cleanup. No temporary helper file was created for these repairs.

Next operation: request `merge` as slot B. All Fixes are closed, with no Handed to A or Operator actions items.

The first merge transition required an additional citation for the frozen product file `verify-network.ts`. The final A F1 fix commit was amended with the requested `Test-Change:` source/reason trailer, changing only its metadata (`83e2a88bde` → `5538ac0204`). No source or test changed. `akrogon verify` on the final head reused the green receipt `fa923b62-3a97-4230-a8eb-d327a993d94d` for unchanged tree `6265e53cf994360c0a742bff1f1183c2ff98b89f`. The proofs and configured green checks above therefore cover the final committed tree.


## merge — 2026-11-18 — rejected merge run

Result: merge remains blocked by regressions in the leaf's fixture/context changes. Hand off to A through `check.fix`; no push or product edit by B in this pass.

Attempt: `54208a4e-ec2a-4e59-9024-78a4ee5a8fbc`.
Rebase target / rejected base: `f6d78babaae90643224328b13a5a95ee9bab769d`.
Prior reviewed/repaired head: `5538ac02040acb7af981af1b0f2e8d5132a3aad1`.
Applied rebased top / rejected tested head: `8343f152ec4f1ee73e960d46265ea5816b56cfea`.
Rejected tree: `d1607b06b98e194cb9506663e52679e9275a1bd0`.
Automatic verify run: `60003570-bce1-44d2-a1a3-a0d9fac723bd`.

The command already applied this rebase. HEAD matches the prompted top and the worktree is clean. B did not fetch, rebase or commit.

### Failing command and evidence

Automatic invocation: `akrogon verify --attempt 54208a4e-ec2a-4e59-9024-78a4ee5a8fbc`.
The run record identifies its executed merge command exactly as `bun run framework:verify`, exit 1. That expands through the configured stage wrapper into cheap then core. The runner finished its own summaries, with the final `framework:verify:core` and `framework:verify` exit-1 lines. This was not an abandoned, killed or incomplete run.

Kept failing output, read through `akrogon log`:
`/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-spread-copy/implementation/check-verify-1794956762006-1555835.log`.

The four child scripts that exit 1 are:

| ID | Script | Exact invocation |
| --- | --- | --- |
| C4 | `test:render-satellite` | `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/` |
| C5 | `test:renderer-expectations` | `bun .claude/skills/dev-render-satellite/test/record-expectations.ts` |
| C6 | `test:satellite-content` | `bun test --isolate ./.claude/skills/write-satellite-content/test/ ./.claude/skills/_shared/libraries/ranked-window.test.ts ./.claude/skills/_shared/libraries/provider-ranking.test.ts ./.claude/skills/_shared/libraries/network-text/network-text.test.ts` |
| C7 | `test:homepage-design` | `bun test --isolate ./.claude/skills/design-satellite-homepage/test/ ./.claude/skills/_shared/libraries/site-design.test.ts ./.claude/skills/_shared/libraries/site-design-constraint.test.ts ./.claude/skills/_shared/scripts/check-site-design.test.ts ./.claude/skills/_shared/scripts/check-site-design-reachability.test.ts ./.claude/skills/_shared/scripts/check-site-design-network.test.ts` |

Other `[FAIL]` text printed by negative fixture checks (variant parity, offer tracking and remote-image) is not classified as an additional red command merely from its wording. The four exit-1 scripts above and their actual runner/expectation failures are the blocking evidence.

### Merge findings

**M1 — shared canned chrome is no longer compatible with old frozen renderers.** Source: this leaf removed the budget arithmetic from `dev-render-satellite/test/fixture-ctx.ts:labelOf`; `canChrome` uses it for all pinned fixture sites, not only 1.18.0. Actual old-bundle runs now receive values such as `Appliance Installation site-1` (29 chars) and halt `CHROME_COPY_INVALID ... label over 22 chars: 29`. The persona-bound tests fail before reaching their intended persona check, photo/favicons/render e2e cases fail during shared staging, and recorded expectations for versions 1.3.0 through 1.11.3 cannot reproduce. C4/C5 are red. The old renderer closures and their recorded dist contracts must stay unchanged. Preserve compatible inputs for those runs while retaining explicit long-label proof for the new release.

**M2 — the widened shared chain seed reaches untouched old-version tests.** Source: this leaf changed the common site-1 chrome nav label from `Plumbing Installation` to the 30-character `Plumbing Installation Services`. Only two old-version tests were given the pre-cap copy. Other real consumers still stage that common seed into renderer 1.12.0/1.13.x/1.16.0. Actual output: `CHROME_COPY_INVALID: site-1 /plumbing-installation-services nav_labels:/plumbing-installation-services: label over 22 chars: 30`. This breaks local-QA/menu/photo/marker/pin tests in C4 and both `check-site-design pinned renderer prepare` cases in C7. For the latter, the old bundle refuses chrome before its expected `SITE_PACKAGE_CONTACT_FORM` check. Correct the fixture/expectation setup at the shared boundary or isolate the criterion-3 long-label case, with the cited new-release requirement as source. Do not relax old frozen renderer rules to hide the failure.

**M3 — an untouched context test still imports the deleted export through base source, and its unchanged-output expectation includes affected writers.** Source: `write-satellite-content/test/writer-contract-context.test.ts:281` loads the base `context-build.ts` against live libraries. Actual C6 failure: `SyntaxError: Export named 'MAX_LABEL_LENGTH' not found in module .../chrome-copy.ts`. The case also expects chrome-repair/prep context to be byte-identical to base, although this leaf deliberately removes their Chrome facts block and changes the shared instruction text. The equivalent base-import handling in `chrome-label-context.test.ts` was updated, but this reader was missed. Correct this test's base setup and affected-writer expectations against criterion 3 / plan D5 and D7.

### Judgment and handoff

All three mechanisms trace directly to this leaf's diff. This is not a no-cause/base-red case, so neither an unchanged full-suite retry nor known-red is appropriate. The previous cheap green receipt and focused C1-C3 proofs do not cover these legacy fixture and context compatibility cases.

The merge skill's `attempt top` repair exceptions prohibit B from correcting test expectations at merge. M3 requires that correction, and M1/M2 require coordinated fixture/recorded-expectation ownership. B therefore makes no partial fixture or assertion repair here and routes the red to A under Shared endings.

A must reproduce the actual failures on the rejected head using the narrowest existing commands through `akrogon run-check`, not rerun the whole merge suite. Useful existing boundaries are `persona-bounds.test.ts`, `local-qa-answer-attribution.test.ts`, `_shared/scripts/check-site-design.test.ts`, `writer-contract-context.test.ts`, and the recorded-expectations runner. The report must retain the red result on this rejected head, each corrected source/expectation reason, and current green reruns with their exact arguments/base/head. After repair, recheck the repair diff and preserve old pinned behavior plus the 30-character/new-release criterion.

No operator-only action, paid call, live operation, new fixture or temporary helper was needed in this merge review. No remote ancestry was changed and nothing was pushed.


## check.review re-check — 2026-11-18

Verdict: **ready**. M1, M2 and M3 are resolved. No blocking defect introduced by the repair was found.

Base: `f6d78babaae90643224328b13a5a95ee9bab769d`.
Rejected/reviewed head: `8343f152ec4f1ee73e960d46265ea5816b56cfea`.
Repair head: `27dc0d92f72e63d79230fc00f199af470035b971`.
Scope: only `8343f152ec..27dc0d92f7`, one repair commit, ten changed files. A did not refresh the branch during check.fix: the base remains f6d78babaa and the repair commit's parent is the rejected top. No main commits enter this re-check, so no refresh range-diff is needed.

Re-read the skill and references, brief, design, plan including its corrections, implementation report and B's merge findings. Followed the reference index to the fixture recording contract and renderer's frozen-pin contract. No documented product behavior changed in this repair; no AREA.md, renderer closure, runner configuration or lesson file changed.

### Finding confirmation

- **M1 resolved:** the common canned-label helper again produces the original <=22-character fixture inputs, with the constant local to the test helper. No production parser or gate imports this helper. The existing frozen bundle rules and recorded dist expectations remain intact. This is fixture compatibility with a literal frozen contract, not reinstating a live quality gate. The base-revision budget algorithm is restored without a new abstraction.
- **M2 resolved:** the common chain chrome is restored to its original value. The 30-character file is an opt-in fixture staged by the new-release home-display and grouped-nav cases. The old-bundle overlays disappear because the common input is compatible again. The four-line/long-label frozen-render assertions remain. The manifest's reverted chrome hash and the recaptured contrast excerpts match that common seed; the configured fixture replay passes.
- **M3 resolved:** the base-context copy gets the same deleted-export shim as the existing chrome-label test. Prep and chrome-repair cases leave an unchanged-output comparison because this leaf intentionally changes them. Their current instruction delivery and absence of the label-limit block remain asserted in `chrome-label-context.test.ts`. Other contexts still take byte equality. The adjustment has the named criterion-3 / D5-D7 source and does not disable a planned test.

The original B F1/B F2 and A F1 product fixes were not modified. Their regressions and all existing bound/state/operator cases remain in the current 190-test C2 pass.

### Evidence from A's repair

Read every listed red/green log with `akrogon log`:

| Finding | Red on rejected head, under `implementation/` | Green after repair, under `implementation/` |
| --- | --- | --- |
| M1 | `check-m1-persona-red-1794957034446-815719.log`: 3 failures at CHROME_COPY_INVALID, before the intended persona checks | `check-m1-persona-green-1794957421078-1299776.log`: 3 pass; `check-m1-expectations-1794957460215-1303122.log`: every recorded version 1.0.0–1.18.0 plus frozen/current parity and pin scenarios passes |
| M2 | `check-m2-site-design-red-1794957074326-819897.log`: 47 pass, 2 failures from the 30-character shared label | `check-m2-site-design-green-1794957416155-1284987.log`: all 49 pass; `check-m2-localqa-1794957431672-1301952.log`: all 5 pass |
| M3 | `check-m3-writer-context-red-1794957077797-953165.log`: 15 pass, 1 missing-export failure | `check-m3-writer-context-1794957416333-1297948.log`: all 16 pass |
| Changed long-label staging | existing criterion-3 proof retained | `check-c3-render-recheck-1794957423362-1300012.log`: all 23 cases across both changed renderer test files pass |

The report names the rejected head, failure causes, base and red/green files. The full runner outputs establish the actual file scopes and completed cases. No proof-command replacement or filtered proof was used. File timestamps show each changed test and fixture helper predates its cited current green run.

The report's green head `91fd9f02e73b37d07afdf5e77b8b9d10e1e3a0dd` and current amended head `27dc0d92f72e63d79230fc00f199af470035b971` both have tree `22f834253321d4b43896ab8c7a152e11c9d66fc4`; verified directly with git. Configured verification run `d735eab2-a482-48d9-9aa2-b6f6f9a58d70` records that tree/base, completed status 0 and `bun run framework:verify:cheap`. Read `check-cheap-1794957702265-1344820.log`: completed green, including the fixture replay. The prior red merge command and rejected base/head remain recorded above. A's narrower red reproductions reach those same causes on the rejected head.

### Current planned proof reruns by B

The shared helper changed, so B reran the six exact planned test commands on the current head rather than assume earlier shared-input proofs still apply. Setup first ran under the configured install lock: `check b-recheck-setup: 0 implementation/check-b-recheck-setup-1794957825107-1509289.log`.

| Proof | Command after `akrogon run-check --name <label> --` | Kept completion under `implementation/` |
| --- | --- | --- |
| C1 directions | `bun test --isolate ./.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts` | `check b-recheck-c1-directions: 0 check-b-recheck-c1-directions-1794957834716-1524988.log`, 30 pass |
| C1 instructions | `bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` | `check b-recheck-c1-instructions: 0 check-b-recheck-c1-instructions-1794957835932-1524997.log`, 20 pass |
| C2 cycle | `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts` | `check b-recheck-c2: 0 check-b-recheck-c2-1794957840709-1524991.log`, 190 pass |
| C3 caps | `bun test --isolate ./.claude/skills/_shared/libraries/chrome-copy.test.ts ./.claude/skills/write-satellite-content/test/home-display.test.ts ./.claude/skills/write-satellite-content/test/chrome-gate.test.ts` | `check b-recheck-c3-caps: 0 check-b-recheck-c3-caps-1794957841997-1524993.log`, 51 pass |
| C3 renderer | `bun test --isolate ./.claude/skills/dev-render-satellite/test/home-display-render.test.ts` | `check b-recheck-c3-render: 0 check-b-recheck-c3-render-1794957836122-1524989.log`, 16 pass |
| C3 context | `bun test --isolate ./.claude/skills/write-satellite-content/test/chrome-label-context.test.ts` | `check b-recheck-c3-context: 0 check-b-recheck-c3-context-1794957834535-1524996.log`, 4 pass |

All were read back with `akrogon log`: 311 pass, zero failures. Exact arguments, current head/base and completed results are recorded here. No test/helper edit followed those runs. No merge_checks or covered live operation was launched in review. No paid call was made. A's audit recapture changes only the local browser/Lighthouse recording; no model output was re-recorded. The report's actual model-choice limitation remains unchanged.

### Repair Test-Change trailers

```text
Test-Change: .claude/skills/dev-render-satellite/test/fixture-ctx.ts labelOf restores the ≤22 budget with the cap inlined since canned chrome still parses inside old frozen bundles
Test-Change: .claude/skills/dev-render-satellite/test/home-display-render.test.ts old-bundle overlay removed; the 1.18.0 case stages chrome-long-label.json
Test-Change: .claude/skills/dev-render-satellite/test/package-nav-groups.test.ts same overlay move — 1.13.5 runs the committed ≤22 seed, RENDERER_VERSION stages the long-label record
Test-Change: .claude/skills/write-satellite-content/test/writer-contract-context.test.ts chrome-writer contexts leave the byte-equal set; base-build source shimmed for the deleted MAX_LABEL_LENGTH export
Test-Change: .claude/skills/_shared/scripts/context-build.ts comment repointed — the label-limit print is gone
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-1/04-content/chrome.json label reverted to ≤22 so shared-seed consumers keep old-bundle compatibility
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-1/chrome-pre-cap.json deleted — the long label becomes the opt-in record
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-1/chrome-long-label.json added as the opt-in over-cap record
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/manifest.json recaptured against the reverted seed
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v1/site-1/contrast.json recaptured against the reverted seed
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v2/site-1/contrast.json recaptured against the reverted seed
```

Judgment: the helper, seed and old-bundle overlay changes cite the real rejected renderer outputs (M1/M2). The new long-label staging preserves criterion 3. The base-context changes cite M3 and the deliberately changed chrome writers, with the current-writer test named as retained coverage. The audit records cite the changed seed input and matching replay. The context-build change is a comment correction reflecting existing behavior. Each changed test/input has a current green run and a realistic source for the old expectation or fixture it replaces.

No reusable Nit, operator action or new Fix is held. Product worktree remains clean. Request `merge` with verdict `ready`; the next merge turn still owns the full rebased merge verification.


## merge — 2026-11-18 — second rejected merge run

Result: `check.fix` required for two remaining test expectation/fixture defects. M1–M3's previous failures no longer occur in this run. No push, fetch, rebase or product edit by B.

Attempt: `39c441c3-d3fb-424a-af1b-ff6e12ea4372`.
Rejected base / rebase target: `f6d78babaae90643224328b13a5a95ee9bab769d`.
Rejected tested head / applied top: `27dc0d92f72e63d79230fc00f199af470035b971`.
Rejected tree: `22f834253321d4b43896ab8c7a152e11c9d66fc4`.
Automatic verify run: `47c80580-e839-413c-a21d-222a96da6707`.

Read the skill/reference rules, brief/design, plan/report and both reviews. HEAD matches the prompted top and the worktree is clean. No new rebase was applied in this attempt.

### Failing command and completed evidence

Automatic invocation: `akrogon verify --attempt 39c441c3-d3fb-424a-af1b-ff6e12ea4372`.
The verify record identifies the actual configured command as `bun run framework:verify`, exit 1. Its one failing child script is `test:render-satellite`, invoked exactly as:

```sh
bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/
```

Kept output, read through `akrogon log`:
`/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-proxies/satellite-spread-copy/implementation/check-verify-1794959065721-1690069.log`.

The render runner completed: **331 pass, 2 fail, 333 tests across 40 files**. It exited 1 by its own summary; the enclosing core/full scripts also exited 1. No timeout, killed process or incomplete runner. The only failed test titles are the two below. The earlier 22-character, recorded-expectation and deleted-export failures are absent.

### M4 — previous release is now script-free, but the upgrade test assumes it carries the old menu script

Source: `.claude/skills/dev-render-satellite/test/run-render-sites.test.ts:60` derives PREVIOUS_RENDERER from the latest frozen package directory preceding RENDERER_VERSION. This leaf adds 1.18.0 and makes it current, so PREVIOUS_RENDERER is now 1.17.3. The `scriptless-menu upgrade path` case still documents and asserts the 1.17.2 menu script at line 1289.

Actual failed assertion: `expect(site2Index).toContain("menu.open = false")`. The pinned site-2 record correctly remains at 1.17.3 and its HTML is correctly script-free. The frozen 1.17.2 bundle contains `menu.open = false`; frozen 1.17.3 does not. This matches the documented contract that 1.17.3+ emits only JSON-LD scripts.

Consequence: adding this release invalidates the test's inferred old-version fixture, so the merge gate rejects correct pinned behavior. The repair belongs in the test's selected pre-scriptless source pin/expectation, preserving the upgrade and unchanged-unlisted-site checks. Anchor the script-preservation leg to a version that really has that literal behavior rather than change a frozen bundle or reintroduce its menu script.

### M5 — concentrated directions now pass, exposing an unrelated built-site rebind in a text-gate fixture

Source: `.claude/skills/dev-render-satellite/test/text-gate.test.ts:343` stages ten directions with every lockup `separate`, every pinning `static` and every arrangement `one-column`. Before this leaf, the old spread refusal caused design-prep to emit only planning work. The leaf correctly removes that refusal, so design-prep now reaches package repair routing.

The fixture's DEFAULT_SITES includes site-7 as planned but with a real build record (`text-gate-fixture.ts:181`). Its saved home template is `<main><h1>site-7</h1></main>` (line 140), with no `{{{display.lines}}}`. `design-prep.ts:610–670` therefore correctly creates its independent home-rebind repair before affected-site filtering.

Actual failure at `text-gate.test.ts:361`: expected `handoffFiles().filter(name => name.startsWith('site-'))` to equal `[]`, received `["site-7.json"]`.

Consequence: the fixture expected all work to be absent while it contained a built package requiring a different valid repair. Its intended assertion is that the repaired body leaves no live text-gate repair for the retained site-9 request. Make the unrelated built fixture compatible with its home-display contract, or scope the assertion to that retained carrier request while preserving the request-unconsumed/body-repair checks. Do not restore the retired spread refusal or suppress the legitimate site-7 rebind to make the test pass.

### Disposition

Both failures have direct plausible causes in this leaf: the new release changes the derived previous pin, and removing spread refusal lets the text-gate fixture reach real rebind routing. Therefore no unchanged full-suite retry or known-red/base-red disposition applies. Neither is an operator-only blocker.

The merge skill prohibits B from correcting test expectations at merge. No mechanical product repair is appropriate for these correct outputs. Hand M4/M5 to A through `check.fix` under this attempt.

A must reproduce on rejected head `27dc0d92f72e63d79230fc00f199af470035b971` using the narrow boundaries, retaining the failure and current rerun command/args/base/head/result in implementation/report.md. Suggested scopes, not run by B in this pass:

```sh
akrogon run-check --name m4-upgrade-red -- bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts --test-name-pattern 'scriptless-menu upgrade path'
akrogon run-check --name m5-textgate-red -- bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/text-gate.test.ts --test-name-pattern 'a body repeat against package template text'
```

Rerun the affected complete test files after correction. The full merge suite stays with the next merge turn. No paid call, live operation, new proof fixture or temporary helper was launched here.


## check.review re-check — M4/M5 — 2026-11-18

Verdict: **ready**. M4 and M5 are resolved. No defect introduced by this repair was found.

Base: `f6d78babaae90643224328b13a5a95ee9bab769d`.
Rejected/reviewed head: `27dc0d92f72e63d79230fc00f199af470035b971`.
Repaired head: `d5c20cd335257af15458a78ac5b945c7e6982ba9`.
Scope: the single repair commit after 27dc0d92f7, changing only `run-render-sites.test.ts` and `text-gate.test.ts`. Its parent is the rejected head. No branch refresh, main commits, rebase resolution or range-diff is involved.

Re-read the skill/references, brief/design, plan/report and the M4/M5 merge findings. Opened the renderer's 1.17.3+ script-free/pinned-version contract and the site-design home-display binding contract. No documented product behavior changed. No AREA.md, product source, frozen renderer, shared helper, plan decision, runner or recorded expectation changed.

### Findings

**M4 closed.** The unlisted site's source build record now explicitly uses 1.17.2, the real frozen version carrying the menu script asserted by the test. Its unchanged-pin assertion names the same literal version. The listed site retains its previous-release setup and still must upgrade to RENDERER_VERSION with no non-JSON-LD scripts. This corrects the fixture's invalid assumption about 1.17.3 without changing a frozen renderer or weakening upgrade/pin checks.

**M5 closed.** The text-gate test now checks that the retained request's carrier, site-9, receives no repair handoff after the body-side repair. It permits site-7's independent valid home rebind. The pre-repair write barrier, retained-request reasons, unconsumed request, no blocked rows and subsequent build's lack of text-gate failures remain asserted. The expectation change follows the real concentrated-directions scenario and its documented rebind source, preserving the behavior the test was intended to cover.

### Evidence

The implementation report records both rejected-head reproductions, the changed fixtures/expectations, their source and current full-file results. Read all logs below through `akrogon log`:

| Finding | Red on rejected head, under `implementation/` | Green after repair, under `implementation/` |
| --- | --- | --- |
| M4 | `check-m4-upgrade-red-1794959209044-2057522.log`: selected upgrade case fails looking for `menu.open = false`, 20 other cases filtered | `check-m4-upgrade-1794959333356-2137781.log`: complete file, 21 pass, 0 fail, 386 assertions |
| M5 | `check-m5-textgate-red-1794959211899-2061516.log`: selected body/package case fails because `site-7.json` exists, 13 other cases filtered | `check-m5-textgate-1794959347087-2225622.log`: complete file, 14 pass, 0 fail, 97 assertions |

The red command scopes are the two narrow commands recorded in the preceding merge handoff, on base f6d78babaa / rejected head 27dc0d92f7. Green scopes run those same test files in full, without the name filter:

```sh
bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts
bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/text-gate.test.ts
```

Both changed files' final timestamps (00:47:39 / 00:47:43 local) precede their green results (00:48:53 / 00:49:07). All 35 cases run to their own green summaries. No later test/helper change invalidates them. No proof-command correction or skipped planned test was introduced.

Configured receipt `78ba29a7-6b95-4975-8834-e72e7b1be484` records repaired head d5c20cd335, base f6d78babaa, tree `69881aa7c5821b6dd57750e1bd8afbd4b809374b` and completed status 0 for `bun run framework:verify:cheap`. Read `check-cheap-1794959396621-2268138.log` and `check-setup-1794959365089-2268138.log`: setup and configured checks finish green. The original failed merge command/arguments/base/head/output remain recorded in the preceding section.

No additional test rerun was needed during this review: the only changes are the two test-local inputs/assertions with current complete-file green evidence. The prior C1-C3 proofs' product code, helpers, fixtures and inputs are unchanged. The full merge check remains the next merge turn's responsibility.

### Test-Change trailers

```text
Test-Change: .claude/skills/dev-render-satellite/test/run-render-sites.test.ts site-2 build record pinned at literal 1.17.2 (last bundle emitting menu.open) instead of PREVIOUS_RENDERER; assertion follows the literal pin
Test-Change: .claude/skills/dev-render-satellite/test/text-gate.test.ts handoff assertion scoped to the retained carrier — site-9 absent rather than an empty site file list; site-7 home-rebind is legitimate routing
```

Both trailers cite concrete rejected-run sources. The pin is a fixed reference to actual frozen output, and the carrier-scoped assertion matches the request under test. Existing regression checks remain; no product model choice is tested.

No new Fix, reusable Nit, operator action, paid call, live operation or temporary helper. Product worktree is clean. Request `merge`, verdict `ready`.
