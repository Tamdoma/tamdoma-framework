# Map brief, slot B: completion-log-stops

You are slot B, a consultant to the chart door (slot A) for the framework repo at /home/ivan/Work/infra/tamdoma/framework (registered key `framework`, branch main). Work independently: you do not see A's or any other slot's map. Read only; edit nothing except your return file.

## Task

Write an independent territory map for three GitHub seeds that all end in the skill-completion hook blocking a run: Tamdoma/tamdoma-framework#731 (write-content apply-change runs skip their log, NO_LOG), #738 (admin-activate-partner positional run always NO_LOG) and #739 (dev-lens-connector provision's planned operator pause ends LOG_RESIDUE). The map is proportional to the work and covers:

1. Each independently checkable outcome you would split these seeds into (one leaf per outcome; a seed bundling several defects splits; blocked-by only where a leaf consumes another's output), with the files on main it would change and whether it changes model-facing input (prompt, skill text, subroutine) or deterministic code (hook, script, schema).
2. The material forks: questions whose answer changes what a leaf builds, each with 2-3 options, your pick, its reason and cost, and what each option could break or invite later.
3. Practitioner questions and pitfalls over the work's lifetime, each with what removes it (a part of the option, a charting probe, a done-criterion, the model's recorded choice, or an operator step).
4. For each seed's suspected cause and each "Not inspected" item: whether it holds on main today, with path:line evidence, or is stale, already fixed or owned elsewhere. In particular: does the apply-change route's rendered context reach the log step; which other skills declare `argument-kind: positional` with `output-type: log`; does the log contract or residue-triage already have a wait/pause or excuse state.
5. Proofs the leaves need (recorded runs vs fresh runs, synthetic hook fixtures) and any external operation a brief would name.

Cite inspected path:line for every claim about this repo. Evidence tiers: operator material, practitioner, primary docs or code on main, model knowledge only with the searches that found nothing stronger.

## Inputs

- Intake (the three seeds verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/completion-log-stops/INTAKE.md. None of the three carries an operator decision section, so nothing is locked by a seed.
- Session signposts and hard limits (A's picks under full autopilot): /home/ivan/Work/infra/tamdoma/framework/issues/chart/completion-log-stops/forks/signposts.md. Binding here: 3a (fix where the wrong state is created; no new script gate unless a decision names it or it checks text with one right answer), 4a (recordings and synthetic fixtures; re-record a model stage only when a leaf changes its model-facing input, under an operator grant; deterministic work split from re-record work), 5a, 6a (consumer repos read only, no compatibility fallback).
- Standing design rules: /home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md (script-check line: a script decides only what has one right answer; a model's choice is recorded, never a keyword or text match on model output).
- Repo conventions: /home/ivan/Work/infra/tamdoma/framework/CLAUDE.md (edit .ts only, `bun run hooks:typecheck`, `bun run hooks:verify`).

## Live surfaces on main (start here, locate the rest yourself)

- .claude/hooks/posttool/skill-completion.ts (NO_LOG and LOG_RESIDUE branches, how logPath is resolved)
- .claude/hooks/infrastructure/residue-triage.ts, log-facts.ts, handoff.ts, handoff-resolver.ts
- .claude/skills/_shared/subroutines/targeted/apply-change.md, .claude/skills/write-content/subroutines/targeted/apply-change.md, .claude/skills/write-content/SKILL.md (Write Execution Log, Return Format)
- the inject-context renderer that builds a forked run's context (locate it under .claude/workflow/scripts/)
- .claude/skills/admin-activate-partner/SKILL.md and skill frontmatter rules (argument-kind, output-type) wherever they are validated
- .claude/skills/dev-lens-connector/subroutines/connectors/provision.md (Steps 2 and 4 pauses) and the dev-lens-connector SKILL.md halt codes
- the log contract shared by skills (locate the standard log sections and residue definition)
- hook tests under .claude/hooks/tests/ that cover skill-completion

## Related work (do not re-chart it)

- Closed leaves on related ground: issues/closed/ accepted-residue-close, accepted-residue-phase, log-contract, log-path-owner (read their brief.md if you need history).
- Handed charts hooks-reports-import and website-run-defects mention apply-change for other failures (versioning, repair dispatch); #516 (closed) was LOG_RESIDUE on apply-change for page lifecycle changes.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the files above are the subject). Name sections, never line ranges, when citing process text; cite code by path:line.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/completion-log-stops/slots/map-B.md, then run:

hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/completion-log-stops/slots/map-B.md"
