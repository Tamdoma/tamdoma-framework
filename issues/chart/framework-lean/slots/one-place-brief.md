# One place of change for step selection and loading: consultant brief, 2026-12-05

You are a consultant for door A (framework repo, chart-issues, semi-autopilot). Read-only, no paid calls. Write `issues/chart/framework-lean/slots/one-place-<your slot>.md`, under 70 lines, plain words and framework terms, each claim with path:line or a command you ran.

Operator, verbatim: "But can we make the entire process more simple so there's no multiple places where this happens? Can you ask the consultants to see if only one point of failure but one point of change?"

The chain A showed under 3a (slots/q3-scale-merged.md, authoring-audit-merged.md):
1. blueprint phase `route:` (e.g. `.claude/workspaces/website/blueprints/local-business-website.md:210`) -> handoff
2. `SKILL.md` `routes:` maps route -> ordered subroutine IDs
3. subroutine ID `<partition>/<name>` = path `subroutines/<partition>/<name>.md`
4. each subroutine's header `libraries:` (replacing `context_loading`)
5. `.claude/skills/_shared/scripts/context-build.ts` pastes kit + libraries + subroutines; batch skills pick by `batch.units`/`batch.repairs` instead of routes.
Plus the `## Subroutines` catalog table in SKILL.md (`.claude/workflow/skill-shape-contract.md:16-23`) and the 10 inject lines per SKILL.md.

Answer:
1. List every place a person edits today to add one new step to an existing route, and to add one new route, including the catalog table, blueprints (all copies), batch maps, tests or reports. Count them.
2. Find the design where adding or changing a step is one edit in one place, and a wrong edit fails in one place with one clear message. Consider at least: (a) the route is a folder: `subroutines/<route>/` holds its steps, order by file name, headers hold libraries, no `routes:` map; (b) the blueprint phase lists the subroutines itself, no `routes:` map; (c) keep `routes:` as the one place and put libraries next to each step entry there (one file, no headers); (d) A's 3a as shown. For each: edits to add a step, edits to add a route, what happens when a step is shared by several routes (count today how many subroutines appear in more than one route), batch skills, the catalog table, and what breaks for consumer repos with their own blueprints and skills (7a: old names keep working or one clear message).
3. Pick one. Say what it deletes (maps, catalog, checks, scanners) and what the one failure looks like.
4. Can the 10 inject lines and the catalog table also collapse into that one place or be generated?
5. Does your pick fit the operator's rules: deterministic code only for objective yes/no facts that matter, trim as much as possible, no new machinery where deletion works?

Research: one practitioner source from 2026-08 to 2026-12 on agent skill or workflow frameworks that keep step selection and step dependencies in one place (single source of truth, convention over configuration), with date and quote.
