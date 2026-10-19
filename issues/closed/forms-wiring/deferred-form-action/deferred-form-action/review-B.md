# Review B — 2026-10-18

Base: `54e11496320a27c0ee5b94220a15cd54b9631168`

Reviewed head: `b844a3ce65e98008fec1eb42a18de9b414c76f6f`

Verdict: **fix**

## Fixes

### F1 — Criterion 2's final-HTML rejection is not exercised

Brief criterion 2 and the locked design require a final page containing `action="formspark"` to fail by name. The purported proof, `test/action-check-fixtures/cases/marker-final-declaration`, only feeds composition JSON into the candidate-binding CLI. Its declaration is on `/quote/` while the composition is on `/page1/`, so it proves the existing no-matching-declaration outcome. It creates or inspects no final HTML.

The real `real-site-form-marker` case proves the positive build, but never presents a final page retaining the marker to validation. Its `page-wired` and `built-page` assertions search for an endpoint substring. They do not demonstrate the required named rejection of the final-marker outcome, including when the endpoint appears elsewhere in the page. Thus the report's claim that all four named negative outcomes are covered is unsupported for this explicit done-criterion. This is a criterion-level proof gap, not a claim of an observed broken production build.

Add the missing labelled synthetic final-HTML case using the existing build/validation runner and record its named rejection. Exercise actual form action markup with otherwise matching provenance, so a missing declaration cannot substitute for the required outcome. Keep the successful real build as the positive control. The repair needs a missing case/recording in existing machinery, so it belongs to A under the check.repair proof split.

Evidence: `check review-b-proof-surface: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/forms-wiring/deferred-form-action/deferred-form-action/implementation/check-review-b-proof-surface-1792297979946-2184273.log` contains the fixture harness and the real run's assertion inventory. `check review-b-final-fixture: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/forms-wiring/deferred-form-action/deferred-form-action/implementation/check-review-b-final-fixture-1792298012919-2194938.log` records the mismatched routes and expected `no forms.yaml entry` finding.

## Verification

- Replayed the planned `bun run test:action-check`, after the configured locked setup. All 35 fixture cases and 16 regression tests pass on the reviewed head. `check review-b-action-check: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/forms-wiring/deferred-form-action/deferred-form-action/implementation/check-review-b-action-check-1792297995716-2188706.log`, read back with `akrogon log`.
- Read A's existing `akrogon verify` cheap-check log, `implementation/check-cheap-1792297335543-1861314.log`. No product change or specific cheap-check concern justified repeating it.
- Read the live proof log `implementation/check-live-marker-1792297931156-1872405.log` and captured its report in `check review-b-proof-surface` above. The report records revision `b844a3ce65e98008fec1eb42a18de9b414c76f6f`, UTC date `2026-10-18T04:32:11.016Z`, and command `run-formspark-build-wiring-proof.ts --case real-site-form-marker --consumer-root /home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-declared-surfaces`. Gate 12, page wiring, built page, declaration, GET-only budget, no submit, and receipt read-back assertions pass. Direct inspection also found `<form method="post" action="https://submit-form.com/DflCxYxDi" ...>` in built contact HTML. This proves criterion 3's specific outcome.
- The live case as a whole is red on `post-build-gate-clean` for architecture, navigation, href, schema and content-specimen failures. This is not a green full-case result. These unrelated failures do not negate the independently inspected endpoint outcome and are not additional product Fixes in this review. No live rerun was launched.
- A later attempt to reread the disposable consumer report returned ENOENT. The earlier kept `review-b-proof-surface` log preserves the report and revision. No cleanup or mutation was performed by B.

## Contracts and scope

Reviewed the whole initial diff against the brief, design and plan, including both marker branches, all added cases, docs and the claiming-ref fixture change. No debate artifacts exist because this leaf has `debate: no`. No peer review was read. No `AREA.md` or lesson removal is in the diff.

Opened the changed-behavior documentation in `composition-validator.md` and `forms-provision.md`, and followed the forms-config, forms/formspark and validation/form-integration contracts. The two documentation edits describe the new composition behavior. F1 concerns the final-HTML proof, not a request to reject valid pre-provision composition markers.

## Test-Change trailers

- `c9a9c5fb3`: `Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/ A four new cases red for #248 (admission, provenance match, unready receipt, final marker), three guards green today`. These are additive cases. The cited #248/brief source supports marker admission and the existing guards. The claimed final-marker coverage has the F1 gap.
- `b844a3ce6`: `Test-Change: the gate12 planted binding claimed no units, so Gate 12 reported unbound-unit on every fixture section and masked the marker finding behind exit 1. Each non-form section binding now binds its own writer fragment with a ref, mirroring a real composed page.` This repairs fixture claiming for the actual live Gate 12 path. `blueprint-fixture.ts` is not an existing test file matched by `src/test-files.ts`'s directory/basename rule, so the trailer's absent exact path is not a trailer-rule defect.

No existing assertion or expected output was changed or removed. The current action-check run is after the latest fixture/helper change. No runner configuration or planned test was disabled. No additional Nits or operator actions.

