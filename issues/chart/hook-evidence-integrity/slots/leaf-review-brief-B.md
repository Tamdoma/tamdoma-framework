# Leaf review brief for slot B: hook-evidence-integrity

You are slot B, a consultant. Review three draft leaf contracts as the implementer who will build them. Return disagreements with evidence only. Do not edit any file except your return file.

## Reading rule

Read process text by named section for the step you are answering. Locate a section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable. The full source stays allowed when the source is the subject of the work, which here means the code files the drafts name. Name sections, never line ranges, when you read process text.

## Inputs

- Chart: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-evidence-integrity/CHART.md`, `INTAKE.md`, `forks/split.md`.
- Drafts, one folder per leaf, each with `brief.md`, `design.md`, `readiness.yaml`, `state.yaml`:
  - `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/9f0a484c-b916-4622-a1a1-a39029024753/scratchpad/hook-evidence-integrity/blueprint-identity-match/` (#357)
  - `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/9f0a484c-b916-4622-a1a1-a39029024753/scratchpad/hook-evidence-integrity/trial-append-order/` (#358)
  - `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/9f0a484c-b916-4622-a1a1-a39029024753/scratchpad/hook-evidence-integrity/lifecycle-prune-references/` (#361)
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

Write to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-evidence-integrity/slots/leaf-review-B.md`:

- One section per leaf. Each disagreement gets a code (B1, B2, ...), the draft line it targets, your correction and its evidence as path:line on main.
- Write "no disagreement" for a leaf you accept.
