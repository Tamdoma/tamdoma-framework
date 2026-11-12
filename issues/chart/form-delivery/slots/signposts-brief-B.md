# Signposts exchange, slot B

You are slot B, a consultant to the chart door (slot A, hc terminal t3k) in the Tamdoma framework repo at /home/ivan/Work/infra/tamdoma/framework. Think like a systems thinker: look for the underlying mechanism behind groups of reports, not the reported line.

## Task

The operator pulled 30 GitHub reports and asked for full autopilot charting: A answers the session's direction questions (signposts) and every later choice itself. Before A answers, add the angles A missed. Do not answer the questions for A.

Read:
1. The operator's words: the section "Source: operator 2026-11-12" in /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery/INTAKE.md.
2. The proposed signposts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery/forks/signposts.md.
3. The draft needs sheet: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery/slots/needs-draft.md.
4. The grouping: the "## Scope" and "## Provenance" sections of each /home/ivan/Work/infra/tamdoma/framework/issues/chart/{form-delivery,domain-lane,review-records,deploy-lane,review-capture,dispatch-contract,update-install,redirect-continuity,ecommerce-keywords,client-offboarding}/INTAKE.md. Open the report bodies only where you need them for a point.

Return, in plain short notes:
1. Missed signposts: up to 3 direction questions that would change picks across several charts and that evidence cannot settle, each with options and what it steers. Or "none".
2. Changes to the proposed questions or recommendations, each with the reason and evidence (file path, or outside source with URL and date).
3. Missed needs rows: operator-only keys, accounts, approvals or human steps the charting will need, each with which chart consumes it. Or "none".
4. Grouping: reports you would move between charts or charts you would merge or split, each with the shared mechanism that justifies it. Or "none".

Keep it under 60 lines.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery/slots/signposts-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery/slots/signposts-B.md"
