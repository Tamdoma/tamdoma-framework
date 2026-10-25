# Review B — homepage-design-route

Date: 2026-10-23
Base: `7c50c1216a50d5f5aecd2c326e5330d53f1c248d`
Reviewed head: `9e7725911324b64985a9953a9f73f8e61d4451fa`
Verdict: **fix**

Read brief, design, plan including implementation notes, implementation report, skill/ponytail guidance, affected blueprint/runbook and renderer/content/photo contracts. Debate is disabled, so no positions-B/rebuttal-B exist. No peer review was read. No code was edited, no commit was made, and no paid session or live mutation was launched. Grants are empty. Temporary proof fixtures were disposed.

## Verification

- `check review-B-diff: 0 implementation/check-review-B-diff-1792771396761-1132430.log`: reviewed full base-to-head file set and commit trailers. `check review-B-final-diff: 0 implementation/check-review-B-final-diff-1792771605627-1139422.log`: head's final trailer-only commit changes no tree content. No changed AREA.md or lesson removal.
- `check review-B-boundary-proofs: 0 implementation/check-review-B-boundary-proofs-1792771436951-1133516.log`: locked setup first, then all five new suites, v2-entry-phases, v2-parallel (27 tests), and the blueprint's own validator (17 PASS observations). These are current runs after all test/helper changes. The implementation report records a green `akrogon verify` on a66965d65; the current head has the same tree. No full check rerun was needed for this read-only review.
- `check review-B-prep-lifecycle: 0 implementation/check-review-B-prep-lifecycle-1792771547115-1137372.log`: successful diagnostic script executing the product prep CLI across create, review-repair, resume-before-dispatch, operator-redesign, copy-prerequisite and photo-prerequisite transitions. Exit 0 means the trace ran, not that the traced product behavior is correct. The source flows for each defect are specified below. These are hand-written boundary inputs, not recorded model output or a paid-chain proof.
- `check review-B-client-primary-site: 0 implementation/check-review-B-client-primary-site-1792771615088-1139848.log`: diagnostic uses the repository example config with a distinct valid client primary-site URL and puts that URL in every direction. The product gate exits 0, contrary to criterion 3. The original example's `.example` suffix happens to be denied via satellite domains, so the first diagnostic (`review-B-client-domain`) refused that example. The isolated primary-site case exposes the missing client-domain check.
- All cited diagnostic logs were read with `akrogon log`. `review-B-prep-traces` was an empty stdin run and is not evidence.

## Fixes

### F1 — Specs point to inputs upstream never writes

Location: `.claude/skills/design-satellite-homepage/scripts/design-prep.ts:417-419`.

Source: every ordinary network completing content-finalize and photo-gate. `finalize-network.ts:187`, `site-dist.ts:245` and `homepage-design-render.ts:555` consume home markdown from `04-content/pages/`; `photo-gate.ts:653` writes `06-images/photos.json`. Prep instead declares `07-content/home/body.md` and `07-assets/photos.json`, and site-design instructs the paid unit to read them.

Consequence today: the unit cannot read the verified body or photo slots at its declared inputs. This is not an optional extra path. The lifecycle trace lists the real upstream paths as present and both emitted paths as absent. The new prep fixture creates the invented paths itself, hiding the integration defect.

Hits: criterion 2's verified-copy/photo inputs and criterion 4's prerequisite-to-unit contract. Resolve the actual home document from the owning sitemap/content contract and use the photo gate's output path.

### F2 — Later revisions retain the original create handoff

Location: `design-prep.ts:409-410`; `siteHandoff` and `run-satellite-live-replay.ts:recordStep`.

Source: a completed initial design followed by the review repair D16 requires. Create leaves `homepage-design-handoffs/site-1.json` on disk. Repair builds a revision-2 spec but the existence check prevents writing the revision-2 handoff.

Consequence today: the trace's repair handoff still has id `homepage-design-trace-net-site-1-1`, revision-1 log path, and no `inputs.repair`, while its overwritten spec says repair revision 2. The driver identifies it as `design`, not `repair`, and request/dispatch identity is reused for distinct work. The same defect affects operator redesign. It breaks repair routing/accounting and the planned revision-specific request identity.

