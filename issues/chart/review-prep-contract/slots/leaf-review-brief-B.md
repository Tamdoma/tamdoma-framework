# Leaf review brief for slot B: review-prep-contract

You are slot B, a consultant. Review two draft leaf contracts as the implementer who will build them. Return disagreements with evidence only. Do not edit any file except your return file.

## Reading rule

Read process text by named section for the step you are answering. Locate a section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source stays allowed when the source is the subject of the work, which here means the code files the drafts name. Name sections, never line ranges, when you read process text.

## Inputs

- Chart: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/review-prep-contract/CHART.md`, `INTAKE.md`, and `forks/parked-digest-recovery.md`, `forks/inventory-source.md`, `forks/audit-steps.md`, `forks/split.md`.
- Two forks changed the opening map's direction after your earlier rebuttal. Check them first:
  - `inventory-source`: the script writes the review-prep log itself instead of printing paths for the worker to copy, and the deliverable-verification refusal message is not changed.
  - `audit-steps`: the preflight and post-audit entry points are deleted instead of gated by mode, because per-site and network-comparison already run both in-process.
- Drafts, one folder per leaf, each with `brief.md`, `design.md`, `readiness.yaml`, `state.yaml`, plus the issue's `ISSUE.md` one level up:
  - `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/b3309e61-e52c-401c-8bd9-f4399217f76e/scratchpad/leaves/review-prep-log/review-prep-log/` (#359)
  - `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/b3309e61-e52c-401c-8bd9-f4399217f76e/scratchpad/leaves/audit-route-steps/audit-route-steps/` (#363)
- Contract rules: `/home/ivan/.claude/skills/chart-issues/assets/shapes.md` sections "Leaf files" and "Preflight and validation", and `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.
- Code on framework main `6a8e5a85b` under `/home/ivan/Work/infra/tamdoma/framework`.

## Task

For each leaf, check as its implementer:

1. Can every done-criterion be met inside the leaf's owned surfaces, and is each an observable result rather than a test file, assertion or count?
2. Is the cause right on main, and does the fix remove the failure class rather than one case?
3. Does any consumer of the changed state break, and is it named?
4. Is anything bloated: a new helper where an existing one serves, a check that something upstream already guarantees, or scope beyond the report?
5. Is any `Open for the plan:` question one the chart must answer instead?

## Return

Write to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/review-prep-contract/slots/leaf-review-B.md`:

- One section per leaf. Each disagreement gets a code (B1, B2, ...), the draft line it targets, your correction and its evidence as path:line on main.
- Write "no disagreement" for a leaf you accept.
