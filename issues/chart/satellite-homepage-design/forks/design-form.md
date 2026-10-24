# Design form

## Question

Q1. What does a site's saved homepage design consist of, so the model has real freedom over the look and the frozen renderer can reproduce it on every re-render and upgrade?

### Carries

- Operator 2026-10-23: "I don't think it needs to be deterministic. We should let the LLM do its work and the work should be varied a lot. These sites must not look the same, they have to look different from each other."
- Operator lock 2026-09-23 (chart design-homepage-variants): "no hardcoded design. Every library and instruction stays loose enough for the model's creativity."
- Opening map K2 (`slots/map-merged.md`), B's map D3 (`slots/map-B.md`).

## Findings

- Today's layout is five slots with 4/4/2/4/4 drawn variants and profiles with no structure or colour (`.claude/skills/dev-render-satellite/scripts/render-page.ts:22-28`, `profiles.json:5`). #366 asks for sections no slot has (guide grid, procedure path). (A,B; inspected 2026-10-23)
- `design-create-mockup` (client-website mockups) writes self-contained model HTML using verified copy verbatim with `data-section` on every section (`design-create-mockup/subroutines/build/variant-builder.md:128-136`). (A,B)
- The renderer owns head, metadata and schema (`render-page.ts:498`, `:522`) and menu behaviour via `chrome-plan.json` (`dev-render-satellite/SKILL.md:72`). (B)
- The contrast check requires every text element to sit under exactly one `bg-surface-*` class and one `text-role-*` class (`test-audit-satellite-network/scripts/contrast-core.ts:350-372`). Model HTML must use these semantic classes to stay auditable. (A, inspected 2026-10-23)
- Build freshness hashes a fixed key list with no homepage artifact (`_shared/libraries/build-record.ts:79-160`). (B)
- Page Markdown forbids raw HTML (`render-page.ts:65`). (B)
- Outside sources: none searched. This is the repository's own artifact contract, so inspected code is the strongest tier.

Options:

- O1. Model-written homepage body HTML and local CSS, saved as site-owned source, with bindings to existing content, route and photo ids, plus a small versioned manifest (palette, fonts, input hashes). The renderer fills bindings, wraps head, metadata, schema and functional chrome around it, and never calls the model. (B)
- O2. Renderer emits a fixed set of semantic content blocks, the model writes per-site CSS and section order. (A at map, withdrawn)
- O3. A closed structured spec (section types from a list, values) rendered by code.
- O4. Save the prompt or screenshot and regenerate on render.

## Taken

A's pick (autopilot, 2026-10-23): O1.

Reason: it is the only option where the model's freedom matches the operator's words and the 2026-09-23 lock, and it gives the model the whole page body to design. The renderer still owns what must be correct on every site (head, schema, links, menu mechanics), and the contrast, Lighthouse and link checks run on the rendered page as they do now, so correctness is checked on output rather than enforced by limiting the vocabulary.

Rejected: O2 and O3 cap composition at what code can print, which drifts back into a catalog (B's R1), and O2 puts identical block markup on every site. O4 cannot reproduce a design because model output varies.

Binding decisions:

- D1. Each site's saved design is homepage body HTML plus local CSS plus a versioned manifest, stored with the site's own files and read on every render. The renderer makes no model call.
- D2. Text, links and photos enter the design only through bindings to existing ids (home copy sections, nav and route entries, photo slots, the real contact slug). The renderer resolves and escapes them. A missing or stale binding halts the build naming the binding.
- D3. The renderer keeps ownership of the document head, metadata, schema payloads, menu mechanics, client links and skip links. The design styles header, nav and footer but does not rebuild their behaviour.
- D4. Design HTML uses the semantic surface and text role classes on every text element, so the existing contrast check applies unchanged.
- D5. The design artifact and every file it references join build input freshness through a compatible build-record version.
- D6. Design HTML carries no script. Interactive behaviour stays with the renderer's chrome.

Consultant dissent: none. B's map D3 holds the same recommendation, and B's rebuttal disputed no line of K2.
