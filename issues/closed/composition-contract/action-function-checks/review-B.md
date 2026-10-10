# Slot B review — 2026-10-09

Base: `08a6c3a0de7de59c3dccbacaabbee0e68f7523a0`
Reviewed head: `e83e3f9a72754c57301e134e9684945737e54b98`
Phase: initial `check.review`, blind. Debate disabled, so no positions/rebuttal artifacts exist. No peer review read. Verdict: **fix**.

## Fixes

### F1 — An unwired rendered form passes

Location: `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js:955-956` and `test/action-check-fixtures/cases/form-unwired/case.json`.

Source: the committed `form-unwired` composition selects `CompSectionForm.astro`, which unconditionally renders `<form action={Astro.props.action} method="post">` and its submit button. Both props are optional in its interface, and the binding omits both. This is a rendered form, not an optional absent action.

Trace: the new required/shown/bound guard skips both props. The real CLI on that committed fixture exits 0 with empty stdout/stderr. Its case.json explicitly expects exit 0 and no findings. The resulting form posts to its current page and has an empty submit label.

Consequence: a form with neither destination nor label passes finalize. Hits brief criteria 2 (unwired form fails) and 4 (form structure). The report's claim that `form-unwired` proves failure is contradicted by its saved expectation. Restore functional validation of the rendered form pair and make this fixture expect the named, producer-routed failure. This new test's expectation contradicts the brief, which is the source authorizing its correction.

### F2 — Bare placeholder form actions bypass validation

Location: `scripts/lib/candidate-binding.js:859-862`.

Criterion scenario: brief criterion 2 requires placeholder targets to fail, and plan D4 explicitly includes link/form-action literal props and each token. The new target classifier runs unconditionally for href props, but not `action`. Bare tokens fail `looksLikeRef` and never reach it.

Trace: run the actual CLI with the committed `provenance-unverified` composition, changing only `binding.props.action.literal` to each of `TODO`, `tbd`, `placeholder`, and `example`. Each exits 0 and prints `UNVERIFIED page1 form delivery-unverified <token>`, with no finding. Temporary JSON files were created under system TMPDIR and deleted in a finally block.

Consequence: a known placeholder form target is treated as wired with unproven delivery. Hits criterion 2 and D4. Apply target validation to action props at the same common boundary as hrefs. Current placeholder fixtures exercise hrefs only, so they do not catch this failure. Add form-action cases, including the declared token set.

### F3 — Provenance suppresses the delivery-unverified record

Location: `scripts/lib/action-check.js:83-115` and validator Gate 13.

Source: form-wiring/finalize produces `forms.yaml` declarations with action and intake provenance, not delivery evidence. `_shared/subroutines/validation/form-integration.md` Step 5 explicitly requires a delivery-unverified marker when no delivery probe runs, including Botpoison declarations. This finalize CLI never performs that probe and accepts no delivery evidence.

Trace: the real CLI on committed `provenance-ok`, with its forms.yaml and intake flags, exits 0 with entirely empty stdout/stderr. `unverified` is populated only when formsConfig is absent. A matching declaration therefore makes the Action Function report's delivery list empty even though delivery was never proven.

Consequence: declaring provenance erases the required unverified-delivery state. Hits brief criterion 4. Keep provenance validation and delivery state independent. A wired, provenance-valid form with no delivery evidence must retain its unverified record without creating a finding or making a provider call. Correct the new provenance-ok fixture's empty-unverified expectation using criterion 4 and Step 5 as the cited sources.

### F4 — Writer-ref phone/email targets bypass business matching

Location: `scripts/lib/candidate-binding.js:1022-1034` contact-mismatch loop.

Source: Candidate Binding permits `ctaHref: {ref: "cta"}` to consume an approved writer Markdown link. The existing spine test `ref-bound ctaHref resolves through the claimed link or text href` establishes this supported input contract. The href resolver uses claimed link units, while contact matching checks only the resolved prop text. For a Markdown link that text begins with `[Contact]`, not `tel:` or `mailto:`.

