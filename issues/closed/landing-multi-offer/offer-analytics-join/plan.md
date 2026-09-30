# Plan: offer-analytics-join

Direct synthesis (`debate: no`). Design wins over brief on conflict; none found.

## Read-first

1. `issues/open/landing-multi-offer/offer-analytics-join/brief.md`, `design.md`
2. `.claude/skills/arch-create-analytics-config/scripts/gtm-import-rules.js`
3. `.claude/skills/arch-create-analytics-config/scripts/serialize-gtm-import.js` (l.76 `sortedResources`, l.119-124 trigger refs, l.167-205 variable refs, l.214 `buildGtmImport`)
4. `.claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js` (branch handling, self-test)
5. `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js`
6. `.claude/skills/arch-create-analytics-config/SKILL.md` (routes l.150-166, catalog l.181+), `verification-gates.json`
7. `.claude/skills/arch-create-analytics-config/subroutines/planning/generate-desired-state.md`, `.claude/skills/_shared/subroutines/mapping/goal-to-gtm.md`
8. `.claude/skills/arch-create-analytics-config/kit/templates/implementation-guide.md.j2` ("Loading gtm-container-import.json")
9. `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (frontmatter phases l.162-176, diagram table l.343-344, Phase Contracts l.1254-1257)
10. `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md`, `scripts/verify-consent-lifecycle.js`
11. `.claude/skills/dev-build-astro/scripts/reserve-offer.ts` (offers.yaml `OfferEntry`: slug, routes, form_entries), `scripts/verify-variant-parity.ts:30` (dynamic playwright import)
12. `.claude/hooks/tests/analytics-config-contracts.test.ts` (`assertApplyDefaultWiring` asserts preflight route `preflight` on all 4 blueprints; landing becomes the exception)
13. `docs/reference-index.md`, `.claude/skills/AREA.md`

## Decisions

- D1: One rule source. `gtm-import-rules.js` exports `OFFER_NAME_SUFFIX(slug)`, `offerPathRegex(slug)`, `SHARED_RESOURCE_NAMES`, `isOfferResource(resource, slug)`. Serializer, `verify-gtm-import.js`, `verify-offer-import.js` import it; both mapping docs cite it; tests keep their own literal expected names.
- D2: `scope` is internal-only. Add `scope` to `INTERNAL_KEYS` so the serializer strips it and the verifier flags any escape into an import file.
- D3: Shared base = `GA4 - Config`, `Pageview - All Pages`, plus one shared variant variable. Implementation fixes the variable name (must satisfy `NAME_SHAPE` `<Type> - <Subject>`), pins it in `SHARED_RESOURCE_NAMES`, and uses it in both mapping docs and all fixtures.
- D4: Serializer offer mode engages only when both `--offer-slug` and `--before-export` are present; without them the legacy path is byte-identical. `buildGtmImport(desiredState, path, offer?)` with `offer = { slug, beforeExport }`. Per-kind IDs start at max before-export ID of that kind + 1. Shared resource dropped when same name exists with equal normalized content; halt `SHARED_BASE_DRIFT` on same-name-different-content. Offer resource breaking the rule halts `OFFER_NAME_MISSING` / `OFFER_PATH_MISSING`. Trigger/variable references from emitted offer resources resolve against emitted set first, then retained before-export shared resources, keeping before-export IDs.
- D5: Name-keyed comparison. Shared-equality and the after-diff compare references by target resource name and ignore `fingerprint`, IDs, paths, `tagManagerUrl`, parent IDs. `verifyOfferImport(before, after, importFile, slug)` passes only when before ⊆ after unchanged (except resources the import file declares), every import resource exists after with planned definition, nothing else added/changed/deleted.
- D6: Tracking checker shape. `runOfferTrackingCheck({ baseUrl, measurementId, consentMode, offers, traceDir })`, offers as `Array<{ slug, routes, formKey, expected: Array<{ route, variant, events }> }>`. Dynamic `await import('@playwright/test')`. Matches `/g/collect` any host, parses URL plus each line of batched POST body, ignores no-`en`, aborts every collect. Headless Chromium, trace on, trace kept, no video. Visits offer route, one variant route, `/<slug>/thank-you?form=<form-key>&variant=<variant>`. Inputs: routes/formKey from `offers.yaml`, expected events + `measurement_id` from each offer's desired state, consent mode from `privacy.consent.mode`.
- D7: Consent contract. `simple_banner` accept control carries `data-consent-accept`. Checker: `none` clicks nothing, `simple_banner` clicks that marker, `external_cmp` halts `CONSENT_CMP_UNSUPPORTED`.
- D8: Landing-only rewiring. Landing blueprint: `analytics-apply-preflight` → route `offer-import-preflight` `checkpoint: true`; `analytics-apply-execute` → route `offer-import` `checkpoint: true`; new `analytics-apply-verify` (route `offer-import-verify`) before `deployment-go-live`; diagram table + Phase Contracts updated, `AAO-LAND-001` row replaced by an `offer-import-verify` row. `verification-gates.json` gains gate `offer-import-verify` for phase `analytics-apply-verify`; existing gates untouched. `verify-analytics-apply.js` passes `decision: "offer-import"` with an ok line naming `offer-import-verify` (same shape as `declined`); `verify-gtm-import.js` accepts the `offer-import` branch and runs offer rule checks. Other blueprints keep route `execute`.
- D9: Zero-API routes. The three new subroutines name no GTM/GA4 API call and write no API-shaped `outputs.json`; SKILL.md routes map + catalog rows added.
- D10: Fixtures. New `scripts/fixtures/offer-import/` holds serializer/verifier/diff fixtures; tracking checker fixtures are local two-offer HTML pages sending hand-written collect requests; consent pass fixtures gain the marker, plus one marker-missing failing fixture.
- D11: No live proof in leaf. Criterion 11 stands: first real offer walk re-records its before-export, import file, preview and after-export as the recorded pass fixture.

## Interfaces needed

- `buildGtmImport(desiredState, desiredStatePath, offer?: { slug: string; beforeExport: ContainerExport })`
- `verifyOfferImport(before, after, importFile, slug): OfferImportResult` (codes name the offending resource)
- `runOfferTrackingCheck({ baseUrl, measurementId, consentMode, offers, traceDir }): Promise<TrackingResult>`
- `offers.yaml` entry (`OfferEntry` in `reserve-offer.ts`): `slug`, `routes`, `form_entries`
- `analytics-apply-branch.json`: `decision: "offer-import"`
- Per-offer deliverables: `gtm-export-before.json`, `gtm-container-import.json`, `gtm-import-preview.png`, `gtm-export-after.json`, `offer-import-verify.json`, `offer-tracking/`

## Ordered checklist

1. `scripts/gtm-import-rules.js`: D1 exports + D2 `scope` key. (C1,2,3)
2. `scripts/fixtures/offer-import/`: desired states, before-exports, expected imports for C2 cases (first-into-empty, second-into-first, shared-ref-reuse, drifted-shared, pathless-trigger). (C2)
3. `scripts/serialize-gtm-import.js`: D4 flags, ID starts, shared drop/drift, ref resolution. (C2)
4. `scripts/verify-gtm-import.js`: C3 offer checks via rules module + new fixtures in self-test. (C3)
5. `scripts/verify-offer-import.js` (new) + fixtures: D5, seven C4 cases. (C4)
6. `_shared/subroutines/mapping/goal-to-gtm.md`: offer rule section citing rules module, D3 names, `scope`, path regex, `offer_slug`+`variant` params. (C1)
7. `subroutines/planning/generate-desired-state.md`: same rule section citing rules module. (C1)
8. `subroutines/apply/offer-import-preflight.md`, `offer-import.md`, `offer-import-verify.md` (new, D9) + `SKILL.md` routes/catalog + `verification-gates.json` new gate + `verify-analytics-apply.js` offer-import pass + its new fixture. (C5,7)
9. `advertising-landing-page.md`: D8 phases, checkpoints, `analytics-apply-verify`, diagram table, Phase Contracts rows. (C5)
10. `kit/templates/implementation-guide.md.j2`: C6 gate lines + render test showing slug. (C6)
11. `.claude/hooks/tests/analytics-config-contracts.test.ts`: landing exception in `assertApplyDefaultWiring` + C5 route/checkpoint/gate-row assertions. (C5)
12. `dev-build-astro/subroutines/analytics/consent-lifecycle.md` + `scripts/verify-consent-lifecycle.js` + fixtures: D7 marker. (C9)
13. `scripts/verify-offer-tracking.ts` (new, D6) + local two-offer fixtures covering all C10 cases. (C8,10)
14. Full gate run: C12 command set.

## Docs affected

- Agent doc `.claude/skills/_shared/subroutines/mapping/goal-to-gtm.md`: gains the offer rule section. (C1)
- Agent doc `.claude/skills/arch-create-analytics-config/subroutines/planning/generate-desired-state.md`: gains the offer rule section. (C1)
- Agent docs `.claude/skills/arch-create-analytics-config/subroutines/apply/offer-import-{preflight,import,verify}.md`: new, zero-API. (C5)
- Agent doc `.claude/skills/arch-create-analytics-config/SKILL.md`: routes map + catalog rows. (C5)
- Agent doc `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`: phases, checkpoints, gate rows. (C5)
- Agent doc `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md`: `data-consent-accept` contract. (C9)
- Human doc rendered from `kit/templates/implementation-guide.md.j2`: operator import gate lines. (C6)

## Verification (criterion → proof)

- C1: `grep -n "offer_slug\|scope"` on both mapping docs + `grep -n "gtm-import-rules" <both>` shows the cite; catches rule stated twice or uncited. Size: seconds. Rerun: any mapping-doc edit.
- C2: `node scripts/verify-gtm-import.js --self-test` (covers serializer fixtures incl. the 5 offer cases + legacy byte-identity); catches ID reuse, shared overwrite, unresolved shared refs. Size: seconds. Rerun: any serializer/rules edit.
- C3: same self-test; fails if import-file offer checks missing. Size: seconds. Rerun: verifier edit.
- C4: `node scripts/verify-offer-import.js --self-test`; catches cross-offer change, deletion, undeclared add, missing planned tag, wrong trigger ref, wrong measurement ID. Size: seconds. Rerun: diff-script edit.
- C5: `bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts` + `node scripts/verify-analytics-apply.js --self-test` + `grep -rin "gtm api\|admin api\|googleapis" <3 new subroutines>` empty; catches landing still on `execute`, missing checkpoints, API-shaped output. Size: seconds. Rerun: blueprint/skill/gate edit.
- C6: guide render test; catches missing slug in gate lines. Size: seconds. Rerun: template edit.
- C7: `offer-import-verify` self-test with each evidence file missing; catches silent pass without evidence. Size: seconds. Rerun: subroutine/gate edit.
- C8: `verify-offer-tracking.ts` self-test on local fixtures (two-offer + one-offer); catches cross-path events, missing/wrong params, wrong tid. Size: minutes (Chromium). Rerun: checker/fixture edit.
- C9: `node .claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js --self-test`; catches marker-less accept control. Size: seconds. Rerun: consent-doc/verifier edit.
- C10: same as C8; each of the 11 named cases fails/passes as specified, no form submitted. Size: minutes. Rerun: checker/fixture edit.
- C11: no command; review confirms no criterion proof depends on a real import. Size: n/a.
- C12: `bun run test:gtm-import-gate && bun run test:analytics-apply-gate && node .claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js --self-test && bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts && bun run hooks:verify && bun run contracts:verify && bun run hooks:selftest`; catches any regression. Size: minutes. Rerun: before done.

Not a slow-run leaf: no restart boundaries. Credentials: design names none by variable, brief holds none; no env check applies. Dependencies: none require ordering; `offer-walk-binding` (offer_slug frontmatter) and `offer-join-deploy` (offers.yaml schema) are already at base and read-only here.

## Open limitation (preserved)

GTM Merge-detects-conflicts-by-name is still unproven until the first real import; the preview gate (no Deleted rows, no foreign-name overwrite) plus the before/after diff contain it, and that walk re-records the pass fixture.

## Implementation notes (2026-09-30)

- N1 refines D5/D8: no separate gate script. `verify-offer-import.js` gains `--deliverable-dir <dir>` gate mode (requires `gtm-export-before.json`, `gtm-container-import.json`, `gtm-export-after.json`, `gtm-import-preview.png`; reads `offer_slug` from `analytics-apply-branch.json`; writes `offer-import-verify.json`) plus `--self-test`. The branch artifact carries `offer_slug` alongside `decision: "offer-import"`.
- N2 refines D10: fixture prefixes under `scripts/fixtures/offer-import/` are `serialize-*` (U1), `gate-*` (U2), `diff-*` (U3) so wave ownership never collides.
- N3 refines step 10/11: U7 owns only the template file and verifies with a manual format-render; U6 adds the permanent C6 guide assertions to `analytics-config-contracts.test.ts`.
- N4 refines D8: U2 (owner of `verify-gtm-import.js` in wave 2) adds `offer-import` branch acceptance; U5 touches only `verify-analytics-apply.js`.

## Repair notes, round 1 (2026-09-30, findings B-F1/F2/F3 + A-F1)

No locked decision changes; all four fill gaps inside locked scope.

- R1 (B-F1): `offer-import-preflight` runs the serializer as its final step, after the before-export checkpoint, exactly: `node scripts/serialize-gtm-import.js --desired-state {deliverable_dir}/gtm-desired-state.json --output {deliverable_dir}/gtm-container-import.json --offer-slug {offer_slug} --before-export {deliverable_dir}/gtm-export-before.json`. Preflight gains output `import_path` and drops the "already holds gtm-container-import.json" precondition (unreachable: plan-mode `write-deliverables` never writes it). Execute keeps requiring the import. Blueprint 6a + SKILL.md preflight catalog row updated. Contracts test asserts the invocation line with both flags; existing `serialize-*` fixtures already prove resulting-file-vs-before-export, so no new runtime harness.
- R2 (B-F2): `offer-import-verify` gains a tracking step after the diff gate: `bun scripts/verify-offer-tracking.ts --base-url {live_url} --offers-yaml {offers_yaml} --desired-state-dir {analytics_config_dir} --analytics-config {analytics_config_yaml} --out {deliverable_dir}/offer-tracking`, halting nonzero on failure; gains output `tracking_path` (`offer-tracking.json`). Blueprint 6c actions/inputs/outputs updated. Gate script unchanged (no live-input reach from a deliverable-dir gate). Contracts test asserts the wiring. No real run in-leaf per C11.
- R3 (B-F3): in `verifyOfferImport`, import-side tag trigger references resolve against emitted import triggers first, before-export triggers second (retained shared refs); add additive `diff-shared-ref-reuse-pass` fixture built exactly as B's reproduction (after = before + import arrays).
- R4 (A-F1): `kit/contracts.md` Branch Artifact schema gains `offer-import` (+`offer_slug`), names `offer-import-preflight` as its writer, and the Decision Matrix gains the offer-import row.

## Repair notes, round 2 (2026-09-30, finding B-F1 remainder)

No locked decision changes. D4 serializer input contract unchanged; this repair supplies it.

- R5: new `scripts/prepare-offer-import.js` bridges plan output to the serializer at the preflight boundary: `prepare-offer-import.js --deliverable-dir <dir> --offer-slug <slug> --integrations <google-analytics.yaml> [--measurement-id <id>] [--public-id <id>] [--clarity-project-id <id>]`. It backs up `gtm-desired-state.json` to `gtm-desired-state.plan.json` (only if absent, reruns idempotent), then writes the prepared state in place: `measurement_id` (flag > integrations `ga4.measurement_id` > existing > halt `OFFER_IMPORT_MISSING_MEASUREMENT`), `_metadata.import_requirements` = `{applicable: true, clarity_enabled, clarity_project_id, public_id}` with public_id (flag > integrations `gtm.container_public_id` > halt `OFFER_IMPORT_MISSING_PUBLIC_ID`), clarity_enabled (analytics-config.yaml `clarity.enabled`, bool or "true"/"false" string, else desired `_metadata.clarity_enabled`, else false), clarity_project_id when enabled (flag > before-export `const - Clarity Project ID` variable value > halt `OFFER_IMPORT_MISSING_CLARITY` naming the `--clarity-project-id` operator action). Preflight runs prepare (new Step 4) before the serializer (Step 5); blueprint 6a + SKILL.md preflight outputs (`plan_backup_path`) updated. The script owns `--self-test` with `prepare-*` fixtures proving the full chain plan-output → prepare → serialize (offer flags) → gate-verify; `verify-gtm-import.js --self-test` spawns it. Contracts test asserts the preflight doc invokes the prepare script. In-place preparation keeps every existing consumer (gates, tracker) correct with zero gate changes.

## Repair notes, round 3 (2026-09-30, finding B-F4; A self-repair, last round)

- R6: `prepare-offer-import.js` syncs the `measurementId` param on every `gaawc` tag to the resolved top-level ID (mirrors the serializer's substitution), keeping planned config tags consistent with flag/integrations-resolved IDs. Genuine before-export drift detection unchanged (desired-vs-before mismatch still halts). `assertPreparedShape` pins the invariant; `verifyFlagPrecedence` now runs serialize + gate for the overridden ID (proven red without the sync: `GTM_IMPORT_SHARED_BASE_DRIFT` on `GA4 - Config`).
