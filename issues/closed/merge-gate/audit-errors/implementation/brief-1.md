# Brief 1 — audit-errors: fixture failure reporting in run-fixtures.ts

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/audit-errors-u1

## 1. Goal

The audit fixture runner prints the cause of every fixture failure. Plan decisions D1–D8 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/merge-gate/audit-errors/plan.md` (read it; the binding facts below are what you need).

## 2. Acceptance criteria

1. A fixture that throws prints its fixture name, error message and stack; a fixture that fails a condition without throwing prints its name and the failed condition's label. The run continues over remaining fixtures and exits non-zero naming every failed fixture.
2. Fixture cleanup (`cleanupReviewNets()` and each body's own `finally`) still runs after a thrown fixture; no staged temp state remains under `.temp/test-audit-satellite-network/` after a failing run.
3. New file `.claude/skills/test-audit-satellite-network/test/fixture-reporting.test.ts` (bun:test) proves criterion 1 in seconds by spawning `bun run-fixtures.ts --selfcheck` and asserting output and exit code.

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — the only edited existing file: `CaseResult` interface (:77), `expectHalt`/`withEnv` (:1024–1040), `expectVerifyGapHalt` (:1605), `expectVerifyHalt`/`expectRepairHalt`/`advancePhaseCase` (:1874–1996), the ~20 `.then(..., () => { cleanupReviewNets(); return 'fail' as const; })` swallow sites, terminal block (:3764+).
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/merge-gate/audit-errors/plan.md` — D1–D8 and the done-criterion map.
- `~/.pi/agent/skills/implement-issue/ponytail.md` — working style.

## 4. Change list and needed interfaces

Files owned by this unit:

- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (edited)
- `.claude/skills/test-audit-satellite-network/test/fixture-reporting.test.ts` (new)

Interfaces (verbatim from plan):

```ts
interface CaseResult { name: string; status: 'pass' | 'fail'; detail?: string }
class FixtureFail extends Error {}                        // thrown for condition failures; message = the failed condition's label
function fail(label: string): never                       // { throw new FixtureFail(label); }
async function capture(name: string, fn: () => unknown | Promise<unknown>): Promise<CaseResult>
```

`capture` runs `fn`; success → `{ name, status: 'pass' }`; thrown `FixtureFail` → `{ name, status: 'fail', detail: 'condition failed: ' + message + '\n' + stack }`; other throws → `detail: 'error: ' + (message+stack or String(error))`. Bodies keep their own `try/finally { cleanupReviewNets(); }`; `capture` wraps outside it.

Conversions (all in run-fixtures.ts):

- Every `status: await (async () => {…})().then((result) => result, () => { cleanupReviewNets(); return 'fail' as const; })` → `await capture('<name>', async () => {…})`; delete the `.then` handler; keep the inner `try/finally { cleanupReviewNets(); }` exactly.
- Every `return 'fail' as const` / `return 'fail'` inside fixture bodies and CaseResult helpers → `fail('<the checked condition as readable text>')` (a `never` throw). Every `'fail'` ternary arm → `fail('<cond>')` works because `never` fits any arm; or restructure to a guarded `fail()` + trailing `'pass'` where clearer.
- Every `{ name, status: 'fail' }` object return in helpers (`expectHalt`, `expectCheckResultHalt`, `expectVerifyGapHalt`, `expectVerifyHalt`, `expectRepairHalt`, `advancePhaseCase`, `clientLink*Case`, `deterministicCase`, `canonicalPathFieldCase`, `validate*`, `evaluatorCases`, `content*`, `manifestShingleSelectionCase`) → wrap the helper body in `capture(name, …)` so throws are caught; call sites `results.push(await helper(name, …))` stay unchanged.
- Terminal block: keep `PASS <name>`; on `status === 'fail'` print `FAIL <name>` then `detail` indented. Keep the final `throw new Error('fixture failures: <names>')` after the loop so the exit stays non-zero and names every failure.
- Add near the top: `if (Bun.argv.includes('--selfcheck')) { … }` building a synthetic `CaseResult[]` — one `pass`, one `capture`d `FixtureFail`, one `capture`d `Error`, one non-Error throw — run through the real print block, exiting non-zero. Selfcheck stages no network/browser/temp dirs.

`expectVerifyGapHalt` is exported but has no importers besides this file (verified); converting it internally is safe.

