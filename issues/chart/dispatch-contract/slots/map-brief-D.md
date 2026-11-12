# Opening map, chart dispatch-contract, slot D

You are slot D, a consultant to the chart door (slot A, hc terminal t3k) in /home/ivan/Work/infra/tamdoma/framework. Think like a systems thinker: find the mechanism(s) that let skill dispatch and the commit hooks disagree with themselves. Four reports share one shape: two parts of the system decide the same fact by different rules. Typed entry refuses a skill its own frontmatter calls user-invocable (#585). The completion hook reports "blocked: NO_LOG" for an inline positional launch that is running fine (#586). Dispatch accepts an outputs.log_path that the write hook later refuses, after the worker's side effects landed (#594). Step-commit holds files touched by overlapping dispatches and nothing commits or announces them once the overlap ends (#580). Do not stop at the four reported lines. The session prefers the fix that leaves fewer parts (signposts 1a, 3a), fixes the producer before adding a check (4a), and keeps one named record per internal fact with every other place deriving from it (7a).

## Inputs

- Intake (operator words and the four reports #585, #586, #594, #580, verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/dispatch-contract/INTAKE.md
- The session's direction (signposts, A's picks and the needs rows): /home/ivan/Work/infra/tamdoma/framework/issues/chart/dispatch-contract/forks/signposts.md, sections "## Taken" and "## Needs". Row N4 (changes to what blocks; dispatch-contract item: "the handoff resolver fills outputs.log_path from the registry, so the write hook's refusal is never reached (#594); typed entry stops refusing user-invocable skills (#585)") is pending. Removing or renaming an entry an operator types (a user-invocable skill name, such as the #585 rename request) goes to the needs sheet first (signposts 3a).
- Live surfaces to inspect at HEAD (all four reports cite vendored consumer copies, so re-check each claim; #586 mentions admin-mini-blueprint, a name that does not exist at HEAD, where the skill is admin-design-mini-blueprint):
  - .claude/hooks/userprompt/typed-entry.ts and its tests
  - .claude/hooks/infrastructure/skill-registry.ts (argument kinds, PREFIX_TO_CATEGORY, user-invocable)
  - .claude/skills/admin-design-mini-blueprint/SKILL.md, .claude/skills/admin-select-extensions/SKILL.md, .claude/workflow/orchestrator/mini-blueprint-plan.md; every other skill declaring both user-invocable: true and argument-kind: handoff
  - .claude/hooks/posttool/posttool-skill.ts and .claude/hooks/posttool/skill-completion.ts (completeDispatch, completeDispatchResult, resolveSkillLogPath, openPendingInlineCompletion), .claude/workflow/scripts/contracts-verify.ts (effort without context: fork), .claude/hooks/tests/posttool-skill.test.ts
  - .claude/hooks/validation/validate-handoff-schema.ts (validateOutputPaths), .claude/hooks/validation/validate-spec-path.ts (decideSpecPath), .claude/hooks/validation/validate-orchestrator-work.ts (decideSkillOutputPath), .claude/hooks/infrastructure/handoff-resolver.ts and its test, .claude/skills/admin-add-business-records/SKILL.md (workspace: admin)
  - .claude/hooks/infrastructure/step-baseline.ts (classifyFrozen, applyOverlap) and .claude/hooks/infrastructure/step-commit.ts, plus whatever releases a hold or commits at phase completion
  - git log on the files above, and closed charts that touched them (issues/chart/dispatch-records, issues/chart/lost-completion-replay, issues/chart/pipeline-plumbing, issues/chart/phase-lifecycle) for earlier decisions that still bind
- Lessons: /home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md line on 2026-09-19 "handoff outputs.log_path without a YYYY-MM-DD- filename prefix is blocked by the spec-path lane" (same late-failure shape as #594), and its history file.
- Real evidence: the #580 network lives in the consumer repo "/home/ivan/Work/personal/MDConsultingNY/Soris Pain Vascular Institute" (read-only; never write; check git status and the network's handoffs). Never read .env files or any token values (operator instruction, whole session).
- Locks: none yet in this chart. The operator decides every change to what blocks (needs row N4). No live or paid outside call is needed or approved.

Do not read other slots' map files.

## Return

A territory map, under 100 lines:
1. Verified at HEAD: each report claim still true or not, with file and function.
2. The underlying mechanism(s), in two or three sentences each. Say whether the four reports are one mechanism or several.
3. Material forks: each a question whose answer changes the outcome, with options, what each could break or invite later, and your pick with reason.
4. Practitioner questions and pitfalls over the work's lifetime (hook rules drifting apart again, holds lost across sessions, a dual-mode skill argument contract), with sources: tier, URL or path, date read.
5. Proposed split: leaves, each an independently checkable outcome, with real dependencies only.
6. Outside operations the leaves would name, if any, and the smallest real observation that proves each.
7. Anything redundant that can go with the fix (duplicate path rules, a refusal that exists only for an old bug, a completion branch no caller needs).

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/dispatch-contract/slots/map-D.md, then run:

hc send t3k "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/dispatch-contract/slots/map-D.md"
