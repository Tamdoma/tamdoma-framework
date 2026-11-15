# Brief: shared opening map, serp-wireframing + ia-revamp (slot D)

You are slot D. Repo: /home/ivan/Work/infra/tamdoma/framework. Read-only except your return file. Map independently; do not read any other slot's map.

Reading rule: read process text by named section for the step you answer. Locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. Unread sections, changed content and content lost to compaction stay readable. Name sections, never line ranges. The full source stays allowed when the source is the subject of the work (the skills below are the subject).

## Inputs

- Intakes (operator words verbatim, research brief, agent findings): /home/ivan/Work/infra/tamdoma/framework/issues/chart/serp-wireframing/INTAKE.md and /home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/INTAKE.md
- Signposts with the operator's answers (binding): /home/ivan/Work/infra/tamdoma/framework/issues/chart/serp-wireframing/forks/signposts.md (sections Taken and Needs)
- Locks: URL structure is settled by the URL Rule (`/home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-create-ia/kit/contracts.md`, URL Rule section; chart /home/ivan/Work/infra/tamdoma/framework/issues/chart/website-url-rule). Operator: subroutines, scripts and skill build follow existing framework patterns; no new mechanisms. Main skills hold only universal rules; work splits into subroutines routed by site type and blueprint phase. Old process merges in only where it does not clash; new process wins. DataForSEO key goes in `.env.example` for reuse by future blueprints. Research focus: the Google patents and leak attributes the brief names (e.g. contentEffort, information gain).

## Live surfaces (start here, go wider as needed)

- Wireframing: /home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-create-wireframe/ (SKILL.md, kit, libraries, subroutines, scripts)
- IA: /home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-create-ia/
- SEO planning: /home/ivan/Work/infra/tamdoma/framework/.claude/skills/test-audit-technical-seo/ (planning mode)
- Readers of wireframe/IA output: write-content, write-batch, write-draft-landing-copy, design-create-compositions, design-compose-batch, dev-build-astro, dev-extract-batch, arch-design-landing-wireframe, arch-template-build-batch (all under /home/ivan/Work/infra/tamdoma/framework/.claude/skills/), /home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/constants/section-markers.json
- Blueprints: /home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/website/blueprints/ (local-business-website, national-brand-website, ecommerce-website), /home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/seo/blueprints/
- Skill and subroutine build rules: /home/ivan/Work/infra/tamdoma/framework/.claude/guides/creating-skills.md, /home/ivan/Work/infra/tamdoma/framework/.claude/skills/meta-create-skill/, /home/ivan/Work/infra/tamdoma/framework/.claude/skills/meta-update-skill-subroutines/, /home/ivan/Work/infra/tamdoma/framework/.claude/skills/_template/, /home/ivan/Work/infra/tamdoma/framework/.claude/schemas/skill.schema.yaml
- Integrations pattern: /home/ivan/Work/infra/tamdoma/framework/integrations/docs/README.md and existing integrations (e.g. pagespeed, seo-spider); /home/ivan/Work/infra/tamdoma/framework/.env.example
- Business records: /home/ivan/Work/infra/tamdoma/framework/.spec/shared/business/, /home/ivan/Work/infra/tamdoma/framework/.claude/skills/admin-add-business-records/
- Lessons: /home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md
- Outside: DataForSEO docs (SERP Google organic advanced, On-Page content parsing / instant pages, Business Data Google My Business info), Google patents and the 2024 Content Warehouse API leak attributes the brief cites, named practitioners who have written about them.

## Task

Write a territory map covering both charts, proportional to the work:
1. Material forks: each a sharp question with the realistic options, what each could break or invite later (not only now), grounded in inspected file paths.
2. Practitioner questions a seasoned SEO or framework engineer would ask.
3. Pitfalls over the work's lifetime and what removes each.
4. Claims in either intake that are wrong, unproven or clash with the framework, with evidence (tier: operator, practitioner, primary doc/code, model knowledge with searches run).
5. What in the current wireframe and IA skills is worth keeping, and what the new process should remove (gap analysis).
6. Proposed split into destinations (issues/leaves) and the real dependencies between them.
7. External operations a leaf would call (API method and path, CLI command) that need a real proof before handoff.
Cite file paths for repo claims and URLs with read date for outside claims. Aim for 1500-2500 words.

Return path: /home/ivan/Work/infra/tamdoma/framework/issues/chart/serp-wireframing/slots/map-D.md

Report step: write the return file, then run: hc send t1tm "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/serp-wireframing/slots/map-D.md"
