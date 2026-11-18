# Brief: read-scope fork notes (blind)

You are a consultant slot in the chart door's exchange. The prompt names your slot letter X (B, C or D). Write blind notes: your own position, not a review of anyone.

## Reading rule

Read process text by named section for the step you answer: locate the section first, batch independent reads in one call with bounded output, and read content you already hold at most once. Sections you have not read, content that changed, and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Name sections, never line ranges. Never open any env file other than `.env.example`.

## Permitted context

- Fork with intake and carries: /home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/forks/read-scope.md (read first; the operator's verbatim thoughts are there; challenge them freely)
- Leaf: /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/competition-read-skill/{brief.md,design.md,readiness.yaml,implementation/report.md}
- Live code (worktree, read only): /home/ivan/.akrogon/worktrees/framework/competition-read-skill/.claude/skills/arch-extract-competition-data/ and .claude/skills/arch-research-keywords/data/settings.yaml, plus the Buffalo fixture under .claude/hooks/tests/fixtures/ia-spine/
- Locks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/forks/page-selection.md (section Taken and Final shape), forks/signposts.md
- Downstream consumers: /home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/{ia-skill-revamp,keyword-research-skill}/brief.md and /home/ivan/Work/infra/tamdoma/framework/issues/open/serp-wireframing/{ia-page-detail-drop,wireframe-evidence,wireframe-skill-revamp}/brief.md
- Do not read other slots' files under slots/read-scope-*.md.

## Questions (answer each; add any the fork misses)

1. Which searches per service: today's bare head term at the office city place (uule + pws=0), or the operator's modifier phrases ("<service> near me", "<service> <city>"), and how many per service (operator: 2 at most)? Is page 2 still needed, given wireframe-evidence's punish rule needs 5+ usable page-2 pages?
2. How many services get a Google read, and who picks them: a cap of 10 (operator), chosen by the keyword agent and checked by the operator, versus the existing S9 per-office limit in volume order? Per office or per site?
3. What do unread services get, and from where: the operator's similarity / statistical inference from read services (for example bed bugs inferred from cockroaches), versus existing framework paths (unread services keep their default page and are logged, S9; stems pool across pages of one template; facts-only briefs). Cover the IA merge decision (S3) and wireframe evidence for unread services.
4. Town reads (S7) and the second and third offices: keep, cap, or drop? What does the town-page decision use without them?
5. Criterion 2 (two back-to-back fresh runs, 7 of top 8 shared): keep at the smaller set, shrink further, or replace with a cheaper stability proof? And pacing: the pause length at the new size.
6. Local only (operator) or also national and e-commerce?
7. The load count and minutes per run for your proposal on Buffalo (3 offices), and which leaves and done-criteria change in ia-revamp and serp-wireframing.

## Note format

Per question, five parts: the pick with reason and cost; each rejected option with reason; evidence with tier (operator, practitioner, better-than-training, model-knowledge), source and date; pitfalls with what removes each; questions the fork does not ask. Outside sources: practitioners first (local SEO people who have done this at scale), named with URL. Repository claims cite path and line.

## Report step

Write your notes to /home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/slots/read-scope-X.md (X = your slot letter), then run `hc send t1tm "done X: <that path>"`.
