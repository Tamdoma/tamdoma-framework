# Leaf review, slot B: native-ads-tags

Read on main at 32ad6d738d. `S` = `.claude/skills/arch-create-analytics-config`. Seven disagreements. The grant and the readiness inputs cover every live operation the criteria need.

## D1. design.md lacks the two fork decisions

- Evidence: under `### Native tags shape` and `### Ads Google tag`, the text after `#### Taken` is each fork's `### Carries` list, not its `## Taken`. Q1 to Q8, the create order, the one AW config-tag rule and the P10 remedy have no home. Rule: `shapes.md` `## Leaf files`, "each applicable binding decision, retaining heading, answer, reason and foreclosed alternatives".
- Replacement: under each heading, the whole `## Taken` of `forks/native-shape.md` and of `forks/ads-google-tag.md`, copied verbatim.

## D2. Criterion 2 cannot pass

- Evidence: `runApply` in `S/scripts/apply-gtm-api.ts` picks `readback-only` when the live version is ours and matches (`liveId !== null && ours(live.json)`), and then skips `build` and `publish`. An unchanged second run publishes nothing and never deletes or re-creates a tag.
- Replacement: "2. A second run on the same container, after one placeholder label is changed in the record and the import rebuilt, reports run `built` and publishes a new version with `readback.matched: true`. The live version holds exactly one `dest_aw` for the AW ID, the new label on its `awct`, and no tag with the old label. A third run with no change reports `readback-only` with `readback.matched: true`."

## D3. Criterion 8 cannot be met inside the owned surfaces

- Evidence: `S/subroutines/prep/load-handoff.md` Step 6b halts `ADS_METHOD_MISSING` when `method not in ["ga4_import", "none"]`. `S/subroutines/prep/analyze-requirements.md` Step 6 raises `ADS_CONSENT_MISSING` for `ga4_import` only, though the brief says native needs `advertising: on`. `S/subroutines/output/security-hints.md` `## Input` has no `google_ads` row. `S/subroutines/apply/execute-run.md` and `S/kit/contracts.md` `### CSP Contributions` describe the outputs and origins. None is owned.
- Replacement, add to Owned surfaces: "`subroutines/prep/load-handoff.md` Step 6b and its halt row: accept `native_tags`, require `conversion_id` `AW-<digits>`, both labels and `source`. `subroutines/prep/analyze-requirements.md` Step 6: `ADS_CONSENT_MISSING` also for `native_tags`. `subroutines/output/security-hints.md` `## Input`: `google_ads` from load-handoff. `subroutines/apply/execute-run.md`: the native `outputs.json` shape and the new halts. `kit/contracts.md` `### CSP Contributions`: the gated Ads origins."
- Replacement, criterion 8 opening: "The advertising-landing-page blueprint, `load-handoff.md`, `analyze-requirements.md`, `execute-run.md`, `declined-import.md` and `google-oauth.md` name `native_tags` ...". Add to What: "`load-handoff.md` validates the native record and `analyze-requirements.md` halts `ADS_CONSENT_MISSING` for `native_tags` without `advertising: on`."

## D4. Criteria 4 and 7 name proofs that do not exist

- Evidence: the desired state and the CSP contributions are written by an agent following `generate-desired-state.md` and `security-hints.md`. No script builds either. `S/test/` and `S/scripts/` hold only static desired-state fixtures, and `serialize-gtm-import.js` passes tags through. The design's "desired-state and import builders" and "the CSP contribution output" are not test boundaries, and "the planning step's kit output check" names a check that does not exist. Rule: standing-design, "a model writer's instructions state the checker's rule".
- Replacement, criterion 4: "Before any write, the apply halts with a named error when a `native_tags` record meets an import file that lacks the `dest_aw`, either `awct` or the `gclidw`, or whose `awct` fires on a trigger other than its event's `gaawe` tag's trigger, and when a `ga4_import` or `none` record meets an import file holding any `dest_aw`, `awct` or `gclidw`. The planning step states this rule and halts on a label whose event has no goal, naming the event. The desired state used for criterion 1 is produced by running that step as written."
- Replacement, criterion 5 first clause: "an import file whose Ads tag values (AW ID, digits, labels) disagree with the record".
- Replacement, criterion 7: "`security-hints.md` holds a step gated on `google_ads.method == native_tags` that lists exactly the Ads origins in What per directive. The contributions written for the criterion 1 record hold those items and none for a `ga4_import` or `none` record, read by the reviewing seat from the implementation report."
- Replacement, Standing design first bullet: "Criteria 3, 4, 5 and 6 are proven by the skill's own bun tests at the real boundary each rule lives in (the `googleAdsSchema` parse, `build`'s pre-write checks against a stub `GoogleClient`, `contentDiff` on a stored-version fixture). Criteria 7 and 8 and the planning step are model-written text with no script checker: the reviewing seat reads them, and criterion 1's run shows the planning step's output passes the pre-write check." Last bullet: "the record-to-tag rule is one function in the pre-write check, and the planning step's text states it."

## D5. Two "Open for the plan" items are already decided

- Create order. Evidence: `forks/ads-google-tag.md` `## Taken`, "by explicit order in `build`, not name sorting". `sortedResources` in `S/scripts/serialize-gtm-import.js` sorts tags by name, and that script is not owned.
  Replacement: "Create order: `build` posts tags whose type is in `CONFIG_TAG_LABEL` first, then the rest in file order. The import file's order is not relied on. Whether the console adds a `dest_aw` on manual import stays unproven."
- `ad_tags`. Evidence: signpost 4a and `slots/map-merged.md` `## Agreed` ("`ADS_CONSENT_MISSING` widens to native"). `ad_signals` from `advertising: on` already makes `consent_required` true (`analyze-requirements.md` Step 2).
  Replacement: "`native_tags` does not set `ad_tags`. `analyze-requirements.md` Step 6 halts `ADS_CONSENT_MISSING` for `native_tags` without `advertising: on`."

## D6. The gclidw shape in Interfaces is not the probed shape

- Evidence: `validateTagShape` in `S/scripts/verify-gtm-import.js` refuses a tag without `parameter[]`, so the import must hold `parameter: []`. P3 (`direct/check-probe-ads-tags-...log`, `gclidw_stored`) sent no `parameter` key.
- Replacement, Interfaces: "`Conversion Linker` (`gclidw`, `parameter: []`, trigger `all_pages`)". Replacement, readiness proof 1 `limits`: add "gclidw sent with no parameter key, not `parameter: []`; criterion 1 is the first live proof of the empty array".

## D7. Criterion 1 rests on an apply path no proof reached

- Evidence: the first apply on a never-published container (`versions:live` 404, `previous: null`) is covered only by the stub in `S/test/apply-gtm-api.test.ts` (the fake's 404 branch). Proof 4 published version 10 over 9, and proofs 1 and 2 state "not through apply-gtm-api.ts". Rule: `shapes.md` `## Preflight and validation`, the key-part refusal.
- Replacement: either one charting probe that runs the current `apply-gtm-api.ts` with a `none` record on a disposable container and property and records `run: built` with `readback.matched: true`, or a criterion 1 opening that names the property: "On a never-published container, a real `apply-gtm-api.ts` run ...", with design text saying no smaller test proves the fresh-container path live.
