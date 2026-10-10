# Plan: audit-errors

Debate: off (`debate: no`). Synthesized directly from brief.md, design.md, chart evidence (slots/handoff-review-C.md F5) and the live file. One file owned by this leaf: `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (~3771 lines), plus one new sibling test file. `run-fixtures.ts` is not in `skills:typecheck`'s file list and is not imported by other tests; `bun` runs it directly.

## Decisions

- D1 — Failures are thrown, uniformly. Every fixture failure, condition-fail or bug, becomes a throw at the site inside a `capture` boundary. `class FixtureFail extends Error` marks deliberate condition failures; its message is the failed condition's label (the checked expression). Other thrown values are real errors.
- D2 — `CaseResult` gains `detail?: string`, set only on `status: 'fail'`. `capture(name, fn)` is the single boundary: `async (name, fn) => { try { await fn(); return { name, status: 'pass' }; } catch (error) { return { name, status: 'fail', detail: errorDetail(error) }; } }` where `errorDetail` prefixes `FixtureFail` messages with `condition failed:` and other errors with `error:` followed by `message` and the stack (non-Error throws are stringified). Bodies keep their own `finally` cleanup; `capture` wraps outside it.
- D3 — `fail(label)` is a `never` helper: `function fail(label: string): never { throw new FixtureFail(label); }`. It works as a statement in guarded blocks and as a ternary arm (`cond ? 'pass' : fail('cond')`), since `never` fits every arm. Every `return 'fail'` / `'fail' as const` / `status: 'fail'` site is converted; a fail with no label is unrepresentable after conversion and is enforced by grep (V2), not by the type system, because the file is outside every tsc project.
- D4 — Wrapping: `status: await (async () => {...})().then((result) => result, () => { cleanupReviewNets(); return 'fail' as const; })` becomes `await capture('<name>', async () => {...})` with the body's own `try/finally { cleanupReviewNets(); }` untouched and the `.then` swallow deleted. This removes all ~20 swallow sites (2419, 2765, 2794, 2836, 2939, 3021, 3059, 3082, 3101, 3133, 3187, 3258, 3290, 3357, 3417, 3451, 3575, 3618, 3707, 3758). Helpers returning `Promise<CaseResult>` (`expectHalt` :1024, `expectCheckResultHalt` :1172, `expectVerifyGapHalt` :1605, `expectVerifyHalt` :1874, `expectRepairHalt` :1894, `advancePhaseCase` :1914, `clientLink*Case` :828-915, `content*`/`manifestShingle*` :1319-1400, `deterministicCase`, `canonicalPathFieldCase`, `validate*`, `evaluatorCases`) are converted internally: their `'fail'` returns become `fail(label)` throws inside a `capture` call they wrap themselves in, so call sites `results.push(await helper(name, ...))` stay unchanged.
- D5 — Terminal print (now :3764-3771): keep `PASS <name>` per result; for each fail print `FAIL <name>` then `detail` indented. Keep collection before exit: still a single `throw new Error('fixture failures: <names>')` after the loop so every failure prints and the process exits non-zero naming all failed fixtures.
- D6 — Verification hook: a `--selfcheck` flag in `run-fixtures.ts` runs a synthetic `CaseResult[]` (one pass, one `capture`d `FixtureFail`, one `capture`d `Error`, one non-Error throw) through the terminal print and exits non-zero without staging any network or browser. This makes the new printing provable in seconds instead of a full fixture run.
- D7 — New test `.claude/skills/test-audit-satellite-network/test/fixture-reporting.test.ts` (bun:test) spawns `bun run-fixtures.ts --selfcheck` in a fresh cwd and asserts the printed block and exit code. It is the red-green proof vehicle (per design: show one deliberate break turning the test red).
- D8 — No runner conversion, no audit-core.ts changes, no `.then`-handler retention. Scope stays exactly the Taken-0 agreement.

## Read-first

- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — the only edited file; `CaseResult` (:77), `expectHalt`/`withEnv` (:1024-1040), `expectVerifyGapHalt` (:1605), `expectVerifyHalt`/`expectRepairHalt`/`advancePhaseCase` (:1874-1996), swallow sites (D4 list), terminal block (:3764+).
- `issues/chart/merge-gate/slots/handoff-review-C.md` F5 — the 20-swallow-site count and the condition-fail question this plan answers.
- `issues/chart/merge-gate/forks/load-flakes.md` Taken 0 — locked scope.
- `learnings/history/2026-09-14-return-in-finally-swallows-test-error.md` — keep `return` out of `finally`; `capture` returns after try/catch, not inside finally.
- `learnings/history/2026-09-13-leaf-artifacts-authoritative-checkout.md` — write artifacts under the registered checkout, not the worktree issues/ tree.

## Interfaces

```ts
interface CaseResult { name: string; status: 'pass' | 'fail'; detail?: string }
class FixtureFail extends Error {}                       // name: 'FixtureFail'
function fail(label: string): never
async function capture(name: string, fn: () => unknown | Promise<unknown>): Promise<CaseResult>
// selfcheck body: builds 4 synthetic results, prints via the real block, exits 1
```

## Checklist

### Wave 1

- U1 — `run-fixtures.ts` conversion + `fixture-reporting.test.ts` (owns both paths; no shared test resource; nothing else exists to depend on):
  - [ ] Add `FixtureFail`, `fail`, `errorDetail`, `capture`; extend `CaseResult` with `detail?`.
  - [ ] Delete all ~20 `.then((result) => result, () => { cleanupReviewNets(); return 'fail' as const; })` swallow handlers; wrap bodies in `capture(name, …)`; keep each body's `try/finally { cleanupReviewNets(); }`.
  - [ ] Convert every `'fail'` production to `fail(label)` or `FixtureFail` with the checked expression as label (~142 `return 'fail' as const`, ~63 ternary `status:` arms, 14 `{ name, status: 'fail' }` object sites inside helpers). Helpers wrap themselves in `capture`.
  - [ ] Update terminal block per D5; add `--selfcheck` branch before `run()`.
  - [ ] New `fixture-reporting.test.ts` per D7.
  - [ ] Docs: none affected — SKILL.md and kit/* do not describe runner output format (verified by grep).

## Done-criterion map

| Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1. throwing fixture prints name+message+stack; condition-fail prints name+condition; run continues and exits non-zero naming every failed fixture | `bun test ./.claude/skills/test-audit-satellite-network/test/fixture-reporting.test.ts` | selfcheck output missing `FAIL <name>` + `error:` line + stack frames, missing `condition failed:` label, exit 0 on failure, or a swallowed throw | seconds | any edit to capture/print/flag code |
| 1 (deliberate-break red, per design) | same test run against the old print block (stash the :3764+ detail lines only): expect red "missing detail" | proves the test actually exercises new behavior | seconds | before merge |
| 2. cleanup still runs after a thrown fixture; no staged temp state | `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` then assert `.temp/test-audit-satellite-network/` contains no leftover `fixture-review-*`/`seo/satellite-network` dirs after exit | a `.then` handler or moved `finally` that skips `cleanupReviewNets()` | minutes | any edit to wrap/finally structure |
| Whole-leaf green (runner + bun tests) | `bun run test:audit-satellite-network` | a conversion that changed a fixture's pass/fail verdict | minutes | before handoff |

Configured `checks` for merge stay `parity`/`contracts`/`test*`/`selftest` (run-fixtures.ts is reached by `test:audit-satellite-network` inside `framework:verify:core`); merge_checks already cover it. No credential checks needed — design declares none.

## Notes for review

- Brief says "message and stack" for thrown errors; condition-fails print `condition failed: <expr>` plus stack (FixtureFail carries one, pointing at the check site — useful, not required).
- `expectVerifyGapHalt` is `export`ed; no other file imports it (checked), so internal conversion is safe.
- A `fail()` in a ternary arm evaluates eagerly only when reached; `never` return type keeps the arm's type compatible.
