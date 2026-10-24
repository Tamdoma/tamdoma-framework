# Opening map, merged

Sources: `slots/map-A.md`, `slots/map-B.md`. Tags name the slots whose own map holds the line.

## Live facts

- The hero is code: `heroModule()` prints `source.title` as the h1, so "Home" is the headline (`dev-render-satellite/scripts/render-page.ts:280-327`). (A,B)
- Layout is five fixed slots with drawn variants, profiles hold type, spacing and surface and no colour (`modules.json:3`, `profiles.json:5`, `render-page.ts:22-28`). (A,B)
- Palette is per site but hash-derived from `persona_id` (`design-create-design-system/scripts/generate-satellite-tokens.ts:263-300`) and rewritten on every build (`site-dist.ts:737-742`), so a hand edit is lost. (A,B)
- Build freshness hashes tokens, content, images, assignments and chrome from a fixed key list, with no homepage artifact (`_shared/libraries/build-record.ts:79-160`). (B)
- The renderer owns head, metadata and schema (`render-page.ts:498`, `:522`). Menu behaviour comes from `chrome-plan.json` (`dev-render-satellite/SKILL.md:72`). (B)
- Home body copy is written by the content lane (`write-satellite-content/SKILL.md:80`). (A)
- `design_system_slug` is the token input hash (`test-audit-satellite-network/scripts/audit-core.ts:634`), and the DOM check compares sets of exact per-page tag-sequence hashes by Jaccard (`audit-core.ts:1005`, `:1948`). Neither measures how a page looks. (B) A cited both checks as a variety gate without reading their bodies, so B's reading stands.
- Version pin order: upgrade intent, prior `build-record.json`, current (`render-sites.ts:149-165`). Assignments halt on version mismatch (`variant-assignment.ts:252`). (A,B)
- Blueprint goes photo gate then build, with re-entry allowed at either (`satellite-network-v2.md:92`, `:99`). (A,B)
- design-create-mockup has no satellite consumer, defaults to three variants and permits motion scripts and CDN engines (`design-create-mockup/subroutines/prep/variant-planner.md:181`, `subroutines/build/variant-builder.md:137`). (A,B)
- satellite-renderer-1-10-3 owns wrapping, contrast aliases, hero image delivery, font preload, phone toggle and removing the white hero card, and leaves headline, sections, nav styling, palettes and mockup carry-through to this chart (`issues/chart/satellite-renderer-1-10-3/CHART.md:3`, `:23`). (B)

## Forks

K1. Where the design step lives.
- Dedicated satellite design phase, one model unit per site, using mockup guidance without running the three-variant workflow. (A,B)
- Placement: after the photo gate and before build, so the design sees prepared assets, with the photo-gate and build re-entry paths covered. (B) A placed it before the photo gate. A takes B's placement because the design binds to real photos.
- Rejected: anatomy (deterministic sitemap work, before copy exists), model calls inside the renderer (breaks deterministic render), the whole mockup workflow. (A,B)

K2. What the saved design is. This fork reshapes K3 to K5.
- Shared ground: the design is saved with the site, never regenerated on render, and the renderer keeps head, metadata, schema, link targets and menu mechanics. (A,B)
- O1. Model writes the homepage layout HTML and local CSS as a template with data bindings to existing content, route and asset ids, plus a small versioned manifest (palette, fonts, source hashes, pick provenance). (B)
- O2. Renderer emits a fixed set of semantic content blocks, and the model writes per-site CSS and the section order over them. (A)
- Difference: who writes body markup. O1 gives the most freedom and needs binding validation, CSS isolation and a markup contract check. O2 keeps markup correctness in code but limits composition to what the blocks allow, and the same block markup on every site is itself a shared-markup footprint. (A raised the footprint, B raised the catalog risk as R1.)
- A now recommends O1, since the operator rejected a catalog and O2's fixed block markup works against "must look different".

K3. What the model decides.
- Model: composition, section count and order, palette values, type hierarchy, spacing, image treatment, and the look of header, nav and footer. (A,B)
- Fixed under current owners: content identity, link targets, schema, forms, photo provenance, menu mechanics, client links. (B)
- Palette in the saved design is authoritative on the new path and still passes semantic contrast roles (`test-audit-satellite-network/scripts/contrast-core.ts:355`, `:368`). (A,B)
- Headline: an authored display headline separate from the page title, owned as copy and verified like copy. (A,B) Open: whether the content lane writes it or the design step writes it and copy verification checks it. (A put it in the content lane, B allows the design step under copy verification.)
- Fonts: open whether choices stay within existing delivered fonts (font manifest, `dev-render-satellite/scripts/profiles.ts:245`, `site-dist.ts:687`) or may add new font assets with recorded provenance, licence and reproducible delivery. (B, after rebuttal B1)
- CTA targets resolve the real contact slug, since anatomy allows a supplied one (`arch-differentiate-satellite-anatomy/SKILL.md:81`). (B)

K4. How variety is made and judged.
- Plan all of a network's directions together before per-site design, so parallel units do not converge. (A,B)
- Judge with desktop and phone screenshots of the rendered sites compared together by a model reviewer in the existing rendered-review lane, naming any pair that reads as the same design, then repair and recheck with unchanged peers included. Existing DOM and token checks stay as supporting evidence and are not weakened. No new numeric threshold. (B) A proposed the DOM check as the gate, and B's finding on what it measures removes that.
- A homepage change alone cannot guarantee that whole-site DOM overlap passes while inner pages stay shared. Report that scope honestly. (B, after rebuttal B2)

K5. Reproduce and upgrade.
- Ship as a fresh renderer version after satellite-renderer-1-10-3. Never patch frozen bundles. Sites without an accepted design keep the slot homepage on their pinned renderer. Opting in is explicit. (A,B)
- A later renderer upgrade keeps the saved design. An unsupported design version stops before replacing output. Renderer upgrade and redesign are separate actions. (B)
- The design artifact and its assets join build freshness through a compatible build-record version. (B)
- Proof: one untouched historical site, one migrated site, a mixed network, with historical cases compared to their real past expectations (`learnings/LESSONS.md:163`). (B)

K6. Content changes after acceptance (B's Q1).
- Bound updates may keep the saved composition. Structural input changes require renewed review. Invalid bindings or a failed composition require a bounded design update. The exact revision policy for copy, nav and photos stays open. (B, after rebuttal B3) A had no position.

K7. Cost and acceptance.
- One design per site, targeted repair after review, no creative call on unchanged rebuilds. Record real spend and time. No invented per-site quote. (A,B)
- Acceptance runs on the frozen production render: Lighthouse floor, contrast, mobile nav, keyboard, content completeness, link and schema contracts. (A,B)
- A thin early run on two contrasting homepages before the full network. (B) Paid model runs need an operator-approved grant. (A)
- Open: what spend or time budget ends repair attempts. (B)

## Supplied picks

- #366 names operator-picked mockups. A supplied pick is input to the design step, never silently ignored. Which part binds (exact composition or the aesthetic) is open, and the private files were not inspected. (B)

## Fog

- Inner pages stay on the current renderer path. Visual mismatch between a designed home and stock inner pages is reported for judgment. (A,B)

## Rebuttal

- B's rebuttal `slots/map-rebuttal-B.md` disputed three lines (B1 fonts, B2 DOM overlap, B3 change policy). A accepted all three and the lines above carry the corrected text.
