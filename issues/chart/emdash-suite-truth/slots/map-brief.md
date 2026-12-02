# Map brief: emdash-suite-truth (slots B and C)

You are a consultant to a chart-issues door (seat A, hc terminal t1xr) under Full autopilot in /home/ivan/Work/infra/tamdoma/framework. Write your own independent territory map for this chart. Other seats map in parallel; you do not see their maps. Edit no file except your return file. Do not commit.

## Reading rule

Read process text by named section for the step you answer: locate the section first, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Inputs

- Intake (seven reports verbatim, A's findings): /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-suite-truth/INTAKE.md
- Locks: the session's signposts, taken: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-suite-truth/forks/signposts.md (section `## Taken`). Binding here: 1a directory-level script per skill test directory, subset copies deleted, no guard; 2a EmDash directory only; 3a core lane only, measured runtime; 4a current product contract is truth unless client data regressed, tests read the source; 5a fix at the owning boundary; 6a reproduce on main first, close fixed reports, reds that block the outcome join the chart; 7a no live outside changes.
- Live surfaces: `package.json` scripts (`test:emdash-*`, `test:static-parity`, `test:e2e:emdash-conversion`, `framework:verify*` lanes), `.claude/skills/dev-build-emdash/test/`, `.claude/skills/dev-build-astro/kit/emdash/` (block-map.json, labels/), `issues/config.yaml` (checks, merge_checks, rerun), `learnings/LESSONS.md`, the closed chart `issues/chart/emdash-base-red/` (prior repair of the same drift).

## Task

Map the chart's territory, proportional to the work:

1. The current state on main (HEAD 01b06a57e2 or later): which of #941-#947 still reproduce, and every red in `bun run test:emdash-conversion` today, each with its cause class (test outdated vs product regression) and evidence. Run what you need; keep logs under /tmp or your scratch, not in the repo.
2. The structural change under signpost 1a: which scripts become one directory script, which subset scripts are deleted or kept (a subset kept only when another lane or a tool calls it by name; grep callers in `.claude/`, `issues/config.yaml`, docs), where the directory script goes in `framework:verify:core`, and its measured runtime and any isolation or port conflicts when run in a lane with the others.
3. Material forks: questions whose answer changes the leaves, with options, your pick, and what each option could break or invite later.
4. Pitfalls over the work's lifetime and what removes each.
5. Proposed split into leaves (independently checkable outcomes; only real dependencies ordered).
6. Reports you would close now as delivered, with the delivering commit and the run that shows it.

Keep it under 120 lines, facts with path or command evidence.

## Return

Write to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-suite-truth/slots/map-<your slot letter, B or C>.md`, then run `hc send t1xr "done <your slot letter>: <return path>"`.
