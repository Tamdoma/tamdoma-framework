# Review B: formspark-build-wiring

Date: 2026-10-10
Base: `26320418e678da3a4aef35bd15cb6c600ca84d1d`
Reviewed head: `025c5bb2e45ff998077acb5e0bfad8f127c9712c`
Verdict: **fix**

Read plan, design, brief, implementation/report and readiness before the diff. Debate is disabled, so no positions-B or rebuttal-B exists. Reviewed initial diff, including grouped receipt fixtures and test changes. No peer review was read. No code edited or committed. No live API mutations or submissions performed by B.

## Fixes

### F1 Required receipt-readiness gate was removed from the wiring routine

Location: `.claude/skills/_shared/subroutines/forms/formspark.md` Input, Steps 1–2, Notes; `prep/forms-provision.md` Step 3; `prep/compute-batch-assignments.md` Step 4.4.

The approved contract takes a key, resolves that key in the receipt, checks owner against key scope and protection `ready`, and refuses missing, pending or other-scope entries before markup. The implementation instead requires caller-supplied `form_id`/`source_ref`, explicitly says it never reads the receipt, and only halts for an absent public key. The transported map contains no protection state. This is a broken executable subroutine contract, not a wording preference.

Source and consequence: the real page-assembly route passes IDs and public keys from manifest `form_keys` (page-assembly.md Step 6 and Offer-Scoped Paths). A resumed batch using the published map can wire without resolving the current receipt entry, including a pending or differently scoped entry. The shared routine has no rejection step for those required outcomes. Hits plan D4 and brief's requirement that forms/formspark wire its own ready entry, refusing anything else. Restore key-based receipt resolution and the scope/readiness gate at the wiring boundary. The offer-forms fixture runner implements a separate receipt-readiness check in `wireOfferForms`, so its passing result does not exercise the shipped routine's missing gate.

### F2 Form validation does not check receipt ID, page owner, or recorded workspace

Location: `.claude/skills/_shared/subroutines/validation/form-integration.md` Step 4, `.claude/skills/_shared/schemas/forms-config.md` Validation Rules.

The updated validation routine checks route+action, then only that the receipt contains the key with protection `ready`. It never instructs the validator to compare the declaration's form ID with the selected receipt ID, compare receipt owner with page scope, or require a recorded workspace. The declaration schema also omits these comparisons. The CLI action checker only tests source_ref existence, which cannot supply them.

Source and consequence: actual landing-page pre-deploy validation dispatches this routine (advertising-landing-page.md Phase 5 action 4). A declared form pointing at a different provider ID, a different offer's ready entry, or an entry without workspace can satisfy the written chain and escape the required provenance rejection. Brief criterion 6 explicitly names all three rejection outcomes, so each is blocking even without a production incident. Add the three comparisons to the live validation contract and prove the named rejection scenarios at that boundary. Existing provenance fixtures cover route/action and file existence, not these receipt-content checks.

### F3 Proof matrix does not dispatch the real blueprint paths or build/validate pages

Location: `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` SKILL_MD, plantCase, runCase, CASES; `implementation/report.md` Live proof and Criterion 5.

The runner sets SKILL=`test-formspark-prep-run`, overwrites a temporary skill with a scratch route, and asks it to read and execute only prep/forms-provision. Case names such as local-business and landing-offer-emdash do not select those blueprints. plantCase writes an empty index.astro, seeds a receipt for every case including no-form, and supplies no EmDash hub configuration. two-offer-rerun rebuilds an isolated consumer with site/contact plus offer-c, rather than running two offers against one preserved build. Assertions examine dispatch of the temporary skill, call counts and form-keys only. No page batch, final forms.yaml, validation/form-integration output, or final build report is checked.

Recorded live trace: `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer/.temp/formspark-build-wiring-proof/report.json` has revision `824eeeec6f16880ea3ea29e33ac0e55e07eca256`, run_at_utc `2026-10-10T10:06:05.441Z`, pass=true, and all 13 cases dispatch only `test-formspark-prep-run`. This validates the prep subroutine, not criterion 1's real dispatch and rendered-page provenance outcome. The report's relative artifact path is rooted in the registered checkout, not this worktree.

The submission script under `.temp/formspark-build-wiring/submission-proof/` submits a separately authored page.html. It shows the provider markup can submit, but does not tie that page to a blueprint build. The report names a successful 302/status header, yet no saved browser trace or observed response JSON exists in that directory.

