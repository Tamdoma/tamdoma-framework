# Rebuttal: page-plan, slot D

2026-11-14. Disagreements only. Paths are under `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/` unless stated. Everything not listed: no disagreement.

## RB1. D2, `ia_gap` "stays" (partly wrong)

C is right on ownership, and my P9 overreached: `sourceKeys` in `arch-create-wireframe/scripts/verify-section-traceability.ts` resolves `ia_gap` against the research file, not `ia-sections.yaml`.

The tier cannot stay unchanged. Its definition is "Present on competitors but missing from IA deliverable" (`arch-create-wireframe/subroutines/research/page-section-intelligence.md`, Step 5 tier list). Once IA lists no sections, every non-consensus competitor section fits that definition. W6 must redefine or delete it. So merged map I1 was wrong about the owner, not about the consequence.

## RB2. D3, scrape marker (I change position)

C's evidence holds. `keywordParts` in `arch-create-ia/scripts/check-keyword-duplicates.ts` splits a keyword cell on ` / `, and nothing enforces one phrase per cell. My "keyword plus `serp_location`" leaves the query ambiguous.

`target_query` alone is also incomplete. The intake asks for query + city pairs, and the scrape place cannot be read reliably out of query text.

Proposed shape: one optional `serp` object with `query` and `location`. Its presence marks the paid scrape. The check requires `query` to equal one of that row's keyword phrases, so it is never a free second copy.

## RB3. D4, misattributed and missing its reason

- Moving the keyword check into the gate file is my open question Q1d, not my position.
- The reason for a gate is missing. Gate runs are recorded and the completion hook reads them (`/home/ivan/Work/infra/tamdoma/framework/.claude/hooks/infrastructure/verification-gates.ts`, file header: "the completer in skill-completion.ts consumes attempt-bound GateRun records read-only"). A model-run step leaves no record, so a skipped check is invisible.
- The gate's cost is also missing. Arguments bind only declared typed keys (`bindDeclaredKey`, same file), so the plan path must derive from `${output_path}`.

## RB4. Evidence wording

`iaRoutes` does not "match nothing" on a conformant tree. Its second regex still returns the root `/`. The point stands: no non-root route is read.

## RB5. Missing reader

Merged files my PF7 only as the "H1 owner" question. It is also a reader that must change whoever owns H1: `write-content/kit/contracts.md`, Hero H1 canonical sources, sets `core-homepage` H1 to the business name. A single-location homepage with role `gbp_landing_page` needs primary category plus city. This belongs in the S6 reader list for serp-wireframing W12.
