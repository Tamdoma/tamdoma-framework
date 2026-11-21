# Map brief, slot B: review-copy-cost

You are slot B, a consultant to the chart door (slot A) for the framework repo at /home/ivan/Work/infra/tamdoma/framework (registered key `framework`, branch main). Work independently: you do not see A's or any other slot's map. Read only; edit nothing except your return file.

## Task

Write an independent territory map for GitHub seed Tamdoma/tamdoma-framework#729 (write-review-copy website review cost). The map is proportional to the work and covers:

1. Each independently checkable outcome you would split #729 into (one leaf per outcome; a bundled seed splits without a decision), with the files on main it would change and whether it is a change to model-facing input (prompt, skill text, pin) or deterministic code.
2. The material forks: questions whose answer changes what a leaf builds, each with 2-3 options, your pick, its reason and cost, what each option could break or invite later.
3. Practitioner questions and pitfalls over the work's lifetime, each with what removes it (a part of the option, a charting probe, a done-criterion, the model's recorded choice, or an operator step).
4. For each observation in the seed (Observations 1-5 and the consumer's local change M1-M4, the test/guardrail removals and the package.json drift): whether it still applies on main today, with path:line evidence, or is already fixed, stale or owned elsewhere.
5. Proofs the leaves need (recorded runs vs fresh runs) and any external operation a brief would name.

Cite inspected path:line for every claim about this repo. Evidence tiers: operator material, practitioner, primary docs or code on main, model knowledge only with the searches that found nothing stronger.

## Inputs

- Intake (verbatim seed with the consumer's diff): /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-copy-cost/INTAKE.md. The diff is the consumer's installed copy at release 33ddfafc, not main.
- Session signposts and hard limits (locks, A's picks under full autopilot): /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-copy-cost/forks/signposts.md. Binding here: 2a (locked decisions land verbatim; consumer patches are evidence adopted per mechanism after inspection on main, stale hunks dropped), 3a (fix where the wrong state is created; a script may compute evidence such as repeated passages that a model decides on; no new script gate unless a decision names it or it checks text with one right answer), 4a (recordings and synthetic fixtures; re-record a model stage only when a leaf changes its model-facing input, under an operator grant; deterministic work split from re-record work), 5a, 6a (consumer repos read only), 7a (#734 lands verbatim; #729's pin-test removals are a fork in this chart, blocked by the #734 leaf where they share files).
- #729 has no operator decision section; the "Operator decisions" line in its local-change section is the consumer operator's choice during their run, evidence, not a lock.
- Standing design rules: /home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md (note the script-check line: a count, share or similarity score never stands in for a model's choice unless an outside standard or the operator's words for this outcome supply it).

## Live surfaces on main (start here, locate the rest yourself)

- .claude/skills/write-review-copy/ (SKILL.md, subroutines/lanes/, scripts/check-review-edit.ts, kit/quickref.md)
- .claude/skills/test-verify/scripts/check-writing-pages.ts and .claude/hooks/tests/check-writing-pages.test.ts
- .claude/skills/write-content/libraries/writer-brief.md (§4, §7)
- .claude/workflow/scripts/contracts-verify.ts (EFFORT_ORACLE, ExpectedModel), .claude/workflow/effort-pins/, .claude/hooks/tests/skill-effort-pins.test.ts
- unit outcome records and phase acceptance: batch-lane.ts, recheck-completion.ts, advance-phase (locate them)
- .claude/hooks/tests/agent-ledger.test.ts (factNames), package.json scripts

## Related work (do not re-chart it)

- Handed leaf for #734: /home/ivan/Work/infra/tamdoma/framework/issues/open/fable-design-pins/fable-design-pins/ (brief.md, design.md). It owns contracts-verify.ts ExpectedModel/EFFORT_ORACLE for design skills, the slot count, and recorded-pin tests in declared-surfaces.test.ts and media-intake-spine.test.ts.
- Waiting chart for #721/#722 (writer side of near-identical town pages): /home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/CHART.md and its leaf drafts under slots/leaf-drafts/ (writers-write-full-unique-pages).
- #688 (synthetic effort mismatch) is closed, fixed upstream.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the files above are the subject). Name sections, never line ranges, when citing process text; cite code by path:line.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-copy-cost/slots/map-B.md, then run:

hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-copy-cost/slots/map-B.md"