Exhaustiveness: after conversion `grep -n "'fail' as const" run-fixtures.ts` must return only legitimate remaining `as const` uses, `grep -n "status: 'fail'" run-fixtures.ts` must show only `capture` internals, and `grep -n "() => 'fail'\|=> { cleanupReviewNets(); return 'fail'"` must be empty.

## 5. Do-not, reasons and exceptions

- Do NOT change `audit-core.ts` or any other file outside the two owned paths — locked scope (design: "Not owned: audit-core.ts browser handling").
- Do NOT remove or weaken any existing fixture's real condition — conversions must preserve each fixture's pass/fail verdict exactly; only the reporting channel changes.
- Do NOT keep any `.then` swallow handler — they are the bug being fixed (5 unexplained merge-bounce failures, issue #207).
- Do NOT write artifacts under the worktree's `issues/` tree — the phase gate rejects them; leaf artifacts live only in the registered checkout's leaf folder.
- Do NOT alter `.temp/` root conventions or `tempRoot`; criterion 2 checks leftover dirs at the existing path.
- A mismatch (plan contradicts live code, e.g. a site shape this brief doesn't cover) is returned to A with evidence, not fixed by widening scope; the exception is a revised brief from A authorizing the change.

Restated: scope is the two files, verdicts preserved, no swallows kept, no issues/ artifacts; anything conflicting returns as a mismatch.

## 6. Ordered steps

1. Write `fixture-reporting.test.ts` first (criterion 3): spawn `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --selfcheck` from the repo root of the worktree with `Bun.spawn`, capture stdout/stderr and exit code. Assert: exit ≠ 0; stdout contains `FAIL selfcheck-throw`, `error:` + the thrown message + at least one stack frame line (`at ` / `run-fixtures.ts:`); stdout contains `FAIL selfcheck-condition` + `condition failed:` + label; the non-Error throw is represented; the summary error names every failed fixture; a `PASS selfcheck-ok` line exists. Run it → RED (no --selfcheck flag: it will run the full suite; instead assert the immediate red by the flag being absent — kill the spawn after ~20s if needed and record red evidence as "flag absent, test cannot pass"). Better: implement the `--selfcheck` early-exit and print-block change FIRST (tiny), run test → green for reporting shape while conversions still pending is acceptable only if selfcheck is wired; keep order: (a) helpers + CaseResult + print block + selfcheck flag, (b) test file red→green proof loop: stash ONLY the detail-print lines, test must go red; restore.
2. Add `FixtureFail`, `fail`, `errorDetail`, `capture`; extend `CaseResult`; rewrite the terminal block; add `--selfcheck`.
3. Run `fixture-reporting.test.ts` → green. Deliberate-break loop: comment out the `detail` print line → test red on the assertion; restore → green. Paste both outputs in your report.
4. Convert the ~20 swallow sites (D4 list in plan.md) to `capture(name, async () => {…})`, deleting `.then` handlers.
5. Convert every remaining `'fail'` production per section 4. Work bottom-up through helpers first (they feed many pushes), then `run()` body sites. Label = the checked condition's expression text, shortened to one readable line.
6. Grep-exhaustiveness checks from section 4; `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` full run (minutes) → all fixtures pass as before; then `ls .temp/test-audit-satellite-network/` shows no `fixture-review-*` or staged dirs (criterion 2). Note: full run uses stubbed capture (SATELLITE_REVIEW_CAPTURE_STUB is set inside fixtures) — no browser needed except the gated real-Chrome case which self-skips.
7. Commit on the detached worktree HEAD. Message: `fix(test): audit runner prints failure causes per fixture` + `Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts source: plan.md D1-D8, issue #207 swallow sites dropped` trailer (required: existing file under test/ matched by src/test-files.ts rule). One commit is fine; two (helpers/print, then conversions) also fine.

Advisory size: ~2 files, ~200 mechanical site edits in one file, under 60 turns. If the shape diverges from section 4, return a mismatch with evidence.

## 7. Commands

Changed-tests command (run from the worktree root):

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

with `AKROGON_BASE=5cb74c3c6002f12a5d463e5728dd5763cd828188` exported.

Targeted proof you also run (not part of the gate): `bun test ./.claude/skills/test-audit-satellite-network/test/fixture-reporting.test.ts` and the full `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` once at the end.

## 8. Done-when, evidence and report

- All acceptance criteria in section 2 hold with pasted command output.
- Report the deliberate-break red output and the restored green.
- Report the full runner output tail (`fixture failures` line absent; exit 0) and the `.temp/` leftover listing.
- Return the commit ID(s).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