Hits: criteria 6 and 7, plan D4/D11. Preserve identical pending work idempotently, but emit the actual handoff for a new revision and bind its repair intent/log identity to that revision.

### F3 — Request consumption drops pending work on resume and after copy prep

Location: `design-prep.ts:352,398,425`, consumed-request filtering at 327-328/344/362.

Source: an operator resumes after prep but before the dispatched repair completes, or a renderer copy-binding halt causes the prescribed display-copy detour. Prep marks the triggering request consumed when emitting a handoff or a prerequisite, before the design succeeds.

Consequence today: re-running prep with the saved design still unchanged emits zero units and overwrites the manifest with an empty set. The trace shows `REPAIR_PREP` emits site-1, then `RESUME_BEFORE_DISPATCH` emits none. Likewise `COPY_DETOUR` emits display-copy, but after the sidecar is supplied `AFTER_COPY_DETOUR` emits no design unit. An operator-named saved site missing its sidecar loses its redesign the same way. The driver can then take its empty-work entry to build without doing the requested design work.

Hits: criterion 4's prerequisite-before-unit outcome and D13, and the resumable request lifecycle underpinning criterion 7. Retain pending intent across prep/prerequisites until completion is established. Do not solve this by adding another paid no-op launch.

### F4 — Photo detours never transition into a design unit

Location: `design-prep.ts:355-357`; `run-satellite-live-replay.ts:photoGated` / `nothingEmitted` / photo detour.

Source: renderer writes `binding-repair.json` with `missing: photo` for an absent `photo.<slot>` (`homepage-design-render.ts:260`). Every prep with that file unconditionally continues after flagging the photo gate. The photo gate writes photos, not the binding request; the renderer removes the request only after a successful render (`homepage-design-render.ts:531`).

Consequence today: even after the gate returns, prep never emits the required design unit. The live driver suppresses the second detour with `photoGated`, regards the entry as empty, and proceeds to build. Its detour uses `--reply skip`, so a design still referencing the missing slot simply halts again. Trace: repeated prep stays `needs_photo_gate: [site-1]`, zero design handoffs.

Hits: criterion 4 explicitly requires the photo gate before its unit. Make the completed prerequisite lead to the requested unit or a truthful unresolved blocker, not an empty-work success.

### F5 — Operator redesign cannot reopen an exhausted allowance

Location: `design-prep.ts:344-375`.

Source: the exact criterion-7 outcome: revision 2 has `repairs_used: 1`, re-review still names the site, and the operator names it for redesign through `homepage-design-request.json`.

Consequence today: the outstanding review/binding request takes priority, then the allowance check continues before `operatorNamed` is consulted. The trace returns `blocked: [site-1]` and no design handoff even though the operator explicitly requested redesign. The existing test omits the outstanding review request and therefore misses the normal blocked-to-redesign path.

Hits: criterion 7's operator-named fresh allowance, D24 and plan D5 ("always gets a create unit"). Give operator-named redesign precedence over the exhausted repair request without opening allowance on ordinary re-entry.

### F6 — Unit instructions add a CSS design restriction

Location: `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md:60`.

Source: every default design dispatch receives the instruction that home.css styles **only** semantic carriers and the two font hooks.

Consequence today: it forbids styling arbitrary composition elements/classes, though the renderer appends home.css verbatim (`homepage-design-render.ts:designStylesheet`) and the functional carrier contract concerns text contrast. This limits actual design beyond the renderer's rules. The instruction checker passes this restriction because it checks rule presence, not whether this additional restriction is allowed.

Hits: criterion 2 and locked D11's unrestricted layout/style. Remove the extra CSS restriction while retaining the actual renderer functional rules. No exact-prose test is requested.

### F7 — Directions gate does not reject the client's own domain

Location: `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts:82-86`.

Source: a plan containing the client's `primary_site`, which the network-plan unit explicitly reads through its network config. The denylist reads `client.name` and satellite names/domains, but never the client's URL.

