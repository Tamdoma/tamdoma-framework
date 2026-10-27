# Opening map merged: satellite-copy-variety

Sources: map-A.md, map-B.md. Tags name the slots whose own map holds the line.

## Current state

- Every page kind prescribes one part order (home, about, contact, topic hub), the same on every site. (A,B)
- All 20 identity `site_reason` values start "This site exists", copied into the persona and the brief, and home and about tell the writer to state or tie to it. (A,B)
- Heading guidance is one generic line with no per-site input. (A)
- Persona `voice_seed`, `tone_of_voice`, `writing_instructions`, `temperament` never reach the writer brief (`prepare-briefs.ts:872` takes only `editorial_identity`). (A)
- Anatomy allocates routes and slugs, not editorial outlines. (A,B)
- Nav is section roots plus About, hard-coded in `chrome-copy.ts:73`, with a parser that rejects other routes (`:137`) and writer guidance repeating it (`chrome-copy-instruction.md:7`). (A,B)
- Contact slugs come from a network pool searched from the client's contact-area pages, provisioned for network-wide exclusivity (`build-pools.ts:328`, `network-plan.ts:665`, `site-draws.ts:564,762`). (A,B)
- Cross-site checks: whole-page 5-word shingle containment (`audit-core.ts:991-1001,1922`); writer `verify-network.ts:1153,1216` compares normalized sentences over About bodies and disclaimers only; `chrome-repeat.ts:29` exempts strings under four words. Nothing compares headings, openings or client-mention framing across all kinds. (A,B)
- Neighbor ownership in `issues/open/satellite-generated-design`: hub child enrichment rendering (renderer-package-cutover criterion 5), visible template-part headings judged on renders (all-kind-design-review criterion 6), no-reply removal (contact-form-copy). (B)

## Forks

- K1 source of outline variety: both pick a network-aware authoring input that gives each site its own reader purpose and per-kind direction, and both reject outline pools and rewording alone. (A,B) Differs on where it runs:
  - a new network content plan unit that sees all sites at once and writes per-site, per-kind section intents, checked by a script for cross-site distinctness (A);
  - extend the existing prep authoring step with site-specific purpose and per-kind direction carried in briefs and repair inputs, with no new runner (B).
- K2 what stays mandatory: required facts, child coverage, attribution, client-link placement and sentinels stay; order, glossary, closing heading and sitemap presentation order go. Hubs explain how children differ from supplied facts only. (A,B)
- K3 self-reference: rewrite the 20 `site_reason` values as neutral purpose statements with no shared frame, and instructions use the meaning, not the sentence. (A,B)
- K-voice: wire the persona voice fields into the brief and instructions. (A; B silent)
- K4 nav: per-site ordered route selections validated against the sitemap, truthful labels, renderer-owned bindings, site-wide discoverability kept. (A,B) B adds: align with the package cutover, do not touch frozen pooled bundles, do not force every item count to differ.
- K5 contact naming: differs.
  - Plan names each site's contact page in its voice, distinct across the network; pool removed (A).
  - Conventional `/contact/` and "Contact" for new plans; exclusivity and the discovery requirement removed; deployed routes kept (B).
- K6 cross-site check: differs.
  - Deterministic gate: a normalized heading on two or more sites fails, a 4-plus-word phrase on three or more sites fails unless made of allowed terms; route to `paragraphs` repair, one repair then operator block (A).
  - Scripts collect precise repeat evidence (headings, openings, client-mention passages, outline) across all kinds, a model judges framing and token synonyms against one writer/checker rule; conventional labels and subject terms are not automatic fails; repair targets the affected site, not read-only peers (B).
  - Both keep whole-page containment for its existing purpose. (A,B)
- K7 part names printed as headings: deterministic writer-side check against the kind's part labels (A); already owned on renders by all-kind-design-review criterion 6 (B).

## Practitioner and primary sources

- NN/g, Raluca Budiu, Information Scent: accurate labels and link descriptions; supports truthful contact and nav names. (B)
- W3C WCAG 2.2 Headings and Labels, G91 link purpose: descriptive headings, consistent headings allowed. (B)
- Convergence of parallel model sessions given the same prompt; one planner seeing the whole set spreads them (same finding as the design chart). (A)

## Pitfalls

- P1 new named variants become a catalog → no closed inventories. (A,B)
- P2 superficial synonyms pass → compare purpose, section function and framing (B); normalized heading rule (A).
- P3 uniqueness invents claims → factual boundaries and child checks stay. (A,B)
- P4 replanning renames deployed pages → existing snapshots stay authoritative; fresh plan and update both proven. (A,B)
- P5 copy and visual repair fight → authored Markdown versus package template ownership declared. (B)
- P6 false fails on niche vocabulary → allowed terms (A); model judgment of conventional repetition (B).
- P7 two rulebooks between plan, brief and check → one schema module. (A)
- P8 repair loop → one repair per page then operator block. (A)

## Split

- A: content plan (K1, K-voice, K3, K4, K5) + cross-site copy check (K6, K7), independent.
- B: L1 editorial briefs and flexible writing; L2 contact naming; L3 nav composition (after the package cutover); L4 network copy verification (after L1 and L3).

## Where slots differ

- K1 new plan unit (A) vs extended prep step (B).
- K5 voiced distinct contact names (A) vs conventional `/contact/` (B).
- K6 deterministic gate (A) vs evidence plus model judgment (B).
- K7 writer-side script check (A) vs owned by the rendered review (B).
- K-voice raised by A only.
- Split: two leaves (A) vs four with L3 after the package cutover and L4 after L1 and L3 (B).
