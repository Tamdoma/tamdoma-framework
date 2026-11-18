# Review B: extraction-coverage-evidence

Date: 2026-11-17. Phase: check.review, initial blind review.
Base / target (`origin/main`): `e93f59dded1a2524ff48eeaf6857165e8da64ad7`.
Reviewed head: `4525e845778b82568d02cea165d7e64c60399568`.
Verdict: **fix**.

## Fixes

### F1 — Composition finalize never makes the replacement coverage choice

Location: `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md:362-364` and its Candidate Bindings report at :450.

Real source: the composition finalize route runs `check-candidate-bindings.js` on every custom page and template member. An unclaimed writer paragraph now exits 0 with EVIDENCE, as the new spine CLI case demonstrates. Gate 12 only says to carry those lines into the validation report. Neither that gate nor the report asks the finalize model to decide whether content is missing, record a reason and evidence per page, or repair content it judges missing. Only extraction's `coverage.md` has that instruction.

Consequence today: composition finalize can report all bindings passing while merely copying evidence of missing content, without the model decision that replaces the removed blocker. This violates brief criterion 2, which explicitly names both finalize phases, and design P1's replacement with a recorded per-page choice. Add the composition finalize decision, reason, evidence and missing-content handling to its existing artifact. This is missing product behavior, separate from the allowed lack of a real model recording.

### F2 — The new coverage-choice record has no function validation

Location: `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md:63-71` and the finalize log boundary.

Real source: the extraction finalize model writes `EVIDENCE-CHOICE` into the free-prose body of `log_path`, then proceeds to the approved-data save and DONE. No changed script reads that record. A repository search of hooks, shared code and both owning skills finds the marker only in `coverage.md`. The existing `.claude/skills/_shared/log-facts-contract.md` explicitly ignores log bodies, and `.claude/hooks/infrastructure/log-facts.ts` validates the existing frontmatter facts rather than this new record.

Consequence today: a missing record, an invalid choice state or a blank reason is accepted exactly like a complete record. There is no boundary test that would catch these failures. Brief criterion 2 requires function checks for presence, valid keys and a nonblank reason. The report's permitted statement that the model choice is unproven does not waive validation of the record. Implement the smallest function validation at the actual finalize boundary and prove those mechanical failures. Validate the record only, never the model's wording or its coverage judgment. Apply the same record contract to F1's composition path.

### F3 — Criterion 5's named regression outcomes are not fully proven

Location: `plan.md` criterion 5 mapping and `implementation/report.md` Proofs / Limitations; existing extraction/action fixture suites and `composition-spine.test.ts`.

Required source: brief criterion 5 explicitly requires the #645 seed shapes to pass and binding-missing fixtures to keep failing. The seed names a bracketed CTA stored without brackets, a composition-literal heading differing from the writer heading, and a `[label](href): description` item split into fields, plus colon prose.

The supplied fixture run proves `colon-prose` and generic unmatched-unit demotion. The extraction fixtures have no composition `literal` bindings and no bracketed-CTA or link-colon-description cases. `pass-link-paragraph` uses `[Alpha](/alpha/) · [Beta](/beta/)`, and `fail-link-paragraph-words` uses ordinary prose around links, which do not exercise those named shapes. The report names no other cases proving them. For binding-missing, the report cites `checkPage` around :300-340, but that is test-helper code implementing its own finding, not an assertion exercising the real CLI. In the supplied spine and fixture suites the sole `binding-missing` occurrence is that helper branch.

Consequence today: the required ecommerce regression outcomes and the retained binding-missing refusal can regress without these proofs detecting their failure. Complete criterion 5 using the existing CLI fixture runners and record the current runs. No model call or new proof machinery is needed. This is missing acceptance evidence, not a claim that those product paths currently fail.

## Verification and scope

Read brief, design, full plan, implementation report, standing design, skill references, reference index and affected area entry points. Reviewed the entire base-to-head diff, the changed contracts and both finalize callers, including unchanged output sections. No AREA.md, lesson or history file is changed, so no changed-area pointer listing or lesson retirement applies. `kit/contracts.md` describes the composition schemas and now documents `binding.outside`; candidate-binding validates the declaration's shape. `action-check.js` has no duplicate literal-verdict loop to repair: its retained use of action names is delivery provenance.

