# Opening map brief, seat C

This is a second, independent run. Your earlier map in this session (map-C.md) came from a different model. Do not read map-C.md or reuse its conclusions or numbers; redo your own research and measurements from the sources.

You are consultant seat C for the chart door (seat A) in /home/ivan/Work/infra/tamdoma/framework. Work alone. Do not read other seats' files under /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/d02003fd-b4ec-4fa6-aca1-ec4911f73988/scratchpad/door. Do not edit any repository file. Write your answer only to the return path below.

## Intake (operator's words, verbatim)

> I need you to find me an inefficiency in the framework that we can improve by at least 20%. One small thing that will either improve the cost, the speed or the quality or all three, or just the two. Use slot b and slot c consultants (they're already active in this herdr tab). Once you discuss it and find it, before charting tell me what it is, and then I'll decide if this will be autopilot mode.

## Task

Map the territory independently and propose your best candidates: one small change in this repository that measurably improves cost, speed or quality (ideally two or three) by at least 20%. "Small" means one leaf-sized change, one outcome, no redesign.

"Framework" covers both the product (skills, blueprints, hooks, workflow scripts under .claude/ that agents run to build client sites) and its own development loop (checks such as `bun run framework:verify:cheap` and `bun run framework:verify` that every leaf and merge runs). Pick where the evidence is strongest.

## Live surfaces (start points, not limits)

- /home/ivan/Work/infra/tamdoma/framework/docs/reference-index.md (area index), /home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md
- /home/ivan/Work/infra/tamdoma/framework/package.json (verify scripts)
- Measured history: /home/ivan/Work/infra/tamdoma/framework/issues/timings.jsonl (check_start/check_end with duration_ms per check, phase, slug), issues/verify-runs.jsonl (per-run commands, start/end), issues/merge-attempts.jsonl (outcomes, start/end, pressure), issues/log.jsonl (lifecycle events), issues/token-ledger.yaml (per-step token counts), issues/red-records.jsonl
- `akrogon flaky` lists flaky tests (handoff-schema-subroutine-contracts dominates on 2026-10-24)
- Recent verify work already landed: /home/ivan/Work/infra/tamdoma/framework/issues/closed/verify-revisit/ (ISSUE.md and each leaf's implementation/report.md)
- Skills and workflow: /home/ivan/Work/infra/tamdoma/framework/.claude/skills/, .claude/workflow/, .claude/hooks/

## Locks

None yet.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You still choose your own evidence and may locate other needed sections under the same rule.

## What to return

Up to three candidates, ranked. For each:

1. The change in one or two sentences, with the file(s) and function(s) involved.
2. Baseline: the measured number today (cite the file and how you computed it, e.g. a jq query over timings.jsonl), and which axis it moves: cost, speed, quality.
3. Expected gain with its arithmetic, and why it clears 20%.
4. Mechanism: why the waste exists, cited by path and line.
5. What the change could break now or invite later, and what removes each risk.
6. How a leaf would prove the gain: the measurement and the deliberate break that must fail.
7. Your confidence (high, medium, low) and what would change your mind.

Then list: material forks the operator must decide, questions a practitioner would ask, and evidence tiers (operator, practitioner, better-than-training, model-knowledge) for each claim.

Keep it compact. Measured evidence beats estimates.

## Return path

/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/d02003fd-b4ec-4fa6-aca1-ec4911f73988/scratchpad/door/map-C2.md
