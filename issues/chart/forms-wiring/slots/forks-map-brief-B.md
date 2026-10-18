# Slot B: blind map, forms-wiring (autopilot)

Map independently. Do not read `slots/forks-map-A.md` until the merge. Repo at origin/main fabb2d1be. Intake: `issues/chart/forms-wiring/INTAKE.md` (seeds #238, #245, #247, #248, #269, #297). Open fork notes: `forks/empty-declaration.md`, `forks/shown-fields.md`, `forks/settings-update.md`. Cross-chart rules: `issues/chart/framework-update-clean/slots/sysmap-merged.md` `## Cross-chart rules` as corrected by its rebuttal R2 and R3. Related charts: `issues/chart/form-uploads/`, `issues/chart/formspark-api/`, `issues/chart/form-status-archetypes/`, `issues/chart/emdash-convert-fit/`. Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Operator goal (autopilot): systemic fixes without breaking anything. Find wrong inflows and outflows, balancing loops whose sensor or target is wrong, and reinforcing loops. Prefer the option that removes the problem class.

Write `issues/chart/forms-wiring/slots/forks-map-B.md` with:
1. System findings F1.. with path:line.
2. Your pick for each open fork (empty declaration, shown fields, settings update) and any new fork for #247, #248 marker, #269 and #297, each with options, what each could break later, and your recommendation.
3. Proposed leaves L1.. with seed, scope, dependencies and the live or outside proof each needs, naming existing machinery by path or the missing prerequisite. Note any step that needs an operator grant (for example a real Formspark write).

Do not edit repo files. Do not open, grep or list `.env*` files (use `--exclude='.env*'`), and skip `.spec/orchestrator`.