Trace: buildInventory on `[Contact](tel:+19999999999)`, bind ctaHref to that source and ctaText to `Contact`, and checkBinding with business phone `+15550100`: findings `[]`. Repeat with `[Contact](mailto:wrong@business.test)` and business email `hello@business.test`: findings `[]`. The same bypass occurs for links claimed through body content. These representative inputs exercise the supported writer-link source, not an unsupported binding shape.

Consequence: an approved writer action pointing to the wrong phone/email passes despite supplied business flags. Hits brief criterion 3 and the action-function rule's every-action requirement. Compare claimed contact-link targets as well as direct contact props/literal hrefs. Current contact fixtures cover literal phone/email props only.

### F5 — Browser proof does not establish fragment arrival or the planned form stages

Location: `.claude/skills/dev-build-astro/test/action-activation/e2e/actions.spec.ts:39-57` and fixture `site/src/pages/index.astro`.

Required outcomes: design requires rendered activation to reach the destination. Plan D13's proof explicitly includes fragment scroll position, form structure/focus order, rendered-action equality with fixture forms.yaml, and a delivery-unverified record.

Evidence: all five browser tests pass. The fragment test asserts only URL/hash, which also changes when no matching anchor exists, and the target is already near the top with no scroll requirement. The form test verifies one invalid field gets focus, but no focus sequence, associated labels or email validation. No forms.yaml exists in this browser fixture, no test reads a provenance ledger, and neither spec nor driver emits a delivery-unverified record. The hardcoded action assertion compares the fixture to another hardcoded string. Static suites cannot catch a rendered-id mismatch or browser focus behavior.

Consequence: the claimed browser proof remains green when the named destination is missing, and the planned browser-boundary form verification is absent. Hits the rendered-activation design outcome and criterion 4's form-integration browser/structure stages. Add the smallest actual browser assertions for these outcomes, a fixture ledger comparison and unverified report. Keep provider traffic intercepted. This is a missing required proof, not a request for general coverage expansion.

## Verification

- Reviewed plan, design, brief, implementation report, shared form-integration and forms-config contracts, changed action/CLI/guidance/verifier/spine/browser surfaces and stage-2 recording metadata/output.
- `bun install --frozen-lockfile` under the configured installation flock: success, no dependency changes.
- `bun run test:action-check`: 16 cases pass, including the incorrect unwired success expectation above.
- `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts`: 71 pass, 0 fail.
- `bun run test:composition-rules`: all pass, including early-form, hero-only-action and policy positives.
- `bun run test:canonical-section-coherence`: fixtures pass and aggregation tests 2 pass, 0 fail.
- `bun run test:e2e:action-activation`: 5 pass. Trace artifacts under `.claude/skills/dev-build-astro/test/action-activation/test-results/actions/*/trace.zip`.
- Required checks' successful runs are recorded in implementation/report.md. No code changed during this review, so the full selftest/parity/contracts checks were not repeated. Focused reruns above resolve specific concerns.
- F1/F2/F3/F4 reproductions are recorded above. No provider requests were sent by the review probes.
- Absence grep for `rule 17|Rule 17|CTA_TERMINAL_MISSING` across composer kit guidance, subroutines and scripts: zero matches. Landing-wireframe diff empty, live path-mapping references intact.
- No changed AREA.md files. Changed documented behavior was checked against Candidate Binding, Action-function rule, Gate 12/13, and shared form contracts. No separate human-facing behavior documentation changed.
- Stage-2 metadata records model/effort, permissions, date and revision; capture objective now follows approved evidence ordering. The recorded closing CTA is approved by the handoff rather than invented. Stage 9 is wired and green.
- Worktree tracked status remains clean. No review code edits or commits. Probe temporary files removed.

## Test-Change trailer judgment

Path rule inspected in registered akrogon `src/test-files.ts`. Existing test changes were judged against their source, not merely the presence of a trailer. Deleted CTA-terminal fixtures and aggregation replacement are justified by brief criterion 6. Existing spine example destinations are replaced because D4 now defines example hosts as placeholders. Stage-2 recording/capture changes follow criterion 6 and D12, with a real recapture. Consumer-path assertion now accepts that recorded lane. New action/browser suites need no cited source, but their behavior is assessed by F1-F5. Broad follow-up trailers add no evidence beyond the actual brief/plan/report sources. No separate trailer-only Fix.

Trailers in base..HEAD:

```text
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/captures/pretool-toolu_01Wy616CNAtYmvpLAfC2ctbB.json — stage-2 re-record replaced this capture file (rename pair with the 01HK capture); re-captured via capture.ts --stage 2 under the updated contracts
Test-Change: .claude/hooks/tests/composition-spine.test.ts — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/captures/posttool-toolu_01HK97bNixxSuzcgWJnBpJZD.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/captures/posttool-toolu_01Wy616CNAtYmvpLAfC2ctbB.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/captures/pretool-toolu_01HK97bNixxSuzcgWJnBpJZD.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/captures/subagentstop-aaf312006bc13814e.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/captures/subagentstop-ad11ce6c2e5aafc00.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/handoff.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/log.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/meta.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/output/_composition-notes.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/output/_secondary-units.txt — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/output/templates/service.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/session.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/transcript-child.jsonl — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/hooks/tests/fixtures/composition-spine/stages.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/kit/fixtures/composition-rules/conditional-cta-negative.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/kit/fixtures/composition-rules/early-form-positive.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/kit/fixtures/composition-rules/hero-action-positive.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/kit/fixtures/composition-rules/policy-positive.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/action-missing/case.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/action-missing/component-map.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/action-missing/composition.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/action-missing/writer/contact.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/action-missing/writer/page1.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/broken-fragment/case.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/broken-fragment/component-map.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/broken-fragment/composition.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/broken-fragment/writer/contact.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/broken-fragment/writer/page1.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/broken-internal-link/case.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/broken-internal-link/component-map.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/broken-internal-link/composition.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/broken-internal-link/writer/contact.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/broken-internal-link/writer/page1.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/conditional-optional/case.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/conditional-optional/component-map.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/conditional-optional/composition.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/conditional-optional/writer/contact.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/conditional-optional/writer/page1.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/conditional-optional/writer/page2.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/conditional-required/case.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/conditional-required/component-map.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/conditional-required/composition.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/conditional-required/writer/contact.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/conditional-required/writer/page1.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/conditional-required/writer/page2.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/contact-match/case.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/contact-match/component-map.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/contact-match/composition.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/contact-match/writer/page1.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/email-mismatch/case.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/email-mismatch/component-map.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/email-mismatch/composition.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/email-mismatch/writer/page1.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/form-unwired/case.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/form-unwired/component-map.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/form-unwired/composition.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/form-unwired/writer/page1.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/phone-mismatch/case.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/phone-mismatch/component-map.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/phone-mismatch/composition.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/phone-mismatch/writer/page1.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/placeholder-bare/case.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/placeholder-bare/component-map.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/placeholder-bare/composition.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/placeholder-bare/writer/contact.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/placeholder-bare/writer/page1.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/placeholder-host/case.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/placeholder-host/component-map.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/placeholder-host/composition.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/placeholder-host/writer/contact.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/placeholder-host/writer/page1.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/placeholder-token/case.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/placeholder-token/component-map.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/placeholder-token/composition.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/placeholder-token/writer/contact.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/placeholder-token/writer/page1.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/provenance-mismatch/case.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/provenance-mismatch/component-map.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/provenance-mismatch/composition.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/provenance-mismatch/forms.yaml — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/provenance-mismatch/intake/formspark-quote.txt — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/provenance-mismatch/writer/page1.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/provenance-ok/case.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/provenance-ok/component-map.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/provenance-ok/composition.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/provenance-ok/forms.yaml — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/provenance-ok/intake/formspark-quote.txt — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/provenance-ok/writer/page1.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/provenance-unverified/case.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/provenance-unverified/component-map.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/provenance-unverified/composition.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/provenance-unverified/writer/page1.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/real-fragment/case.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/real-fragment/component-map.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/real-fragment/composition.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/real-fragment/writer/contact.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/real-fragment/writer/page1.md — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/components/CompSectionBody.astro — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/components/CompSectionContact.astro — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/components/CompSectionCta.astro — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/components/CompSectionForm.astro — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/aggregation.test.ts — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/dev-build-astro/test/action-activation/.gitignore — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/dev-build-astro/test/action-activation/e2e/actions.spec.ts — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/dev-build-astro/test/action-activation/package.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/dev-build-astro/test/action-activation/playwright.config.ts — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/dev-build-astro/test/action-activation/run.js — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/dev-build-astro/test/action-activation/site/astro.config.mjs — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/dev-build-astro/test/action-activation/site/bun.lock — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/dev-build-astro/test/action-activation/site/package.json — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/dev-build-astro/test/action-activation/site/src/layouts/Base.astro — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/dev-build-astro/test/action-activation/site/src/pages/contact.astro — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/skills/dev-build-astro/test/action-activation/site/src/pages/index.astro — action-function-checks leaf implements the Gate-13/action-function rule change
Test-Change: .claude/hooks/tests/composition-spine.test.ts stage-9 describe exercises checkActionSection + flagged CLI; consumer-cwd regex generalized for the new lane dir (consumer-action)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/stages.json stage 9 promoted stand-in -> real
Test-Change: .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts CONSUMER -> consumer-action; stage-2 objective replaces the terminal-CTA requirement with approved-evidence ordering
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/ re-captured via capture.ts --stage 2 under the updated contracts (never hand-patched)
Test-Change: .claude/skills/dev-build-astro/test/action-activation/ new fixture suite (build + serve + Playwright) proving link activation, fragment scroll, native form validation, provider interception, and business contact actions (brief AC13)
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/ new suite exercising Gate 12/13 CLI boundary per brief criteria 1-7
Test-Change: .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js new CLI-boundary verifier; deliberate break of a fixture fails it (brief criterion 8)
Test-Change: .claude/skills/design-create-compositions/scripts/lib/candidate-binding.js form-pair blank-shown now gates on required/shown/bound; unwired optional action+submitLabel no longer flagged (brief criterion 4)
Test-Change: package.json adds test:action-check and test:e2e:action-activation; both wired into framework:verify
Test-Change: .claude/skills/design-create-compositions/test/aggregation.test.ts swapped broken fixture cta-terminal-negative for geo-surface-multiple-negative; named fixture deleted under brief criterion 6, aggregation property preserved
Test-Change: .claude/skills/design-create-compositions/kit/fixtures/composition-rules/cta-terminal-negative.json deleted; it asserted removed rule 17 (brief criterion 6)
Test-Change: .claude/skills/design-create-compositions/kit/fixtures/composition-rules/conditional-cta-negative.json deleted; it asserted removed rule 17 (brief criterion 6)
Test-Change: .claude/hooks/tests/composition-spine.test.ts swapped incidental example.com destinations for .test hosts; brief criterion 2 plus D4 define example.* as placeholder targets, supported-destination intent unchanged
```