Hits criteria 1 (each real blueprint path, ready wiring and protected validation WARN), 2 (fresh no-form build writes no receipt), 3 (two offers in one build with page isolation and rerun), 5 (submission from a built protected page), and 7 (final report confirmation-unknown and protected WARN). Also hits plan verification rows 3/4/7/8 and design's explicit real-dispatch rule. Provide real dispatch/build/validation evidence, preserving the same consumer for reruns and two offers. Check final report and submit the generated page with saved browser evidence. Do not count these prep-only cases as completed done-criteria. Required live runs belong to A under check.repair handoff rules. No operator-only finding is raised because current grants already permit the needed retained-fixture operations within remaining bounds.

### F4 Spam-word normalization leaves the real integration test red

Location: `integrations/formspark/settings.ts:29`, `integrations/tests/formspark-domain.test.ts:189`.

Source: normal framework verification includes `test:integrations` through framework:verify:rest-a. loadSpamWords now trims the library content while the existing test requires raw file bytes. B ran `bun test integrations/tests/formspark-domain.test.ts integrations/tests/formspark-provision.test.ts`: exit 1, 70 pass, 1 fail, failing `loadSpamWords > returns the library file bytes verbatim`. A targeted run of domain.test.ts also exits 1. Failure output saved at `implementation/review-B-domain.log`.

Consequence today: the merge verification path cannot pass at this head. This is directly caused by the changed function, so no unrelated-base rerun is required. Update the outdated expectation with cited real API normalization evidence and the required Test-Change trailer, and add a regression proving the create/read-back hash agreement the implementation report claims. Show fail-before/pass-after for that behavior. Keep the root-cause normalization if the provider evidence supports it.

### F5 Configured hook selftest still expects the old prep route

Location: `.claude/hooks/tests/inject-context.test.ts:824–834` and `dev-build-astro/SKILL.md` page-assembly-prep route.

Source: the configured `selftest` check runs `bun run hooks:selftest` with isolated hook files. The route change deliberately inserts prep/forms-provision, but the existing route assertion still expects analytics/apply-config followed immediately by phases/pre-page-gate. The full check reports `dev-build-astro page-assembly-prep route emits its locked subroutine list` failing at line 834, with the actual list including prep/forms-provision. This failure directly follows the leaf route edit, not the report's unrelated combined-blueprint test pollution.

Consequence: a required check is red. The old expectation contradicts brief's new prep step and plan D1. Update that route expectation with the new executable route order and a Test-Change trailer citing D1. Keep the ordering assertion because the route dispatch is functional wiring. No base comparison is needed because the changed route is the direct cause. The same check has two more manifest failures in validate-handoff-schema.test.ts:
- At line 2364, the reviewed workspace-artifact-root bindings census lacks the new `dev-build-astro/prep/forms-provision.inputs.required.output_path` entry.
- At line 2439, the optional parent `offer_slug` added in SKILL.md now conflicts with required `offer_slug` in offer-reservation, without matching the framework's route-specific manifest policy.

Both arise directly from the new manifest inputs. Align their functional expectations/contracts with the approved prep and offer-route requirements, retaining validation for incorrect input scope. Give each repaired concern its own commit and cite plan D1/D8 for any changed old test. Full terminal result and log are recorded below.

### F6 Real blueprint handoffs cannot resolve the new form-keys output path

Location: `prep/forms-provision.md` outputs_written and its SKILL.md table row, as consumed by canonical blueprint handoff validation.

Source: the configured hooks:selftest iterates every shipped non-manual phase through validatePhaseOutputPolicy. The new output declaration `/.spec/workspaces/[workspace]/context/development/[project]/unit-specs/form-keys.yaml` has unresolved `[workspace]` and `[project]` in four real phase encodings. The failure is `blueprint-output-declarations > every non-manual shipped phase has a complete canonical handoff encoding or an explicit sibling block`, validate-handoff-schema.test.ts:6463. Its error names the new forms-provision path repeatedly. This is caused by the leaf's new output declaration, unlike a pre-existing unrelated test failure.

