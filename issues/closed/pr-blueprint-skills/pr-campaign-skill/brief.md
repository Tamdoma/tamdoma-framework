# Brief: pr-campaign-skill

## What

A new registered skill `dev-create-public-relations-campaign` owns the eight work phases of `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`. It declares one route per work phase plus the required `default`. Each route's procedure drives ChatGPT through `connectors/browser-automation` (the `blepsis` CLI) and reuses the existing scripts, templates and schemas in `.claude/workspaces/seo/data-led-pr-campaign/`. It submits each prompt once, extracts only the completed reply, saves and renders. It drafts no copy. At the manual angle review the orchestrator saves the user's actual pick to `selected-angle.md`, and the research build reads it before any browser submission. The blueprint names the skill and a `route:` on each work phase. The two manual phases (`pr-angle-review`, `pr-final-review`) stay manual.

The angle-approval check `PCC-DLPR-003` in `.claude/hooks/validation/validate-handoff-schema.ts` stays the one check and keeps its four required inputs. It fires for this blueprint under any identity form and the new owner, when the phase is `pr-research-build` or when the resolved route's procedures include the research-build procedure.

`seo/data-led-pr-campaign` joins `ENUMERATED_BLUEPRINTS` in `.claude/hooks/tests/blueprint-phase-split.test.ts`. The existing `PCC-DLPR-003` cases in `.claude/hooks/tests/validate-handoff-schema.test.ts` move to the new owner.

## Why

The blueprint names a CLI (`blepsis`, `browser-core` before 2026-10-04) as its phase skill, and no framework skill has that name (Tamdoma/tamdoma-framework#1042). So the blueprint walker cannot walk it. In production the Skill hook allows the call without enforcement, and the handoff-schema and phase-sequence rules skip it. So the research build can start without the approved angle. The approval check also misses handoffs that name the blueprint as `seo/data-led-pr-campaign` or `data-led-pr-campaign`.

## Done-criteria

1. Each of the eight work phases of the blueprint resolves to `dev-create-public-relations-campaign` and a route that skill declares. The two manual phases stay `manual`. A phase naming an unregistered skill or an undeclared route in this blueprint is reported by the kept phase-route check.
2. With the SEO workspace active on this blueprint, a Skill dispatch of the owner on phase `pr-research-build` that lacks any one of the four approval inputs is refused before the skill starts, with the `PCC-DLPR-003` message naming that input. This holds for the blueprint named by file path, by `seo/data-led-pr-campaign` and by `data-led-pr-campaign`.
3. With the same context, a dispatch on another phase whose route (by override, or `default`) includes the research-build procedure is refused the same way. A dispatch on a work phase whose own route does not include research build is not refused by `PCC-DLPR-003`.
4. From the preflight start, an offline walk of the real chain dispatches all eight work phases through registered handoffs, stops at all seven checkpoints, and ends with the final-review approval closing the campaign.