Existing evidence was read with `akrogon log`. Timing records confirm completed exit-0 runs:

- `check spine-impl3: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-proxies/extraction-coverage-evidence/implementation/check-spine-impl3-1794937240140-2104433.log` — 110 pass, including non-link action versus missing route, outside empty list versus undeclared/malformed, removed suffix arms and retained relation checks.
- `check regressions-impl2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-proxies/extraction-coverage-evidence/implementation/check-regressions-impl2-1794937260143-2119828.log` — 9 pass.
- `check extracted-fixtures-impl2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-proxies/extraction-coverage-evidence/implementation/check-extracted-fixtures-impl2-1794937284049-2153187.log` — all listed extraction fixtures pass, including retained blank, missing-unit, relation and ref failures.
- `check action-fixtures-impl2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-proxies/extraction-coverage-evidence/implementation/check-action-fixtures-impl2-1794937300735-2185072.log` — action fixtures pass, including placeholders and provider cases.
- `check action-regressions-impl: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-proxies/extraction-coverage-evidence/implementation/check-action-regressions-impl-1794937286866-2164913.log` — 16 placeholder cases pass.
- Verify receipt `2f541238-7d60-472b-b90b-e116867533e0` in `issues/verify-runs.jsonl` identifies the reviewed head and tree `04ac7674a9470621e1553aea0b2bb3d5193b6132`, setup 0 and cheap 0. Its kept output is `implementation/check-cheap-1794937400927-2258122.log`. No known-red disposition is needed.

Read the intended-red spine output as well: the action literal, outside empty-list case and removed suffix rules fail before implementation. The report's proof corrections change expectations according to the brief/design, not the planned test scope. Action fixture and regression commands were run separately instead of joined with `&&`, executing both unchanged suites with their own statuses. No planned suite is filtered or disabled. The early CLI red used an overbroad heading ref and therefore did not itself establish the unmatched-paragraph case; the corrected current case is green. The green spine output includes that corrected case. No subsequent new case is claimed from an older run.

No checks rerun: existing completed evidence establishes the implemented mechanical behavior, while the findings concern missing behavior and required evidence. No product edits, commits, paid calls or live operations in this review. Grants are empty; implementation logs/timings show local proofs and installation/cheap verification only, consistent with the report. No abandoned capture pairs or live cleanup obligations were found in implementation artifacts.

Model choice on a real run remains unproven, as explicitly allowed and disclosed by the brief/report. No new model run is requested. No current peer review was read or contacted.

## Test-Change assessment

Applied `/home/ivan/Work/infra/akrogon/src/test-files.ts`: old files under test/tests/fixture segments require per-path trailers; the two fixture runner files under `scripts/` are outside that path rule. The first test commit's generic trailer is supplemented by the following trailer-only commit, whose tree is identical. Later expectation corrections have per-path trailers. No old test-file change lacks a cited final source.

- Brief criterion 2 supports the unbound-unit-to-EVIDENCE expectation changes as a batch. Existing function rules and exact fixed-reference output checks remain.
- Brief criterion 3 / V11 P18 supports the suffix-pairing and cross-prop-order flips. Retained unclaimed-end and in-prop-order tests remain. The corrected crossed-caption fixture still tests the retained single-image relation.
- Brief criterion 1 / plan D1 and D6 support both provider-marker changes and new action-shaped cases. The missing-submit blank check remains.
- Spine expectation corrections preserve genuine unbound evidence while removing only the obsolete broken-relation assertion. Landing's bad route retains its unresolved-ref expectation. These are sourced corrections, not disabled proof.

Complete trailers in target..HEAD follow, grouped by commit. The first generic trailer was not a per-path citation and is superseded by the per-path trailers below.

### b7669e30aab1909fcd49e43b472d55e0d0167a38

```text
Test-Change: unbound-unit findings become EVIDENCE lines and stop blocking;
```

### 9f6d624e9a04edff7cfdaa2e78883a0dbda74476