Consequence today: the published output contract cannot bind to a concrete path on the canonical blueprint dispatch surface, and the required selftest is red. This also exposes why F3's scratch handoff (which explicitly supplies workspace, project_name, and unit_specs_path) does not establish the real dispatch result. Hits configured selftest, plan D1/D2, and brief criterion 1. Repair the subroutine's output binding using the repository's canonical handoff contract, then prove the real blueprint handoffs resolve the artifact path without weakening the check.

## Verification

- Frozen dependency setup completed successfully under the configured install lock.
- `bun run hooks:parity && bun run contracts:verify`: exit 0, parity 23/23, contracts ok (warnings on unrelated backlink output declarations).
- `bun run test:sb-offer-forms && bun run test:sb-offer-reservation && bun run test:sb-offer-scoping && bun run test:sb-offer-privacy`: exit 0.
- `bun run test:action-check`: exit 0, 22 fixtures and 16 regression tests pass, including shared-form route matching.
- `node .claude/skills/dev-build-astro/scripts/generate-status-pages.mjs --self-test`: exit 0.
- `bun test ./.claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts`: exit 0, 21/21. These are proof-helper tests, not real build evidence.
- `bun test integrations/tests/formspark-domain.test.ts integrations/tests/formspark-provision.test.ts`: exit 1, 70/71, F4.
- `bun run hooks:selftest`: exit 1, 3487 pass / 4 fail across 232 files, 223.42 s. Complete log: `implementation/review-B-selftest.log`. All four have direct causes in this diff, listed in F5/F6. No base checkout run required.
- Reused A's reported deploy test result (354/354) and typecheck result. No merge_checks rerun in review.

## Documentation and scope

Opened the changed behavior's live docs: shared form wiring, declaration schema, form validation, prep/batch/page/finalize routes, landing blueprint, global template, deploy quickref, integration docs index and root reference index. F1/F2 identify missing functional instructions. No AREA.md changed, so no changed-area path-listing requirement applies. No tracked live code/doc contains form-access-key.txt, form_intake_path or FORM_INTAKE_MISSING after excluding transcript artifacts. Old intake fixtures were replaced, retaining two-offer and isolation cases under the receipt contract. The integration trim and common proof-session/concurrency helper changes were reviewed despite design's integration-code exclusion. No unrelated cleanup requested.

## Test-Change trailer review

All trailers in `26320418e678da3a4aef35bd15cb6c600ca84d1d..HEAD` are listed below. Reviewed against brief receipt/intake removal, route+action matching, slash-preserving form keys and deploy receipt gate, using `/home/ivan/Work/infra/akrogon/src/test-files.ts` for old-test path classification. Existing fixture replacements and expectation changes have a functional source in brief criteria 3/6 and plan D1–D10. Added shared-form fixtures have no old-expectation citation requirement. Trailer references saying U3/U5/U6 point to the plan's units even where the brief has no such unit labels. The source is still explicit in the brief and plan, so that label imprecision is not a Fix. F4's integration-domain test was not updated at all and is independently blocking.

