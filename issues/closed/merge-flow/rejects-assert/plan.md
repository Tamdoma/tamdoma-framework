# Plan: rejects-assert

## Scope

`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` holds two join-prep refusal tests that await browser capture work inside `expect().rejects`, costing ~37s each under Bun 1.4.x. Replace both `await expect(...).rejects.toMatchObject(...)` assertions with try/catch plus `expect(thrown).toMatchObject(...)`, keeping every other assertion byte-identical. Nothing else in the file changes; the other `.rejects` uses (e.g. :6599) are out of scope per the design.

Baseline measured on this machine (2026-10-11, this pass): 37.7s and 36.1s, both passing. Log: `/tmp/rejects-assert-baseline.log` (not committed).

## Decisions

- **D1** — At `deploy-core.test.ts:6368` ("join prep still halts UNCHANGED_OUTPUT_FAILED when a live-built route is dropped"), replace:
  ```ts
  await expect(runPrep(fixture.prepHandoffPath)).rejects.toMatchObject({ code: "UNCHANGED_OUTPUT_FAILED" });
  ```
  with:
  ```ts
  let thrown: unknown;
  try {
    await runPrep(fixture.prepHandoffPath);
  } catch (error) {
    thrown = error;
  }
  expect(thrown).toMatchObject({ code: "UNCHANGED_OUTPUT_FAILED" });
  ```
  Matcher argument identical; the gate-assertion block below is untouched.

- **D2** — At `deploy-core.test.ts:6485` ("join prep refuses an emdash hub when a protected live-built route is dropped"), replace:
  ```ts
  await expect(runPrep(fixture.prepHandoffPath)).rejects.toMatchObject({
    code: "UNCHANGED_OUTPUT_NOT_COMPARED",
    context: { uncompared_routes: "/about,/emdash-hub,/offer-a" },
  });
  ```
  with the same try/catch capture and:
  ```ts
  expect(thrown).toMatchObject({
    code: "UNCHANGED_OUTPUT_NOT_COMPARED",
    context: { uncompared_routes: "/about,/emdash-hub,/offer-a" },
  });
  ```
  All gate/deployError/log assertions below are untouched.

- **D3** — Use `expect(thrown).toMatchObject(...)` (design's mandated matcher), not the `toBeInstanceOf(DeployHalt)` + property asserts used by neighboring refusal tests. `expect(undefined).toMatchObject(obj)` fails, so an unexpected resolve still fails the test — done-criterion 3 is preserved.

- **D4** — The deliberate break for criterion 3 is one mutation in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`: replace `throw new DeployHalt(code, message, phase, context);` (line 106) with `return undefined as never;`. Both proofs then resolve through `runPrep` and fail at `expect(thrown).toMatchObject(...)`. Run once, record output, revert with `git checkout --`. Not committed.

- **D5** — Timing proof uses `time bun test -t '<unique name fragment>'` per test (design: bun prints per-test durations on TTY only). Filters: `-t 'UNCHANGED_OUTPUT_FAILED'` matches only test 1; `-t 'protected live-built route is dropped'` matches only test 2. The leaf checkout needs `node_modules`; `bun install --frozen-lockfile --backend=copyfile` already ran this pass.

- **D6** — No `.rejects` timing is asserted inside the test file (no wall-clock assertion in code). Under-10s is proven by the recorded `time` output, not by a new test. Adding an in-test duration assertion would flake for no gain.

## Read-first

- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — sites :6359-:6374 and :6476-:6508; sibling try/catch pattern at :6386-:6396 and :6458-:6468.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `runJoinPrep` halt paths at :1625 (`UNCHANGED_OUTPUT_NOT_COMPARED`) and :1631 (`UNCHANGED_OUTPUT_FAILED`); `runPrep` entry at :1826.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` — `halt` impl at :95-107 (mutation site), `DeployHalt` at :71.
- `issues/open/merge-flow/rejects-assert/{brief,design}.md` — locked scope: exactly these two assertions; no file split (3a); break is resolving-mutation, uncommitted.

## Interfaces

None created or consumed. `runPrep`, `DeployHalt`, `halt`, fixture helpers (`createFixture`, `materializeJoinRepo`, `writeJoinFixture`, `installJoinFetch`) all already exist.

## Checklist

| # | Unit | Owns | Needs | Wave |
|---|------|------|-------|------|
| 1 | Rewrite both `.rejects.toMatchObject` assertions to try/catch + `expect(thrown).toMatchObject` per D1/D2 | `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (:6368, :6485) | — | 1 |

One unit owns the only file; waves are trivially single.

## Docs

No agent or human doc is affected — the change is an internal assertion-style swap inside one test file; SKILL.md and `.claude/docs/` contain no claim about rejection-assertion style (verified by grep this pass).

## Verification

No configured `checks` command runs `deploy-core.test.ts` (`parity`, `contracts`, `test`, `test_changed`, `selftest`, `cheap` cover hooks/contracts/framework-fast paths; `test:cf-workers-deploy` sits only inside `merge_checks.verify` and `framework:verify:core`, which the brief does not name). Proof commands are direct `bun test` invocations, which is sanctioned machinery-free proof. Baseline run this pass: both tests green at ~37s each.

| Criterion | Proof command | Catches | Size | Rerun trigger |
|-----------|---------------|---------|------|---------------|
| 1. Each test < 10s | `time bun test -t 'UNCHANGED_OUTPUT_FAILED' ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` and `time bun test -t 'protected live-built route is dropped' ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`; record the per-test and `real` values | Slow `.rejects` regression | minutes (fixture does `bun install` inside `.temp`) | any edit to the test file or fixture helpers |
| 2. Same error code/context | Same two commands — the unchanged `toMatchObject` payloads and untouched gate/deployError assertions still pass | Assertion drift | minutes | same |
| 3. Refusal is load-bearing | D4 mutation, then the same two commands; expect both `(fail)` at `expect(thrown).toMatchObject` because `thrown` is `undefined`; revert mutation, rerun both green | A resolving `runPrep` slipping by | minutes | only if D1/D2 edits change the catch shape |

No new test file needed: the two existing tests are themselves the proofs. The mutation is run once and recorded in the implementation report, not committed (design standing line).

## Blockers

None. `akrogon status` reports no `Missing:` env entries; `inputs`/`produces`/`grants` are empty.

## Note for review

Brief "What" describes the tests as if they already used try/catch ("assert the rejection with try/catch ... instead of ..."); the live file shows `.rejects` at both sites and design 1a (locked) says to replace `.rejects` with try/catch. Design wins; the brief's intent (the `.rejects` form is the problem) is unambiguous.
