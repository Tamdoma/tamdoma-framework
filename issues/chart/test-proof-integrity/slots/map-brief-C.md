# Map brief: test-proof-integrity, slot C

You are slot C, a consultant to the chart door (slot A). Write an independent territory map for this chart. Do not read other seats' map files (`map-*.md` in this folder other than your own) until you have written yours.

## Input

- Intake (read in full, it is the subject): /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-proof-integrity/INTAKE.md — seven seeds: #633 verify memory fan-out, #665 hook tests outside typecheck, #668 hardcoded leaf paths in scripts, #669 `bun test .claude/...` runs zero tests, #670 replay consumer ships tests into children, #671 `process.on('exit')` cleanup in bun tests, #672 cases.json argv drift.
- Session signposts (locks, already taken; read section `## Taken` and `## Needs`): /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-proof-integrity/forks/signposts.md. Key locks: 2a delete a check that cannot prove its claim, name what still catches the failure; 3a a new check only with owner, evidence, a failure that matters and a recovery, reading the one source; 4a gate self-tests are one good case passing and one broken case failing, never literal pins; 6a reproduce each seed at framework head (fixture or inspection) during the map, a seed already fixed at head is closed with what fixed it; 7a one leaf per root mechanism, seeds are its proof cases. Hard limits: read-only on client repos, no paid calls.
- Session instruction (operator message 4, verbatim, applies to every map): "Make the consultants and yourself check if there are systemic issues and if something needs to be simplified Or cut down so that the system could work better. Think about it as a system stinker. Look at all the reinforcing and balancing loops and all of the stock and flow analysis to find the actual problems so the essence gets fixed and these don't pose future problems."
- Live surface (framework repo at /home/ivan/Work/infra/tamdoma/framework, branch main, read only): `package.json` scripts (framework:verify, framework:verify:cheap, framework:verify:core, hooks:typecheck and any other typecheck script), `tsconfig*.json`, `.claude/hooks/scripts/run-verify-stages.ts`, `.claude/hooks/tests/run-with-root-state-guard.test.ts`, `.claude/workflow/scripts/lib/satellite-replay-consumer.ts`, `.claude/skills/_shared/scripts/recording-replay.ts`, `biome.json`, `learnings/LESSONS.md` and the lesson history files each seed names, plus whatever else you find relevant.
- Related earlier charts (read their CHART.md Destination and last marker only): issues/chart/verify-core-waves (Closed 2026-10-26, same symptom as #633), issues/chart/skills-typecheck (handed off 2026-11-14, typecheck of skills scripts), issues/chart/bun-test-isolation, issues/chart/merge-verify-time, issues/chart/library-tests. Check `akrogon status` output or issues/open/ for open leaves touching the same files.

## Task

Write the territory map for this chart:

1. For each seed: does it reproduce at head? Give the command or path:line you used and what you saw. Mark seeds already fixed at head with what fixed them.
2. Root mechanisms: group the seeds by the mechanism that makes a proof pass without proving anything or fail without a defect. Say where seeds do not share a mechanism.
3. Systems view per the operator's message 4: stocks, flows, reinforcing and balancing loops behind these seeds; what to remove or simplify so the class cannot recur, preferring removal over a new check (lock 2a, 3a).
4. Material forks: the decisions the chart must take, each with options, what each option could break or invite later, and your pick with its reason.
5. Pitfalls over the work's lifetime and what removes each.
6. Proposed split: leaves by root mechanism, each with an observable outcome, and any real dependency between them.
7. Practitioner questions the chart should answer, and anything surprising.

Cite every claim with path:line, a command and its output, or a source with date. Mark low-confidence items.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the intake and the seeds' code are the subject here). Reads name sections and never line ranges.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-proof-integrity/slots/map-C.md, then run:

hc send t1xr "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-proof-integrity/slots/map-C.md"