- `025c5bb2e` Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/provenance-mismatch/forms.yaml forms.yaml entry gains form_key + receipt source_ref under route+action provenance matching (leaf formspark-build-wiring, brief U3)
- `025c5bb2e` Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/provenance-mismatch/intake/formspark-quote.txt forms.yaml entry gains form_key + receipt source_ref under route+action provenance matching (leaf formspark-build-wiring, brief U3)
- `025c5bb2e` Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/provenance-ok/forms.yaml forms.yaml entry gains form_key + receipt source_ref under route+action provenance matching (leaf formspark-build-wiring, brief U3)
- `025c5bb2e` Test-Change: .claude/skills/design-create-compositions/test/action-check-fixtures/cases/provenance-ok/intake/formspark-quote.txt forms.yaml entry gains form_key + receipt source_ref under route+action provenance matching (leaf formspark-build-wiring, brief U3)
- `025c5bb2e` Test-Change: .claude/skills/dev-build-astro/test/offer-forms/missing-intake/fixture.json offer-forms fixture remodeled from intake artifact to provision-receipt seed (leaf formspark-build-wiring, brief U5)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/01-clean-added-offer/candidate/dist/offer-b/index.html join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/01-clean-added-offer/offers.yaml join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/02-changed-shared-css/offers.yaml join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/03-changed-shared-layout/offers.yaml join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/04-renamed-asset-same-bytes/offers.yaml join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/05-undeclared-new-route/offers.yaml join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/06-changed-srcset-image/offers.yaml join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/07-changed-js-file/offers.yaml join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/08-undeclared-sitemap-url/offers.yaml join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/09-undeclared-form-entry/offers.yaml join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/10-request-time-routes/offers.yaml join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/13-wrong-sitemap-host/offers.yaml join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/14-relative-asset-rename/offers.yaml join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/15-offer-privacy-route/offers.yaml join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/18-support-link-with-form-query/candidate/dist/offer-b/index.html join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/18-support-link-with-form-query/offers.yaml join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/20-commented-redirect/candidate/dist/offer-b/index.html join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/20-commented-redirect/offers.yaml join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/21-inline-style-rename/candidate/dist/offer-b/index.html join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/21-inline-style-rename/offers.yaml join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/22-script-content-value/candidate/dist/offer-b/index.html join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/22-script-content-value/offers.yaml join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/23-module-export-value/candidate/dist/offer-b/index.html join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/23-module-export-value/offers.yaml join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/24-xhr-open-rename/candidate/dist/offer-b/index.html join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/24-xhr-open-rename/offers.yaml join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/25-import-in-string/candidate/dist/offer-b/index.html join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/25-import-in-string/offers.yaml join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/26-propfind-rename/candidate/dist/offer-b/index.html join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/26-propfind-rename/offers.yaml join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/27-nested-template/candidate/dist/offer-b/index.html join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/27-nested-template/offers.yaml join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/28-regex-in-hole/candidate/dist/offer-b/index.html join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/28-regex-in-hole/offers.yaml join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/29-conditional-fetch-rename/candidate/dist/offer-b/index.html join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `025c5bb2e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/29-conditional-fetch-rename/offers.yaml join fixture declares form_key entries + receipt forms_source_ref; candidate ?form= carries encoded form_key (leaf formspark-build-wiring, brief U6)
- `b50ad78b4` Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts — join gate checks provision-receipt readiness; form keys replace intake artifacts
- `b50ad78b4` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/**/offers.yaml — join gate checks provision-receipt readiness; form keys replace intake artifacts
- `b50ad78b4` Test-Change: .claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/**/candidate/dist/offer-b/index.html — join gate checks provision-receipt readiness; form keys replace intake artifacts
- `20a24b55c` Test-Change: .claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts — suite remodeled to receipt + form_key (missingReceipt halt path)
- `20a24b55c` Test-Change: .claude/skills/dev-build-astro/test/offer-forms/missing-receipt/fixture.json — renamed from missing-intake, seeds formspark.yaml receipt entries
- `20a24b55c` Test-Change: .claude/skills/dev-build-astro/test/offer-forms/two-offer-actions/fixture.json — seeds formspark.yaml receipt entries
- `20a24b55c` Test-Change: .claude/skills/dev-build-astro/test/offer-forms/reporting.test.ts — drops receipt seed per case
- `20a24b55c` Test-Change: .claude/skills/dev-build-astro/scripts/generate-status-pages.mjs — self-test form_key-with-slash verbatim key case
- `20a24b55c` Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts — decodeURIComponent coverage for captured ?form= vs declared form_key
- `a2b508df8` Test-Change: provenance-ok, provenance-mismatch, provenance-shared-form
- `5df58bd9e` Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts reserve-offer input rename + receipt source_ref
- `5df58bd9e` Test-Change: .claude/skills/dev-build-astro/test/offer-reservation/run-fixtures.ts intakePath input renamed to formsSourceRef
- `5df58bd9e` Test-Change: .claude/skills/dev-build-astro/test/offer-reservation/clean-reservation/fixture.json receipt source_ref + empty form_entries
- `5df58bd9e` Test-Change: .claude/skills/dev-build-astro/test/offer-reservation/endpoint-collision/fixture.json intakePath renamed
- `5df58bd9e` Test-Change: .claude/skills/dev-build-astro/test/offer-reservation/route-collision/fixture.json intakePath renamed
- `5df58bd9e` Test-Change: .claude/skills/dev-build-astro/test/offer-reservation/slug-collision/fixture.json intakePath renamed + receipt seed
- `5df58bd9e` Test-Change: .claude/skills/dev-build-astro/test/offer-scoping/run-fixtures.ts OfferLeg intakePath renamed
- `5df58bd9e` Test-Change: .claude/skills/dev-build-astro/test/offer-scoping/reporting.test.ts duplicated leg input renamed
- `5df58bd9e` Test-Change: .claude/skills/dev-build-astro/test/offer-scoping/two-offer-chain/fixture.json intakePath renamed
- `5df58bd9e` Test-Change: .claude/skills/dev-build-astro/test/offer-scoping/two-offer-media/fixture.json intakePath renamed
- `5df58bd9e` Test-Change: .claude/skills/dev-build-astro/test/offer-privacy/run-fixtures.ts ?form= carries encodeURIComponent(offer/<slug>/lead)
- `5df58bd9e` Test-Change: .claude/skills/dev-build-astro/test/offer-privacy/vendor-purpose-split/fixture.json intake seeds and formName dropped
- `5df58bd9e` Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts reserveJoinOffers call site renamed
- `5df58bd9e` Test-Change: .claude/workflow/scripts/check-offer-reservation-proof.test.ts expected entry carries receipt source_ref and empty form_entries
- `522756188` Test-Change: .claude/hooks/tests/csp-compiler.test.ts — form_key added to forms-config-v1; intake artifact replaced by provision receipt (leaf formspark-build-wiring)
- `522756188` Test-Change: .claude/hooks/tests/csp-spine.test.ts — form_key added to forms-config-v1; intake artifact replaced by provision receipt (leaf formspark-build-wiring)
- `522756188` Test-Change: .claude/hooks/tests/fixtures/csp-spine/inputs/forms.yaml — form_key added to forms-config-v1; intake artifact replaced by provision receipt (leaf formspark-build-wiring)
- `522756188` Test-Change: .claude/hooks/tests/fixtures/csp-spine/inputs/form-intake.txt — form_key added to forms-config-v1; intake artifact replaced by provision receipt (leaf formspark-build-wiring)
- `522756188` Test-Change: .claude/hooks/tests/fixtures/csp-spine/inputs/formspark.yaml — form_key added to forms-config-v1; intake artifact replaced by provision receipt (leaf formspark-build-wiring)

## Operator actions

None. No required credential value was read or printed, and no additional authorization was requested.

## check.repair — 2026-10-10, slot B

Repair base: `025c5bb2e45ff998077acb5e0bfad8f127c9712c`.
Repair head: `1390f1235b5b75a725ead90b1e7b3461fa8350c4`.
Read both initial reviews. A has no Fixes, and its Nits do not require repair. No plan/design changes, new live resources, API mutations, submissions, or env-file reads/writes performed by B.

### Repairs and evidence

- F1 repaired in `19e470493`, `5af93df77`, `42da74a45`, `1390f1235`. Before: forms/formspark required caller IDs and said “This subroutine never reads the receipt itself.” After: Step 1 selects form_key in the canonical receipt, requires ready protection, matching caller page scope, form ID and workspace, resolves provider fields there, and halts before markup otherwise. Page callers pass scope derived independently from the bound site/offer handoff, so a wrong-scope map row cannot establish its own authority. Prep/map docs now identify the receipt check. Before/after diff is `git diff 025c5bb2e..1390f1235 -- .claude/skills/_shared/subroutines/forms/formspark.md .claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`. Existing offer-forms contract/fixture runner passes, but is not claimed as a real routine dispatch. Behavioral live proof is included in F3 handoff.
- F2 repaired in `f21c486db`. Before: validation Step 4 required only key existence and ready protection. After: it rejects mismatched receipt/declaration/action ID, mismatched receipt/declaration/page owner, missing workspace, and non-ready entries before delivery. forms-config now defines owner as page scope and states the same provenance requirements. The docs' functional before/after content is in that commit. Named rejection-case dispatch proofs remain part of F3's required live proof work.
- F4 repaired in `7d4845914`. Retained the already-correct provider normalization. Corrected the outdated raw-byte expectation using the implementation report's real trimmed API read-back evidence and added a create/receipt/read-back hash regression. Before `bun test integrations/tests/formspark-domain.test.ts`: exit 1, old raw-byte expectation fails (`implementation/repair-B-F4-before.log`). After `bun test integrations/tests/formspark-domain.test.ts integrations/tests/formspark-provision.test.ts`: exit 0, 72/72 (`repair-B-F4-after.log`). A deliberate temporary removal of loadSpamWords.trim makes the new hash regression red, exit 1 (`repair-B-F4-regression-break.log`), then the source was restored byte-for-byte. `bun run test:integrations`: exit 0, 406/406. This is an outdated-expectation repair for behavior implemented before B's pass, rather than a new production-code behavior repair. Test-Change trailer cites the actual read-back source.
- F5 repaired in three independent commits: `18f5be8ab` updates the executable prep route expectation (plan D1), `82007dbf6` adds the provision output_path to the fixed manifest bindings census (D2), `618efc8eb` requires offer_slug through an offer-reservation variant, retaining optional offer_slug for site prep. Before failures are in `implementation/review-B-selftest.log`, including lines 834, 2364 and 2439. The route test after repair passes (`repair-B-F5-route-after.log`), and complete selftest results are recorded below. Both old-test commits carry exact-path Test-Change trailers with their approved outcome sources.
- F6 repaired in `383baa68a`. Before the canonical blueprint output test fails with unresolved workspace/project (`repair-B-F6-before.log`). After: forms-provision declares required workspace and project_name and substitutes `[project_name]` rather than undeclared `[project]`; SKILL table carries the actual inputs. The identical canonical all-shipped-phase test passes, exit 0, 1/1, 233 assertions (`repair-B-F6-after.log`). No validator relaxation or expectation change was used.

### Handed to A

- F3: required live runs and missing planned U8 blueprint/build proof units belong to A under the check.repair skill. Replace the scratch-skill-only matrix with real dispatches, produce built pages and forms.yaml, validate provenance and protected WARN, preserve consumer state for reruns and two offers, prove the no-form case starts without a receipt, and submit a labeled test from a generated protected page with saved Chromium trace and status evidence. Include F1's missing/pending/other-scope refusal and F2's ID/owner/workspace rejection outcomes in that proof. Check final report recipients confirmation-unknown and delivery WARN. Repair the implementation report's completion claims to match the actual evidence.

Existing grant usage before B: 1 create (J19fnerr6, deleted with GET 404 reported), 1 labeled submission. Bounds are 3 creates and 3 submissions total, so at most 2 of each remain. Retained forms remain DflCxYxDi, uNRYbCWJe, lVCzx1nRQ, nqyUz0BsP, with only reads/no-op protection PATCH allowed. A must preserve cleanup/absence evidence and not recreate pending-path blindly. No operator action is currently open.

### Verification and done-criterion disposition

- Configured parity, contracts, test and test_changed commands (each with frozen setup under the install lock): exit 0. Exact logs: `implementation/repair-B-check-{parity,contracts,test,test_changed}.log`. AKROGON_BASE remained `26320418e678da3a4aef35bd15cb6c600ca84d1d` for test_changed.
- `bun run hooks:typecheck`: exit 0 (`repair-B-typecheck.log`).
- All offer form/reservation/scoping/privacy fixture runners: exit 0. Action-check fixtures and 16 regressions: exit 0.
- Full configured hooks:selftest: terminal result appended below. No merge_checks run.
- Criteria 1/2/3/5/7 and plan live matrix rows 3–8 still require A's real dispatch/build/browser evidence under F3. Existing prep-only run supports the local provision behavior but is not counted as those done outcomes.
- Criterion 4's pending/input-problem prep evidence from implementation remains available, but A must tie the halt to the actual build dispatch with no page batches. Recipient-WARN proof row 9 also needs final-report evidence under F3.
- Criterion 6: receipt-intake removal and shared-form route matching remain green. Live receipt rejection instructions are repaired by F1/F2, with their real dispatch proof handed to A under F3.
- Clean saved worktree and `git diff --check` verified. No iteration helpers left in the worktree. Logs are retained under the leaf for review.

### Final check.repair result

`bun run hooks:selftest` completed with exit 0. Terminal output:

```text
(pass) handoff-business-paths-admission > business_paths non-string entry [0.02ms]
(pass) handoff-business-paths-admission > business_paths non-array value [0.01ms]
(pass) handoff-business-paths-admission > undeclared error names index, path and skill [0.09ms]

 3491 pass
 0 fail
 22957 expect() calls
Ran 3491 tests across 232 files. [223.35s]
```

Five Fixes have applied repairs, with their live behavioral proof included in the F3 handoff. F3 remains open with A. Destination requested: check.fix.
