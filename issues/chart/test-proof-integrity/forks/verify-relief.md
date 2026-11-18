# Verify relief (#633)

## Question

1. How does a 22 GB machine stop failing `framework:verify`, and how does a client run stop depending on it?
   - 1a (recommended) Remove framework self-test commands from skill text a client run follows; `run-verify-stages.ts` runs each stage's members with at most `TAMDOMA_VERIFY_JOBS` at once (unset = all at once, today's behaviour); literal runner pins become behaviour checks.
   - 1b Sequential core everywhere. Cost: merge verify about 3.8 times longer on the merge host (646 s to about 2450 s).
   - 1c Automatic cap from free memory (`MemAvailable / 3.5 GiB`). Cost: the 3.5 GiB figure is unmeasured.
   - 1d Remove the client trigger and the pins only. Cost: a consumer's `package.json` edit is refused or overwritten by `framework:update`, so no usable knob.

### Carries

Signposts 2a, 3a, 4a, 5a (forks/signposts.md). Prior: verify-core-waves Closed 2026-10-26 (`rest-d` is 73% of core time).

## Findings

Full notes: slots/map-{A..E}.md, slots/map-merged.md (F1), slots/map-rebuttal-{B..E}.md, slots/final-shape.md, slots/final-check-{B..E}.md.

- better-than-training · `package.json` `framework:verify:core` (head 9ed11cb185) · 17 members under `bun run --parallel`; `bun run --help` on Bun 1.4.4 lists only `--parallel` and `--sequential`, no job limit (A,B,C,D,E) · makes an own limit the only bounded option.
- better-than-training · `.claude/hooks/tests/run-with-root-state-guard.test.ts` test "framework core runs the parallel lanes without chained wrappers" pins the literal prefix; `verify-aliases.test.ts` pins script names and lane structure (A,B,C,D,E) · lock 4a removes them.
- better-than-training · `.claude/skills/write-satellite-content/SKILL.md` `## Verification` runs `bun .../test/content-weaver-contract.test.ts`, `skills:scan`, `hooks:typecheck`, `framework:verify` in client runs (A,C,D); same commands in `design-bootstrap-image-slots/kit/quickref.md`, `dev-cf-pages-deploy/kit/quickref.md` (C) · the client blocker in #633.
- better-than-training · `admin-factory-update/scripts/root-files.ts` refuses a consumer-changed owned script name, and `run-factory-update.ts` stops on local edits (C,E) · a local `--sequential` edit is not durable.
- measured · `issues/verify-runs.jsonl` 2026-11-18: core 646.5 s on this host; intake #633: about 2450 s summed sequential (C) · 1b cost.
- model-knowledge only for per-lane memory: no measurement exists (A,B,C,D,E); searched `.claude/hooks/selftest-timings.json` (time only) (E).

## Taken

A's pick under full autopilot, not operator words: 1a, split into two leaves. Decided by signposts 2a (remove the client run that cannot judge client output) and 4a (pins become behaviour checks), and by #633's Expected ("A consumer can lower the fan-out without a framework test failing"), which only an update-safe setting meets.

Binding decisions:
1. Leaf `client-skill-verify`: skill text a client run follows names no framework self-test command. Removed: `write-satellite-content/SKILL.md` `## Verification` lines running `content-weaver-contract.test.ts`, `skills:scan`, `hooks:typecheck`, `framework:verify`; the same commands in `design-bootstrap-image-slots/kit/quickref.md` and `dev-cf-pages-deploy/kit/quickref.md` (including its bare `bun test .claude/...` line). Text already scoped "from the framework repository" stays. What still catches framework defects: merge verify on every framework commit; the skill keeps its gates step.
2. Leaf `verify-lane-limit`: `run-verify-stages.ts` starts each stage's direct lanes (today's 17 core lanes, 21 cheap members; a `--sequential` bundle such as `framework:verify:rest-d` stays one lane) with at most `TAMDOMA_VERIFY_JOBS` running at once; unset means every lane at once, today's behaviour. The lane lists stay in `package.json` as the one source, read from there, so `contracts-verify.ts`, `verify-aliases.test.ts` and `scratch-root-inventory.test.ts` keep their source. A direct `bun run framework:verify:core` stays uncapped. On SIGINT or SIGTERM every running lane is signalled, queued lanes never start, and the existing signal result is kept. A failing lane's exit code survives and the others still run.
3. Literal runner-string and script-name pins in `run-with-root-state-guard.test.ts` and `verify-aliases.test.ts` are replaced by behaviour checks: with a limit of 2, no more than 2 lanes run at once, all run, a failing lane's code survives (one good case, one broken case).
4. Stated limits: the setting bounds lanes, not workers inside a lane (`hooks:selftest --parallel=8` stays). No default below "all": per-lane memory is unmeasured, so a number would have no named source.

Rejected: 1b sequential (about 3.8 times merge time); 1c computed cap (unmeasured divisor); 1d pins only (consumer cannot keep the edit). Standing dissent: D (no knob needed once the client run is gone), B (sequential baseline for the public command), C (automatic cap).

Final-shape check (slots/final-check-{B,C,D,E}.md) corrections adopted: lane unit (E), one source in `package.json` (C,D), signal handling (B,C), direct-script scope (B,D), lane-not-worker limit (D), split into two outcomes (B R1, D X7).

```text
1a: verify-lane-limit
run-verify-stages.ts
  reads package.json lanes
  [lane][lane]  <= TAMDOMA_VERIFY_JOBS
  [queued ...]  start as slots free
  SIGINT -> all running stop, queue dropped
```
