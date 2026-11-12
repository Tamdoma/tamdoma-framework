# Fork notes, chart dispatch-contract, fork inline-completion, slot C

You are slot C, a consultant to the chart door (slot A, hc terminal t3k) in /home/ivan/Work/infra/tamdoma/framework. Write blind notes for one fork. Work independently: do not read other slots' files for this fork, and do not read slots/map-merged.md or forks/inline-completion.md "## Findings".

## Inputs

- The fork, its question and carries: /home/ivan/Work/infra/tamdoma/framework/issues/chart/dispatch-contract/forks/inline-completion.md, sections "## Question" and "### Carries".
- Intake, report #586 verbatim: /home/ivan/Work/infra/tamdoma/framework/issues/chart/dispatch-contract/INTAKE.md, section "## Source: Tamdoma/tamdoma-framework#586".
- Session direction: /home/ivan/Work/infra/tamdoma/framework/issues/chart/dispatch-contract/forks/signposts.md, sections "## Taken" and "## Needs".
- Related fork paths: /home/ivan/Work/infra/tamdoma/framework/issues/chart/dispatch-contract/forks/typed-entry.md (not yet written; it may add an inline positional operator entry).
- Locks: the carries above. No verbatim operator corrections exist for this fork.
- Live surfaces: .claude/hooks/posttool/posttool-skill.ts (main), .claude/hooks/posttool/skill-completion.ts (completeDispatchResult, closeSkillDeclaredOutputWindow, finalizeDispatchRecord), the pending inline completion reconcile (openPendingInlineCompletion and whatever consumes pending_inline_completions: the next Skill PreToolUse and the reconcile CLI), .claude/hooks/pretool/pretool-skill.ts (pinRequired, isInlineSkill), .claude/hooks/infrastructure/skill-registry.ts (getSkillEffortPin, isInlineSkill), .claude/workflow/scripts/contracts-verify.ts, the SKILL.md frontmatter of dev-build-emdash and dev-build-redirects and of the 7 inline positional skills, .claude/hooks/tests/posttool-skill.test.ts, and git show e00fd7e461.
- One claim to check before relying on it: that an inline handoff dispatch (dev-build-emdash, dev-build-redirects) is completed and its declared-output window closed at launch today. Confirm or refute with the code path, or with a scratch run of the real hook on a disposable repo (no writes to this repo, no model calls).

## Return

Blind notes for Q1 with five parts:
1. Your pick with its reason and cost.
2. Each rejected option with its reason.
3. The evidence, each line with tier (operator, practitioner, better-than-training, model-knowledge), source path or URL, and date read.
4. The pitfalls, each with what removes it (a part of the option, a probe before handoff, a done-criterion, or an operator step).
5. Any question you would ask that the fork does not ask.

Under 60 lines.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/dispatch-contract/slots/inline-completion-C.md, then run:

hc send t3k "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/dispatch-contract/slots/inline-completion-C.md"