## check.repair — 2026-10-18

Read both initial reviews on unchanged head `b844a3ce65e98008fec1eb42a18de9b414c76f6f`. A records no Fixes. B's F1 is the only blocking finding. No product repair or commit was made in this pass.

Confirmed that `run-formspark-build-wiring-proof.ts` already has the blueprint consumer, fixture planting, ready-receipt seeding, real build, and `dispatchPrompt` validation path in `real-validation-refusals`, plus the successful `real-site-form-marker` path. The missing final-marker scenario needs a case and recording, not absent proof machinery or another leaf's unmerged work. Added the required dated plan note linking the omitted step to brief criterion 2 and design decision 2.

Evidence: `check repair-b-proof-routing: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/forms-wiring/deferred-form-action/deferred-form-action/implementation/check-repair-b-proof-routing-1792298103014-2223083.log`, read back with `akrogon log`.

### Handed to A

- **F1:** Brief criterion 2, final HTML retaining `action="formspark"` must fail by name. Use the existing `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` fixture/build/validation dispatch helpers to add the labelled synthetic final-marker case with matching provenance and record the rejection. Exception: a missing criterion proof case/capture in existing machinery belongs to A. No new provider mutation or submission is needed.

No operator actions are open. No code, test, fixture, configuration, or lockfile changed, so earlier green evidence remains applicable and checks were not repeated for this handoff. No merge transition is requested. Next phase: `check.fix`, slot A.

## Re-check after check.fix — 2026-10-18

Prior reviewed head: `b844a3ce65e98008fec1eb42a18de9b414c76f6f`.

Reviewed repair head: `13cd08fd484e7ef0799ed8f7d0a8cd666fb931d1`.

Base remains `54e11496320a27c0ee5b94220a15cd54b9631168`. No branch refresh occurred in check.fix, so the repair scope is the single added commit directly after the prior reviewed head. The diff adds only `real-site-form-marker-final` to the existing wiring runner. No prior assertion or expected output changes, no runner filtering changes, and no product changes.

**F1 resolved.** The new labelled synthetic case plants the existing site fixture, seeds a ready receipt, declares its real endpoint and matching route/key/ID, builds `CompSectionForm` with the marker as its action prop, confirms `contact.html` retains the marker, and dispatches the real form-integration validator against that built root. The final run on the reviewed head passes. The implementation report records the validator's named rejection, `FAIL — form[action] is action="formspark", a placeholder, not a URL`, with the other receipt fields clean. This exercises the missing final-HTML outcome separately from the unchanged successful real marker build.

Evidence reviewed:

- Repair and unchanged validation contract: `check recheck-b-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/forms-wiring/deferred-form-action/deferred-form-action/implementation/check-recheck-b-diff-1792298403349-2318582.log`, read back with `akrogon log`.
- Current proof: read `implementation/check-live-final-marker-1792298347960-2277858.log` with `akrogon log`. It records `case real-site-form-marker-final [consumer-declared-surfaces]: pass` and `PROOF: pass`. The existing unborn-consumer HEAD diagnostic follows the pass and is not a failed assertion. A's report explicitly identifies this run as after the latest fixture correction on `13cd08fd4`, rather than relying on either earlier iteration.
- Current `akrogon verify`: read `implementation/check-cheap-1792298382097-2286776.log`; A records the green receipt on `13cd08fd4`. The original action-check inputs and product logic are unchanged, so their earlier green evidence remains applicable.
- Disposable consumer files have been removed since A's run. B could not independently reread the generated validator Markdown or report JSON. The retained proof log and report's quoted verdict are the evidence used here. No live rerun was necessary to review this additive proof repair.

No documented product behavior changed in the repair. No `AREA.md` or lesson change. The repair commit has no `Test-Change:` trailer and does not change a path matched by `src/test-files.ts`: the file is under `scripts/` with a normal `.ts` basename. It only adds a case and preserves all old expectations, so no existing-test trailer is owed.

Verdict: **ready**. No blocking repair defect, additional Nit, or operator action. No code changes or commits by B during re-check.

## Merge pass — 2026-10-18

Attempt: `93332c35-86da-49af-9097-8ef145a0b3dc` (solo).

Rebase target: `origin/main` `8f3ea42a1c5bba03a5996e399f6876c90ef6105e`. Prior reviewed head: `13cd08fd484e7ef0799ed8f7d0a8cd666fb931d1`. Old AKROGON_BASE: `54e11496320a27c0ee5b94220a15cd54b9631168`. Resolved head: `281d1d26648e9d2a8165edb0bcfb012acbb530ee`.

The only conflict was composition-validator.md at Gate 13. Kept upstream landing census instructions and this leaf's marker provenance paragraph. No assertion, fixture or expected output changed. The range-diff shows six commits identical and the documentation commit differing only in context. Worktree clean; diff whitespace check passed. Retired-lessons helper returned `none`.

