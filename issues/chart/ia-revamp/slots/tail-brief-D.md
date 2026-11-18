# Brief: ia-revamp tail forks, slot D

2026-11-15. You are slot D. Blind notes: your own position, not a review of anyone. Plain short sentences.

## Reading rule

Read process text by named section for the step you answer: locate the section first, batch independent reads in one call, bound output to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, or content lost to compaction stays readable; the full source is allowed when the source is the subject of the work. Name sections, never line ranges.

## Context you may use

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/INTAKE.md
- Signposts (binding, read S1-S21 and the S3 correction): /home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/forks/signposts.md
- Taken forks (locks): forks/page-plan.md, forks/business-facts.md, forks/page-selection.md, forks/locations.md under /home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/
- Map lines I5-I7: /home/ivan/Work/infra/tamdoma/framework/issues/chart/serp-wireframing/slots/map-merged.md section "ia-revamp forks"
- Live surface: /home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-create-ia/ (SKILL.md routes, kit/, subroutines/), the three IA blueprints, and every downstream reader of IA output.
- Operator instructions (verbatim): "all of the technical aspects must fit the framework and not invent new mechanisms." / "When I say technical aspects, I mean subroutines, scripts, how the skills are built,  etc. Do it all according to the framework patterns."
- Never open any env file other than .env.example. No paid calls, no browser calls.

## Part 0. Focused final-shape check (Locations L-b)

A's pick: an office's area is one operator-confirmed field `read_place` in `gbp-profiles.yaml`, used for both its Google read and its target phrase. When a hidden-address office's `read_place` is another office's city, it is treated as an office in that city and L3 applies (one shared landing page listing both), so no phrase has two owners. Rejected: the hidden office targets its own town (a hamlet residents do not search, against L5).
Answer: agree, or defect with evidence. Two to five lines.

## Part 1. Fork notes (three small forks)

For each fork write five parts: your pick with reason and cost; each rejected option with reason; evidence with tier, source and date; pitfalls with what removes each; any question the fork does not ask.

- Trust factors (forks/trust-factors.md Q1). Signpost S13 says trust info is client facts in business records, placed by wireframing where competitor evidence shows it, gaps never invented, any blueprint. What, if anything, must IA itself carry? Which record files hold these facts today (look under the business record shape used by `.claude/skills/_shared/business-data-discovery.md` and `admin-add-business-records`)?
- Support hub (forks/support-hub.md Q1). Signpost S14 says no hub page or footer link until the first article exists. Which existing framework route adds the hub later, and what must IA stop producing now? Is `mapping/content-hub` (national route) affected?
- IA speed (forks/ia-speed.md Q1). Signpost S15 says IA drops every step whose output no reader uses. List each IA step and output field, name its reader with path, and mark keep or drop. Also: the `default` route runs both plb-locations and sab-service-areas; kit process files restate subroutines; detection may ask the user inside a forked skill; a scope-check order conflict. Given the taken forks (keyword skill and competition skill before IA, business type and offices from records), what is the smallest route list per route? Keep `default`, `national-brand`, `ecommerce`, `targeted`.

## Return

Write one file: /home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/slots/tail-D.md with sections "Part 0", "Trust factors", "Support hub", "IA speed".
Then run: hc send t1tm "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/slots/tail-D.md"