```text
Test-Change: .claude/hooks/tests/composition-spine.test.ts brief criterion 1/3/4 + V11 P18; new fail-first cases and suffix-arm flips
Test-Change: .claude/hooks/tests/extracted-entries-regressions.test.ts brief criterion 2; unbound-unit demotes to EVIDENCE
Test-Change: .claude/hooks/tests/joint-step-order.test.ts brief criterion 2/3; EVIDENCE needle added, broken-relation kept
Test-Change: .claude/hooks/tests/landing-label-coverage.test.ts brief criterion 2; detections become EVIDENCE + exit 0
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/marker-unknown-provider/case.json design D1; non-marker literal is UNVERIFIED-only
Test-Change: .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js design D2; expectEvidence support
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/165-anchor-comment/fixture.json brief criterion 2; unbound-unit is evidence
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/165-h1-subheadline/fixture.json brief criterion 2; unbound-unit is evidence
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/165-h2-kept/fixture.json brief criterion 2; unbound-unit is evidence
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/165-hero-role/fixture.json brief criterion 2; unbound-unit is evidence
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-blank-shown/fixture.json brief criterion 2; unbound line demotes, blank-shown kept
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-crossed-caption/fixture.json V11 P18; caption pairing arm removed
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-dropped-block/fixture.json brief criterion 2; unbound-unit is evidence
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-link-paragraph-symbol/fixture.json brief criterion 2; unbound-unit is evidence
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-link-paragraph-words/fixture.json brief criterion 2; unbound-unit is evidence
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-link-paragraph/fixture.json brief criterion 2; unbound-unit is evidence
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-lost-link-target/fixture.json brief criterion 2; unbound line demotes, blank-shown kept
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-n1-missing/fixture.json brief criterion 2; unbound-unit is evidence
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/landing-full/fixture.json brief criterion 2; unbound-unit is evidence
```

### 4525e845778b82568d02cea165d7e64c60399568

```text
Test-Change: .claude/hooks/tests/composition-spine.test.ts plan corrections: evidence CLI slug is services/plumbing; crossed-prop cases keep unbound-unit findings while asserting no broken-relation
Test-Change: .claude/hooks/tests/joint-step-order.test.ts plan correction: props-unavailable carries the exit; synthesized literals leave unbound units as EVIDENCE
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/marker-missing-submit/case.json design D1: formspark literal no longer emits unresolved-ref
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-crossed-caption/fixture.json plan correction: kept single-image-prop caption-of arm still fails broken-relation
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/landing-full/fixture.json design D2: data-broken-route splits into one blocking ref plus EVIDENCE unbound link
```

## Nits and operator actions

None. No lesson written for this fix verdict.

## 2026-11-17 — check.repair B

Start: reviewed head `4525e845778b82568d02cea165d7e64c60399568`. Read both initial reviews. A has no Fixes. B repairs F1 and F2; F3 is handed to A under the missing-case rule. No locked brief/design change, live operation, new proof machinery or operator action is needed. Added only the two required dated implementation notes to `plan.md` before repair.

### Repaired F1

Commit: `346c441f2` (`fix: record composition finalize coverage decisions`).

Before, Gate 12 said: "EVIDENCE lines never halt; carry them into the validation report." The report had only candidate-binding findings and a pass flag.

After, Gate 12 instructs the finalize model to decide per page, write its choice/reason/evidence as the existing EVIDENCE-CHOICE record in `_composition-notes.md`, repair content judged missing and rerun before completing. The existing report now includes Evidence and Coverage choices entries. This is a docs/product-instruction repair, verified by reading the changed gate and report together; no wording test was added.

### Repaired F2

Reproduction commit: `95373d374` (`test: reproduce unchecked finalize coverage records`). Product fix commit: `033192c79` (`fix: validate finalize coverage choice records`).

The new single reproduction case invokes both real finalize CLIs over existing fixtures. It submits missing records, an invalid state, a blank reason and an invalid evidence reference, then a valid record. Existing assertions were not changed. Its Test-Change trailer cites B F2 and criterion 2's actual model-written finalize record.

