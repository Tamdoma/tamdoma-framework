# Map rebuttal D: analytics-tags

Slot D, 2026-11-21, main a1021dd60b. Disagreements only. `ACC` = `.claude/skills/arch-create-analytics-config`, `DBA` = `.claude/skills/dev-build-astro`.

## Dropped

- P1. E1 as merged does not catch Korvat. The rule "every dataLayer-push goal with no builder is an open item" reads `goals[]`. On the ecommerce blueprint path `goals[]` holds no ecommerce type: Step 0b's keyword table has seven lead patterns (`ACC/subroutines/prep/analyze-requirements.md`, Step 0b), and `has_ecommerce` is computed from those goals (Step 7). The open set is empty, so an ecommerce site still gets no line saying shopping events are unbuilt. My map K3 had a second rule the merge left out: the storefront funnel is one fixed open item whenever the run is an ecommerce build. It needs a trigger with one right answer. The cheapest I see: the blueprint's `analytics-config` phase passes the existing `ecommerce_platform` input (it passes only `privacy_context_path` today, `ecommerce-website.md` phase block), and ACC writes the fixed item when that input is supplied. Tier: inspected files. Without this, the #745 leaf fixes `sign_up` and leaves the reported case silent.
- P2. Proof lines are missing from the merge. Two matter for leaf criteria. LCP is not a done-criterion: the PSI table is evidence tied to its own inputs (signpost 5a), and the leaf proves that no `gtm.js` request exists before load. The dist gate self-tests (`test:script-execution-gate`, `test:analytics-id-gate`, `test:sb-consent-lifecycle`) run under `framework:verify`, not `hooks:verify` (`package.json` `hooks:verify:core`), so a leaf whose `checks` name only `hooks:verify` does not run them.

## Misstated

- P3. System line 2 lists `custom` as a dataLayer-push type. It is one only when `custom.trigger_source` is `dataLayer` (`_shared/subroutines/mapping/goal-to-gtm.md`, Step 2a and Error Handling). This matters for the rule source below.

## Differences

- Builder column: I now agree with A. No new column. No builder exists for any dataLayer-push goal, so the open set is the push set. To meet B's parser warning and P3, read the set from `gtm-desired-state.json` triggers with `type: customEvent`, not from the Markdown table. That file is JSON the phase already writes.
- #745 builder widening: I hold "record only", with one more reason against B's click wiring. On a GTM site the container hears click goals through Click triggers (`ACC/libraries/goal-event-mapping.md`, Lead Generation table). A site push for the same click has no Custom Event trigger listening, which is the gap `issues/chart/cta-click-tracking/CHART.md:27` already records for `cta_click`. Making `gtm.md` iterate `custom_events` builds more unheard pushes. Adding Custom Event triggers beside the Click triggers double counts. Either way it needs a `goal-to-gtm.md` change, which is outside both seeds.
- `container.load`: I still pick delete, and I change where. Put it in the #745 leaf, not the #786 leaf. It is the same fault #745 fixes (ACC states something the build does not do), all three files are in ACC (`kit/config-schema.yaml`, `kit/templates/analytics-config.yaml.j2`, `subroutines/decisions/container-type.md`), and A's own reading says csp-spine asserts only `security`, so the output change owes no re-record. After #786 lands, leaving it means the config says "head" while the build loads late.
- #786 default vs election: I hold default. B's election has no evidence to choose on at plan time. The cost shows only after the container fills, which is after `development-build-verify` and after handover (blueprint phase order, `lighthouse-floor` in `DBA/verification-gates.json`). A plan author with no signal picks the stated default, so every site stays immediate and the hand fix repeats. Tier for the pick itself: practitioner (operator's account applied it on two sites), not a recorded operator decision.

## Split

- P4. The seeds can share zero files. The merge keeps `implementation-guide.md.j2` as a shared file. Move the removal of its "GTM Installation → Head Section" snippet copy and the "GTM container loading in head" checklist line into the #745 leaf: the build never reads that guide, so it is prose with no reader, which is #745's class. Then #745 is ACC only and #786 is DBA only. The guide stops carrying a loader snippet before the loader changes, so no order is needed between the two.
