# Upgrade path

## Question

Q5. How does a saved design survive re-renders, renderer upgrades and content changes, and how do networks already rendered without one keep working?

### Carries

- design-form D1, D2, D5. Opening map K5, K6 and rebuttal B3.
- satellite-renderer-1-10-3 owns renderer 1.10.3 (its CHART.md Destination).

## Findings

- Version pin order is upgrade intent, then the prior `build-record.json` version, then current (`.claude/skills/dev-render-satellite/scripts/render-sites.ts:149-165`). Assignments halt on version mismatch (`scripts/variant-assignment.ts:252-255`). (A,B; inspected 2026-10-23)
- Frozen bundles are never overwritten (`scripts/freeze-renderer.ts:1-12`). Records and audits run through shared code, not the bundle (`render-sites.ts:321`, `:339`). (B)
- Adding a contract strands frozen renderers and fixtures until mirrors sync and expectations re-record (`learnings/LESSONS.md:31`). Repeat determinism does not prove historical compatibility (`learnings/LESSONS.md:163`). (B)

Options:

- O1. Ship the design path in a new renderer version after 1.10.3. Sites without an accepted design keep the slot homepage on their pinned version. A site moves to the design path only by explicit upgrade after its design is accepted. Later upgrades keep the saved design, and a design manifest version the renderer cannot read halts before output is replaced. (A,B)
- O2. Patch frozen bundles. Destroys what a pin means. (A,B)
- O3. Require every network to gain designs at once. Breaks existing re-renders. (A,B)

Content changes after acceptance:

- O4. A change that keeps every binding valid re-renders with the saved design. A change that breaks a binding halts the build naming it and sends the site to the design step. The rendered review runs on every build as today, so a composition that no longer works is caught there and repaired through design-step D13 and variety-gate D16. (B, after rebuttal B3)

## Taken

A's pick (autopilot, 2026-10-23): O1 with O4.

Reason: it keeps the pin meaning intact, adds the design path only where a design exists, and needs no new revision policy, since binding validity is checked by the build and look is checked by the review that already runs.

Rejected: O2 and O3 as recorded at map.

Binding decisions:

- D18. The design path ships in a fresh renderer version frozen after satellite-renderer-1-10-3 lands. Earlier versions are untouched.
- D19. A site without a saved design renders exactly as on its pinned version. A site enters the design path through `renderer_upgrade` in the same run that first renders its saved design, and acceptance follows design-step D13a.
- D20. Renderer upgrades keep the saved design and palette. A manifest version the renderer cannot read halts before any output is replaced.
- D21. Content changes follow O4: valid bindings re-render, broken bindings halt and write a binding-repair request (design-step D13).
- D22. Proof covers one untouched historical site against its recorded expectation, one migrated site, a mixed-version network, repeat render byte equality for a saved design, and a broken binding halting.

Consultant dissent: none. B's map D5 holds the same recommendation, and rebuttal B3 is applied in O4.
