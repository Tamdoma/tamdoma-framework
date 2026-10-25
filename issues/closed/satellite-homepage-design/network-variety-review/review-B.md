# Slot B review

Date: 2026-10-23
Phase: check.review
Base: `ebd5e74a781fbcd527742c82c00906c37f192e26`
Reviewed head: `bb1b95baf837fcad5678d1df1e1b5839b9930ba7`
Verdict: **fix**

Read brief, design, plan, implementation report, check-issue and ponytail instructions. Debate is disabled, so positions-B/rebuttal-B are absent as expected. Initial review is blind. No peer review read, product edits, commits, paid launches or live mutations.

## Fixes

### F1. Variety failures still produce an accepting gate envelope

Location: `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts:1070–1127`.

Source: the new homepage-variety reviewer names a same-design pair while the ordinary site reviews pass. Verify writes the design request or exhausted-sites report, but neither outcome changes `repairs` or `review_results`, and the gate log reports DONE. The focused boundary probe produced `repairs: []`, both results `pass`, and `request: true`; with both allowances exhausted it produced the same passing envelope and `blocked: true`.

Consequence: `advance-phase.ts:591` accepts an empty repairs list. The blueprint's gate contract therefore permits advancement to network-human-gate without the design repair or a blocked stop. `admin-satellite-approve/scripts/resolve-gate.ts:83–129` also checks the passing envelope, not these request/blocked files. The design consumer runs only when network-homepage-design is entered, which this result never requests. This violates D16, D24 and D13a's publication hold. Integrate the design-repair/blocked outcome with the actual gate control path, then prove the repair re-entry and complete-peer re-review, and prove exhausted pairs cannot advance.

Evidence: E1, E5. Existing tests assert side-file creation but miss the accepting envelope and phase outcome.

### F2. Verify accepts findings that never compare a pair

Location: `verify-rendered-review.ts:1037–1053` and `_shared/libraries/satellite-review-records.ts:parseVarietyFindings`.

Source: the model writes a schema-valid findings document with all configured sites and current hashes, but omits a pair. Both the writer schema and parser allow an empty pairs array. Verify checks only the site inventory and hashes. The two-site probe with `pairs: []` completed, emitted an empty repair envelope and wrote acceptance.

Consequence: the required network comparison can be skipped while every site is accepted. Plan D6 explicitly requires equality with all unordered pairs, not just presence in `sites`. This breaks criteria 1–2 and the D15 all-homepage comparison. Check exact unordered-pair coverage and reject missing/duplicate coverage before side writes. The existing coverage case drops a site instead, so it cannot catch this failure.

Evidence: E1, especially `mode: missing-pairs`.

### F3. A failed site review receives design acceptance

Location: `verify-rendered-review.ts:1140–1165`.

Source: an affected designed homepage gets a normal judged assignment failure, while the variety reviewer finds its pair distinct. Existing gate behavior deliberately represents that failure in the repair envelope rather than throwing. The new acceptance loop checks only sameDesignNamed and source-file presence, never `review.result`.

Consequence: the manifest records acceptance for a build whose review failed and whose repair is pending. The probe recorded `site-1 result: fail`, an assignment repair, and a non-null acceptance for site-1. This contradicts criterion 4, D13a and plan D9's explicit passing-review condition. Only record acceptance for the accepted review outcome. Add a regression at this real verify boundary.

Evidence: E1, `mode: failed-site`. The initial probe used the wrong assignment fixture shape and halted in its parser. That harness mistake was corrected to the existing `{kind, slots, failure}` contract before E1 ran.

### F4. The worker's hash command skips the first homepage

Location: `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md:42`.

Source: a worker follows the supplied literal `bun -e` command with each capture-manifest path. Bun's process.argv for this invocation starts with the executable followed immediately by the first path. `slice(2)` discards that first path.

Consequence: a two-site review gets a hash map containing only site-2. Verify compares the missing first hash against its live hash and halts VARIETY_FINDINGS_STALE. The normal documented unit cannot deliver a passing review without independently correcting its instructions. This breaks criteria 1–2. Correct argument extraction and verify the literal command with multiple sites.

Evidence: E3 executed the exact documented code with two manifest paths and printed only `{"site-2":"e3b0c..."}`. E5 records the argv layout. This is a command defect, not a prose wording preference.

