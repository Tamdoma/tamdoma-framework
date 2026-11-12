# Brief: leaf review, chart batch-library-selection

You are slot B. This is a new exchange in the same chart.

## Task

Review one draft leaf as the implementer who will receive it. The draft is three files:

- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/f47ceb42-3902-49dd-a17d-8dac87cd9482/scratchpad/leaf/batch-library-selection/batch-library-map/brief.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/f47ceb42-3902-49dd-a17d-8dac87cd9482/scratchpad/leaf/batch-library-selection/batch-library-map/design.md
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/f47ceb42-3902-49dd-a17d-8dac87cd9482/scratchpad/leaf/batch-library-selection/batch-library-map/readiness.yaml

The fork they come from: /home/ivan/Work/infra/tamdoma/framework/issues/chart/batch-library-selection/forks/selection.md (sections `## Findings` and `## Taken`).

Return disagreements only, each with evidence (file and function or section, inspected today) and the wording you would write instead. Look for:

- a done-criterion that cannot be met inside the leaf's owned surfaces, or that names a test file, an assertion or a test count;
- a done-criterion whose pass rests on something that exists before the leaf builds and has no proof in readiness.yaml, or rests only on a proof's `limits`;
- a binding decision of the fork that is missing from the design or changed in meaning;
- an owned surface, reader of the deleted key or consumer of changed state that the design misses, found in the code;
- a stated fact that the code contradicts (the map entries, the byte figures, the size-fit behaviour, the unit and repair maps);
- anything the implementer would have to guess.

If you disagree with nothing, say so in one line. Do not restate agreement. Your dissent on fork Q4 (4b) is already recorded in the design. Do not repeat it.

## Limits

- Read-only in the repo and in akrogon. The one file you write is the return file named below.
- No subagents and no other agents. No paid call, no outside call, no network.
- Do not run `bun run framework:verify` or any whole verify lane. Single read-only commands and single test files are fine.
- No git write of any kind.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. This brief cites no process text.

## Return

Write your review to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/batch-library-selection/slots/leaves-B.md`.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/batch-library-selection/slots/leaves-B.md"
```
