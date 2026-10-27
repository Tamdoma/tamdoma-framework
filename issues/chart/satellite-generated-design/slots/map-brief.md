# Opening map brief: satellite-generated-design

You are consultant slot <SLOT> (B or C) for chart door A. Work blind: do not read any file under /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-generated-design/slots/ except this brief, and do not read other seats' maps. Do not edit any repository file. Write only your return file.

Return path: B writes /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-generated-design/slots/map-B.md, C writes /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-generated-design/slots/map-C.md.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. Sections you have not read, content changed since you read it, and content lost to compaction stay readable. The full source stays allowed when the source is the subject of the work (the code and skills below are the subject here). Name sections, never line ranges, when citing process text.

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-generated-design/INTAKE.md — read all of it: the operator's five messages verbatim, the 13 GitHub reports, and the patterns to avoid (P1–P9).

## Locks (operator words, binding)

1. "We want to completely remove the pool profiles." (message 4)
2. "Every design has to be completely randomly generated while still looking good and using your own specific front end design skill." (message 4) — what "your own specific front end design skill" names is open; say what you think it names and why.
3. "The only constraint is that the websites should use the design systems that are that fit the industry altogether." (message 4)
4. "All custom page templates have to look different across the network. Do not use any predictable patterns for any of them." (message 5, the operator asked that this be passed to you)
5. "Pay attention to patterns that we want to avoid as well." (message 3) — the P1–P9 list in INTAKE.md Agent findings.

## Live surfaces (start here, go wherever the evidence leads)

- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-render-satellite/ (scripts/site-dist.ts, scripts/render-page.ts, scripts/homepage-design-render.ts, scripts/profiles*, templates/, renderers/ frozen versions, scripts/favicon-assign.ts)
- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/design-satellite-homepage/ (SKILL.md, subroutines/, scripts/)
- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/libraries/homepage-design.ts and _shared/libraries/impeccable-design-contract/
- /home/ivan/Work/infra/tamdoma/framework/.claude/workspaces/seo/satellite-network/ (blueprint, schemas, lib)
- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/design-bootstrap-image-slots/, .claude/shared/logo-templates/, .claude/shared/favicon-marks/
- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/test-audit-satellite-network/, test-rendered-satellite-batch/, test-audit-design-impeccable/
- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-satellite-content/subroutines/targeted/page-kind-*.md, arch-differentiate-satellite-anatomy/
- Past charts (history, not locks): /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-homepage-design/, satellite-visual-design/, satellite-layout-spread/, design-homepage-variants/
- Lessons: /home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md entries dated 2026-09-29 (frozen renderer mirror sync; last-leaf integration serial defects)

## Task

Write an independent territory map for this destination, proportional to the work, grounded in surfaces you inspected (cite path and function). Cover:

1. Current state: what is pool-profile/slot machinery today, what is model-designed today, and every consumer of profiles you find (renderer, assignment, review, repair, tests, frozen renderers, schemas, skills).
2. Forks: each decision that changes the outcome, with 2–3 options each, what each option breaks or invites later (not only now), and your pick with reason.
3. Practitioner questions: what someone who has shipped generated multi-site design at scale would ask; name practitioner or primary sources where you find them (tier, source, date).
4. Pitfalls over the work's lifetime, each with what removes it (an option part, a probe, a done-criterion, or an operator step). Check each option against P1–P9.
5. Already-built networks: what happens to them.
6. Cost and speed: model sessions per network, and what bounds them.
7. Suggested split into independently checkable leaves and the real dependencies between them.
8. Questions you would ask the operator that the locks do not answer.
