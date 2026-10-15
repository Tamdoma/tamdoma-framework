# Family scope

## Question
Q2. Do qa and context lanes also get open categories, or only deliverables?

## Findings
- Logs carry a second contract: `validate-orchestrator-work.ts:256-270` allows `logs/<category>/<skill>/` only when the registered skill category matches, so opening logs in spec-path alone changes nothing (B,C).
- qa and context have no such contract; today's context folders all use prefix names (architecture, design, development, testing, writing) and no qa literal exists in shipped skills or workspaces (A,C).
- B: intake scopes deliverables only; no shipped `qa/seo` or `context/seo` writer exists. C: the list there is habit, and a subject-named qa or context folder would repeat #231.

## Taken
Operator 2026-10-13: "2a |". 2a: deliverables, qa and context accept any well-formed category. Logs keep the category check, and the hook states the log contract (`validate-orchestrator-work.ts:256-270`) as its reason.