Before: the extraction CLI accepted an empty coverage log and returned exit 0 with an EVIDENCE line. Kept fail-first evidence:

`check repair-choice-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-proxies/extraction-coverage-evidence/implementation/check-repair-choice-red-1794937903703-2482063.log`

After: both CLIs accept `--coverage-log <existing-finalize-artifact>` and call the same validator exported by `candidate-binding.js`. It checks the existing marker record's keys/state, uniqueness per page, nonblank reason, required page records and evidence references. Both finalize callers explicitly rerun their original check with this flag after writing the record and before approval/completion. The model's choice and reason wording remain untested. Logs carrying records for other compositions remain usable when checking one composition's evidence pages.

Kept pass-after evidence:

`check repair-choice-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-proxies/extraction-coverage-evidence/implementation/check-repair-choice-green-1794937950860-2548798.log`

This reruns the plan's unchanged three-file regression command: 10 pass, 0 fail, including the new single reproduction exercising both CLIs and all five record conditions. Temporary fixture copies are removed in the test's finally block.

### Planned proof reruns

All changed checker/library inputs were exercised with the plan's existing proof commands, including proofs B did not write. Setup ran under the configured flock first:

- `check repair-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-proxies/extraction-coverage-evidence/implementation/check-repair-setup-1794937855597-2455270.log` — configured frozen copyfile install.
- `check repair-spine: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-proxies/extraction-coverage-evidence/implementation/check-repair-spine-1794937974950-2570557.log` — planned `bun test ./.claude/hooks/tests/composition-spine.test.ts`, unchanged by B, 110 pass / 0 fail.
- `check repair-fixtures: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-proxies/extraction-coverage-evidence/implementation/check-repair-fixtures-1794937979887-2570603.log` — planned extraction fixture command, then planned action fixture and isolated action-regression commands, joined with `&&`; every extraction/action fixture passes and 16 placeholder cases pass.
- `check repair-own-modules: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-proxies/extraction-coverage-evidence/implementation/check-repair-own-modules-1794937972967-2570647.log` — ownership guard.

Read the cited reproduction, regression, spine, fixture and guard logs with `akrogon log`; all completed normally. `git diff --check` is clean. No check or test was filtered, disabled or skipped. The final product commit contains exactly the bytes exercised by these green runs. No full verify or merge checks run for the check.fix handoff, as the skill requires.

Model-facing inputs changed: composition Gate 12's decision/report instructions, and both finalize callers' mandatory `--coverage-log` follow-up. Existing recordings were not re-recorded. The real model's execution of the new decision/record instructions remains unproven, as the brief explicitly permits; no paid call is requested or claimed. The existing spine is proof of the deterministic consumers, not proof that an old model recording followed the new instructions.

### Handed to A

- F3 — criterion 5 lacks only cases that the existing extraction/action CLI fixture runners can run: #645's bracketed CTA stored without brackets, composition-literal heading differing from the writer heading, split `[label](href): description` fields, and a missing binding exercised through the actual composition CLI. Add those cases using the existing runners and record their current results. This meets check.repair's missing-case exception, so B adds no acceptance cases or machinery for F3.

No operator actions remain. Head handed to A: `033192c79`. Worktree is clean. Next destination: check.fix, solely for F3.

## 2026-11-17 — check.review B after check.fix

Verdict: **ready**. No open Fixes, new findings, reusable Nits or operator actions.

Prior reviewed base/head: `e93f59dded1a2524ff48eeaf6857165e8da64ad7` / `4525e845778b82568d02cea165d7e64c60399568`.
Refreshed base: `93c15086d7d79605590b456ca42343bf0a435dee`.
Reviewed head: `da0e84592adfb57b7d1a36f8a6a2ecae1e471967`.

Computed the required range-diff myself, using the report's original and refreshed SHAs and including the final trailer-only commit:

`check recheck-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-proxies/extraction-coverage-evidence/implementation/check-recheck-range-1794938389456-2791695.log`

The original three commits are unchanged (`=`); the five added commits are B's F1/F2 repairs, A's F3 fixtures and its trailer-only commit. Reviewed only those repairs and their affected contracts. No conflict resolution or default-branch change is included as repair.

