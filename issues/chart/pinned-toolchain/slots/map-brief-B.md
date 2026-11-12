# Opening map, chart pinned-toolchain, slot B

You are slot B, a consultant to the chart door (slot A, hc terminal t3k) in /home/ivan/Work/infra/tamdoma/framework. Think like a systems thinker: find the mechanism that lets a pinned tool go missing or wrong in a consumer repo, not only the two reported lines.

## Inputs

- Intake (operator words and the two reports #605, #590, verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/pinned-toolchain/INTAKE.md
- The session's direction (signposts, A's picks and the needs rows): /home/ivan/Work/infra/tamdoma/framework/issues/chart/pinned-toolchain/forks/signposts.md, sections "## Taken" and "## Needs".
- Live surfaces to inspect at HEAD (the reports cite vendored consumer copies, so re-check each claim): root `package.json` (devDependency `bun`, `trustedDependencies`), `bun.lock`, `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (`runInstall`), `.claude/skills/admin-factory-update/scripts/root-files.ts` (lockfile install), `.claude/hooks/tests/bun-runtime-pin.test.ts`, commit 4ecbcc8d93 (why bun is pinned: "Move to exact 1.4.3 when it ships"), `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` and `data/wrangler-version.txt` (4.54.0, resolved from PATH), `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` and its `data/wrangler-version.txt` (4.143.1, resolved from the project's `node_modules/.bin`), every other spawn of `wrangler` or `bun` in `.claude/`, and how a consumer repo gets its root `package.json` from the updater. A real consumer repo on this machine may be read (never changed) for the installed state, for example under /home/ivan/Work/personal/MDConsultingNY/.
- Locks: none yet in this chart. The operator decides every change to what blocks (needs row N4).

Do not read other slots' map files.

## Return

A territory map, under 90 lines:
1. Verified at HEAD: each report claim still true or not, with file and function.
2. The underlying mechanism(s), in two or three sentences.
3. Material forks: each a question whose answer changes the outcome, with options, what each could break or invite later, and your pick with reason.
4. Practitioner questions and pitfalls over the work's lifetime (bun install scripts and trustedDependencies, wrangler as a project dependency, mise/PATH), with sources: tier, URL or path, date read.
5. Proposed split: leaves, each an independently checkable outcome, with real dependencies only.
6. Outside operations the leaves would name, and the smallest real observation that proves each (free first).
7. Anything redundant that can go with the fix.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/pinned-toolchain/slots/map-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/pinned-toolchain/slots/map-B.md"