## Operator actions

None.

## Verdict

**fix**. Request `check.repair` for F1-F5. No code committed during initial review.


## check.repair — 2026-10-09

Starting reviewed head: `e83e3f9a72754c57301e134e9684945737e54b98`.
Repaired head: `4a1a8a7ee`.

### Repairs and fail-before/pass-after evidence

- **B-F1:** test `8fcc011e9`, fix `6b113e35a`. Corrected the committed unwired form success expectation using brief criteria 2/4. Before: `form-unwired exit=0 want 1`, findings `[]` rather than the two producer-routed `blank-shown action`/`blank-shown submitLabel` lines. After: all 16 CLI fixtures passed. Removed the optional-prop exemption from the form-pair validation.
- **B-F2:** test `5fe2f1381`, fix `344344d60`. Added 16 CLI regression cases, one per declared bare placeholder token, and wired them into `test:action-check`. Before: 0 pass / 16 fail, every action emitted only `UNVERIFIED ... delivery-unverified <token>` and exited 0 instead of 1. After: 16 pass / 0 fail plus all fixture cases pass. Form-action literals now enter the shared target validator unconditionally.
- **B-F3:** test `82c35e9cf`, fix `70e791989`. Corrected provenance-ok's unverified expectation using brief criterion 4 and form-integration Step 5. Before: `provenance-ok unverified=[] want ["UNVERIFIED page1 form delivery-unverified https://submit-form.test/abc123"]`. After: the fixture passes with that marker and no finding. Valid provenance now keeps the unverified record, with Gate 13 guidance aligned. No provider call added.
- **B-F4:** test `053efc4b7`, fix `4a1a8a7ee`. Added match/mismatch CLI cases for phone and email targets claimed through approved writer Markdown refs. Before: the two mismatch fixtures exited 0 with findings `[]`; the matching fixtures passed. After: all four pass, mismatch findings name `page1 cta contact-mismatch prop=cta#link-1`, expected/found values and producer. Shared contact comparison now includes claimed link targets. Explicit contact schemes choose phone/email before prop/source names, so a writer source's name cannot change the contact type.

