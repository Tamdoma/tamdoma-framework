# voice-voc Q1: proposed final shape (A draft for one focused check)

Operator 2026-10-07, verbatim: "1a - Yes, this should be done as a subphase inside of the infogathering phase for all types of websites that are in the website workspace. We are doing this for all types of websites, not just the local website. What needs to be done is we need to do a form of actual research online in places like forums, Reddit, etc. where there is user-generated content. And if it's local in a particular local area, but don't focus on that, focus on the actual intent. f local, then local. If not local, then places where target customers gather. If needed, we can also use APIs like Data for SEO API to scrape the content. We can also get a lot from reviews, either from clients reviews or from the competitive reviews, and then we can classify all of that according to Joanna's strategy into different types of messages."

## Live surface (A, inspected)
- info-gathering is `skill: manual`, `actor: user`, `checkpoint: true` in local-business-website.md:15-18, national-brand-website.md:14, ecommerce-website.md:14. technical-seo-fix.md has no info-gathering and writes no copy (phases :11-32).
- user-phase-gate (hooks/infrastructure/enforcement/rules/user-phase-gate.ts:1-14) blocks Skill spawns while the current phase actor is user. A skill cannot run inside info-gathering as it is.
- business-write-gate (hooks/validation/business-write-gate.ts:229-248, 265) opens business-folder writes only in info-gathering and project-init. A later skill phase cannot write the shared folder today.
- The existing attach pattern is `extension_points: after_phase: info-gathering` (journey-strategy-buildout, local-business-website.md:260-263, :550). It is optional, this step is not.
- `_shared/libraries/r0-intel-method/voc-mining.md` already holds sources and categories (pains, outcomes, objections, social-trust vocabulary, trigger moments, vocabulary, emotional register).
- Landing has its own info-gathering (advertising-landing-page.md:18, user). Pitch has none (client-pitch-presentation.md:10-38).
- DataForSEO: no reference anywhere in the framework.

## Proposed shape
1. Phase. A new core skill phase `info-gathering-voc` directly after `info-gathering` in LBW, NBW and ECOM, before `information-architecture`. "Subphase inside info-gathering" is realized as the next phase because a user phase cannot run a skill (user-phase-gate) and mixing actors in one phase breaks the actor model. checkpoint false. IA's checkpoint is the next operator stop. Phase indexes, PCC handoff rows (LBW/NBW/ECOM-002 now leave from info-gathering-voc) and pinned index tests move with it.
2. Skill. One new skill (name proposal `write-research-voc`, catalog count 88 to 89). It reads the business folder (offer, audience, service area, competitors), decides intent (local or not), researches, and writes one file.
3. Write permission. business-write-gate allows the phase `info-gathering-voc` to write exactly `/.spec/shared/business/voc/research.md`, nothing else. `customers/testimonials.md` stays owner-supplied in info-gathering.
4. Sources by intent. Local intent: the client's and local competitors' public reviews, local communities. Not local: where target customers gather (Reddit, niche forums, Q&A, app stores, Amazon, Trustpilot), competitor reviews with 3-star reviews first. Source list lives once, in voc-mining.md, referenced not copied.
5. Classification. Copyhackers review-mining buckets (copyhackers.com/how-to-do-rapid-fire-review-mining, /write-copy-amazon-review-mining, /ai-prompt/use-ai-to-analyze-research, read 2026-10-07): pains and problem, desired outcomes, what else they tried, triggers to buy, objections and anxieties, plus exact "sticky" phrases. voc-mining.md gains "what else they tried" and names Wiebe as the bucket source. Each entry: verbatim quote, source URL, retrieval date, source tag (client, competitor, market), bucket.
6. Reuse. One pass per client (agreed). The phase reuses an existing research.md unless the offer or audience changed or the operator asks for a refresh.
7. Consumers. business-data-discovery.md lists `voc/research.md`. Website, landing and pitch writers read it whole. Landing inference paths stay deleted (agreed).
8. DataForSEO. Its Reviews API covers Google, Trustpilot, Tripadvisor, app stores and Amazon reviews (dataforseo.com/apis/reviews-api, read 2026-10-07). It does not cover Reddit or forum threads. Claim to verify: plain web fetch cannot reliably read Google Business Profile reviews. If true, DataForSEO is the reliable path for local reviews, and needs an operator key on the needs sheet plus a real proof call. Optional use means two modes, so the round asks whether v1 includes it.

## Open for the operator (new, from this mechanism)
- Landing: add the same phase after landing info-gathering (reuses research.md when fresh), or landing only reads it when present?
- DataForSEO in v1 for reviews, or web research only?
