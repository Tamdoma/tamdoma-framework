# Contact form draw fits the contact copy (#866)

## Question

Q1. Which contact field profiles may a satellite site draw, given 5 of 16 have no `message` field, profiles are unique per site, and `package.size` reaches 15?

### Carries

- Signposts 4a (fix at the producer), 5a (fit limits variety), 2a (one home per fact, new walks only, no migration code), 3a (re-decide earlier rejections on their reason).
- Operator 2026-10-03 (`issues/chart/verify-gate/forks/satellite-size.md` Taken): sizes 5/10/15, allocation without reuse, 8 profiles x 2 layouts = 16 pairs; "1c reuse pairs" foreclosed.
- A's autopilot pick 2026-10-28 (`issues/chart/satellite-sameness/forks/sameness-rules.md` item 6, #469): distinct field set per site.

## Findings

- Merged notes: slots/map-merged.md (M3, M4, M5, fork 1). Rebuttals: slots/map-rebuttal-B.md R1, R3, slots/map-rebuttal-C.md 1, 2.
- Tier better-than-training, framework main 5351fc6f3f, 2026-11-24: `satellite-vocabulary.ts` `CONTACT_FIELD_PROFILES` (16; no `message` in `callback`, `commercial`, `split_basic`, `split_callback`, `email_only`), `contactPairs()`; `site-draws.ts` `drawContactPair` (blacklists by `field_profile`), `previewSiteDraws` and `network-plan.ts` halt `CONTACT_PAIRS_EXHAUSTED` when sites exceed `CONTACT_FIELD_PROFILES.length`; `recordedContactPair ?? drawContactPair` replays recorded pairs; `checkContactForm` and `design-prep.ts` resolve by id from the catalog (B).
- Consumer evidence (B, read from the consumer branch, nothing copied): all 10 contact pages invite a typed question.
- Correction (B R1, C 1): distinct field sets per site are A's #469 autopilot pick, not operator words; the operator allowed a field set shared across the two layouts.
- Cost of 1a (B R3): `checkContactForm` checks field names and required state only, not layout, so two sites sharing a field set may render the same form.
- Pitfalls: removal alone halts 15-site networks (A,B,C); appending `message` to `split_basic`/`email_only` duplicates `split_message`/`compact` (C); `generate-sitemap.ts` falls back to `contactPairs()[0]` (B P4).

## Taken

A's pick under full autopilot, 2026-11-24, not operator words.

1a: the drawable pool is the profiles whose fields include `message`, computed from the fields (no second list); network uniqueness excludes by `field_profile` while an unused drawable profile remains and by the `(field_profile, layout)` pair after that (11 x 2 = 22 pairs) [corrected X1]; `CONTACT_PAIRS_EXHAUSTED` in `site-draws.ts` and `network-plan.ts` compares sites with the drawable pair count; the 5 no-message profiles stay in `CONTACT_FIELD_PROFILES` so recorded pairs and built sites resolve; no renderer version change; the writer brief is unchanged.

Reason: signpost 5a (fit limits variety) and removing over adding: no new profiles, no frozen renderer, no ordering against #867. The operator's 2026-10-03 answer allows a field set shared across layouts; the #469 distinct-field-set pick is re-decided under 3a because fit now limits variety.

Binding avoidance: pool derived from fields, so a future no-message profile is never drawable; guard counts drawable pairs; old ids stay resolvable (no migration code, 2a).

Rejected: 1b five new message profiles with distinct field sets (frozen renderer version, collides with #867's version); 1c writer sees the fields (brief schema and recordings change, mismatch stays possible, clashes with form-silence #440).

Standing dissent: B and C preferred distinct field sets before the R1 correction; B R3's same-looking-forms cost stands as recorded.

### Final-shape check 2026-11-24 (slots/final-check-B.md, slots/final-check-C.md), A's pick

- X1 (B) accepted: pair-only uniqueness would share field sets on about 44% of 5-site and 98% of 10-site networks. Corrected above: profiles stay unique until all 11 are used, so only networks above 11 sites share a field set, in the other layout. B R3's cost now applies only above 11 sites.
- C 1 accepted: one drawable-pair helper in `satellite-vocabulary.ts` feeds `drawContactPair`, `peerDrawState`, `previewSiteDraws` reservations and blacklist, both `CONTACT_PAIRS_EXHAUSTED` guards, and the `generate-sitemap.ts` `buildPages` fallback. No second list of drawable pairs (2a).
- Tier better-than-training, framework main 5351fc6f3f, 2026-11-24. Charting observation: `bun test site-draws-preview.test.ts network-plan.test.ts` 133 pass, 0 fail (existing behavior baseline, not the new rule).

- Leaf review (slots/leaf-review-B.md V2-V3, slots/leaf-review-C.md 1) accepted: `site-package-render.ts` resolves by id and never reads `layout`; `network-text` never resolves the pair; `plumbing-plan-baseline.json` is re-derived from the real `runPlan`, and whether the fixture network draws fresh stays open for the plan.
- Leaf review 2 (slots/leaf-review-2-B.md W1, slots/leaf-review-2-C.md 1) accepted: the baseline is re-recorded by the capture its `_note` names, as three earlier leaves did; no new writer.
