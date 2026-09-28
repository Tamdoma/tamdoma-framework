# about-facts: C

Read 2026-09-28, framework main. Paths under `.claude/skills/` unless stated.

## 1. Options

O1. Operator supplies real publisher facts per site. Good: nothing invented. Bad: this is the workaround #82 reports, ten hand-written stories per network, and it does not scale.

O2. The persona generator draws an author identity per site from pools, unique within the network. Fields: narrator form (solo, pair, small team, no self-talk), why the site exists, non-medical background, disclaimer stance. Good: deterministic, automatic, checkable. Bad: a fabricated biography, and in a health niche a fabricated patient experience is a health claim.

O3. O2 with a non-biography rule. The generated identity is an editorial stance, not a person. Narrator form and site reason are drawn from pools. Background is an enum of relationships to the topic (reader who researched, local writer, editor) with no named people, no credentials, no dates and no treatment claims. Real facts (legal publisher, contact route) stay operator-supplied and shared by the contact-route fork. Good: unique stories without a fake person. Bad: pools must be large enough for the biggest network.

Recommend O3.

## 2. Mechanism

Generation. `arch-define-entity/scripts/generate-persona.ts:384-393` builds the persona from `deterministicSeed` with `pick` (`:430-432`). Add `author_identity` drawn from `arch-define-entity/data/author-pools.json` with the same seed and labels. `data/persona.schema.json` has `additionalProperties: false` and `_schema_version` const `1.0.0`, so it moves to 1.1.0. `persona_id` (`:340-349`) excludes the new fields, so ids do not change.

Uniqueness. `arch-plan-satellite-network/scripts/network-plan.ts:541` pushes each peer's archetype cell into `blacklist` and `:568` pushes each new site's cell, so archetype cells are already unique per network including read-only peers. Extend the blacklist with the used identity tuples and reject a draw that repeats one, halting like `all_cells_blacklisted` (`generate-persona.ts:453-455`) when the pools run out. The pool product must exceed the largest allowed network size.

Writer input. `write-satellite-content/scripts/prepare-briefs.ts:193,207` reads the whole persona into site inputs, and `write-satellite-content/SKILL.md:122` `prep/persona-prompt-fragment` turns persona fields into prompt text. The fragment gains the identity fields. `page-kind-about.md:20` grounds `founding-story` in `author_identity`, `:22` derives `team-snippet` from narrator form, and the required sections at `:11` vary by narrator form, since "no self-talk" cannot write a founding story. No page-kind file carries any disclaimer instruction (`grep -rn -i "disclaim|clinician|medical advice" write-satellite-content/subroutines` found nothing), which is why every writer invented the same safe line. Add one instruction: a disclaimer is one sentence phrased from `disclaimer_stance`, in the narrator form.

Repeat check. `test-audit-satellite-network/scripts/audit-core.ts:744-748` hashes 5-word shingles per page, `:750-753` drops shingles shared by every page of a site, and `:1469` compares pairwise containment against `cross_site_content_overlap_threshold`. "One person." is three words and never trips it, and page-level containment hides one repeated sentence. Add a pre-build check in `write-satellite-content/scripts/verify-network.ts` (it already reads every site's persona at `:257-258`): normalized sentences from `about` pages and every sentence in the disclaimer position, compared across sites. Any sentence on two sites halts naming both sites and the sentence. Also assert each site's `author_identity` tuple is unique.

## 3. Pitfalls

P1. Google's helpful content guidance asks "Is it self-evident to your visitors who authored your content?" and whether bylines "lead to further information about the author" (developers.google.com/search/docs/fundamentals/creating-helpful-content, last updated 2025-12-10, accessed 2026-09-28). It rewards author background, which is why O2 is tempting and why a fake credential is the worst outcome. O3 keeps background as a relationship, never a qualification.
P2. Pools repeat across networks in the same niche. The seed differs per network config hash, so draws differ, but the pool sentences do not. The writer must phrase, never copy, and the pool entries must stay short cues.
P3. Existing networks hold 1.0.0 personas. Read-only peers are never regenerated (`network-plan.ts:541`), so the validator must accept 1.0.0 for peers or the blacklist read halts.
P4. `proper_noun_allowlist` (`page-kind-about.md:16`) stays operator-owned. The generated identity never adds a name to it.
P5. I searched only the Google page above. I found no primary source on how search engines treat pseudonymous or team narrators.

## 4. Contact route

Narrator form decides the contact page voice ("write to me" versus "reach the editors") and can key the per-site field set and layout #83 asks for, so the contact leaf should read `author_identity` rather than invent its own variation. The contact route is the one real publisher fact on the site. It must never name a person the identity invented, and under narrator form "no self-talk" the About page can point to the contact route in place of a story.
