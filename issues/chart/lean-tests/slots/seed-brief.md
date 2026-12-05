# Seed brief: lean-tests regrowth (slots B and C)

You are a consultant seat for the chart-issues door (A) on repo /home/ivan/Work/infra/tamdoma/framework. Your slot letter is in the prompt that pointed you here. Work alone: do not read the other consultant's return file for this brief (`slots/seed-B.md` or `slots/seed-C.md`) until you have written yours.

## What the operator decided and asked (verbatim, 2026-12-04)

Round 2 of this chart (`forks/regrowth.md`, `## Taken`):

> "1a - We need to do everything possible so that Akrogon does not build and stack test upon test upon test. So do even more research on this, more recent research on how to eliminate the amount of tests. I like this research from this guy where he cut the tests from 6000 to 63. Explore these options and we need to make it the core part of Akrogon. | 2a |"

> "In fact, we also need to seed into Acrobat the fact that we want to do E2E tests like we are implementing them here. Small focused E2E tests always beat unit tests, especially for non-deterministic stuff when doing agentic engineering." ("Acrobat" is akrogon, voice transcription.)

> "ask the consultants to research, too and give their angle on how to file the seed."

## Task

Two parts.

1. Research. Add practitioner research from August to December 2026 on (a) cutting agent-written test suites down to a few high-value tests and keeping them small, (b) rules inside agent workflows that stop agents adding a test per change, and (c) small focused end-to-end tests against unit tests for non-deterministic agent and model code (recorded model answers, headless runs, fake services). A has already gathered the sources in `slots/research-regrowth.md` (read it first) and the session's `issues/chart/framework-lean/slots/practitioners-B.md` section `### Tests and evals`. Do not repeat those: add new ones, read a primary source A only has secondhand (Steinberger's X thread of September 24, 2026 behind the OpenClaw `test-audit` skill, and cdowin/agentic-sdlc PR #231), or correct A's reading. Named people or teams with a track record, first-hand posts, primary papers, talks. No listicles, vendor SEO pages or AI summaries. Name who, why worth hearing, what they did with numbers, short verbatim quotes, and where their advice flips. If you find nothing stronger, list the searches you ran.

2. Your angle on the akrogon seeds. The seeds as taken so far (A's wording; correct it):
   - K1 · `plan-issue` and `check-issue`: a done-criterion is proven by a recorded run first, by extending a kept test second, and by a new test file only for an objective check no kept test covers.
   - K2 · Symmetric citation: an added test file names the gap it fills; a deletion listed in an approved cut ledger needs no more source; `Test-Change` accepts a class glob.
   - K3 · Per-script wall time and the test-file count on verify rows, shown in `akrogon timing`.
   - K4 · A rerun rescue files a seed for the named test; `akrogon flaky --since`.
   - K5 · Default proof is a small focused headless end-to-end test like this chart's kept set (recorded model answers, fake services, seconds to run), not unit tests; unit tests only for objective checks.

   Answer: How should "no test stacking, small focused end-to-end tests first" become a core akrogon rule rather than five side seeds? Where in akrogon does it live (read `/home/ivan/Work/infra/akrogon/skills/chart-issues/assets/standing-design.md`, `skills/plan-issue/SKILL.md`, `skills/check-issue/SKILL.md`, `skills/implement-issue/SKILL.md`, `skills/lifecycle-rules.md`, `src/test-files.ts`, and whatever else you find that writes or gates tests)? Which current akrogon lines cause stacking, quoted? One seed or several, and in what order? What does each seed say, in observation form that `seed-issue` accepts (read `/home/ivan/Work/infra/akrogon/skills/seed-issue/SKILL.md` `## Report` and after)? What could each seed break or invite later (agents cramming assertions, cutting a test that was the only guard, gaming a count, a rule nobody can check)? Which parts are objective checks (fit the deterministic-code rule in signposts 4a) and which are judgment for a reviewing seat?

## Context

- This chart: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/` (`CHART.md`, `forks/kept-set.md` and `forks/regrowth.md` with `## Taken`, `slots/map-merged.md`).
- Session locks: `forks/signposts.md` (`## Taken`): 3a proofs are records, not new permanent tests; 4a deterministic code only for objective checks; 8a this repo only, akrogon changes are seeds; fix forward; one implementation per job.
- Growth: 215 test files added and 11 deleted in this repo since 2026-11-04 (git).
- The operator reads in simple words. Keep your return plain.

## Limits

Read-only: change no file except your return file. Do not file any seed and do not run `seed-issue`. Run no paid model calls and no test lanes.

## Return

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/seed-<your slot letter>.md`: section `## Research` (new sources only), section `## Seed angle` (where it lives, the stacking lines quoted, seed count and order, each seed's text, what each could break, objective versus judgment). Plain words, short sentences, a source for every claim. Under about 3,000 words.

Then run: `hc send t4vv "done <your slot letter>: <return path>"`