### F5. The report does not state the required limits of the existing checks

Location: `.claude/skills/cast-satellite-status-report/scripts/render-per-site-card.ts:65`.

Source: every site's rendered Review section now says the gate measured “the DOM profile, site appearance and the design stack” against the design manifest. It never says that DOM-structure and design-system checks retain their thresholds and do not measure appearance.

Consequence: the operator's required explanation of the existing proxies is absent. Criterion 5 and D17 fail directly. The new fixture checks only that DOM, design-system and appearance occur somewhere in STATUS, so it passes without establishing this outcome. State the actual check scopes and unchanged thresholds, and verify the meaning within the Review section. No exact prose matching is needed.

Evidence: E4 contains the current generated paragraph's source. The comparison and review docs were opened, including the unchanged network-comparison page and runbook.

### F6. Prep fingerprints its capture outputs before rewriting them

Location: `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts:276–278,473–498,583–602`.

Source: the first prep of a designed network has missing or stale capture manifests. Its requirements fingerprint includes those old manifest hashes. Prep then captures the sites and saves the old fingerprint in request.json. On an immediate rerun, with no build/design/sitemap change, the new capture hashes mismatch it and force the full-capture path.

Consequence: a matching re-entry recaptures affected sites and creates a new request instead of resuming completed work. This adds capture work and can discard completion evidence when the rewritten request manifest changes. It violates plan D2/D3's resume contract and criterion 1's re-entry behavior. Compute a stable request fingerprint consistent with the post-capture state, or stop treating the outputs as pre-capture requirements. The existing test only compares the unchanged peer's bytes and the emitted count, so it does not distinguish resume from a fresh full-capture path.

Evidence: E2 prints `request_unchanged: false` after two prep calls with unchanged source inputs. `affected_capture_unchanged: true` reflects deterministic stub bytes, not a resume: source tracing shows the fingerprint mismatch enters the capture loop. No claim of different pixels was inferred from those stub bytes.

### F7. The new variety unit can never complete in the batch lane

Location: `.claude/skills/test-rendered-satellite-batch/SKILL.md:18` and `_shared/scripts/unit-outcomes.ts:285–324`.

Source: prep dispatches the new homepage-variety unit through test-rendered-satellite-batch. The shared outcome evaluator classifies every unit of that skill as rendered-review and requires its output to parse as SiteReview. A valid VarietyFindings document has a different schema and is rejected by that domain check.

Consequence: even a worker that writes valid variety findings and reports done remains unresolved. The rendered-review phase cannot complete through the real batch completion contract and prep keeps offering this unit. This blocks criterion 1's network-rendered-review integration. Teach the outcome consumer the variety unit's actual domain record and capture bindings. Cover the generated handoff → worker output/log → evaluateAttempt completion boundary.

Evidence: E6 uses a real generated three-unit handoff and a complete worker log with valid artifacts. The two site units were `complete`; homepage-variety was `kind: rendered-review, disposition: unresolved`. The current prep tests stop before worker completion and miss this integration.

## Verification evidence

All paths below are under this leaf's `implementation/`. Cited logs were read back with `akrogon log`.

- E1: `check review-b-probes-corrected: 0 implementation/check-review-b-probes-corrected-1792778435106-2911049.log`. Four diagnostic scenarios reuse stageReviewNetwork, existing hand-written design/findings fixtures and the real verify function: missing pairs, named pair, exhausted pair, ordinary failed review. Diagnostic success means the observed behavior was recorded, not that it satisfies the criteria.
- E2: `check review-b-prep-corrected: 0 implementation/check-review-b-prep-corrected-1792778480963-2972597.log`. Existing fixture staging plus two real prepareRenderedReview calls with capture stub enabled. First diagnostic used the wrong request path; corrected to `08-review/request.json` before this result.
- E3: `check review-b-doc-hash: 0 implementation/check-review-b-doc-hash-1792778471779-2964697.log`. Exact documented hash command over two temporary capture manifests. Fixtures removed afterward.
- E4: `check review-b-locations: 0 implementation/check-review-b-locations-1792778393020-2853342.log`. Numbered live code and report paragraph.
- E5: `check review-b-small-traces: 0 implementation/check-review-b-small-traces-1792778342416-2812642.log`. Bun argv, blueprint gate contract and empty-repairs phase barrier. `check review-b-verify-source: 0 implementation/check-review-b-verify-source-1792778299478-2810549.log` supplies the complete verify trace. Approval reader also inspected.
- E6: `check review-b-outcome-probe: 0 implementation/check-review-b-outcome-probe-1792778543341-3007676.log`. Generated handoff and real evaluateAttempt consumer with schema-valid variety output and worker done log.

