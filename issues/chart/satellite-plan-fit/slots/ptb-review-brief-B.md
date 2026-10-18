# Slot B: leaf review, persona-text-bounds

Read the draft at `issues/chart/satellite-plan-fit/slots/ptb-draft/` and `issues/chart/satellite-plan-fit/forks/persona-cap.md` Taken. Review as the implementer against origin/main: `arch-define-entity/data/persona.schema.json`, `scripts/generate-persona.ts`, `dev-render-satellite/scripts/{freeze-renderer,render-sites}.ts`, `renderers/1.7.0/render.js` persona validation, and `issues/open/forms-wiring/satellite-no-inert-form/` (the blocked-by reason).

Reply only with disagreements, each with evidence (path:line) and the exact fix, or "agree". Check: is a new frozen version really needed, is the blocked-by an actual dependency or should the two leaves share one version, does any criterion need machinery absent on main.

Write to `issues/chart/satellite-plan-fit/slots/ptb-review-B.md`. Read-only otherwise. No `.env*`, skip `.spec/orchestrator`.
