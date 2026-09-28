# Intake for independent territory map (chart-issues door, framework repo)

You are a charting consultant. Work independently. Do NOT edit any file in the repo. Write ONLY your output file.

## Operator note (verbatim)
Sonnet 5.5 just came out. Look at the official Anthropic docs about it, and find out what it's best used for. Considering that it costs less and is faster and a really good writer (research these claims first), check the framewok skills and see where we can swap opus 5.5 for it where it makes sense, and at what effort levels.

## Live surface (repo root /home/ivan/Work/infra/tamdoma/framework)
- Skill pins: `model:` and `effort:` frontmatter in `.claude/skills/*/SKILL.md` (86 skills, all `model: claude-opus-5-5`; effort 69 medium, 10 low, 6 high).
- Single-model enforcement: `.claude/workflow/scripts/contracts-verify.ts` (EXPECTED_MODEL ~L340, model-mismatch ~L415, template-pin-mismatch ~L447), `.claude/workflow/scripts/check-slot-scratch-run.ts` (EXPECTED_MODEL L22), `.claude/hooks/infrastructure/effort-evidence.ts` (~L200), `.claude/workflow/scripts/lib/session-trace.ts` (~L196), `.claude/hooks/tests/skill-effort-pins.test.ts`.
- Pooled batch slots: `.claude/skills/meta-batch-slot-{1..5}` render any worker named in a handoff (write-batch, dev-assemble-batch, design-compose-batch, dev-extract-batch, test-*-batch ...). Check how a slot's model pin relates to the worker it renders.
- Template: `.claude/skills/_template/SKILL.md`, agent template `.claude/agents/_template/agent.md`.
- Grounding: `docs/reference-index.md`, `.claude/skills/AREA.md`, `learnings/LESSONS.md`.

## Existing locks
None.

## Your task
1. Research Sonnet 5.5 from primary Anthropic sources (docs.claude.com / platform.claude.com model overview, pricing, effort docs, launch post, model card/system card if public). Verify or refute each claim: cheaper than Opus 5.5 (exact $/MTok), faster (any published latency/throughput), strong writer (any published eval or Anthropic statement). Note what Anthropic says it is best for, context window, effort levels supported, and any known weaknesses vs Opus 5.5. Prefer named practitioners' first-hand reports over listicles. Record URL + date read for every claim, and say plainly when you could not find something.
2. Inspect the live surface above. Classify the skills by work type (e.g. deterministic script wrapper, long-form writing, design/code generation, audit/judgment, orchestration) and say which are Sonnet candidates and at what effort.
3. Map the material forks the operator must decide (e.g. which skills move, per-skill model vs one global model, how the single-model enforcement and pooled batch slots must change, how to validate quality before switching), practitioner questions, and pitfalls.

Write your full map to: OUTPUT_PATH
Keep it tight: findings with evidence (file:line or URL+date), forks as questions with your recommended option and reason, pitfalls. When done, stop.