The temporary diagnostic runner copied the existing fixture runner under TMPDIR, resolved imports to this worktree, and added only the scenarios described above. Product code was not modified. Scratch networks were removed by the runner's cleanup/finally paths. The temporary runner was deleted after review.

The implementation's current green evidence was inspected: `crit2-schema` (31 tests), `crit1345-fixtures` (five variety-prep cases), `crit34-verify` (verify cases), and configured `cheap` through `akrogon verify` on 36df83e95. The reviewed head differs from that head only by an empty Test-Change metadata commit, so its tree is identical. No full check rerun was necessary. Planned proof scope was not disabled or filtered beyond the planned fixture subsets. The separate noaccept proof is recorded in the implementation report. The red-first logs for all four planned groups were read back and show missing leaf behavior. No proof-command correction was claimed. These green checks do not cover F1–F4/F6/F7, and F5 exposes a criterion-level assertion gap.

No AREA.md was changed. Documented behavior changed, so the affected skill/subroutine docs, area/index entry points, blueprint, runbook and unchanged comparison doc were opened. No lesson removal appears in this diff. No operator actions or deferred Nits.

## Test-Change trailers

The following are the trailers in base..HEAD. The src/test-files.ts path rule matches the two existing test files and the pinned context-loading coverage file.

- e9ff31453: new criteria 1–5 cases and schema/merge cases cite the brief. Accepted source for additions; coverage gaps are reported above rather than treating those citations as proof.
- f8c2bb2b9: completing the pre-existing designed-network fixture cites the new designed-network findings gate. This changes setup, not its prior passing expectation.
- b0c9983ce: restoration cites the actual ReferenceError caused by deleted helper definitions still called by the planned cases. No expectation changed.
- bb1b95baf: cites the scanner and new subroutine mapping for the pinned coverage update. The actual regenerated-file edit is in 994f4887f; the final empty commit supplies its reference. The changed row matches the added subroutine.

Exact trailers follow.

```text
bb1b95baf
Test-Change: .claude/hooks/tests/context-loading-coverage.md regenerated by scan-context-loading.ts after the rendered-satellite-variety subroutine landed — pinned coverage file must carry the new target row

36df83e95

a9b6b80bb

42fe8f70c

a67d0ec6a

b0c9983ce
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts restores varietyReviewSite/varietyCycle/allPairs/VarietyPairFixture/varietyReasons/varietyFindingsFixture deleted by mistake in f8c2bb2b9 — the 14 planned variety cases at the file end still call them, so run() raised ReferenceError at case construction; no expectation changed

994f4887f

6fba8c43d

f8c2bb2b9
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts 'rendered-review verify passes a designed homepage whose measured block is the design stack' gains one all-distinct variety-findings write — once verify requires the findings file for a designed network (brief criterion 3) the existing staged design without findings is an incomplete fixture; the same criterion outcome is unchanged

e9ff31453
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts prep cases (variety unit + spec + peer capture, stale-peer recapture, resume, peer-named halt, no-design skip), verify cases (repair request, blocked report, merged reasons, acceptance record + scope statement, named-pair acceptance null, VARIETY_FINDINGS_MISSING/COVERAGE_MISSING/FINDINGS_STALE/FINDINGS_INVALID halts) and a 'designed' fixture flag per brief criteria 1-5
Test-Change: .claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts variety-findings schema parser/writer cases, mergeVarietyFindings allowance/merge/blocked cases and the subroutine-token check per brief criteria 2-3

```

## check.repair — 2026-10-23

Started at `bb1b95baf837fcad5678d1df1e1b5839b9930ba7`; handed-off head: `be479fdcd842850464cf73a2b349ed8058a5c4eb`. Read both initial reviews and the current brief, design, plan and implementation report. A has no Fixes. B repaired F2–F6. F1 and F7 remain open under the test-expectation exception. No operator action, paid launch, external fixture or design.md edit.