### Earlier findings

- F1 resolved. Composition Gate 12 now requires the per-page coverage choice, reason, evidence and repair of content judged missing. `_composition-notes.md` has the corresponding evidence/choice entries. Read the changed gate and existing report output together.
- F2 resolved. Both CLI boundaries use the same `checkCoverageChoices` validator under `--coverage-log`. Both finalize instructions mandate the second invocation before completion/save. The added reproduction exercises missing records, invalid states, blank reasons, invalid references and a valid record through both real CLIs. The validator checks record function, with no judgment of reason wording or expected content choice. B's earlier fail-first evidence remains applicable; A's refreshed regression run passes it again.
- F3 resolved. `pass-bracketed-cta`, `pass-literal-heading` and `pass-split-link-desc` contain the actual #645 N1/N2/N3 shapes with independent expected EVIDENCE references. `fail-binding-missing` exercises the real extraction CLI and requires its binding-missing finding and exit 1. That real boundary satisfies criterion 5; the earlier handoff's mention of the composition CLI does not lock a particular proof command. Existing `colon-prose`, blank, missing-unit and placeholder cases remain and pass their expected outcomes. No old assertion or fixture expectation was changed for this repair.

### Current evidence

Read these logs with `akrogon log`, and checked their completion records in `issues/timings.jsonl`:

- `check fix-spine: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-proxies/extraction-coverage-evidence/implementation/check-fix-spine-1794938305890-2774279.log` — 110 pass, 0 fail.
- `check fix-regressions: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-proxies/extraction-coverage-evidence/implementation/check-fix-regressions-1794938309445-2774845.log` — 10 pass, 0 fail, including the F2 boundary reproduction.
- `check fix-fixtures: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-proxies/extraction-coverage-evidence/implementation/check-fix-fixtures-1794938316719-2776035.log` — full extraction suite includes all four new cases; full action fixture suite and 16 placeholder regressions pass.
- `check f3-cases: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-proxies/extraction-coverage-evidence/implementation/check-f3-cases-1794938291667-2760424.log` — independent full extraction suite pass after the deliberate breaks were removed.

The deliberate-break captures `check-f3-break-unbound-1794938276111-2751772.log` and `check-f3-break-binding-1794938284977-2759209.log` explicitly show the three new pass cases failing when evidence demotion is broken, and binding-missing failing when its emit is removed. Their run-check statuses are 0 because of the display grep, as the report discloses. Those statuses are not represented as red suite-exit receipts. The actual assertion failures establish that the new cases detect the deliberate breaks, and the later unfiltered completed suite establishes green behavior on the restored product.

Verify receipt `c2698e18-1e66-4d1c-9601-c80f48567e1f` records setup 0 and cheap 0 on `3e7ecab64c4537a40e260ca60a3166a520087d13`. Read back its `implementation/check-cheap-1794938339289-2777554.log`. The final commit changes only commit trailers: both that verified head and the reviewed head have tree `4edef95361d4bf0386a1c3382eaa075a99ab4d30`, and their file diff is empty. Thus all proof inputs are current, with no added case after the latest suite run. No known-red judgment or test rerun is needed.

No planned tests or runner configuration were removed, filtered or disabled. The proof commands retain the planned scopes. No changed AREA.md or lesson/history file requires a pointer listing or retirement judgment. The finalize doc changes were checked against both callers; F3 adds fixture inputs only and changes no documented behavior.

No paid or live operation was launched in this review or the F3 pass; the leaf has no grants. No recorded model stage was re-recorded. Criterion 2's real model choice remains unproven and explicitly disclosed, which its brief permits. The green deterministic replay is not claimed to prove that new model instruction was followed on an old recording.

### Repair Test-Change trailers

The original trailers and their assessments above remain applicable under the range-diff's unchanged mapping. Reviewed the following added trailers against the same `src/test-files.ts` path rule. B's old regression test change cites F2/criterion 2 and adds a reproduction without changing prior expectations. A's fixture files are new, cite F3/criterion 5 or #645 N1/N2/N3, and add acceptance coverage on the existing runner. The trailer-only commit changes no proof input. All sources support their changes.

