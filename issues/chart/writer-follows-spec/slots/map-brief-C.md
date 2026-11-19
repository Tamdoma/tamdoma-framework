# Opening map brief, chart writer-follows-spec, slot C

You are consultant slot C for the chart-issues door (A, hc address t1xr). Read-only: change no file except your return file. Work blind: do not read other slots' map files.

## Task

Map the territory for this chart independently, as a systems thinker: shared root causes, where each wrong value is created, which stage should own each fact, and what each option could break or invite later over the work's lifetime, not only now. Prefer fixes that remove the problem class at its source.

Chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/
- Intake: INTAKE.md (reports #718, #720, #721 verbatim, operator words at the end).
- Locks (taken, never re-asked; you may report a finding against one only as a fact with evidence and a concrete consequence if built as written): forks/seed-decision-718.md, forks/seed-decision-720.md, forks/seed-decision-721.md.
- Session signposts (A's picks, binding for this chart): forks/signposts.md "## Taken" and "## Needs".

Live surfaces (destination source, current HEAD): /home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-content/ (scripts/map-unit-types.ts, subroutines/prep/extract-unit-specs.md, subroutines/units/*.md, libraries/writer-brief.md, kit/), /home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-batch/, /home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/business-data-discovery.md, /home/ivan/Work/infra/tamdoma/framework/.claude/skills/test-verify/scripts/check-writing-pages.ts, /home/ivan/Work/infra/tamdoma/framework/.claude/skills/admin-add-business-records/. Consumer evidence (read only): /home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/.spec/shared/business/customers/google-reviews-by-page.md and that repo's uncommitted local patch to .claude/skills/write-content/ (git diff there) which #721 says was applied locally. You may ask the Buffalo session agent a question with: HC_SESSION=netreachconsulting hc send t1 "<question>. Reply with: HC_SESSION=infra hc send t2df ..." only if a fork cannot be mapped without it.

Map, in this order:
1. Material forks still open (what the locks leave undecided), each as a question with 2-3 options, your pick, its reason and cost. Known open areas: #720 has an outcome but no design (record shape, who maps a review's page label to a route, where prep carries it, what happens to a page with no assigned review or a route the plan lacks); #718 and #721 ordering inside custom-page.md Step 4; any lock that cannot be built or proven as written.
2. Practitioner questions an experienced implementer would ask.
3. Pitfalls over the work's lifetime with what removes each (a part of the option, a probe, a done-criterion, or the model's recorded choice).
4. Proof per leaf: the cheapest test that catches the failure, which stage is a script and which a model, and whether a locked done-test needs a real model run (name it).
5. Proposed leaves: slug, what, blocked-by only where one consumes another's output.

## Reading rule

Read process text by named section for the step you are answering: locate a section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges.

## Return

Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/map-C.md, under 150 lines, every claim with a path or source and date.

Then run: hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/map-C.md"