### Repairs and evidence

Each behavior repair has a reproduction-test commit before its source fix. Every listed command receipt is under this leaf and was read back with `akrogon log`.

| Finding | Commits | Before → after |
| --- | --- | --- |
| F2 | reproduction `b43e1a721`, fix `096b2a2ba` | `check repair-f2-red: 1 implementation/check-repair-f2-red-1792778769659-3057091.log` → `check repair-f2-green: 0 implementation/check-repair-f2-green-1792778785898-3058292.log` |
| F3 | reproduction `ddb6972d9`, fix `52a1377b4` | `check repair-f3-red: 1 implementation/check-repair-f3-red-1792778808924-3059753.log` → `check repair-f3-green: 0 implementation/check-repair-f3-green-1792778822260-3060612.log` |
| F4 | command fix `f8f68f3e1` | `check repair-f4-red: 1 implementation/check-repair-f4-red-1792778849549-3062244.log` → `check repair-f4-green: 0 implementation/check-repair-f4-green-1792778849755-3062304.log` |
| F5 | report fix `51920ea57` | Before: “This gate measured the DOM profile, site appearance and the design stack…” After: “The DOM-structure and design-system checks keep their existing thresholds and do not measure appearance. They compare tag sequences and token-input hashes.” Current STATUS proof and card fixtures pass below. |
| F6 | reproduction `ba8a5bd51`, fix `97b853593` | `check repair-f6-red: 1 implementation/check-repair-f6-red-1792778869794-3063580.log` → `check repair-f6-green: 0 implementation/check-repair-f6-green-1792778880026-3064097.log` |

F2 now checks the exact configured site set and one unique unordered entry per pair before side writes. The parsed-pair invariants already reject self-pairs and foreign members, so the coverage check does not duplicate them. F3 gates manifest acceptance on the actual site's passing result. F4 runs the literal worker command with both paths and now returns both hashes. F6 saves the fingerprint after capture outputs have been written, leaving matching re-entry stable and preserving detection of later capture drift.

Added only the dated N4 implementation note in plan.md: completing the variety unit through the existing outcome evaluator is already required by brief criterion 1 and design D15, though the original plan assumed that support existed.

### Current verification

- `akrogon verify` on the committed handoff head: **green**. `verify cheap: 0 implementation/check-cheap-1792779109666-3076182.log`. No merge_checks run.
- Planned schema proof: `check repair-b-planned-schema: 0 implementation/check-repair-b-planned-schema-1792779030584-3073711.log`, 31 passed.
- Planned prep proof: `check repair-b-planned-prep: 1 implementation/check-repair-b-planned-prep-1792779031386-3073444.log`. All five original prep cases and the F6 reproduction pass. The new F7 reproduction fails because the production evaluator cannot complete the variety unit.
- Planned `--only variety` proof: `check repair-b-planned-variety: 1 implementation/check-repair-b-planned-variety-1792779061586-3074850.log`. F2/F3/F6 cases pass on the latest fixture file; F7 remains red. This is a known product defect in this leaf, so no unrelated-red retry or known-red waiver applies. Full done-criterion acceptance remains held by F7.
- Existing verify cases: `check repair-b-verify: 0 implementation/check-repair-b-verify-1792779061382-3075121.log`, including request, blocked, merged reasons, passing acceptance, STATUS scope and variety halt cases. This is additional outcome evidence, not a silent replacement of the planned command.
- Named-pair acceptance case: `check repair-b-noaccept: 0 implementation/check-repair-b-noaccept-1792779081923-3076304.log`.
- Report fixtures: `check repair-b-card: 0 implementation/check-repair-b-card-1792779171877-3084286.log`, 51 passed. The initial attempt named a nonexistent script; the actual existing runner was located and run instead. That attempt supplies no evidence.
- Design-prep regression suite: `check repair-b-designprep: 0 implementation/check-repair-b-designprep-1792779083465-3076402.log`, 9 passed.
- Diff/working-tree check: `check repair-b-final-diff: 0 implementation/check-repair-b-final-diff-1792779142114-3083008.log`. Worktree clean. No existing assertion, fixture expectation or recording changed. No temporary helper files retained.