Consequence today: `https://lakefrontcomfortsystems.com` in every direction passes against a config with that `client.primary_site` and spaced client name `Lakefront Comfort Systems`. This is the named forbidden scenario in criterion 3, rather than a claim of recorded model behavior. The current test covers a satellite business name only, not the client's primary domain.

Hits: criterion 3. Validate the actual client-site/domain identity as well as the existing identity fields.

### F8 — Default live replay launches new design work without the required opt-in

Location: `.claude/workflow/scripts/run-satellite-live-replay.ts:runDesignPhase` and unconditional invocation after photo-gate; `design-prep.ts:289-322`.

Source: the documented bare `bun .claude/workflow/scripts/run-satellite-live-replay.ts` on the existing fixture network, which has no saved designs/directions. The new phase always invokes prep; absence of directions emits network-plan and `runDesignPhase` immediately launches its wave, then per-site work. There is no design opt-in or fixture-only skip path here.

Consequence today: the existing replay now adds a paid network-plan and paid designs merely because it reaches the inserted phase. This contradicts the locked leaf-architecture consumer rule that a network with no designs "must not launch design sessions unasked", and the plan's answered question claiming zero handoffs on this path. Update/cadence replay already have an explicit unpaid skip, but the live driver does not. No paid replay was run in review.

Hits: design.md Leaf architecture / live-driver no-unasked-launch contract, plan's answered question and D25's one-run boundary. Preserve a no-design replay path and make the later authorized recording run's design launches explicit.

## Test and documentation assessment

The changed phase expectations, new manifest-close records, and pin-line additions follow criterion 1's added phase. The display-log fixture root correction follows the real paths resolver. The metropolis fixture/expectation correction cites real recorded Unlicense metadata and criterion 5's refusal case, replacing a nonexistent response rather than weakening the refusal. The later trailer-only commit does not change tests. No existing test runner was skipped, filtered or disabled by the diff. Current boundary runs pass, but they do not test the lifecycle transitions in F1-F5 or the primary-site refusal in F7. Add focused real-boundary regressions with the corresponding fixes, not tests of prose wording. F6/F8 are direct locked-contract violations.

The blueprint is the changed behavior's documentation entry point and now advertises this phase. Its valid phase shape and enter CLI pass. The runbook advertises entry for exhausted design repair, making F5 directly relevant to its operator action today. No AREA.md changed. The report's statement of no unverified criteria is contradicted by the findings above. Paid-chain capture and acceptance remain excluded and owned by later leaves.

## Test-Change trailers

The following is the complete trailer list in base..HEAD. Judgments and cited sources are in the assessment above. Short-path citations in 4ce7f86b7 are clarified by the later full-path trailers/actual diff; they introduce no additional expectation change.

