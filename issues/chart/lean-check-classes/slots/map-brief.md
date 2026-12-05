# Map brief: lean-check-classes (slots B, C and D)

You are a consultant seat for the chart-issues door (A) on repo /home/ivan/Work/infra/tamdoma/framework. Your slot letter is in the prompt that pointed you here. Work alone and blind: do not read any other slot's map for this chart (files under /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-check-classes/slots/ other than this brief) until you have written yours.

## Task

Write an independent territory map for the chart `lean-check-classes`: chart 4 of 13 in a session making the framework leaner. Its job (split 2a): remove blocking checks by class where the check touches no walk state. Checks that read or change walk state (phase advance, completion judging, dispatch and checkpoint records, phase sequence) belong to the next chart, `lean-walk-control`, which rebuilds walk control; a check moved there is not ported only to be deleted later. Quality judges inside `dev-build-astro` and `dev-build-emdash` belong to `lean-astro-lane`.

The operator's rules for this chart:

- Signposts 5a: the operator approves classes once: wording, format and shape checks; repeated type checks; checks whose part is deleted. Checks on outcomes are decided only by name. Protection checks never go.
- Signposts 4a with the operator's addition: deterministic code stays only where it decides something objectively checkable (a fixed classification, a yes/no fact, exists or not) and so helps the agent; deterministic code that judges quality, wording or style, or stops a run on something a model must judge, goes.
- Signposts 3a: each cut names what still catches the failure; proofs are records, not new permanent tests.
- Needs row N3 (pending, operator-only): the list of protection checks that must never go (identity, target, approval, secrets, client-original write guards, destructive or public effects). The map proposes the concrete list for the operator to confirm or edit; it does not settle it.

The map covers, proportional to the work: the material forks (decisions that change what gets built), the questions a practitioner who has pruned guardrails in an agent harness would ask, and pitfalls over the work's lifetime, including what each option could break or invite later and not only now. Ground every claim in inspected surfaces (file path, record, command output). For each fork give options, your recommendation with reason and cost, and the evidence.

Questions you should at least settle a position on (you may find others more important):

1. Inventory and boundary. Which blocking checks exist today: Write/Edit validators (`.claude/hooks/validation/`), enforcement rules (`.claude/hooks/infrastructure/enforcement/`), pretool and userprompt hooks, `settings.json` permissions, skill `verification-gates.json` files outside `dev-build-astro` and `dev-build-emdash`, skill checker scripts that stop a run, `HALT:` codes in skill text, and repo-level scanners run by verify (`scan-skill-shape.ts`, `contracts-verify.ts` and similar)? For each, does it touch walk state (goes to lean-walk-control), sit in dev-build-astro/-emdash (goes to lean-astro-lane), or stay in this chart? Name the test you used to decide.
2. Pain. Which checks actually stop work, how often and how often wrongly? `.git/tamdoma-blocks.jsonl` (about 9,800 lines) is the live block log; earlier maps counted 134 real blocks in 7 weeks, 73 of them hook crashes. Count by code and class, and separate crashes, true stops and false stops where the record allows. Use `issues/chart/lean-scoreboard/baseline/` for the fix-loop baseline.
3. Classes. Give each 5a class a concrete predicate a script or a reviewing agent can apply (wording/format/shape; repeated type check; part deleted), plus any class the earlier maps proposed (already only warns under the default profile; cannot run; process-shape checks such as parallel-required; log-form completion codes). For each class: members, what still catches the failure once it goes, and whether it is a removal or a change to "record and do not stop".
4. Protection list (N3). Propose the exact list of checks that must never go, by file and rule, and the checks that mix protection with form in one file (for example `validate-handoff-schema.ts`). How is a protection check proven still to refuse a known-bad input after the cut?
5. Hook crash behavior. A crashing hook blocks today in some entry points and passes in others. Does this chart change that, and for which hooks? What could a fail-open change let through?
6. Outcome checks decided by name. Which outcome checks fall in this chart's scope, and how should the operator see them (one batch per area, with what evidence per check)?
7. Quality judges outside dev-build-astro/-emdash (for example `test-verify/scripts/check-writing-pages.ts`, `write-review-copy/scripts/check-review-edit.ts`, `design-create-compositions` checkers, `test-audit-design-impeccable` scoring, satellite network audits). This chart, lean-astro-lane, another chart, or left alone? Under 4a, does "goes" mean deleted, or kept as a measurement handed to a model as evidence?
8. Leaf split. How would the work split into leaves that can run in parallel, given that lean-tests (handed off, epic `issues/open/lean-tests/`) is already cutting tests by class and auditing hook test files area by area? A check's tests go with the check (carry 2026-11-09 4a); name the overlap and who owns it.
9. Consumers and regrowth. Could a consumer repo rely on a stop as its signal to fix input (consumers are read on GitHub, N4)? What stops new form checks from being added back?

## Context you may read

- Operator words, verbatim: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/INTAKE.md (sections `## Source: ...`).
- Session locks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-check-classes/forks/signposts.md (sections `## Taken`, `## Needs`). Binding: 3a, 4a with the deterministic-code rule and the eleventh-message correction, 5a, 8a carries (this repo only, seeds into akrogon; fix forward, no migration layer; one implementation per job; delete legacy surfaces with no live caller; a guard goes with its part).
- Split: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/forks/split.md (section `## Taken`).
- Shared opening map: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/slots/map-merged.md (whole file; it is short). Earlier per-slot sections on checks: map-B.md sections `### C5` and `### C6`, map-C.md sections `### C4` and `### C5`, map-A.md section `### M5` in the same folder.
- Practitioner research already gathered: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/slots/practitioners-B.md (section `### Deterministic checks versus judgment (item 2)`), practitioners-C.md (section `## 2. Deterministic guardrails versus model judgment`).
- Lean-tests decisions that touch checks and their tests: /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/forks/cut-rule.md and wiring.md (sections `## Taken`); handed-off leaves under /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/ (read the index files and only the briefs you need).
- Live surfaces: the repo itself (`.claude/hooks/`, `.claude/settings.json`, `.claude/skills/*/verification-gates.json`, skill `scripts/` folders, `.claude/workflow/`, `package.json`); `.git/tamdoma-blocks.jsonl`; `issues/timings.jsonl`, `issues/merge-attempts.jsonl`; `learnings/LESSONS.md` and `learnings/history/`; earlier charts under `issues/chart/` (for example check-accuracy, checker-false-reports, agent-latitude, framework-check-review) and closed leaves under `issues/closed/`. Consumer repos on GitHub through `gh` (read-only).

## Research

The operator asked for practitioner research from the last 3 to 4 months (roughly August to December 2026) for each question: named people or teams with a track record who pruned guardrails, policy hooks or validators in agent harnesses, or measured false-stop cost, in case studies, talks or first-hand posts. No listicles, affiliate pages or AI summaries. Start from the session's practitioner files above and add only what they lack for this chart's questions. Name who, why they are worth hearing, where they agree or disagree, and what conditions flip their advice. If you find nothing stronger, say which searches you ran.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Limits

Read-only: change no file except your return file. Run no paid model calls. Do not run `framework:verify` or any full test lane; a single small test file run with `bun test <path>` is allowed when it settles a fact.

## Return

Write your map to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-check-classes/slots/map-<your slot letter>.md` (map-B.md for slot B, map-C.md for slot C, map-D.md for slot D). Plain words, short sentences, every claim with its source path or command. Keep it under about 6,000 words.

Then run: `hc send t4vv "done <your slot letter>: <return path>"`
