# agent-latitude: leaf draft review, third pass (B and C), pilot leaves only

The operator answered Part 2 of your second pass on 2026-10-16 with "1a | 2a":
- 1a: an orchestrator agent runs each trial (one `claude -p` session from a frozen snapshot, fixed prompt and settings for both arms). Foreclosed 1b, the scripted driver.
- 2a: a trial that stops before the end of content-verify, for a reason other than trial setup, counts its stop as one repair round, labelled by the separate reviewer like any round; a time-out is labelled machine or environment. Foreclosed 2b (B's view: a stop is no round, reported apart, an arm with an unfinished trial cannot pass).
- The operator also set slot A for this issue to Claude Code, Opus 5.5, medium effort (`slots:` block in the draft ISSUE.md).

The full text is in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/forks/pilot.md` under "Leaf-draft review addition".

A rewrote the pilot-trials brief and design from your second-pass lists (snapshot instead of enter-blueprint, fixed orchestrator contract, one lease owner, a collector that keeps refused calls, runner stop at the content-verify exit, one trial time limit, trace and freeze record, cost with the fork-child check, retry definition, batch writers) and updated new-rules-pilot to match.

## Drafts to review

Folder: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/agent-latitude-drafts/`
- `pilot-trials/brief.md`, `pilot-trials/design.md`
- `new-rules-pilot/brief.md`, `new-rules-pilot/design.md`
- `ISSUE.md` (slots block)

Review only these files. Do not review other charts' drafts or closed leaves.

## What to check

1. Did A carry each requirement from your second-pass Part 2 return correctly? Name any that is missing or wrong.
2. Can each pilot-trials done-criterion be met by an implementer with the machinery on main at 4eb9edec6 plus block-ledger?
3. Do the two leaves agree on the 2a stop count, the bar arithmetic and what new-rules-pilot must not change?

## Rules

Disagreements only, each with evidence (path:line) and the exact change, naming the draft file. If none, write "No change." Exclude `.env*` from every grep (`--exclude='.env*'`), never open `.env` files, and do not read `.spec/orchestrator`. Edit no file except your return file.

## Return

- Slot B: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/slots/handoff-review-3-B.md`
- Slot C: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/slots/handoff-review-3-C.md`