```text
9e7725911 Test-Change: .claude/skills/design-satellite-homepage/test/design-step-log.test.ts write effort-evidence + hook-state under TAMDOMA_TEST_SPEC_ROOT spec dir with seo workspace state.md
9e7725911 Test-Change: .claude/skills/design-satellite-homepage/test/fixtures/fontsource-metropolis.json real recorded non-open licence (Unlicense) from api.fontsource.org v1, 2026-10-23, for the closed-licence refusal case
4ce7f86b7 Test-Change: design-step-log.test.ts write effort-evidence + hook-state under TAMDOMA_TEST_SPEC_ROOT spec dir with seo workspace state.md
4ce7f86b7 Test-Change: v2-close-order.test.ts seedUnitRecords helper writes design-phase manifest close between photo-gate and build
8355f03a7 Test-Change: .claude/workspaces/seo/satellite-network/test/v2-bindings.test.ts SKILL_PHASES gains network-homepage-design in manifest order
8355f03a7 Test-Change: .claude/workspaces/seo/satellite-network/test/v2-close-order.test.ts walk gains the design manifest close between photo-gate and build via new seedUnitRecords helper, no existing expectation weakened
8355f03a7 Test-Change: .claude/hooks/tests/check-satellite-live-replay.test.ts receipt event seed gains the design phase pair under the new EXECUTED_PREFIX
0c07c821d Test-Change: .claude/skills/design-satellite-homepage/test/fetch-font.test.ts brief criterion 5's closed-licence refusal now names metropolis (recorded Unlicense, api.fontsource.org v1, 2026-10-23) instead of a family with no recorded response; no expectation weakened
1fa0000a7 Test-Change: .claude/workflow/scripts/test-satellite-network-blueprint.ts V2_MOVED_PIN_LINES gains the new skill's opus-5-5/medium pin; no existing expectation changed
7d1d20008 Test-Change: .claude/workflow/scripts/test-satellite-network-blueprint.ts expectedPhasesV2 and satelliteV2SkillNames gain the phase/skill, no existing expectation changed
7d1d20008 Test-Change: .claude/workspaces/seo/satellite-network/test/v2-entry-phases.test.ts EXPECTED_ENTRIES gains network-homepage-design, GATE_PHASE_INDEX fixture follows the shifted index
7d1d20008 Test-Change: .claude/workspaces/seo/satellite-network/test/v2-parallel.test.ts phase count 16 to 17
7d1d20008 Test-Change: .claude/workflow/scripts/check-satellite-live-replay.ts EXECUTED_PREFIX gains network-homepage-design before network-build
```

## Operator actions

None. All findings concern code/instructions within the existing scope, not missing operator access.

## Disposition

Request `check.repair`, verdict `fix`. No Nits retained. Phase command result will be recorded below.

Phase result: `akrogon phase homepage-design-route check.repair --slot B --verdict fix` returned `recorded`. B verdict is saved; aggregate phase movement awaits the other initial verdict.


## check.repair — 2026-10-23 — slot B

Repair input head: `9e7725911324b64985a9953a9f73f8e61d4451fa`.
Repaired head: `294c01c3ea8350512a58e83720e51826a9e90c45`.
Base remains `7c50c1216a50d5f5aecd2c326e5330d53f1c248d`.

All F1–F8 repaired. The leaf has no review-A.md, and its state was already check.repair when this pass began. This pass read every available finding. No locked brief/design change, test-expectation correction, paid launch, new grant or operator-only operation was needed.

### Changes and commits

| Finding | Reproduction commit | Fix commit | Result |
| --- | --- | --- | --- |
| F1 | `0c93f300c` | `7020f7445` | Specs use the content finalizer's `04-content/pages/home.md` and photo gate's `06-images/photos.json`. The existing sitemap generator creates the home slug as `home` (`generate-sitemap.ts:583`) and finalize writes pages by slug. No alternate-path fallback or fixture-expectation change. |
| F2 | `6664051ea` | `28afae4e7` | Replace an existing handoff when its revision identity changes. Repair dispatches carry repair intent and their own revision/log path. |
| F3 | `48601fcfd` | `cf6d211ba` | Reserve each requested site's target revision in `design_revisions` alongside the existing consumed_at marker. Prep retains pending work until the manifest reaches that revision. Copy prerequisites do not consume design intent. A repaired sidecar now permits the design unit. |
| F4 | `031e91ec5` | `664e47de0` | The actual photo gate marks a missing-photo request with `photo_gate_completed_at` after successfully writing placements. Prep then releases its repair unit. The reproduction uses the existing real network fixture producers and actual photo gate, rather than a hand-written gate result. Plan implementation note N11 records this required prerequisite-completion step from D13/criterion 4. |
| F5 | `cbfcdb503` | `2c9e5492c` | Operator redesign takes priority over an exhausted repair. It also supersedes old binding/review requests at the redesign target revision, so they cannot spend the restored allowance on stale findings. A new subsequent review may use the restored allowance. |
| F6 | — | `ecf633fbb` | Removed the additional CSS restriction. Before: “styling only the bg-surface-*/text-role-* carriers” and font hooks. After: verbatim design styles, using semantic carriers for text contrast and font variables for chosen fonts. Arbitrary composition styling is allowed. No prose-wording test added. |
| F7 | `5e73d22e5` | `1a080293a` | Directions validation includes the client primary-site hostname in the identity denylist. |
| F8 | `e9a0f075d` | `294c01c3e` | The live replay checks for a saved design or the existing operator-named request before preparing new design work. The ordinary no-design fixture enters network-build without a model session. This reuses the existing request surface and adds no paid-launch flag or widened action. The reproduction exports the existing phase for access, runs that real driver, and doubles its external prep/entry commands. Unexpected prep throws before any paid boundary. |

