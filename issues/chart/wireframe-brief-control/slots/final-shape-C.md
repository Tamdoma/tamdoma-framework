# Final-shape check: wireframe-brief-control (slot C)

## forks/section-brief.md (#713)
- **Point 1:** holds.
- **Point 2 — defect (imprecise overrides guidance):** `wireframe.ts:222-224` (`OVERRIDES`, HEAD 2026-11-19) accepts only `required_sections`, `prohibited_sections`, `required_topics`, `prohibited_topics` (strict keys). Writing `"so a fix meant to outlast a re-pool belongs in the operator's overrides.yaml"` in `targeted/apply-change.md` without stating that `overrides.yaml` holds only topic/section rules (no `resolution_brief` key) invites an operator or agent to put a `resolution_brief` key there and hit `WIREFRAME_INVALID`. Specify `"as required_topics or section/topic bans"` in `apply-change.md`.
- **Point 3:** holds.
- **Point 4:** holds.

## forks/claim-hosting.md (#712)
- **Point 1 — defect (wrong prep-categories reference):** `"the same categories the route's prep reads"` matches neither prep (HEAD 2026-11-19): `arch-create-wireframe/scripts/plan-units.ts:34-35,74` reads only `facts/{market,gbp-profiles,services,trust}.yaml` and offering slugs (never `business/info.md`, `services/*.md` prose, `locations/*/info.md`, or `policies/`); `write-content/subroutines/prep/extract-unit-specs.md` Step 2 (`:171-199`) omits `facts/trust.yaml` and ecommerce `policies/` (`fixtures/ia-spine/ecommerce/business/policies/shipping.md`) and HALTs when `team/overview.md` is absent — yet `fixtures/ia-spine/buffalo/business/` has neither `business/info.md` nor `team/overview.md` (checked 2026-11-19). **Consequence:** following either prep misses `facts/trust.yaml`/`policies/` or `business/info.md`/`services/*.md`, or halts on the Buffalo fixture. **Fix:** name the exact optional-when-absent record files `pool-stems` reads per scope (facts, business info, offerings, locations/policies, team), explicitly excluding non-record files (`voc/`, `brand/voice.md`) per #722 T4.
- **Point 2 — defect (contradictory checklist/contract still demands "first-sentence answer"):** `patterns/topic-card.md:51` (`Card Shape`), `patterns/topic-card.md:70` (`Validation`: `"- [ ] Every resolution_brief opens with the first-sentence answer"`), and `kit/contracts.md:123` (§Card) all enforce the same rule (HEAD 2026-11-19). **Consequence:** updating only `topic-card` step 5 leaves the unit's own Validation checklist and `kit/contracts.md` contradicting step 5, inviting batch workers to keep emitting first-person business answers. **Fix:** update `topic-card.md` Card Shape + Validation and `kit/contracts.md` §Card in the same point.
- **Point 3:** holds.
- **Point 4:** holds.
- **Point 5 — defect (unverified/conflicting-record clause is not exercised by the three `ia-spine` fixtures):** Verified 2026-11-19: `fixtures/ia-spine/buffalo/business/` has no `business/info.md`; `fixtures/ia-spine/national/business/business/info.md` and `fixtures/ia-spine/ecommerce/business/business/info.md` hold only verified `## Facts` bullets (no `## Unverified claims` or conflicting entries). **Consequence:** Point 1's clause `"A record that lists the claim as unverified or conflicting does not back it"` is completely untested by `capture-wireframes.ts` on `{buffalo, national, ecommerce}`. **Fix:** either list `"unverified/conflicting record entries"` under Point 5's `"what stays unproven"`, or add a synthetic-record proof case with an `## Unverified claims` section.
- **Point 6:** holds.

## forks/upstream-items.md
- **All points (U1-U5):** holds.

## forks/seed-decision-714.md (`## Findings, charting 2026-11-19`)
- **All points:** holds.
