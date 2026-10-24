# Opening map brief, slot B

You are consultant slot B for a chart door (slot A runs it). This is the shared opening map for ten handed charts. Work blind: do not read any `map-A.md` or other slot's file. Do not edit code or issue files other than your return file.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. You still choose your own evidence and may locate other needed sections under the same rule.

## Context

Repo: /home/ivan/Work/infra/tamdoma/framework at HEAD (main). Destination for every chart is this repo except blepsis-legacy-guard, whose fix may land in /home/ivan/Work/infra/blepsis. Each chart's intake (verbatim GitHub reports plus operator words) is at `/home/ivan/Work/infra/tamdoma/framework/issues/chart/<slug>/INTAKE.md`. Standing design rules for leaves: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Prior charts live in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/` and closed leaves in `issues/closed/`.

Charts, in the order they will be taken:

1. satellite-audit-blockers (#306, #307, #308, #309)
2. completion-evidence-gate (#303, #305). Note: #303 follows from a decision in `issues/chart/dispatch-records` (pre-ledger replay narrowed to transcripts with no async Agent or background Bash launch).
3. satellite-config-evolution (#302, #304)
4. media-range-seek (#311). Regression relative to `issues/chart/video-range`.
5. fleet-watch-cron (#300)
6. blepsis-legacy-guard (#299)
7. custom-page-unit (#301)
8. formspark-key-refresh (#312)
9. citation-bot-check (#310)
10. declined-guide-publish (#296). `issues/chart/analytics-apply-declined` put it off route.

Known locks: operator chose these ten charts and this order; lifecycle route for all; #302/#303 reporter projects are not on this machine, so proofs use test fixtures. Live proofs that need outside accounts (Cloudflare Workers for media-range-seek and fleet-watch-cron, one throwaway Formspark form for formspark-key-refresh, paid Claude launches for completion-evidence-gate) wait for operator grants.

## Task

For each chart, verify the reported defect at HEAD (cite path:line), then map: the material forks (questions whose answer changes the outcome), what each option could break or invite later, practitioner questions, pitfalls over the work's lifetime and what removes each, external operations that need a real proof call, cross-chart dependencies or shared files, and whether the chart is really one outcome or should split or merge. Mark anything you think is already settled with its evidence. Cite evidence with tier (operator, practitioner, better-than-training, model-knowledge), source and date.

Keep it compact: one section per chart, at most about 300 words each.

## Return

Write your map to exactly: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-audit-blockers/slots/map-B.md`
