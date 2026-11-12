# Brief: fork notes, rule-fate, chart humanizer-occurrence-count

You are slot B. This is the fork-notes exchange for the fork `rule-fate`. Write your own blind notes. This is your position, not a review of A. You do not see A's notes or A's map.

## Task

Answer the two questions in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/humanizer-occurrence-count/forks/rule-fate.md`, section `## Question`, with its `### Carries`.

The note has the five parts defined in `/home/ivan/.claude/skills/chart-issues/assets/questions.md`, section `## Blind peer exchange` (the sentence that begins "Each returned peer file is blind notes per question"). Read that section by name. Do not restate its parts.

For each option you weigh, say what happens for the operator after picking it, what it deletes or adds, and what it could break or invite later.

Three points to cover in your evidence, each with the file and function you read:

1. For option 1a, the full list of holders that name the em-dash rule or its id and would have to change: the validator library, the contract library, the changelog skill, the backlink audit skill and its Python fixture checker, tests and fixtures. Say for each whether it is deleted or edited.
2. For option 1a, whether editing the contract index, deleting the contract's em-dash rule file, or editing the backlink audit's `anti-ai-smell.md` makes any committed recording stale or any existing test red. A recording is stale when a model-facing input of the recorded session changed. Say what the tests that replay those recordings actually compare, and whether a paid re-record would be needed.
3. For option 1b, how the count is repaired for one rule without a second counting mode in the runner, or say that it cannot be done without one and what the smallest honest shape is.

The answer to Q1 is a change to what blocks. By the signposts the operator decides it. Your pick is your recommendation to the operator, not a decision.

## Limits

- Read-only in the repo and in akrogon. The one file you write is the return file named below.
- No subagents and no other agents. No paid call, no outside call, no network.
- Do not run `bun run framework:verify` or any whole verify lane. Running one existing free test file or script is allowed when it writes nothing inside the checkout.
- A free local probe is allowed in a new temp folder outside the repo. Delete it and say so.
- No git write of any kind.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. The one process text this brief cites is the `## Blind peer exchange` section named above. You choose your own evidence.

## Context you receive

- Intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/humanizer-occurrence-count/INTAKE.md`.
- The fork file named above: its `## Question` and `### Carries`. Its `## Findings` and `## Taken` are empty.
- Signposts: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/humanizer-occurrence-count/forks/signposts.md`, sections `## Taken` and `## Needs`.
- Your own map: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/humanizer-occurrence-count/slots/map-B.md`. Content you already hold is not read again.
- No operator correction exists for this fork.

## Return

Write your notes to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/humanizer-occurrence-count/slots/rule-fate-B.md`. Plain words, short lines.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/humanizer-occurrence-count/slots/rule-fate-B.md"
```
