# Map brief: lean-scoreboard (slots B and C)

You are a consultant seat for the chart-issues door (A) on repo /home/ivan/Work/infra/tamdoma/framework. Your slot letter is in the prompt that pointed you here. Work alone and blind: do not read any other slot's map for this chart (files under /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-scoreboard/slots/ other than this brief) until you have written yours.

## Task

Write an independent territory map for the chart `lean-scoreboard`: the first of 13 charts in a session making the framework leaner. Its job (operator's signposts answer 1a): measure first. Two scoreboards every later chart reports against:

- Client runs: false stops and repair rounds, then minutes per run with fan-out, then tokens.
- Fix loop (this repo's own change process run by akrogon): repair rounds per leaf, verify red rate, merge red rate.

The map covers, proportional to the work: the material forks (decisions that change what gets built), the questions a practitioner who has built agent run telemetry or eval scoreboards would ask, and pitfalls over the work's lifetime, including what each option could break or invite later and not only now. Ground every claim in inspected surfaces (file path, record, command output). For each fork give options, your recommendation with reason and cost, and the evidence.

Questions you should at least settle a position on (you may find others more important):

1. Where do client-run numbers come from? Candidates include consumer repos on GitHub (operator need N4: local checkouts are outdated, read GitHub), Claude transcripts of consumer sessions on this machine (~/.claude/projects/-home-ivan-Work-personal-*), fixture run captures from `akrogon run-check` (~/.claude/projects/-tmp-akr-run-run-*), consumer `.spec/` logs, or fresh measured runs per kept blueprint. What does each actually contain? Inspect samples.
2. What counts as a "false stop" and a "repair round" so that a script can count it objectively (the operator's 4a rule: deterministic code only for objective yes/no or fixed-class facts)? Where does a model have to judge instead?
3. What does the fix-loop scoreboard read, and what is missing in the records (for example: the cause of a merge red; which tests fail on red verify runs)? Which missing parts are owned by akrogon (a separate repo, /home/ivan/Work/infra/akrogon) and so become seeds there rather than leaves here?
4. Is the scoreboard a permanent script, a one-off record, or both? Where does it live, and how does a later chart's leaf report against it?
5. Which baseline window and which runs, and how is noise handled?

## Context you may read

- Operator words, verbatim: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/INTAKE.md (sections `## Source: ...`).
- Session locks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-scoreboard/forks/signposts.md (sections `## Question`, `## Taken`, `## Needs`). Binding: 1a order; 3a proof levels; 4a with the deterministic-code rule and the eleventh-message correction (few fast headless end-to-end tests; deterministic tests only for objective things); 8a carries (this repo only, seeds into akrogon; fix forward; one implementation per job; delete legacy with no live caller).
- Split: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/forks/split.md (section `## Taken`).
- The session's shared opening map: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/slots/map-merged.md (whole file; it is short).
- This chart's intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-scoreboard/INTAKE.md.
- Live surfaces: the repo itself; issues/*.jsonl records; issues/config.yaml; the akrogon repo /home/ivan/Work/infra/akrogon (read-only); consumer transcripts and run captures named above (read-only, never copy secrets or client personal data into your return).

## Research

The operator asked for practitioner research from the last 3 to 4 months (roughly August to December 2026) for each question: named people or teams with a track record who measured agent runs, agent eval scoreboards or CI flake and red-rate dashboards, in case studies, talks or first-hand posts. No listicles, affiliate pages or AI summaries. Name who, why they are worth hearing, where they agree or disagree, and what conditions flip their advice. If you find nothing stronger, say which searches you ran.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Limits

Read-only: change no file except your return file. Run no paid model calls. Do not run `framework:verify`.

## Return

Write your map to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-scoreboard/slots/map-<your slot letter>.md` (map-B.md for slot B, map-C.md for slot C). Plain words, short sentences, every claim with its source path or command. Keep it under about 6,000 words.

Then run: `hc send t4vv "done <your slot letter>: <return path>"`
