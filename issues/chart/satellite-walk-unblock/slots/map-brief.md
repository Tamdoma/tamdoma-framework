# Opening territory map brief (blind)

You are a consultant seat in a chart door for the repo `/home/ivan/Work/infra/tamdoma/framework`. Work alone. Do not read any other seat's map. Do not edit any repo file. Write only your return file.

## Return path

- Seat B writes `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/4fbf5fdd-7958-4fcc-b3ec-52fc2bf9ef80/scratchpad/door/map-B.md`
- Seat C writes `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/4fbf5fdd-7958-4fcc-b3ec-52fc2bf9ef80/scratchpad/door/map-C.md`

## Operator words (verbatim)

"I've pulled all new issues. Consolidate them and chart them out. Think about it from the systems perspective. How can we do the least to fix the most without breaking anything else? Analze stocks and flows, and analyze all reinforcing and balancing loops."

## Intake

15 unverified GitHub reports, mirrored at `/home/ivan/Work/infra/tamdoma/framework/issues/seeds/506-*.md` through `520-*.md` (Tamdoma/tamdoma-framework#506..#520). Every report read a consumer's vendored framework snapshot, not this source repo. Verify each claim against the source at HEAD before you rely on it: some may already be fixed or differ.

Live surfaces: the paths each seed names under `.claude/`; `docs/reference-index.md` (grounding index); `learnings/LESSONS.md` (historical observations, not rules). Existing locks: none. No open leaves exist (`akrogon status`: no open leaves). Destination repo: framework (registered).

## Task

Write an independent territory map, proportional to the work:

1. Verify: for each seed, one line saying confirmed / differs / already fixed at HEAD, with path:line.
2. Systems model: name the stocks (accumulating state, e.g. hook-state size, stuck dispatch records, live sites with wrong names), the flows that fill and drain them, and every reinforcing and balancing loop the seeds touch. Name the shared mechanisms behind several seeds.
3. Consolidation: group the 15 seeds into destinations (one observable outcome each). For each group say what single change removes the most failures, and which seeds it covers fully vs partly. Rank by leverage: fewest changes for most failures removed, without breaking working paths.
4. Forks: the material decisions per destination, with options, your pick and why, and what each option could break or invite later (not only now).
5. Pitfalls over the work's lifetime and what removes each. Practitioner questions an experienced engineer would ask.
6. External operations any fix would need (API calls, CLI commands) that must be proven with a real call before handoff.

Cite evidence as path:line with tier (code in this repo = better-than-training; your own knowledge only with the searches that found nothing better). Keep it compact.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. Source code under study is the subject of the work and may be read in full.
