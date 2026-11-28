# Brief: slot B, final-shape check and leaf review, market-region-pick (2026-11-24)

You are slot B, a consultant for the chart door of `/home/ivan/Work/infra/tamdoma/framework/issues/chart/local-page-plan`. The door works under the operator's full autopilot. Systems thinking first. Prefer removing over adding. Prefer simplicity and function over form.

## Reading rule

Read process text by named section for the step you are answering. Locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other sections under the same rule.

## Context

- Leaf draft under review (one final version): `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/13a63446-ebdc-4596-9f34-a00d88f41a60/scratchpad/market-region-pick/brief.md`, `design.md`, `readiness.yaml` in that folder.
- The seed decision lock: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/local-page-plan/forks/seed-decision-697.md` `## Taken`. It is a lock, not open for redesign.
- The fork: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/local-page-plan/forks/market-region.md`.
- The charting record: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/local-page-plan/forks/recordings-and-split.md`, section "Charting observation 2026-11-24".
- The recorded answer: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/local-page-plan/direct/n9-region-answer/search-volume-7c3e1b1b3f188988.json`.
- Live code: framework repo at HEAD 42c14b81ff. one-main-keyword has landed.

## Task

1. Focused final-shape check of the design's new section "Correction 2026-11-24 (A's, after the N9 charting call)", three points. For each point, say whether it holds against the live code and the recorded answer, with file and function evidence. In particular, check that the task `cut-ideas.ts` builds after the leaf's change has fingerprint `7c3e1b1b3f188988`, and that the stage 2 replay and runner reuse a file named by that fingerprint at $0.
2. Leaf review as the implementer who will build this leaf. Return disagreements only, each with evidence (path and function) and the concrete consequence if the draft is built as written. Cover: can each done-criterion pass within the owned surfaces, is any reader of `homepage.region` or `refused_regions` missing, does any criterion name a test file, assertion or test count, and does anything in the draft require a paid call or a write under `issues/`.

A preference, an untried alternative or a doubt without evidence is not a disagreement. Write "none" when you have none.

## Return

Write your return to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/local-page-plan/slots/n9-final-review-B.md` with two sections, `## Final-shape check` and `## Leaf review`. Then run:

`hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/local-page-plan/slots/n9-final-review-B.md"`
