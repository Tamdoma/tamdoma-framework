# Intake: split-phase-gates

## Scope
Each dev-build-astro verification gate runs in the split development phase where its inputs first exist, and is excluded before then.

#160 and #168 delivered upstream and closed 2026-10-06; kept here as proof the split exists. Territory code M8 in the 2026-10-06 opening map (Stopsol build, release dbfc9b7db, framework HEAD 09f8b8047).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#172
- GitHub: Tamdoma/tamdoma-framework#160
- GitHub: Tamdoma/tamdoma-framework#168
- Operator: 2026-10-06 chart-issues note "I just pulled a new series of issues that were found during the project build in a consumer repo. We need to consolidate and chart them all out." Split approved 2026-10-06.

## Source: Tamdoma/tamdoma-framework#172
# dev-build-astro gates bind to phase "development" and never run on split blueprint phases

Source: Tamdoma/tamdoma-framework#172
URL: https://github.com/Tamdoma/tamdoma-framework/issues/172

Unverified intake.

## Observation
All 16 gates in `.claude/skills/dev-build-astro/verification-gates.json` (default-404, architecture-compliance, consent-lifecycle, schema-conformance, sitemap-shape, page-map and others) declare `"phases": ["development"]`. `runVerificationGates` in `.claude/hooks/posttool/skill-completion.ts:532-535` runs a gate only when `gate.phases` contains the handoff's exact phase name or `*`. local-business-website uses split phases (`development-component-build`, `development-page-assembly-finalize` and others), so none of these gates run on skill completion. The blueprint table attaches consent-lifecycle to `development-page-assembly-finalize` (local-business-website.md:1506), but the hook never runs it there.

Phase 36 still did not advance, but for a different reason: the logs carried a `Coverage: residue:` line. Gate failures would never have stopped it.

## Location
dev-build-astro `verification-gates.json`, `.claude/hooks/posttool/skill-completion.ts` runVerificationGates. Stopsol, local-business-website, 2026-10-05.

## Reproduction
Run any split development phase of local-business-website in blueprint mode. No dev-build-astro gate executes. Always.

## Expected behavior
Gates bind to the split phase names the blueprints use, or to a phase family, so they run where the blueprint says they apply.

## Urgency
Blocking gates are silently skipped, so a broken site can advance. Workaround: operator ran the verifiers by hand or through the skill.

## Source: Tamdoma/tamdoma-framework#160
# development-component-build has no route: blueprint mode blocks it, and image-prop wiring is in no split phase

Source: Tamdoma/tamdoma-framework#160
URL: https://github.com/Tamdoma/tamdoma-framework/issues/160

Unverified intake.

## Observation
In local-business-website (and national-brand, ecommerce), phase `development-component-build` (dev-build-astro, scope `component-build`, `parallel-with: development-data-extraction`) declares no `route`. The resolver therefore falls back to `default: [phases/whole-skill-default]`. The pretool skill hook then blocks the dispatch:

```
[tamdoma][BLOCK][internal-parallel-required] dev-build-astro violates PARALLEL_EXECUTION_MANDATE_VIOLATION: parallel_mode: internal skills must enter their internal parallel lane instead of phases/whole-skill-default. Offending subroutines: phases/whole-skill-default.
```

Even with an override, whole-skill-default runs the full build. It would re-run content extraction (Phases 4–4E) while dev-extract-batch owns `src/data/`, and it would build pages (Phase 10+) that the page-assembly phases own. Neither whole-skill-default nor the SKILL.md local planning reads `handoff.scope: component-build`.

No other split phase does the foundation work: project setup (Phase 2), Tailwind (5), layouts (8), islands (9). Page assembly needs `BaseLayout.astro`. The advertised subroutines (environment-check, font-setup, component-library-analysis, component-build, plugin-dependency-setup) cover none of Phase 2, 5, 8 or 9.

Separately, `phases/image-prop-wiring` (whole-skill-default Phase 4D.5) runs in none of the split phases. The batch extraction workers, `finalize/content-extraction-finalize` (media and team data only) and the page-assembly phases all leave it out, so composition image slots never reach `SectionImage[]` data in blueprint builds.

The same pattern was reported for satellite per-site-build in #69, where the fix was `options.parallel_override`.

## Location
- `.claude/workspaces/website/blueprints/{local-business,national-brand,ecommerce}-website.md`, phase `development-component-build`.
- `.claude/skills/dev-build-astro/SKILL.md` routes.
- `subroutines/phases/whole-skill-default.md`.
- `subroutines/finalize/content-extraction-finalize.md`.
- `.claude/hooks/validation/validate-parallel-execution.ts`.
- Stopsol, 2026-10-05.

## Reproduction
1. Reach phase 31 of local-business-website.
2. Write the component-build handoff and dispatch dev-build-astro. It is blocked.

## Expected behavior
A `component-build` route (foundation and components) that the blueprint phase names, with Phase 2/5/8/9 work in advertised subroutines. Image-prop wiring should run in data-extraction-finalize after media integration.

Applied locally in Stopsol:
- A "Scope: component-build" section in whole-skill-default. It runs Steps 0–3C and Phases 5–9, skips 4–4E and the page phases, and never writes `src/data/`. Dispatched with `options.parallel_override`.
- `content-extraction-finalize` gains Step 2.2, which runs `phases/image-prop-wiring`, plus the required inputs `component_map` and `composition_maps_path`.

## Urgency
High. It blocks every website blueprint build at phase 31, and image props are missing from pages. Workaround: the override plus the scope section above.

## Source: Tamdoma/tamdoma-framework#168
# local-business-website never dispatches analytics/apply-config, but the consent gate on page-assembly-finalize expects it

Source: Tamdoma/tamdoma-framework#168
URL: https://github.com/Tamdoma/tamdoma-framework/issues/168

Unverified intake.

## Observation
The blueprint says analytics is "implemented in Phase 5 via analytics/apply-config" (local-business-website.md:1645), but no split development phase routes to dev-build-astro `analytics`. component-build did not wire GTM or consent. verify-consent-lifecycle is attached to development-page-assembly-finalize and fails there on missing consent default and banner wiring.

The handoff schema also blocks a direct repair: a handoff with scope `analytics` is rejected with `phase-scope-mismatch` (phase declares page-assembly-finalize), and the phase requires component_library_path, composition_maps_path and writer_content_path that the analytics route does not use.

## Location
`.claude/workspaces/website/blueprints/local-business-website.md` phases 31 to 37, dev-build-astro route `analytics`, pretool-skill handoff validation. Stopsol, 2026-10-05, analytics-config with GTM, GA4 and a simple_banner consent (default denied).

## Reproduction
Run the blueprint with an analytics-config that enables GTM and consent. Reach page-assembly-finalize. The consent gate fails. Always.

## Expected behavior
One phase owns applying analytics-config to the Astro project before the consent gate runs, and its handoff validates without unrelated inputs.

## Urgency
Blocks phase 36. Workaround: operator dispatched route `analytics` inside phase 36 with scope page-assembly-finalize and the extra inputs.

## Agent findings
- All 16 gates bind phases:["development"], which no blueprint has (skill-completion.ts:552-559) (A,B).
- Only sitemap (verification-gates.json:69-75), consent (:105-111), schema (:123-129) and architecture (:33-39) gates consume verifiers being fixed in verifier-boundaries; default-404 (:6-12) and mockup-prefix (:141-147) do not (B R02).
- Cross-cutting: Stopsol's local framework patches target release dbfc9b7db and several conflict with HEAD; leaves are designed from HEAD, never ported from the Stopsol diff (A,B).
