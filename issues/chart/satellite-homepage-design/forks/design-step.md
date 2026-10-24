# Design step

## Question

Q3. Where in the satellite workflow does the model make each site's homepage design, and which skill owns it?

### Carries

- design-form D1 to D6, model-scope D7 to D9.
- Operator correction 2026-10-23 (INTAKE.md): "This is about satellite websites, not the blueprints that have to do with the client's actual website. The satellite websites only have to be related to the industry, but they should not have any con constrictions or constraints when it comes to the actual design. The design is up to the model. Probably in our case Claude Opus 5.5."
- Opening map K1 (`slots/map-merged.md`).

## Findings

- Blueprint order is content (phases 4-8), photo gate, build, rendered review, and re-entry is allowed at `content-review`, `network-photo-gate`, `network-build` and `review-prep` (`.claude/workspaces/seo/blueprints/satellite-network-v2.md:88`, `:96`). Tokens and image assets are produced inside build (`:104`). (A,B; inspected 2026-10-23)
- Anatomy is deterministic sitemap work before copy exists (`arch-differentiate-satellite-anatomy/SKILL.md:69`, `:105`). (B)
- design-create-mockup already writes model HTML from verified copy and a design system, has routes (`design-create-mockup/SKILL.md:138`), a forked batch writer (design-variant-batch) and the generated-interface audit (test-audit-design-impeccable). It defaults to three variants and permits motion scripts and CDN engines (`subroutines/prep/variant-planner.md:181`, `subroutines/build/variant-builder.md:137`). (A,B)
- The #366 mockups belong to the client's real website, not to satellite sites (operator correction 2026-10-23). design-create-mockup serves the client-website blueprints.

Options, placement:

- O1. A new phase after `network-photo-gate` and before `network-build`, one design unit per site in a parallel batch, and a declared re-entry point. (B; A moved here from its map's placement before the photo gate because the design binds to collected photos)
- O2. Inside the build. Rejected at map: a rebuild would become a design event. (A,B)
- O3. Inside anatomy. Rejected at map: no copy or photos exist yet. (A,B)

Options, owning skill:

- O4. A satellite homepage route in design-create-mockup: one design per site, bindings instead of inlined copy, local CSS with no CDN or script, written into the site's folder. Reuses the skill's design guidance, batch writer and impeccable audit.
- O5. A new design skill for satellite homepages that reads mockup guidance by reference.


## Taken

Operator answer 2026-10-23 removed the supplied-pick options (O6, O7) and separated satellite work from the client-website design skills. A's pick under autopilot after that correction: O1, O5.

Reason: O1 is the first point where verified copy and the site's photos both exist, and nothing after it re-runs the model. O5 follows the operator's split between satellite work and the client-website blueprints: a satellite design skill has its own loose instructions, changes to the client mockup skill never reach satellites, and satellites never inherit the client site's design process. A's earlier O4 rested on picks sharing the mockup skill's form, and that reason is gone.

Rejected: O4 ties satellites to a client-website skill the operator separated from them.

Binding decisions:

- D10. The blueprint gains a homepage design phase between `network-photo-gate` and `network-build`, parallel by site, listed in `entry_phases`.
- D11. A new satellite homepage design skill makes exactly one design per site in the design-form shape, running on `claude-opus-5-5`. Its instructions give the industry and the site's verified copy and photos, and set no layout, style or catalog. The only rules are the functional ones in design-form (bindings, renderer-owned head and chrome, semantic contrast classes, no script).
- D12. Removed by the operator correction 2026-10-23 (no supplied picks for satellite sites).
- D13. A site that already has a saved design skips its unit on re-entry unless the operator names it, a review repair names it (variety-gate D16), or a binding-repair request names it. A build that halts on a broken binding writes that request with the site, the binding and the failed evidence. The design phase's prep reads the requests and, when the missing input is copy or a photo, sends the site to the display-copy route or the photo gate before the design unit. The existing `assignment` repair never edits a saved design. (B rebuttal B3)
- D13a. Acceptance is the existing `network-review-verify` gate passing for the build that rendered the design, recorded in the design manifest with the design's hash. There is no separate candidate state: the saved design renders on build, and publication is already held by the review lanes and `network-human-gate` before any deploy, so an unreviewed design never ships. A site still blocked after its repair bound (cost-budget D24) stays before the human gate, where the operator's existing reject and discard actions apply, and the published site is untouched. (B rebuttal B2)

Consultant rebuttal: B1, B2, B3 (`../slots/forks-rebuttal-B.md`) accepted into D13 and D13a. B4 lapsed with D12.

Consultant dissent: none. B's map D1 holds the same placement and left the skill choice open.