#### c632bf6239c46c8340520d3168f16a8b86bb7bd0

```text
Test-Change: .claude/hooks/tests/extracted-entries-regressions.test.ts B F2, brief criterion 2: real finalize CLIs accept missing model coverage records before approval
```

#### 3e7ecab64c4537a40e260ca60a3166a520087d13

```text
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-bracketed-cta/fixture.json review-B F3; brief criterion 5 #645 N1 shape
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-literal-heading/fixture.json review-B F3; brief criterion 5 #645 N2 shape
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-split-link-desc/fixture.json review-B F3; brief criterion 5 #645 N3 shape
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-binding-missing/fixture.json review-B F3; brief criterion 5 binding-missing through the real CLI
```

#### da0e84592adfb57b7d1a36f8a6a2ecae1e471967

```text
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-binding-missing/component-map.json review-B F3; criterion 5 binding-missing case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-binding-missing/components/comp-section-body.astro review-B F3; criterion 5 binding-missing case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-binding-missing/composition.json review-B F3; criterion 5 binding-missing case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-binding-missing/data/page.json review-B F3; criterion 5 binding-missing case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-binding-missing/ia.md review-B F3; criterion 5 binding-missing case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-binding-missing/log.md review-B F3; criterion 5 binding-missing case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-binding-missing/manifest.yaml review-B F3; criterion 5 binding-missing case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-binding-missing/writer-manifest.yaml review-B F3; criterion 5 binding-missing case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/fail-binding-missing/writer/plumbing.md review-B F3; criterion 5 binding-missing case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-bracketed-cta/component-map.json review-B F3; criterion 5 #645 N1 case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-bracketed-cta/components/comp-section-form.astro review-B F3; criterion 5 #645 N1 case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-bracketed-cta/composition.json review-B F3; criterion 5 #645 N1 case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-bracketed-cta/data/page.json review-B F3; criterion 5 #645 N1 case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-bracketed-cta/ia.md review-B F3; criterion 5 #645 N1 case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-bracketed-cta/log.md review-B F3; criterion 5 #645 N1 case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-bracketed-cta/manifest.yaml review-B F3; criterion 5 #645 N1 case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-bracketed-cta/writer-manifest.yaml review-B F3; criterion 5 #645 N1 case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-bracketed-cta/writer/plumbing.md review-B F3; criterion 5 #645 N1 case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-literal-heading/component-map.json review-B F3; criterion 5 #645 N2 case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-literal-heading/components/comp-section-trust.astro review-B F3; criterion 5 #645 N2 case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-literal-heading/composition.json review-B F3; criterion 5 #645 N2 case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-literal-heading/data/page.json review-B F3; criterion 5 #645 N2 case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-literal-heading/ia.md review-B F3; criterion 5 #645 N2 case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-literal-heading/log.md review-B F3; criterion 5 #645 N2 case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-literal-heading/manifest.yaml review-B F3; criterion 5 #645 N2 case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-literal-heading/writer-manifest.yaml review-B F3; criterion 5 #645 N2 case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-literal-heading/writer/plumbing.md review-B F3; criterion 5 #645 N2 case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-split-link-desc/component-map.json review-B F3; criterion 5 #645 N3 case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-split-link-desc/components/comp-section-nav.astro review-B F3; criterion 5 #645 N3 case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-split-link-desc/composition.json review-B F3; criterion 5 #645 N3 case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-split-link-desc/data/page.json review-B F3; criterion 5 #645 N3 case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-split-link-desc/ia.md review-B F3; criterion 5 #645 N3 case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-split-link-desc/log.md review-B F3; criterion 5 #645 N3 case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-split-link-desc/manifest.yaml review-B F3; criterion 5 #645 N3 case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-split-link-desc/writer-manifest.yaml review-B F3; criterion 5 #645 N3 case
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/pass-split-link-desc/writer/plumbing.md review-B F3; criterion 5 #645 N3 case
```

Final review result: F1, F2 and F3 resolved. Request merge with verdict ready. No product edit or commit in this review.