### Handed to A

- **F1 — test-expectation correction.** Integrating named/exhausted pairs with the real gate hold requires correcting existing cases that currently expect verify to succeed with an accepting envelope for those outcomes. Keep the design request/blocked artifacts and prove the gate cannot advance, then prove design re-entry and all-peer re-review. The review's E1/E5 give the current failing control-flow evidence. This falls under check-issue's exception for “any correction of a test expectation.”
- **F7 — test-expectation correction.** Reproduction commit `be479fdcd` deliberately stays red. A trial schema-aware consumer completed the new unit, but `unfinishedUnits` immediately voided it: dispatch fingerprints a repo-rooted spec_path while read-back fingerprints the request's `08-review/variety-spec.json` as repo-rooted. Correct the request/dispatch path contract at its source and its existing `variety.spec_path` assertion (currently run-fixtures.ts:5708), then implement the variety domain adapter with live capture bindings. Avoid adding a path fallback around the mismatch. The original red receipt is `check repair-f7-red: 1 implementation/check-repair-f7-red-1792778942597-3067744.log`; the trial's receipt, despite its label, is also red: `check repair-f7-green: 1 implementation/check-repair-f7-green-1792778974086-3069729.log`, failing “completed variety unit remains unfinished.” The trial source changes were removed before the handoff, so there is no partial adapter to inherit. `check repair-b-path-trace: 0 implementation/check-repair-b-path-trace-1792779171703-3084369.log` traces the divergent paths and existing expectation. This is the same unresolved completion defect, not absent proof machinery.
- **P1 — proof-command correction for criteria 3–5.** The plan's `--only variety` filter skips the original request, blocked, merged-reasons, acceptance, named-pair and STATUS cases because their names lack the lowercase substring `variety`. The original implementation instead ran `--only verify` and a separate named-pair case. Record the old/new commands, reason and equivalence guard in implementation/report.md under the plan.synthesis rule, preserving every required case and deliberate-break evidence. Existing runner and fixtures suffice; no new machinery or paid run is needed. B cannot make that correction under the repair split. The current kept `repair-b-planned-variety`, `repair-b-verify` and `repair-b-noaccept` logs show the exact executed/skipped cases.

Next destination requested: check.fix for A. F1/F7 and P1 remain open. Configured green checks do not make the leaf merge-ready.

## check.review re-check — 2026-10-23

Prior reviewed base/head: `ebd5e74a781fbcd527742c82c00906c37f192e26` / `be479fdcd842850464cf73a2b349ed8058a5c4eb`.
Rebased base/reviewed head: `c4e57a6d649fb21aa3631d7deea74a79eec37952` / `81ad4b059739c890fa7eaee7ef55c8abb022775e`.
Verdict: **ready**.

Computed `git range-diff ebd5e74a781fbcd527742c82c00906c37f192e26..be479fdcd842850464cf73a2b349ed8058a5c4eb c4e57a6d649fb21aa3631d7deea74a79eec37952..81ad4b059739c890fa7eaee7ef55c8abb022775e`. All 19 prior commits are unchanged (`=`); only A's four check.fix commits are added. Reviewed those four commits, not main's changes. Receipt: `check recheck-b-range: 0 implementation/check-recheck-b-range-1792780102873-3150998.log`.

### Finding disposition

- **F1 resolved.** Named and exhausted pairs now add operator-produced design entries to the actual repair envelope. The existing C3 parser preserves those fields. `advance-phase.ts:591` and approval's `resolve-gate.ts:84` reject a non-empty repair list. The batch-lane uses the raw entries to print OPERATOR_DISPOSITION and filters operator entries out before dispatch. The runbook names network-homepage-design as the re-entry route for variety defects. Existing side-file requests and the design route's repair bound remain in use. The changed tests assert both named-site and exhausted-site holds, and the kept pre-fix log is red at those exact assertions.
- **F7 resolved.** The request and dispatched variety units now share the same repo-rooted spec path. The rendered-variety outcome adapter parses the correct record and binds completion to live peer capture hashes. The unchanged B reproduction now completes the generated unit, removes it from unfinishedUnits, invalidates it after peer capture drift, and rejects stale findings on retry.
- **F2–F6 remain resolved.** Their repairs are unchanged by the rebase. Current re-check evidence also passes the omitted-pair, failed-review acceptance, stable-request and named-pair acceptance cases. The current report paragraph and worker hash command remain the previously reviewed corrected versions.
- **P1 accepted.** The report records old/new filters, the reason and case-preservation evidence. The corrected verify filter covers the original request/blocked/merge/acceptance/STATUS cases; the named-pair filter covers the otherwise skipped acceptance case. B supplied the missing current named-pair run and reran the original variety subset so every case from the old filter still runs. A's f17-red and f7-red logs retain the deliberate failing outcomes before the fixes; the unchanged named-pair case also retains its original red proof. No case was deleted, disabled or weakened.

