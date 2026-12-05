# Review brief: slot D joins chart lean-tests

You are consultant D on chart lean-tests, joining after every fork was answered. The operator wants a fresh read: which taken decisions would you change, and why.

## What the chart is

The test suite and merge verify of the Tamdoma framework (/home/ivan/Work/infra/tamdoma/framework, main checkout, read only) are too large and too flaky. The destination: a short named set of fast headless end-to-end tests as the main proof, deterministic tests only for objective checks, wording and source-shape pins gone, fixtures shrunk, frozen renderer versions out of default verify, first-run merge red falling, and akrogon seeds that stop tests from regrowing. Full verify at merge stays.

## Read

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/CHART.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/INTAKE.md
- Every file in /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/forks/. Each `## Taken` holds the operator's verbatim words and the reading recorded from them; signposts.md holds the session-wide locks and `## Needs`.
- Evidence the forks cite, as you need it: /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/ (map-merged.md, research-regrowth.md, cut-B.md, cut-C.md, last-B.md, last-C.md, seeds-draft.md). Do not read split-B.md or split-C.md if they appear; they are another exchange.
- Filed akrogon seeds: `gh issue view 187 -R Tamdoma/akrogon`, 188, 189.
- Process rules, by section: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md (whole, short).

Reading rule: read process text by named section for the step you are answering. Locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Constraints

Read only on the repo. No paid model runs. Never open, print or write `.env` or `.env.*`. The operator's words are decisions; you may argue that a decision should change, but a preference, a doubt or an untried alternative is not enough. Give a fact with evidence and the concrete consequence if the decision is built as written. Practitioner research from the last 3-4 months counts as evidence; name source, date and tier.

## Return

Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/review-D.md:

1. Decisions you would change. Per item: fork and option, what you would change it to, the evidence (tier, source, date), and the consequence if it stays. Rank by consequence, worst first.
2. Decisions you would keep but tighten: the gap, and the smallest fix.
3. Anything material the chart missed.
4. If nothing should change, say so plainly.

Keep it short and concrete. When done, run: hc send t4vv "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/review-D.md"
