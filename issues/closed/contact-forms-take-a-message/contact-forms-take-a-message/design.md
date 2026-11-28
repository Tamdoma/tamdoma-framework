# Design: contact-forms-take-a-message

## Binding decisions, verbatim

Copied from the chart `issues/chart/satellite-fit-checks/`. A's picks are A's under the operator's full-autopilot grant, never operator words.

### Signposts (issues/chart/satellite-fit-checks/forks/signposts.md, Taken)

Operator reply, door t1xr, 2026-11-24, verbatim: "1a | 2a | 3a | 4a | 5a | 6a | 6a | 8a | N1 no | n2 skip"

Question 1 of the printed round was the session mode (1a full autopilot), recorded in each chart's Mode record. Question 2 (2a) keeps the carried answers 1a, 3a, 4a, 5a (hook timeouts included) and 8a. Reading of the seventh answer, A's under full autopilot: the reply's seventh field "6a" sits in question 7's place, whose options are 7a and 7b, so A reads it as 7a (the page is the content lane's unit), the pattern of every other answer; other reading: a repeat of 6a leaving question 7 unanswered, which full autopilot would fill with A's pick 7a. Either reading gives 7a.

Session account: the session prioritizes fixing at the producer, fit over variety, verdicts bound to the text they read, page-level content state and reopening earlier rejections on new evidence; it gives up some visual variety between sites and pays research time on four reopened decisions.

Correction 2026-11-24 (A, after C, lost-stop-hook/slots/map-rebuttal-C.md 3): the Question list was numbered 2-7 while the printed round the operator answered numbered the same questions 3-8 with mode as 1 and the carried answers as 2. The list is renumbered to the printed round, so each reply field matches its question number; no answer changes.

### contact-profiles (issues/chart/satellite-fit-checks/forks/contact-profiles.md, Taken)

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

Exclusions: the chart's other forks (of contact-profiles, hover-contrast, photo-plausibility and motif-fit, every one but this leaf's) bind their own leaves only; this leaf takes none of their mechanisms.

/home/ivan/.akrogon/releases/b39da300b2be6fcfe818016f280bf8b0c228d2c7/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the drawable pool, uniqueness rule and size guard have one right answer each and are proven by the leaf's own tests at real target size with the real catalog and with a too-small pool (the group-size-dependent line). No model stage reads the draw rule itself. Tests the new rule makes false or duplicate are deleted with their reason (signpost 2a).

## Held disagreements

- not a decision, the decision stands. Against forks/contact-profiles.md Taken 1a. B and C preferred 16 distinct field sets (new message profiles) before the R1 correction showed distinct field sets were A's earlier pick, not operator words. Consequence: networks above 11 sites reuse a field set in the other layout, and `checkContactForm` does not check that the layouts render differently (B R3). State: settled by A's pick, dissent standing.

## Leaf architecture

Owned surfaces: `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts` (one drawable-pair helper computed from `CONTACT_FIELD_PROFILES` fields; `contactPairs()` keeps listing every catalog pair for resolution), `.claude/skills/_shared/scripts/site-draws.ts` (`drawContactPair`, `peerDrawState`, `previewSiteDraws` reservations and blacklist, `CONTACT_PAIRS_EXHAUSTED`), `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (`CONTACT_PAIRS_EXHAUSTED`), `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` (`buildPages` fallback), their tests (`site-draws-preview.test.ts`, `network-plan.test.ts`), `.claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json` (hashes a fresh `runPlan` draw on `fixture-network-2026-q1`, where site-4 draws `callback`), and the committed fixture-network contact briefs `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-*/04-content/briefs/contact.json` if the fixture run draws them fresh.

Interfaces: a contact pair stays `{field_profile, layout}`; the catalog keeps all 16 profiles and their ids.

Exclusions: no new profile and no renderer version change; `dev-render-satellite` is untouched. The writer brief, `page-kind-contact.md` and the form-silence rule (#440) are unchanged. `checkContactForm` keeps checking field names and required state only.

State changes and consumers: the drawn pair feeds `page-brief.ts` (passes `contact_pair` only), `design-prep.ts` and `check-site-design.ts` (resolve by id from the full catalog), `site-package-render.ts` (finds the profile by id and passes it to `validateSitePackage`; it never reads `layout`). Each resolves any catalog id, so no consumer changes. `network-text` marks `contact_pair` as not text and never resolves it. Open for the plan: whether `run-fixture-network.ts` (which imports the real `network-plan.ts` producers) replays a recorded sitemap for fixture sites 1 to 4 or draws fresh (site-4's committed contact brief names `callback`); if one does, the recordings whose model-facing input the new draw changes are re-recorded under the leaf's standing grant per lifecycle-rules' fresh-call trigger, never hand-patched.
