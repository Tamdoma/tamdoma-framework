# Opening map, slot A

## Live facts

- The homepage hero is code: `heroModule()` prints `source.title` as the h1 and wraps text in `bg-surface-card` when a background photo exists (`dev-render-satellite/scripts/render-page.ts:280-327`). Four hero variants, one per site, drawn by hash (`scripts/variant-assignment.ts:331-359`).
- Five fixed slots with 4/4/2/4/4 variants (`render-page.ts:22-28`, `modules.json`). Profiles set fonts, scale, spacing, radius, surface rhythm, hero padding, and hold no colour (`profiles.json`).
- Palette is already per site, but hash-derived, not designed: `generateSatelliteTokens(persona)` hashes `persona_id` into hues and saturations (`design-create-design-system/scripts/generate-satellite-tokens.ts:263-300`), written to `05-design-system/tokens.yaml` (`dev-render-satellite/scripts/site-dist.ts:738-742`). Contrast halts at build (`scripts/tokens-css.ts:5-6`).
- Home body copy is written by the content lane (`write-satellite-content/SKILL.md:80`, `targeted/page-kind-home`). No headline field exists. The h1 is the sitemap title.
- Version pinning: upgrade intent, then prior `build-record.json` version, then current (`scripts/render-sites.ts:149-165`). Frozen bundles under `renderers/<v>/` (`scripts/freeze-renderer.ts:1-12`).
- The audit already compares sites pairwise: `network-dom-structural-pairwise` with `dom_structural_similarity_threshold`, and `network-design-system-uniqueness` (`test-audit-satellite-network/SKILL.md:55-68`).
- Blueprint order: content phases 4-8, photo gate 9, build 10, rendered review 11-13 (`.claude/workspaces/seo/blueprints/satellite-network-v2.md:11-84`). No design phase exists for satellites.
- design-create-mockup has no satellite consumer. Its output is HTML variants for a client to pick from (`design-create-mockup/SKILL.md:117-120`).

## Forks

K1. What form the saved design takes. This fork reshapes all others.
- O1. Model writes a structured design spec (sections chosen from an open list, layout and palette values, headline). Code renders it. Upgrades and audits keep working. Breaks later: variety is capped by what the renderer can print, which drifts back toward a template and conflicts with the 2026-09-23 lock.
- O2. Model writes the homepage HTML and CSS itself. The file is saved with the site and the renderer only fills content and chrome around it. Most variety. Breaks later: renderer fixes (contrast aliases, image priority, menu toggle from satellite-renderer-1-10-3) never reach these homepages, every audit rule must run on free HTML, and one model's habits can repeat across sites, which is itself a footprint.
- O3. Model writes per-site CSS and a section layout over semantic content blocks the renderer emits. The renderer keeps the markup contract (headings, images, links, a11y), the model owns look and composition. Breaks later: needs a stable block contract, and a block the renderer later adds has no style until the design is refreshed.
- A recommends O3. It gives large visual difference while the renderer still owns correctness, so fixes and the Lighthouse and contrast gates keep applying. Cost: designing the block contract.

K2. Where the design step lives.
- O1. New satellite design phase between content-verify and photo gate, one model unit per site, batched like content-writing.
- O2. Inside dev-render-satellite build. Mixes a paid model step into a deterministic renderer.
- O3. Reuse design-create-mockup. Its job is client choice among variants, not one saved design per site.
- A recommends O1.

K3. How variety across a network is made, not just hoped for.
- O1. Each site's unit sees the designs already made for sibling sites and must differ. Sequential, slower.
- O2. Parallel units each get a different seeded direction (style family, layout idea) handed from a network-level step, then the existing pairwise check measures the result.
- O3. Parallel blind units, check after. Parallel model runs with the same brief tend to converge, so this fails often.
- A recommends O2 with a halt-and-redo on the pairwise check. It keeps parallel speed and gives a measurable gate.

K4. What the model decides.
- Headline: the content lane already writes home copy, so the headline belongs there as a field, not in the design step.
- Palette: replace the hash palette with the model's choice, contrast-checked by the existing halt. Or keep the hash as a seed only.
- Fonts and spacing: model picks freely, or picks from the existing profiles. Free fonts mean new @fontsource packages per site.
- Sections beyond slots: which sections the homepage shows, limited to content that exists.

K5. Reproduce and upgrade.
- The saved design is an input pinned with the site, read on every re-render. A renderer upgrade must render the same design. Under O3 a design names its block contract version.
- Old networks: sites without a saved design keep the slot homepage on their pinned renderer. Opting in goes through `renderer_upgrade`.

## Practitioner questions

- Does Google treat sibling sites with shared markup as a network? Shared class names like `text-role-heading` on every site is a markup footprint that O3 should vary too. Outside source not searched yet.
- What is the cost and time per site for one design unit? Unknown until a paid probe.

## Pitfalls

- P1. Model output that fails contrast or the Lighthouse floor. Removed by keeping those gates on the rendered page, which O3 does.
- P2. Same model, same look. Removed by K3 O2 seeded directions plus the pairwise gate.
- P3. Design that drifts on re-render. Removed by saving the design file and never calling the model during render.
- P4. A paid model proof needs an operator-approved grant before it runs.

## Fog

- Whether inner pages also get the design, or only the homepage. #366 names the homepage.
- What the pairwise threshold should be for designed homepages.