Evidence: `check merge-rebase: 1 implementation/check-merge-rebase-1792318618493-3493813.log`; `check merge-rebase-resolved: 0 implementation/check-merge-rebase-resolved-1792318630288-3495923.log`; `check merge-retired-lessons: 0 implementation/check-merge-retired-lessons-1792318636923-3497092.log`; `check merge-range-diff: 0 implementation/check-merge-range-diff-1792318637120-3497170.log`. Range-diff log read back with `akrogon log`.

Command: `git range-diff 54e11496320a27c0ee5b94220a15cd54b9631168..13cd08fd484e7ef0799ed8f7d0a8cd666fb931d1 8f3ea42a1c5bba03a5996e399f6876c90ef6105e..281d1d26648e9d2a8165edb0bcfb012acbb530ee`

```text
281d1d26648e9d2a8165edb0bcfb012acbb530ee
8f3ea42a1c5bba03a5996e399f6876c90ef6105e
1:  c9a9c5fb3 = 1:  a5d037567 test(deferred-form-action): marker gate fixtures red before product change
2:  68b5bc41f = 2:  af20f51be fix(deferred-form-action): admit deferred provider marker at gate 12 (#248)
3:  007c1aa1d = 3:  77844a5c4 fix(deferred-form-action): resolve deferred marker provenance by provider and route (#248)
4:  c1c5c01b6 ! 4:  d0bf68a2b docs(deferred-form-action): name the deferred provider marker (#248)
    @@ Commit message
         docs(deferred-form-action): name the deferred provider marker (#248)
     
      ## .claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md ##
    -@@ .claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md: Run the same binding CLI with the action-function flags over every composition f
    - bun .claude/skills/design-create-compositions/scripts/check-candidate-bindings.js <composition> <content_path> <component_map> <asset_root> <ia_path> --component-root <component_root> [--phone V] [--email V] [--forms-config P] [--intake-root R] [--mockup F]
    +@@ .claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md: On `blueprint: advertising-landing-page`, retain the census flags and the `-` IA
    + bun .claude/skills/design-create-compositions/scripts/check-candidate-bindings.js <composition> <landing_copy_path> <component_map> <output_path> - --landing-census <landing_copy_path> --offer-slug <offer_slug> [--component-root <component_root>] [--phone V] [--email V] [--forms-config P] [--intake-root R] [--mockup F]
      ```
      
     -Beyond the Gate 12 rules, the CLI emits findings under rules `placeholder-target` (blank or placeholder link/form-action target), `contact-mismatch` (phone/email props and `tel:`/`mailto:` hrefs disagreeing with the business source), `action-missing` (a `cta`-role section showing no action prop, target suffixed `condition-resolved` when a conditional section's sources are present), `form-provenance` (a wired form action matching zero or 2+ `forms.yaml` entries on its page route + action — an entry matches when its `source` normalizes to the page route and its `action` equals the wired value — or a matched entry whose `source_ref` provision receipt does not resolve under `--intake-root`), and fragment `unresolved-ref` (a `#frag` or `/route/#frag` target whose anchor is missing on a known page).
5:  7d71a35f7 = 5:  615bf659d fix(deferred-form-action): detect the marker's submit binding on the binding, not component Props (#248)
6:  b844a3ce6 = 6:  c5d9fe556 test(deferred-form-action): plant claiming refs on gate12 section bindings (#248)
7:  13cd08fd4 = 7:  281d1d266 test(deferred-form-action): synthetic final-page marker rejection case (#248)
```

### Merge verification

`akrogon verify --attempt 93332c35-86da-49af-9097-8ef145a0b3dc` passed on `281d1d26648e9d2a8165edb0bcfb012acbb530ee`. Receipt: `verify merge 281d1d26648e9d2a8165edb0bcfb012acbb530ee: green`. Setup: `verify setup: 0 implementation/check-setup-1792318655196-3499130.log`. Full configured merge check: `verify verify: 0 implementation/check-verify-1792319406705-3499130.log`, read back with `akrogon log`. The suite completed in 676.66 seconds. No advisory failure. Existing lint warnings/info are non-failing Nits. No repair or test change during merge.

Gathered the completion context from EPIC.md, ISSUE.md and all six forms-wiring leaf briefs before completion.

### Landing result

`akrogon phase deferred-form-action merged --slot B --check --attempt 93332c35-86da-49af-9097-8ef145a0b3dc` returned `ok`. The final `merged` call exited 0 and printed `moved merged`. State read-back confirms `phase: merged`, with a clean worktree. Direct coordination command `git ls-remote origin refs/heads/main` exited 0 and returned `281d1d26648e9d2a8165edb0bcfb012acbb530ee`, confirming the tested head landed. An initial remote read inside run-check lacked GitHub credentials (`fatal: could not read Username for https://github.com`); the direct authenticated coordination read succeeded.

Post-merge self-update reported `Cannot sync over ignored operator paths` in the write-satellite-publish-cadence drip-cadence-fixture deployment snapshots. This did not undo the merge. No ignored operator file was changed or removed by this pass. Follow-up owner: repository operator, reconcile the ignored fixture paths before retrying self-update. No issue-complete or epic-complete line was printed, so no broadcast was triggered.
