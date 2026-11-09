# Leaf review brief, slot B (pool-slug-repeat)

You are slot B, a consultant to the chart door (slot A, hc address t3k). Review one draft leaf contract as the implementer who will have to build it. Return only disagreements, each with evidence.

## Reading rule

Read process text by named section only. Locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source is allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence in the repository.

## Inputs

- Draft leaf (scratchpad, the subject of the work, read in full): `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/bce7cb5d-3813-4e3a-9f53-83de348f8f34/scratchpad/psr2/network-distinct-slugs/` (ISSUE.md, and `network-distinct-slugs/` with brief.md, design.md, readiness.yaml, state.yaml)
- Chart: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/pool-slug-repeat/CHART.md`, `INTAKE.md`, `forks/network-slug-draw.md` (all of it, including "Re-check 2026-11-09")
- Rules: `/home/ivan/.claude/skills/chart-issues/assets/shapes.md` sections "Leaf files" and "Preflight and validation"; `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md` (whole file, short)
- Repository: `/home/ivan/Work/infra/tamdoma/framework` at HEAD. Key code: `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`, `.claude/skills/_shared/scripts/site-draws.ts`, `.claude/skills/arch-discover-providers/scripts/build-pools.ts`, `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`

## Task

Check as an implementer:

1. Can each done-criterion be met within the leaf's owned surfaces and dependencies? Does any criterion name a test file, assertion or count, cite a merge_checks command, or claim repo health outside ownership?
2. Does every binding decision have a home? Is the 2026-11-09 clarification about kinds a restatement of 1a, or a contract change?
3. Is any consumer of the changed state missing (callers of `previewSiteDraws` or `generate-sitemap.ts`, update cycles, swaps, dilutor fit, rerun identity), or wrongly called reusable?
4. Do the binding draw mechanics (replace held picks after the draw, never filter first) really keep the random sequence unchanged when nothing collides? Check `buildPages`.
5. Does each pre-existing key part rest on a recorded proof, and do the proofs' limits hold up?

Do not edit any file outside your return path. Do not run paid or networked calls.

## Return

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/pool-slug-repeat/slots/leaf-review-B.md`. For each disagreement give F1, F2 and so on, with the leaf and file, the issue, the evidence (path and function, or rule section), and the fix. Write `no defect` if you have none.

Then run: `hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/pool-slug-repeat/slots/leaf-review-B.md"`