No new Fixes or Nits. No operator actions. No new reusable Nit to record.

### Verification

All cited logs were read back with `akrogon log`.

- `check f17-red: 1 implementation/check-f17-red-1792779570173-3109305.log`: all three newly asserted gate holds fail before F1's fix.
- `check f7-red: 1 implementation/check-f7-red-1792779572441-3109602.log`: old spec path and unresolved completion fail before F7's fix.
- `check fix-verify: 0 implementation/check-fix-verify-1792779995331-3136045.log`: current named/blocked holds, reason merging, passing acceptance/STATUS and variety halt cases pass.
- `check fix-prep: 0 implementation/check-fix-prep-1792780011180-3136402.log`: original prep regressions, complete peer inventory, resume, F7 completion/invalidation and F6 request stability pass.
- `check fix-unit: 0 implementation/check-fix-unit-1792780011455-3138729.log`: 31 tests pass.
- `check fix-outcomes: 0 implementation/check-fix-outcomes-1792780026971-3139500.log`: 96 batch/outcome tests pass.
- `check recheck-b-variety: 0 implementation/check-recheck-b-variety-1792780167976-3153830.log`: current planned variety subset, including F2/F3/F6/F7 reproductions, passes.
- `check recheck-b-named-pair: 0 implementation/check-recheck-b-named-pair-1792780167152-3154100.log`: current named-pair acceptance case passes.
- Current configured receipt: `verify leaf 81ad4b059739c890fa7eaee7ef55c8abb022775e: green`, `verify cheap: 0 implementation/check-cheap-1792780063965-3143227.log`. Receipt matches the reviewed committed head, so checks were not repeated.
- `check recheck-b-final-state: 0 implementation/check-recheck-b-final-state-1792780218508-3166717.log`: clean worktree, clean repair diff, matching HEAD, and gate/approval barrier trace.

Opened the changed verify skill/subroutine docs and the unchanged blueprint, runbook and C3/batch/approval consumers. No AREA.md or lesson files changed. This pass edits only this review artifact and runs no paid model launch, live mutation or code commit. The standing limitation on model judgment at ten sites remains with homepage-chain-recording.

### Repair Test-Change trailers

The four added commits contain the two trailers below. Both cite realistic source contracts: F1's gate barrier and F7's input-path resolution. The literal correction uses the existing fixture's actual network ID. The source changes are consistent with those citations. Earlier trailers remain accepted because range-diff reports every prior commit unchanged.

```text
81ad4b059 fix(network-variety-review): complete the homepage-variety unit through rendered-variety outcomes

cc447c1e5 fix(network-variety-review): hold the gate on same-design outcomes with operator repair entries

f655dfb09 test(network-variety-review): correct the spec_path literal to the case's network id
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts variety.spec_path literal gains the case's real networkId fixture-review-variety-prep-2026-q2 — my prior commit hardcoded variety-2026-q2, a network dir that never exists (worker mismatch)

3519b41c2 test(network-variety-review): correct the envelope-hold and spec_path expectations
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts F1: the three named/blocked-pair verify cases now assert an operator-produced 'design' entry in envelope.repairs — advance-phase refuses a non-empty repairs list and resolve-gate throws REPAIRS_PENDING, so a passing envelope with no repair entry let a same-design pair reach the human gate (review-B F1, real source: advance-phase gate contract); F7: the variety unit's spec_path expectation becomes the repo-rooted emit path because unit-outcomes fingerprints manifest inputs under the repo root and an outdir-relative request spec_path resolves to nothing on read-back (review-B F7)

```

Requested destination: merge, verdict ready.