F5 follows the earlier implement-pass operator-redesign repair: that change removed the repair flag from the output, but did not fix the earlier allowance-check priority or superseded requests. `check repair-state-writers: 0 implementation/check-repair-state-writers-1792772496219-1186531.log` searches all operator/request consumption writers in the skill and photo gate. There is one prep classifier, one siteHandoff constructor, and the new photo completion writer. The F5 red/green reproduction covers the outstanding-review case the earlier repair missed.

### Fail-before / pass-after evidence

Each behavioral Fix has one reproduction test, committed before its fix. Only those reproductions were added in repair. Existing expectations and recorded fixtures were not corrected or removed. Test commits carry full-path Test-Change trailers with their finding/source. All cited logs were read back with `akrogon log`.

| Finding | Red receipt | Green receipt |
| --- | --- | --- |
| F1 | `check repair-F1-red: 1 implementation/check-repair-F1-red-1792771900860-1148928.log` | `check repair-F1-green: 0 implementation/check-repair-F1-green-1792771910638-1149347.log` |
| F2 | `check repair-F2-red: 1 implementation/check-repair-F2-red-1792771930360-1149896.log` | `check repair-F2-green: 0 implementation/check-repair-F2-green-1792771930621-1150059.log` |
| F3 | `check repair-F3-red: 1 implementation/check-repair-F3-red-1792772015236-1152131.log` | `check repair-F3-green: 0 implementation/check-repair-F3-green-1792772015564-1152294.log` |
| F4 | `check repair-F4-red: 1 implementation/check-repair-F4-red-1792772061287-1153763.log` | `check repair-F4-green: 0 implementation/check-repair-F4-green-1792772090308-1154957.log` |
| F5 | `check repair-F5-red: 1 implementation/check-repair-F5-red-1792772136117-1163490.log` | `check repair-F5-green: 0 implementation/check-repair-F5-green-1792772136453-1163639.log` |
| F7 | `check repair-F7-red: 1 implementation/check-repair-F7-red-1792772160052-1165488.log` | `check repair-F7-green: 0 implementation/check-repair-F7-green-1792772160278-1165622.log` |
| F8 | `check repair-F8-red: 1 implementation/check-repair-F8-red-1792772377139-1174982.log` | `check repair-F8-green: 0 implementation/check-repair-F8-green-1792772392697-1175687.log` |

### Current proofs and required verification

- `check repair-final-planned-proofs: 0 implementation/check-repair-final-planned-proofs-1792772406075-1176141.log`: all seven homepage suite files (27 tests), the blueprint validator (17 PASS observations), v2-entry-phases and v2-parallel (6 tests), plus check-design-instructions --check-subroutines. This reruns every affected planned proof on the final head, including the original proofs B did not write. It covers all seven brief criteria; F6 additionally has the explicit before/after instruction evidence above. The new F4 gate proof is separate below.
- `check repair-skills-typecheck: 0 implementation/check-repair-skills-typecheck-1792772289548-1170524.log` passed after the skill/prep/gate changes; the subsequent driver change was covered by required hooks:typecheck.
- `akrogon verify --known-red` on final head: `verify cheap: 0 implementation/check-cheap-1792772432892-1176022.log`; `verify leaf 294c01c3ea8350512a58e83720e51826a9e90c45: green`. This runs the configured checks only. No merge_checks were run.
- `check repair-final-diff: 0 implementation/check-repair-final-diff-1792772472721-1184518.log`: clean working tree, diff --check clean, separate finding commits. No code changed after verification.

