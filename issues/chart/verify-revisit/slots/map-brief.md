# Opening map brief (A, B, C, blind)

You are consultant <slot> on a chart door for the framework repo. Work independently. Do not read other seats' map files under this folder (`map-A.md`, `map-B.md`, `map-C.md`) until you have written yours. Make no edits, commits or runs that change the repo; read-only commands and reading kept logs are fine. Do not run `bun run framework:verify` or any whole suite (it takes about 20 minutes and loads the host); use kept logs and timing records instead.

Reading rule: read process text by named section for the step you answer; locate the section before reading it, batch independent reads with bounded output, and read content you already hold at most once. Sections you have not read, content that changed, and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Name sections, never line ranges.

## Intake

Read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-revisit/INTAKE.md` (operator words verbatim plus agent findings).

## Task

Produce an opening territory map for: making `bun run framework:verify` (the merge check, about 20 minutes wall time) substantially shorter without lowering what it catches. The operator asked for every angle: cutting flaky tests, cutting unnecessary tests, and anything else you find. The tests are old and need a detailed revisit.

Ground every claim in inspected evidence (path, script name, log path, measured seconds). Live surfaces to start from:

- `/home/ivan/Work/infra/tamdoma/framework/package.json` scripts `framework:verify`, `framework:verify:cheap`, `framework:verify:core`, `framework:verify:rest-a`..`rest-d`, and the scripts they call
- `.claude/hooks/scripts/run-verify-stages.ts`, `run-with-root-state-guard.ts`
- kept verify logs: `issues/verify-runs.jsonl` (each run's `commands[].log`), `issues/timings.jsonl`, `issues/open/**/implementation/check-verify-*.log`, `issues/closed/**/check-verify-*.log`
- `akrogon flaky` output (in INTAKE.md) and `akrogon flaky` itself
- earlier speed charts and what they decided: `issues/chart/{verify-gate,split-phase-gates,verify-speed,test-cost,test-scratch,suite-reshape}/CHART.md` and their forks; their handed leaves under `issues/closed/` or `issues/open/`
- `learnings/LESSONS.md` lines about tests
- host: 32 cores (check `nproc`), other repos' runs share it

Questions the map must answer with numbers where possible:

1. Where do the 20 minutes go? Critical path of the parallel `core` stage, the longest scripts, cheap stage time, setup time.
2. Which tests or scripts are redundant (same defect class caught elsewhere), obsolete (guard removed code or a retired process), or low value per minute? Name concrete candidates.
3. Which tests are flaky, why, and is each fix or delete?
4. Structural options: parallelism layout, per-file isolation cost, browser and subprocess launches, fixtures rebuilt per test, recorded vs live runs, sharding, caching unchanged results, moving checks out of the merge gate to a different trigger, etc. For each, what it could break or invite later.
5. What earlier charts already tried, what they rejected and why, so the door does not run in circles.
6. Practitioners: who has cut large test suites at scale (name person or team, source with URL and date read), where they agree and disagree, and which conditions flip their advice.

## Output

Write your map to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-revisit/slots/map-<slot>.md` with sections: Time budget (measured), Candidates to cut (each with evidence and the defect class and where else it is caught), Flaky (each with cause and fix-or-delete), Structural options (each with gain estimate labelled as such, and what it could break later), Earlier charts, Practitioners, Proposed forks (material questions the operator must settle, one line each), Pitfalls. Keep it under 250 lines. End with `Last operation:` and `Next:` lines.