Each behavior Fix has a separate failing-test commit followed by its fix commit. Existing expectation changes have exact-path Test-Change trailers citing the brief/shared contract. New test files need no existing-expectation citation. No unrelated code or operator actions.

### Handed to A

- **A-F1 (phone formatting):** requires revising plan D6's explicit digits-plus-leading-`+` comparison decision. The skill reserves plan/design changes to A. A's proposed global last-10-digit comparison would also conflate distinct international numbers, so the region/canonicalization rule must be settled before code changes. Current strict comparison remains unchanged and this finding is still open.
- **B-F5 (browser proof):** missing planned units/proof from U6/D13: a scroll-requiring anchor assertion, form structure and full focus/validation checks, fixture forms.yaml comparison and a delivery-unverified report. The skill hands missing planned units to A. Existing browser tests pass but do not satisfy this finding. No browser implementation files changed in this repair pass.

### Verification

Final verification results will be appended below before phase dispatch. No merge_checks run in check.repair. No reusable B Nits remain to record.

Final checked head: `4a1a8a7ee6105f02d9ac2e5f7b5c973c7e7a7506`.

All configured `checks` ran after the final commit with AKROGON_BASE set to the recorded base and the printed setup/install flock. Results:

- `parity`: exit 0; log `/tmp/akrogon-1000/action-function-chec-de0bcaf840f4/tmp.IY12vzaFQX/final-parity.log`.
- `contracts`: exit 0; log `/tmp/akrogon-1000/action-function-chec-de0bcaf840f4/tmp.IY12vzaFQX/final-contracts.log`.
- `test`: exit 0; log `/tmp/akrogon-1000/action-function-chec-de0bcaf840f4/tmp.IY12vzaFQX/final-test.log`.
- `test_changed`: exit 0; log `/tmp/akrogon-1000/action-function-chec-de0bcaf840f4/tmp.IY12vzaFQX/final-test_changed.log`.
- `selftest`: exit 0; log `/tmp/akrogon-1000/action-function-chec-de0bcaf840f4/tmp.IY12vzaFQX/final-selftest.log`.

`selftest`: 2984 pass / 6 todo / 0 fail, 19830 assertions, 204 files. Contracts returned success with warnings on unchanged backlink-report output declarations. No failed check, base checkout or operator action.

Done-criterion proof:

1. Early-form, hero-only-action and policy composition positives pass via `test:composition-rules`; action fixtures pass.
2. Missing/conditional action, broken route and broken/real fragment fixtures pass; unwired form now fails with both named fields; all 16 form-action placeholder regressions pass.
3. Literal contact match/mismatch and all four writer-link contact cases pass. A-F1's unresolved formatting rule is handed to A separately.
4. Provenance match/mismatch and absent-provenance fixtures pass; declared and undeclared wired forms retain unverified delivery. Existing browser run: 5 pass, traces at `test/action-activation/test-results/actions/*/trace.zip`. Required extra browser/form proof remains open as B-F5, handed to A.
5. Conditional-required and conditional-optional fixtures pass, and the stage-9 conditional test passes in the spine.
6. Guidance/validator/verifier absence grep for rule 17 and CTA_TERMINAL_MISSING has no matches; recording was not edited during repair. Composer-approved order remains in the recorded evidence, and spine stages 5/9 pass.
7. Landing-wireframe diff remains empty; path-mapping references are live in its SKILL.md.
8. Final configured full selftest includes stage 9; focused spine also passed 71/71 after the final contact change.

Additional focused runs: canonical-section-coherence fixtures and 2 aggregation tests pass, hero-check fixtures pass, hooks:typecheck passes. `git diff --check` passes and tracked worktree status is clean. No additional dependencies or temporary probe files retained. Verification logs remain in the exported TMPDIR as pass evidence. Existing browser artifacts remain in their ignored evidence directory.