### Photo-suite runtime diagnosis

The extra complete photo suite initially failed under system Bun 1.4.4, then failed its one exact-command retry:

- `check repair-photo-gate-suite: 1 implementation/check-repair-photo-gate-suite-1792772291564-1170326.log`
- `check repair-photo-gate-suite-retry: 1 implementation/check-repair-photo-gate-suite-retry-1792772333666-1172740.log`

Both logs name the same real old test: `photo gate favicon pins > a recordless site pinned to 1.9.1 gains record and PNG while a 1.6.3 pin gains none (criteria 1, 2)`, with `RENDERER_RUNTIME_UNTESTED`: renderer 1.9.1 has expectations for Bun 1.4.3, not 1.4.4. This refusal occurs in prepareSite before the changed photo-request completion code. The head's F4 regression passed within both full runs.

`check repair-photo-base: 1 implementation/check-repair-photo-base-1792772458131-1182505.log` ran the exact same command and scope on a fresh detached worktree at base 7c50c1216 after locked setup. It fails the same named favicon-pin test with the same runtime refusal (21 other base tests pass). The temporary base worktree was removed by the exit trap. This establishes causal fit and runner completeness independently of the configured verify, whose checks were all green and therefore required no automatic red-base run.

`check repair-runtime: 0 implementation/check-repair-runtime-1792772445647-1182448.log` confirms system Bun 1.4.4 versus project-pinned Bun 1.4.3. `check repair-photo-pinned: 0 implementation/check-repair-photo-pinned-1792772477531-1184246.log` runs the full photo suite with `./node_modules/.bin/bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts`: **23 pass, 0 fail**. No expectations were changed to accommodate the system runtime. This additional diagnostic is not a replacement for a planned or configured proof command.

### Handed to A

None.

### Operator actions and cleanup

None. No remote fixtures, paid model sessions or external API calls were made. New reproduction fixtures clean up in finally blocks or the existing fixture harness's afterAll. No iteration-created helpers remain. No reusable Nits remain to record.

Disposition: all Fixes repaired; request merge. Phase result follows.

Phase result: `akrogon phase homepage-design-route merge --slot B` returned `moved merge`.


## Merge attempt 8ab2b994-60b8-43f1-a079-645fa847fd3a — 2026-10-23

Wake: `red`, rejected run `3292680c-cdb8-461f-84bd-61e72cfdf53b`.
Rebase target / batch built_on: `7c50c1216a50d5f5aecd2c326e5330d53f1c248d`.
Recorded top and tested head: `294c01c3ea8350512a58e83720e51826a9e90c45`.
The command had already applied the top. B did not fetch, rebase, commit or push in this pass.

`check merge-head: 0 implementation/check-merge-head-1792773021467-1425909.log` confirms HEAD equals the handed-off top and the working tree is clean.

### Rejected command and evidence

The command's automatic land run invoked `akrogon verify --attempt 8ab2b994-60b8-43f1-a079-645fa847fd3a`. Its failing configured merge check, exactly as configured, was:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Kept output: `implementation/check-verify-1792772993072-1191173.log`, exit 1, read with `akrogon log`. The complete configured check ran for roughly six minutes and logged real failing units. This is not the earlier system-Bun photo diagnostic.

- M1. `hooks:verify-libraries`: `FAIL [coverage-drift] .claude/hooks/tests/context-loading-coverage.md -> regenerate with bun .claude/hooks/tests/scan-context-loading.ts`.
- M2. `hooks:selftest`, `input-manifest-vocabulary > live subroutine manifests carry no unlisted required-vs-optional conflicts`: network-plan requires `directions_path` and `network_config_path`, while design-satellite-homepage/SKILL.md declares them optional. Both conflict references are printed in the failing output.
- M3. `hooks:selftest`, `T-LIVE function-level integration is clean and records migrated skill shape`: expected zero shape findings, got four. The scan identifies the new skill's missing `## Subroutines` catalog and its three uncatalogued subroutines (`repairs/site-design-repair`, `units/network-plan`, `units/site-design`).

