# Context trim, merged (A + B)

## Findings
- F22 The real batch injection is principles-design 2.9 KB, quickref 3.7 KB, three motion libraries 44.6 KB, variant-builder 16.6 KB: 68,066 bytes reconstructed from `inject-context.ts:165-187,208-215`, 66% motion libraries. `kit/contracts.md` is not injected because the parent kit declares only quickref (`design-create-mockup/SKILL.md:71-72`), although the batch claims contracts are above (`design-variant-batch/SKILL.md:38`). The batch motion list is separate from the parent's context_loading (`design-variant-batch/SKILL.md:15-18`). (B measured, A verified; corrects A's 78 KB and contracts claim)
- F23 The worker may read only `work.items` paths in exactly two turns (`design-variant-batch/SKILL.md:38-44`), but the builder asks it to read assignments, content manifest, handoff, IA, tokens, animation library and template (`variant-builder.md:99-160`). On-demand loading cannot work under the current wrapper. It also reads the whole assignments file and "extracts" its entry (`:101`), so sibling briefs are exposed. (B)
- F24 Planner mandates 2 searches and 3-5 trends (`prep/variant-planner.md:97-109,288-290`). The whole-skill route hardcodes "trends 2025" and adds one search per variant (`phases/whole-skill-homepage-variants.md:149-152,187`). The direct whole-skill route still builds all variants inline (`:80,176-191`). (both)
- F25 Template: head wiring for Google Fonts and tiered GSAP/Motion plus a body frame (nav, hero, sections, footer), mandatory start (`kit/pattern-mockup-template.html:8-220`, `variant-builder.md:158-160`). The body leaves layout open, so it is not a full-layout template, but its font and motion wiring conflict with the font and motion locks. (both, B narrowed)
- F26 Hardcoded layout rules inside the builder: split dense sections, zig-zag alternation, accordions for 4+ items, fixed spacing ratios (`variant-builder.md:178-200`). (B, A verified)
- F27 Always-injected design principles prescribe taste: "Innovation should improve clarity, not demonstrate creativity", "Less Is More" (`_principles/principles-design.md:9-13`), and put pass-1 hard-fail rules (side-tab, gradient-text, ai-color-palette, overused-font, gray-on-color) above brand direction (`:21,25`). These load into every design-* skill. (B, A verified)

## Research
- Practitioner, Anthropic Applied AI (Rajasekaran, Dixon, Ryan, Hadfield), "Effective context engineering for AI agents" (anthropic.com/engineering, read 2026-09-23): smallest high-signal context, retrieve when needed, upfront essentials plus targeted exploration. (both)
- Practitioner, Anthropic Applied AI (Rajasekaran, Wei, Bricken), "Improving frontend design through Skills" (claude.com/blog, read 2026-09-23): short targeted guidance beats detailed prescriptions. Its font bans and Google-only advice conflict with the font lock and are not imported. (both)
- Practitioner, Anthropic, "Harness design for long-running application development" (read 2026-09-23): a separate rendered evaluation helps, extra iterations cost time. (B)

## K1 · Industry research
- A (recommended, both): the planner researches only to fill a real gap (unfamiliar audience, business, reference) and keeps the finding and source in the brief. No fixed queries, trend counts, year, or per-variant searches.
- B: remove research from this phase.
- C: keep mandatory searches.

## K2 · What each worker loads
- A (recommended, both): a short functional contract and its own brief injected. Exact paths to brand facts, font delivery notes, homepage copy, navigation, assets and any re-skin reference, all readable. Motion and other references read on demand. The two-turn/allow-list wrapper changes so those reads work, one unit per worker is real (`SKILL.md:159`, planner `:206-215`), and each worker gets only its own brief file. The direct whole-skill route follows the same isolation.
- B: planner packs all facts into each unit spec. Fewer reads, more duplication, no path to unplanned references.

## K3 · Shared skeleton
- A (recommended, both): no mandatory template. Functional needs (valid HTML, brand fidelity, copy traceability, font/asset delivery, accessibility, working interactions) move into the injected contract. Useful wiring becomes an optional example. The fixed layout rules in `variant-builder.md:178-200` go.
- B: optional neutral shell with technical wiring only, never checked for exact markup.

## K4 · Proof that trimming helped (new, B)
- A (recommended, B): record before/after injected bytes per source, and in the clinic E2E the files loaded, token/cache usage, wall time and repairs. Judge variation on the rendered pages. No universal byte target. Model/effort changes are a confounder.
- B: byte reduction plus E2E pass/fail only.

## K5 · Always-injected design principles and blocking taste rules (new, from B's K3 pitfall)
- A (recommended, A): rewrite `principles-design.md` to function only: accessibility, brand fidelity, readable content, working interactions. Drop the taste mandates. Pass-1 taste rules (side-tab, gradient-text, ai-color-palette, overused-font) become named-avoid hints in the planner brief, not phase blockers. gray-on-color stays blocking because it is a contrast failure. Same pattern as client-fonts T1-A.
- B: keep principles and blocking rules; brands earn exceptions per occurrence in `impeccable-exceptions.md`.
- Pitfall: principles-design loads into every design-* skill, so the rewrite reaches components, page mockups and design-system too.

## Rebuttal resolution (slots/context-trim-rebuttal-B.md)
- D1 accepted: gray-on-color is a heuristic, not a measured contrast failure (`impeccable-design-contract/rules/gray-on-color.md:8-16`). It becomes advisory too. Real contrast failures stay blocking under accessibility rules. Rule metadata and audit expectations change with the prose.
- D2 accepted: the rewrite keeps selected-artifact fidelity (`_principles/principles-design.md:27-28`), so extraction and build preserve the chosen variant's structure, styles and motion code.
