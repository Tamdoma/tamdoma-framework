# Leaf review, chart log-path-rule, slot C

You are slot C, a consultant to the chart door (slot A, hc terminal t3k) in /home/ivan/Work/infra/tamdoma/framework.

## Input

Review the draft handoff as the implementer who must deliver it: /home/ivan/Work/infra/tamdoma/framework/issues/chart/log-path-rule/slots/leaf-drafts/log-path-owner/ISSUE.md and /home/ivan/Work/infra/tamdoma/framework/issues/chart/log-path-rule/slots/leaf-drafts/log-path-owner/resolver-log-path/ (brief.md, design.md, readiness.yaml, state.yaml). The binding decisions it copies are in /home/ivan/Work/infra/tamdoma/framework/issues/chart/log-path-rule/forks/log-path-owner.md `## Taken`. The leaf-file rules are in /home/ivan/.claude/skills/chart-issues/assets/shapes.md, sections `## Leaf files` and `## Preflight and validation`, and /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

Return disagreements with evidence only: a criterion that cannot pass within the leaf's ownership, a criterion naming a test file, assertion or count, a binding decision without a home, a claim about code at HEAD that is false, a surface the implementer would have to guess, or anything that touches `issues/`. You may run scratch probes from a temp directory and the existing tests read-only. No writes to this repo, no model or outside calls. Never read .env files or token values.

## Return

Under 30 lines, each point numbered L1, L2, … "No defect" is a valid return.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/log-path-rule/slots/leaf-review-C.md, then run:

hc send t3k "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/log-path-rule/slots/leaf-review-C.md"
