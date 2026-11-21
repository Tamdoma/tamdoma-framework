# Map brief: live-site-audit, slot D

You are slot D, a consultant to the chart-issues door (slot A, hc terminal t1xr) in the framework repo /home/ivan/Work/infra/tamdoma/framework. You work alone: do not read any other slot's map or any file under /home/ivan/Work/infra/tamdoma/framework/issues/chart/live-site-audit/slots/ except this brief. Do not edit any repository file; your only write is the return file below.

## Task

Write an independent territory map for GitHub seed Tamdoma/tamdoma-framework#782 (a reusable, repeatable DataForSEO audit of a live local-business site and its Google Business Profile ending in a source-cited fix list). Ground every claim in inspected files (path plus function or section name) or a named outside source with the date read.

The map covers, proportional to the work:

1. The observable outcome you would hand off and the smallest useful shape of it inside existing machinery (see lock 7a below).
2. Material forks: questions whose answer changes the leaves, each with two or three options and what each option could break or invite later, not only now.
3. Practitioner questions: what someone who runs local SEO audits on DataForSEO at scale would ask (cite practitioner or primary DataForSEO documentation where you find it; say what you searched when you find nothing stronger).
4. Pitfalls over the work's lifetime and what removes each (a part of the design, a probe before handoff, a done-criterion, or an operator step). Include the four problems the seed lists: mobile SERP goto wrappers and resolve_goto_urls, null city-level Ads volume, unresolvable share.google GBP links, and the user-phase-write hook blocking business-record writes outside info-gathering.
5. Proofs the leaves would need: every external DataForSEO operation a leaf names needs one real observation before handoff. Paid DataForSEO calls are forbidden at charting (lock), so say which operations a free call, an existing committed recording, or a local check can reach, and what must be cut or proven another way.
6. Operator-only needs (keys, grants, budgets, approvals) this chart would require.
7. Split: independently checkable outcomes, and only real dependencies.

## Inputs

- Intake (seed copied verbatim, plus operator words): /home/ivan/Work/infra/tamdoma/framework/issues/chart/live-site-audit/INTAKE.md
- Session signposts and locks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/live-site-audit/forks/signposts.md (read sections ## Taken and ## Needs)
- Live surfaces (start here, locate others yourself):
  - /home/ivan/Work/infra/tamdoma/framework/integrations/dataforseo/ (README.md, shared.ts, index.ts, config.yaml, commands/*.ts)
  - /home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/seo/blueprints/ and /home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/seo/manifest.yaml
  - /home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-research-keywords/, .claude/skills/arch-extract-competition-data/, .claude/skills/test-audit-technical-seo/, .claude/skills/admin-add-business-records/
  - /home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/website/blueprints/local-business-website.md (business-info at records time)
  - the user-phase-write hook under /home/ivan/Work/infra/tamdoma/framework/.claude/hooks/
  - /home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md (lines mentioning DataForSEO, SERP, blueprint or business records)
  - /home/ivan/Work/infra/tamdoma/framework/docs/reference-index.md (grounding index)

## Locks you must respect

- Signpost 7a (A's pick, full autopilot): the smallest useful outcome inside existing machinery, no paid DataForSEO call at charting. Standing dissent: an earlier slot B preferred 7b, a full new blueprint. You may argue against 7a in your map, but label it as a disagreement.
- Signposts 4a (fix the producer, no new acceptance path or fallback), 5a (recordings and synthetic fixtures, paid re-record only under an operator grant), 6a (consumer repos are evidence, never edited).
- Hard limits from signposts ## Taken: no edit in any consumer repo, no paid DataForSEO call.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with bounded output, and read content you already hold at most once. A section you have not read, content changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the DataForSEO integration and the blueprints are the subject here). Name sections, never line ranges.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/live-site-audit/slots/map-D.md, then run:

hc send t1xr "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/live-site-audit/slots/map-D.md"
