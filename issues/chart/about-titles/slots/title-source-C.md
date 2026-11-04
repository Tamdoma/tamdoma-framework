# Slot C notes: about title source

## Pick

Source the about `display_title` from the persona's editorial identity: add an `about_title` field to each record in `editorial-identities.json`, and have generate-sitemap use `persona.editorial_identity.about_title` for the about page instead of `titleize(rawSlug)`, falling back to `titleize` for personas that predate the field.

Reason: display_title is committed inside the per-site sitemap at network-plan, before any step that writes free per-site text (homepage directions, editorial-direction/section_intents, chrome copy all run later). Every pre-sitemap producer is a deterministic script except the pool-observations session, and that session is contract-bound to sourced values, which the failed proof showed about titles cannot satisfy. The identity record is already a unique, network-allocated, persona-bound text unit: network-plan refuses more sites than identities (assertIdentityPoolFits), reserves peer identity ids, blacklists drawn ids per site, and retries collisions, so about titles inherit cross-site uniqueness inside the network with zero new allocation machinery. It is also the honest source: the identity is the about page's subject.

Cost: no model call and no recording. Hand-author ~20 non-formulaic titles (one per identity), extend persona.schema.json's editorial_identity (version bump decision for kept 1.0.0/1.1.0 personas), one line in generate-sitemap, plus a uniqueness/non-formula check on the new field. Frozen plans untouched: old personas keep titleize.

## Rejected

- Researched about-title pool group (prior pick): proof 2026-11-03 shows real titles converge to "About Us"/"About <Name>"; research reproduces the formula it was meant to escape.
- Composed (unsourced) titles in pool observations: search-pools-citations.md step 5 drops unsourced values and bans invented titles; would break the recording's evidence contract.
- Title written later (homepage directions, section intents, content model): all run after the sitemap commits display_title; deferring or rewriting it splits the IA contract and collides with the frozen-plan lock (snapshot titles + drift check). Also adds a serial phase dependency for a field that is free today.
- Bigger static title or slug pool: titles stay slug-shaped or repeat across networks; one shared framework list was already rejected.
- Formulaic derivation (About <business_name>, city, identity id, site index, truncated site_reason): banned formula or non-title; bare business_name as title duplicates nav/schema name instead of varying.

## Evidence (tier: better-than-training, all read 2026-11-03)

- display_title committed in sitemap: generate-sitemap.ts:216-218 (titleize), :591, :658-666, :702; about not a record kind (:199); slug draw is per-site count only (:599-611).
- Identity uniqueness is network-scoped and already enforced: network-plan.ts:655-659 (pool fit refusal), :642, :869, :904-919 (reserve/blacklist/retry, identity_pool_exhausted). Pool holds 20 records (editorial-identities.json).
- Persona drawn before sitemap in the same deterministic plan loop: arch-plan-satellite-network/SKILL.md:6.
- Pool entries must carry source_url, invented values dropped: search-pools-citations.md steps 3,5.
- Later text steps exist but postdate the commit: prep.md:38 (per-site editorial-direction/section_intents); design-satellite-homepage/SKILL.md:3,58 (homepage directions at design phase; check-homepage-directions reads the sitemap, so it depends on the commit).
- Proof failure: forks/title-source.md "Proof 2026-11-03".

## Pitfalls

- Persona schema is additionalProperties:false and peers may be 1.0.0 (network-plan.ts:236-240): add the field to the schema and keep the titleize fallback only where old personas legitimately occur.
- Networks over 20 sites already halt on identity fit: titles inherit that bound; fix is growing the pool, which carries its own titles.
- Two networks of one client can draw the same identity and share a title: inherent to any framework-owned deterministic source; seeded draws make same-subset collisions rare. No pipeline step avoids it without a new pre-sitemap model stage.
- Authored titles drifting formulaic would recreate the rejected pick in disguise: gate the new field with the existing smell-style checks on editorial-identities.json.

## Questions the fork does not ask

- Does one display_title edit reach every consumer the operator hand-edits (sitemap, schema name, brief title, front matter, nav)? prepare-briefs.ts:277,:939 and chrome-copy-instruction.md:5 read display_title, so likely yes, but the leaf should prove the other three are derived, not stored.
- Should uniqueness also cover rendered title/H1 and nav labels, or is sitemap display_title the single commitment point? Wayfinding issue #530 suggests nav-label repeats are already tracked separately.