These failures trace to the new skill in this leaf. They are not an unrelated or inconsistent red, so no unchanged-head retry or known-red bypass is appropriate. The merge skill permits mechanical repairs, but the outstanding product review findings below require a check.fix pass as well. B therefore makes no partial merge repair and routes the complete correction to A. No tests or expectations were changed at merge.

### Previously missed A review

A's initial review exists at `implementation/review-A.md`, rather than the root path the repair pass checked. The earlier assertion that no A review existed was wrong. In this merge pass B read it and copied it verbatim to the canonical `review-A.md`, preserving its original findings and verdict for the next pass. The original remains unchanged.

The following initial review items still need A's check.fix judgment and correction:

- A.F1: prep leaves stale site handoffs on disk and the replay batch scans every JSON file in the directory. B.F2 refreshed revision identity, but did not prune unchanged sites' stale files from a later nonempty dispatch wave. Criterion 7 remains exposed.
- A.F2: `renderer-upgrade.json` is emitted without wiring it into the build or photo-gate `--upgrade`/renderer_upgrade_path consumers. The accompanying runbook entry enumeration is also still stale. Existing below-floor site assignments can halt on a saved design.
- A.F4: directions validation denies industry vocabulary shared with a client's name. B.F7 added the client hostname but did not change this existing denylist behavior.
- A.F5: the steering-token scan omits units/site-design.md. A should resolve this finding under the existing function-over-wording review rules, rather than adding an exact-prose check.

A.F3 overlaps B.F3 and is repaired by cf6d211ba: missing-sidecar prerequisites retain request intent through the target revision. Its reproduction and current planned proofs are in the prior entry. The other B.F1–F8 fixes remain at the handed-off head, but their passing targeted tests do not clear the full merge-check failures or the missed A items.

### Handoff

A must correct M1–M3 and resolve the outstanding A findings, then run the reproducing merge-check command above with the same arguments on its repaired committed head. The implementation report must carry the rejected run/base/head/output and the new run/base/head/result for B's subsequent re-check. No paid model launch or widened live action is authorized by this handoff. No operator action is required.

Requested phase: check.fix under the current attempt. Actual command result follows.

Phase result: `akrogon phase homepage-design-route check.fix --slot B --attempt 8ab2b994-60b8-43f1-a079-645fa847fd3a` returned `moved check.fix`.


## Re-check after check.fix — 2026-10-23 — slot B

Verdict: **ready**.
Prior reviewed/rejected head: `294c01c3ea8350512a58e83720e51826a9e90c45`.
Reviewed repaired head: `ebd5e74a781fbcd527742c82c00906c37f192e26`.
Base: `7c50c1216a50d5f5aecd2c326e5330d53f1c248d`, unchanged.

Scope was only A's repair commits after the rejected head. No branch refresh/rebase occurred, so no range-diff against a changed base was required. B re-read the brief, design, plan, report and prior review/merge findings. No peer-blind initial review is involved in this re-check. No code edits, commits, paid launches or external API calls were made.

### Repair judgment

- A.F1 is resolved: prep prunes handoffs outside its current emit set in both the plan-only branch and the per-site branch. Unchanged sites' stale files no longer enter a directory-scanning wave. Pending units remain in the keep set.
- A.F2 is resolved for the requested phase-lane contract: upgrade pins cover saved designs plus newly emitted units, and the skill's lane now explicitly supplies the renderer_upgrade_path/--upgrade input to build and photo-gate invocation. The runbook names this consumption and the fifth re-entry phase. These changes match the requested repair and plan D10. No additional paid driver proof is claimed.
- A.F3 remains resolved by B.F3's existing pending-target-revision implementation. No repair commit reintroduces prerequisite consumption.
- A.F4 is resolved: industry tokens are removed from the identity denylist while other client, hostname and satellite identity tokens remain checked. The new positive case exercises the shared industry word without weakening the existing client/domain refusal cases.
- A.F5 is resolved by including units/site-design.md in the existing scan. This is a fixed-path scan correction; no exact-prose test was required or added.
- M1 is resolved by the generated coverage row for design-satellite-homepage. M2 is resolved by declaring directions_path/network_config_path consistently and supplying network_config_path on site handoffs. M3 is resolved by the skill's complete three-entry subroutine catalog.

