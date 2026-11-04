# Slot B: title source

## 1. Pick, reason and cost

- D1. Author one about title per site as a network-wide batch in the existing `network-research` model session, after the deterministic draw is available and before fit/facts judgments freeze. Record a network-specific map keyed by site, separate from sourced research pools. This is authored interface text, not a researched business fact.
- D2. Give the author each site's previewed identity, site type, geography and niche, plus all sibling titles. Require useful about-page labels with distinct wording, no `About <name>` formula, numbering or invented business claims. Generate for this network rather than sampling a framework/client-wide fixed list.
- D3. Apply recorded titles through the shared preview and the final planner without consuming PRNG draws. The committed sitemap remains the downstream authority. Frozen pages retain their recorded titles. New pages avoid titles reserved by frozen siblings.
- Cost: additional paid Opus text generation in the existing research session, roughly one short title per site, with no extra search or per-site session. Needs one persisted allocation and boundary validation, plus a fresh recording of the changed model interaction under a covering grant. No live call was made for these notes. Real consumers must run over that recording. Exact token cost is unmeasured.

## 2. Rejected options

- O1. Researched title pool: the fork's actual search proof found only three real titles. More searches buy the common labels we are trying to escape.
- O2. Larger slug pool: changes URLs to solve a display-text problem and threatens seeded sibling redraws. Slugs already have a separate purpose and stay unchanged.
- O3. Fixed authored title bank, or archetype/persona templates: cheap but finite, repeats the same list across networks and needs allocation/capacity machinery. Deterministic personas contain no existing paid authoring call to extend.
- O4. Titles from content-prep section intents: useful editorial context, but prep already consumes the committed sitemap. Letting it rename pages adds a second title authority or requires moving editorial planning and its dependencies earlier. That is a larger pipeline change for this fork.
- O5. Titles from homepage directions: even later, and those directions explicitly concern visual design. Moving them earlier creates dependencies rather than removing them.
- O6. New standalone title-model phase: can work, but adds dispatch and session overhead when a paid model session already runs before plan commitment.
- O7. Add business names, cities or site numbers mechanically: makes strings unique without choosing better page labels. The name formula and numbering also violate the brief.

## 3. Evidence

- F1. Tier: current local source, inspected 2026-11-03. About is outside record kinds at `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:199`. Its title reaches the slug-title fallback at `:665`.
- F2. Tier: current local source, 2026-11-03. Persona generation selects seeded cells, identities and rendered names at `.claude/skills/arch-define-entity/scripts/generate-persona.ts:421`. It does not call a model.
- F3. Tier: current local source, 2026-11-03. `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:934` preserves snapshot titles and otherwise keeps the drawn title, except homepage business names at `:945`.
- F4. Tier: current local contract, 2026-11-03. `.claude/workspaces/seo/blueprints/satellite-network-v2.md:106` places research before plan, then content-prep, with homepage design much later. Prep authors section intents at `.claude/skills/write-satellite-content/subroutines/phases/prep.md:38`. Homepage directions are visual-only at `.claude/skills/design-satellite-homepage/subroutines/units/network-plan.md:36`.
- F5. Tier: current local contract, 2026-11-03. Research already performs model judgments before planning at `.claude/skills/arch-discover-providers/SKILL.md:128`, with its Opus pin at `:6`. Its sourced pool contract forbids inventions at `:160`, hence the separate authored allocation.
- F6. Tier: current local source, 2026-11-03. Preview exposes persona cells and business names at `.claude/skills/_shared/scripts/site-draws.ts:102`. Eligibility's canonical page hash includes titles at `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts:158`. Recorded networks use recorded sitemaps at `.claude/skills/_shared/scripts/site-draws.ts:170`.
- F7. Tier: recorded experiment, not independently rerun, dated 2026-11-03. `issues/chart/about-titles/forks/title-source.md:28` documents the real search and its limits. Tier: recorded regression lesson, dated 2026-10-24, `learnings/LESSONS.md:255` documents shared pool-byte drift.
- F8. Tier: existing proof contract, inspected 2026-11-03. `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md:44` describes replaying real research recordings through real consumers. Static inspection establishes feasibility, not generated-title quality.

## 4. Pitfalls and what removes them

- R1. Patch titles only in `network-plan` and eligibility becomes stale. Remove this by making preview and plan consume the same recorded allocation before page hashes/judgments freeze. Include the allocation in existing freshness validation.
- R2. A fresh redraw can rename siblings or deployed pages. Remove redraw-based title selection: reuse the recorded map, reserve kept titles, and retain snapshot precedence. Never edit shared pools or advance the slug PRNG for titles.
- R3. Unique but misleading or awkward labels can pass an equality check. The author must judge usefulness across the full network. Mechanical validation should check coverage, nonblank values and normalized duplicates, not enforce exact phrases. Proof needs an acceptable real ten-site output and a deliberately duplicated rejection through real consumers.
- R4. A model may repeat a familiar set across networks. Per-network authorship removes the shared fixed bank. It does not guarantee global uniqueness. A cross-network registry would expand this task and should not be added implicitly.
- R5. Existing frozen siblings may already duplicate titles. Preserve them rather than creating an impossible uniqueness gate. Apply the new rule to fresh allocations and reject new collisions against kept titles.

## 5. Questions missing from the fork

- Q1. Does the done-criterion require only normalized title uniqueness, or agent-judged meaningful differences too? Titles should still clearly identify an about page. Exact uniqueness alone proves little about quality.
- Q2. Confirm the migration boundary explicitly: fresh networks and newly allocated pages gain distinct titles, while frozen duplicates remain grandfathered. Otherwise the preservation lock and network-wide uniqueness contradict each other.