Outcome: B-F1 through B-F4 repaired. A-F1 and B-F5 remain under Handed to A. Request `check.fix`; this is not merge-ready.


## check.review re-check — 2026-10-09

Original base: `08a6c3a0de7de59c3dccbacaabbee0e68f7523a0`.
Prior initial reviewed head: `e83e3f9a72754c57301e134e9684945737e54b98`.
B repair baseline: `4a1a8a7ee6105f02d9ac2e5f7b5c973c7e7a7506`.
Reviewed repaired head: `8fb8ddd369389223cebfca1615ac32a220b91a30`.
Scope: repair changes only. B's four repairs and checks are already recorded above; inspected A's three commits from the B repair baseline, the plan D6 implementation note and updated implementation report. No original implementation scope reopened.

### Earlier findings

- **B-F1–F4:** remain resolved. Current `test:action-check` passes unwired-form, declared-delivery, all placeholder-token and writer-contact regressions.
- **A-F1:** resolved by the D6 implementation-note refinement and test/fix commits `604b41241` / `1ca5f2c0f`. A's report records the new formatting fixture failing before the fix. Live CLI fixture passes now. Additional direct checkBinding probe: business `+1 (555) 010-0100` vs `(555) 010-0100` gives findings `[]`; `+44 20 1234 5678` vs `+49 20 1234 5678` still gives producer-routed `contact-mismatch` with distinct canonical digits. No global last-10-digit truncation was introduced.
- **B-F5:** resolved by `8fb8ddd36`. The browser checks now require an existing visible anchor after activation, verify required fields/email validation and invalid-field focus progression, compare the rendered action with fixture forms.yaml, and write the unverified-delivery report with trace paths. The actual fixture has associated wrapping labels for both fields and the declared intake file exists. Browser results: 6 pass.

Deliberate break for B-F5: served the just-built fixture HTML from a temporary local server with only `id="details"` changed to `id="removed-details"` in the response. Ran the unchanged Playwright fragment test against that server. Exit 1, 1 failed: `expect(locator).toBeInViewport() failed`, locator `#details`, `element(s) not found`. Log: `/tmp/akrogon-1000/action-function-chec-de0bcaf840f4/action-recheck-yEHUcf/fragment-negative.log`; trace under its `traces/` directory. The unmodified fixture passed beforehand. No source or built files were altered, and the temporary server was closed in finally. This proves the repaired test catches the previous missing-anchor gap.

### Verification and contracts

- Configured flocked `bun install --frozen-lockfile`: success, no changes.
- `bun run test:action-check`: 21 CLI fixtures pass plus 16 regression tests pass, 0 failures. The report's older 17-case count omits B's four writer-link fixtures; the actual current count is recorded here.
- `bun run test:e2e:action-activation`: 6 pass, traces generated. Read back `test/action-activation/test-results/action-activation-report.json`: `status: pass`, `delivery: delivery-unverified`, six trace paths and report path present. Requests to the fixture provider remain intercepted.
- A's saved repair report records the configured parity/contracts/selftest checks passing on these repairs, full selftest 2984 pass / 6 todo / 0 fail, plus composition, coherence, hero and spine proofs. Focused re-checks above address the changed phone/browser surfaces; the full checks were not repeated without a remaining concern.
- `git diff --check` passes and tracked worktree status is clean. No commits or code edits during re-check.
- No AREA.md changed in the repair diff. Rechecked Candidate Binding/action-function and validator Gate 13 documentation plus the form-integration/form-config contracts. No further documented behavior changed. Current guidance agrees with the repaired contact and unverified-delivery behavior.
- No defect introduced by the repair, operator action or unresolved B Nit. No reusable Nit remains to write to learnings.

### Repair Test-Change trailers

Inspected the trailers against their sources. Existing phone-mismatch assertions retain failure behavior and update only the canonical numeric representation required by the D6 refinement/A-F1. Browser assertion replacement retains empty-submit validation and adds the required validation/focus sequence. The spacer and ledger/report changes implement B-F5 and D13. New fixture files need no existing-expectation citation.

