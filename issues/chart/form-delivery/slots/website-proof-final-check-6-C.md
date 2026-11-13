# Focused final-shape check 6, fork website-proof, slot C

Disagreements only. "none" means the correction is accepted as written.

## [S6-1] Guarded compile in `phases/build-verify`

none. Verified: `extensions/redirect-continuity/extension.yaml` `redirect-rebuild` carries only `project_path`, `schema_recommendations_path` and `meta_mapping_path`, no `forms_path`, so the guard leaves it as today. The only routes containing `phases/build-verify` are `page-assembly-finalize` and `build-verify` (`dev-build-astro/SKILL.md`, routes), and the setup compile (S6-3) is what creates `csp-policy.json` on a full build, so the two-part guard separates first build, targeted rebuild and hand-written sites as claimed. It also fixes my check-5 F1: `--forms` now has the existence condition.

## [S6-2] Inputs named

none. `font_delivery_path` exists with that exact meaning on `phases/font-setup` (its input manifest, "Path to the components-stage `_font-delivery.json` note", optional), and `analytics_config_path` is already a required input of `phases/build-verify`. Criterion 6 and the design's Producer section apply the split correctly: three handoff-carried keys, embed notes file-discovered.

## [S6-3] The `phases/setup.md` compile stays

none

## [S6-4] Consumers

none. Verified: `kit/ownership-record.md` has one `phases/build-verify` row to extend; `workspaces/global/blueprints/_template.md` carries the website sequence with `development-forms-declaration` followed by `development-render-verify`, so the insertion point exists; `workflow/scripts/run-formspark-build-wiring-proof.ts` dispatches phases by name through `lib/blueprint-run.ts`, which states a dispatch "does not advance the phase pointer", so an inserted phase does not break its sequence. Leaf architecture owns the two edits and names the two verify-only consumers.

## [S6-5] Block changes

none

## Leaf application

none. Criterion 6, the Producer section and Leaf architecture state the guard, the keys, the four blueprint phases and the consumers as shape 6 marks them, with no second root on any handoff.

Most important: no disagreements. Shape 6 closes the last open item from my check 5.
