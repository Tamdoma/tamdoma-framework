# Title source, merged notes (A, B, C), 2026-11-03

## Options

- Identity title (A,C): each of the 20 records in `.claude/skills/arch-define-entity/data/editorial-identities.json` gains a hand-written `about_title`; generate-sitemap uses the persona's identity title for the about page's display_title. Uniqueness inherits the existing network-scoped identity spread (network-plan identity fit refusal, reserve, blacklist, retry; C cites network-plan.ts:655-659, :869, :904-919). No new draw. Cost: 20 strings, schema field on persona editorial_identity (persona.schema.json additionalProperties false), one generate-sitemap branch, a distinctness and non-formula check on the catalog field.
- Authored per network (B): the existing pre-plan research session (Opus) authors one about title per site as a recorded network map, applied by preview and plan without PRNG draws. Cost: paid generation in the research session, a persisted allocation, boundary validation, a fresh recording under a grant.

## Shared ground (A,B,C)

- Researched pool out (proof 2026-11-03). Wider slug pool, site numbers, `About <name>`: out. Content prep and homepage directions run after the sitemap commits display_title: out.
- Frozen plans keep recorded titles; no new PRNG draw; slugs unchanged.

## Differences

- Cross-network repetition: B: a fixed 20-title bank repeats across networks. A: the same 20 identities already repeat their site_reason, research_method and voice across networks; titles add no new shared footprint. C: same-identity collisions across two networks of one client are inherent to any framework-owned source and rare under seeded draws.
- Quality judgment: B wants agent-judged usefulness across the network (Q1); A, C: hand-authored once and reviewed in the leaf.

## New fact (A, 2026-11-03)

- The fixture network regenerates personas and sitemaps each run (test/fixture-network/README.md:44-48, per-site-persona real) and holds one recorded about page, sites/site-3/04-content/pages/our-story.md (kind about) from the recorded content weave. Any title source changes that page's model-facing input (its brief title), so either option needs a fresh write-satellite-batch re-record of that unit under a grant. B's option needs, in addition, the research-session re-record.

## Open questions

- Q1 (B): uniqueness only, or judged usefulness? Q2 (B): grandfathered frozen duplicates. Q3 (C): do schema name, brief title and front matter derive from display_title (prepare-briefs.ts:277, :939)? Q4 (A,C): thank_you and contact scope.
