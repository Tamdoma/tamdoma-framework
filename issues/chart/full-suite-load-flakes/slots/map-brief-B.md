# Brief: opening map, full-suite-load-flakes, slot B

You are slot B, consultant to the chart-issues door (slot A, hc terminal t1xr). Repo: /home/ivan/Work/infra/tamdoma/framework (main). Work alone; do not read map-A.md or other slots' map files.

Reading rule: read process text by named section for the step you answer. Locate a section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Name sections, never line ranges.

## Intake and locks

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/full-suite-load-flakes/INTAKE.md (operator decision item 3, verbatim: make the named tests deterministic under full-suite load).
- Session signposts (A's picks, binding for this session): /home/ivan/Work/infra/tamdoma/framework/issues/chart/full-suite-load-flakes/forks/signposts.md section Taken (3a fix at the point the wrong state is created, no new gate; 4a recordings and fixtures; 5a one leaf per independently checkable outcome).
- Live surfaces: /home/ivan/Work/infra/tamdoma/framework/issues/verify-runs.jsonl (scope merge rows with failing command logs), `akrogon flaky`, the merge verify command `bun run framework:verify` in package.json, issues/config.yaml checks and merge_checks, the test files holding each named test (locate them), earlier flake charts issues/chart/verify-flakes, issues/chart/verify-load-flakes, issues/chart/unnamed-verify-reds and closed leaves under issues/closed whose names mention flak, load, verify or emdash (check whether any named test was already in their scope and what they changed), learnings/LESSONS.md.

## Task

Map this chart independently: for each named failing test, its file, the mechanism that makes it fail under load (timeout default, shared port, spawned process readiness, git lock, fixed sleep, shared temp path, ordering) with the code cited, and whether earlier leaves already touched it. Then the material forks whose answer changes the outcome (options, what each could break or invite later), questions a practitioner would ask, pitfalls over the work's lifetime and what removes each, the proposed leaf split by independently checkable outcome with real dependencies only, and how each leaf proves determinism without a live model run (a red-first reproduction under load is preferred to a raised timeout). Note any external operation or pre-existing key part a done-criterion would rest on.

## Return

Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/full-suite-load-flakes/slots/map-B.md, under 1400 words, cite paths. Then run: hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/full-suite-load-flakes/slots/map-B.md"