```text
Test-Change: .claude/skills/dev-build-astro/test/action-activation/e2e/actions.spec.ts adds real-scroll fragment assertion, form structure + focus-order chain, and forms.yaml provenance comparison (B-F5)
Test-Change: .claude/skills/dev-build-astro/test/action-activation/run.js writes test-results/action-activation-report.json with delivery-unverified record and artifact paths (B-F5)
Test-Change: .claude/skills/dev-build-astro/test/action-activation/site/forms.yaml + site/intake/lead-form.txt fixture provenance ledger (B-F5)
Test-Change: .claude/skills/dev-build-astro/test/action-activation/site/src/pages/index.astro adds viewport-height spacer so fragment scroll is observable (B-F5)
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/phone-mismatch/case.json expectation updated to digits-only canonical form (review-A F1 normalization)
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/writer-phone-mismatch/case.json expectation updated to digits-only canonical form (review-A F1 normalization)
Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/phone-format-match/ new case per review-A F1: same NANP number written with and without the +1 prefix passes contact-mismatch
```

### Verdict

**ready**. All earlier Fixes are resolved. Request `merge`.


## merge — 2026-10-09

Attempt: `a3fe5b13-8c35-4bc0-9a14-f6cb2f760a53`, applied stack with no carried members.
Refreshed AKROGON_BASE: `a2d8f77d69f72178701335a893c92bb77eef6e0b`.
Stack top / HEAD: `46cf9c161dfd6ea3b73eb40173fcc383c7fa2ae6`.
Prior reviewed head: `8fb8ddd369389223cebfca1615ac32a220b91a30`.

Worktree clean, HEAD equals the prompted top. No fetch, rebase, code edits or commits by the merge seat. `git range-diff 08a6c3a0d..8fb8ddd36 a2d8f77d69f72178701335a893c92bb77eef6e0b..46cf9c161dfd6ea3b73eb40173fcc383c7fa2ae6` marks all 19 leaf commits equal across the applied stack.

Ran configured checks in order (merge_covers is empty), with printed setup under the install flock and refreshed AKROGON_BASE. Logs and structured results: `/tmp/akrogon-1000/action-function-chec-de0bcaf840f4/action-merge-5it4qb4e/`.

- parity: exit 0, 23 tests pass.
- contracts: exit 0, warnings on unchanged backlink output declarations.
- test: exit 0.
- test_changed: exit 0.
- selftest: exit 0, 3159 pass / 4 todo / 0 fail, 20707 assertions across 219 files.
- merge_verify (`bun run framework:verify`): running; final result to follow before dispatch.

Completion context gathered: composition-contract ISSUE.md and all eight leaf briefs. All seven sibling leaves have phase merged. This holder is the issue's last open leaf. No additional carried completion owners exist.

Final merge checks: all six configured checks/merge_checks exited 0 on the prompted top.

- `parity`: exit 0, log `/tmp/akrogon-1000/action-function-chec-de0bcaf840f4/action-merge-5it4qb4e/parity.log`.
- `contracts`: exit 0, log `/tmp/akrogon-1000/action-function-chec-de0bcaf840f4/action-merge-5it4qb4e/contracts.log`.
- `test`: exit 0, log `/tmp/akrogon-1000/action-function-chec-de0bcaf840f4/action-merge-5it4qb4e/test.log`.
- `test_changed`: exit 0, log `/tmp/akrogon-1000/action-function-chec-de0bcaf840f4/action-merge-5it4qb4e/test_changed.log`.
- `selftest`: exit 0, log `/tmp/akrogon-1000/action-function-chec-de0bcaf840f4/action-merge-5it4qb4e/selftest.log`.
- `merge_verify`: exit 0, log `/tmp/akrogon-1000/action-function-chec-de0bcaf840f4/action-merge-5it4qb4e/merge_verify.log`.

Repository-wide verification completed successfully, including current action fixtures/regressions and six browser tests. First tested-top registration refused because framework:verify generated untracked `scripts/__pycache__/verify-canonical-pull-fixture.cpython-314.pyc` under test-audit-backlink-portfolio. Removed only that generated bytecode and its empty directory; git status now clean and HEAD unchanged. No code or integration change, green checks remain valid. No advisory failures. Retry tested-top registration under the same attempt.
