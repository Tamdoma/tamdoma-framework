# Opening map brief, slot B

You are consultant slot B for the chart door. Work blind: do not read any other seat's map or `issues/chart/satellite-homepage-design/slots/map-A.md`.

## Task

Write an independent territory map for this chart, proportional to the work: the material forks (questions whose answer changes the outcome), for each fork the options with what each could break or invite later over the work's lifetime and not only now, questions a practitioner would ask, and pitfalls with what removes each. Ground every claim in inspected surfaces with path:line, or in a named outside source with date, or say the search found nothing stronger. Give your own recommended option per fork with reason and cost. End with any question the intake does not ask but should.

## Intake

Read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-homepage-design/INTAKE.md` in full. It holds #366 verbatim and the operator's verbatim direction. The operator's direction is binding: homepages are model-designed, not deterministic, and must vary a lot so sites in one network do not look alike.

## Existing locks

- satellite-renderer-1-10-3 (handed off) already owns: renderer 1.10.3 frozen with prose wrapping at 360px, scheme-aware foreground aliases, the hero photo as a prioritized sized image, role-based font preloads, a reachable phone menu toggle, and a homepage hero without the white card. See its CHART.md Destination and Off route: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-renderer-1-10-3/CHART.md`.
- Operator lock 2026-09-23 for website homepage mockups (chart design-homepage-variants): "no hardcoded design. Every library and instruction stays loose enough for the model's creativity."

## Live surfaces to inspect (choose your own evidence beyond these)

- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-render-satellite/` (SKILL.md, modules.json, profiles.json, renderers/, scripts/, templates/, schemas/)
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-differentiate-satellite-anatomy/`
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/design-create-mockup/`
- `/home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/seo/blueprints/satellite-network-v2.md`
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/test-audit-satellite-network/` (what the audit checks on rendered pages, including footprint and Lighthouse checks)
- `/home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md` lines about frozen renderers and satellites

Questions the map must cover at minimum: where the per-site design step lives (existing skill, mockup skill, renderer, new step); what the model decides versus what stays fixed; what form the saved design takes (structured spec rendered by code, or model-written HTML/CSS frozen per site) and how frozen-renderer reproducibility, upgrades and the audit treat it; how variety across a network is enforced or measured; cost per site; and how this lands without breaking networks already rendered on earlier renderer versions.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. Source code that is the subject of this work may be read in full.

## Return

Write your map to exactly this path and nothing else:

`/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-homepage-design/slots/map-B.md`

Do not edit any other file. Do not ask the operator anything; if blocked, say so in the return file.