No new concrete defect was found in the repair. No AREA.md or lesson line changed. The changed behavior's documentation entry points, SKILL.md and the satellite runbook, were read and match these repaired contracts. A's original N1/N2 are unchanged pre-existing concerns outside this repair diff; B retains no new reusable Nit from this re-check.

### Evidence read back

- `check recheck-diff: 0 implementation/check-recheck-diff-1792774302156-1945375.log`: clean working tree, entire repair diff and repair commit trailers reviewed.
- `check recheck-head-evidence: 0 implementation/check-recheck-head-evidence-1792774351925-1946904.log`: final HEAD is ebd5e74a7, and both its tree and the full-verification head 199c32ea7 have tree `70b83d3d3b679e029db4e66066f394d486a12cba`. The last commit changes only trailer metadata. diff --check passes.
- `check fix-A-repro-red: 1 implementation/check-fix-A-repro-red-1792773294580-1433373.log`: on rejected product head 294c01c3e with the reproduction cases, the three new cases fail specifically for stale handoffs, missing saved-design pin membership, and rejection of industry vocabulary. All other 27 cases pass. This is fail-before evidence for the product repairs, not just missing-file failures.
- `check fix-A-framework-verify: 0 implementation/check-fix-A-framework-verify-1792774198668-1704169.log`: on repaired head 199c32ea7/base 7c50c1216, the complete `bun run framework:verify` runner passes, including all three reproduction cases, all 30 homepage tests, both previously failing hooks tests, 4575 passing hooks selftests, zero shape findings, and the regenerated context-loading coverage check. The report records its command, arguments, base/head, green result and relationship to the rejected run. The inner runner and scope are identical to the rejected merge check; no test was skipped or filtered. The setup/guard wrapper remains unchanged and was also exercised by the required verify receipt. This is not a proof-command correction.
- Required `akrogon verify` on 199c32ea7 is recorded green in the implementation report, with current `verify cheap: 0 implementation/check-cheap-1792774235687-1936463.log`. Its tested tree is identical to the final handed-off head. B read the kept cheap log as well.

The implementation report carries the rejected run 3292680c-cdb8-461f-84bd-61e72cfdf53b, rejected base/head, failing check and failure summaries, and the repaired reproducer's command/base/head/green result. Its rejected-run entry points to the exact unchanged wrapper and failure output already recorded in this review's merge entry. This provides the required rejected-run-to-repaired-run chain without inventing a new launch or repeating an unchanged successful full check. No additional checks were necessary in this read-only re-check.

### Repair Test-Change trailers

```text
69ca4b14f Test-Change: .claude/skills/design-satellite-homepage/test/design-prep.test.ts two cases — stale handoff pruned (review-A F1: phase re-entry redispatches unchanged sites' paid units), upgrade pin covers every designed site (D10 site_ids)
69ca4b14f Test-Change: .claude/skills/design-satellite-homepage/test/homepage-directions.test.ts industry-named direction accepted (review-A F4: client-name industry token over-refusal) + fixture config gains client.industry
ebd5e74a7 Test-Change: .claude/hooks/tests/context-loading-coverage.md regenerated by scan-context-loading.ts after the new skill landed — pinned coverage file must carry the new skill's row (merge-check M1)
```

These cite the actual sources and the generator-required coverage correction. The directions fixture adds industry to exercise the existing real config field. Existing assertions and recorded outputs were not weakened or deleted. The generated coverage file adds only the new skill's row. The previous full-range trailer assessment remains in the initial review; this entry lists all additional trailers in the repair range.

No remaining Fix, operator action or new Nit. Request merge with verdict ready. Actual phase result follows.

Phase result: `akrogon phase homepage-design-route merge --slot B --verdict ready` returned `moved merge`.
