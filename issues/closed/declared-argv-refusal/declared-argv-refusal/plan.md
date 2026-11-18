# Plan: declared-argv-refusal

Slot A synthesis, 2026-11-18. Scope: refuse replay of a selected case whose `cases.json` declared argv does not match its `case.json` recorded argv under `patternMatches`; refusal names case, declared and recorded argv, and is never turned into another case's replay by a caller's retry.

## Read-first

- `.claude/skills/_shared/scripts/recording-replay.ts` — the single reader; `patternMatches` (line ~48), declarations load (~98), named/inferred selection (~111-135), `missing()` formatter.
- `.claude/skills/_shared/scripts/recording-replay.test.ts` — existing replay proofs, extended by this leaf.
- `.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.ts` — `answerFor` lines 55-60: catches replay errors, retries `select.default` only when `error.message.includes("ambiguous")`.
- `.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.test.ts` — wrapper tests, extended by this leaf.
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/wrangler-replay.ts` — pages dispatcher; named selection only, no ambiguous retry, inherits the refusal through `replayRecording`.
- `learnings/LESSONS.md` line 222 and `learnings/history/2026-10-16-cases-json-argv-drift.md` — the lesson this leaf retires.
- `issues/chart/test-proof-integrity/forks/declared-argv.md` — binding decisions and B's false-pass probe.

## Decisions

- **D1** — Refusal is a new error tag `recording-declaration-mismatch`, thrown lazily only on the *selected* case: `Error("recording-declaration-mismatch: case <name> declares argv=<json declared> but its recording holds argv=<json recorded>")`. Distinct error identity (design correction E): it does not contain "ambiguous", so the workers wrapper's retry at `wrangler-replay.ts:56-60` never fires on it and the refusal propagates. No wrapper code change.
- **D2** — Named selection order: no-case-named check first, then the drift check (declared pattern vs recorded argv), then the existing declared-pattern vs input-argv check. A named drifted case refuses even when the input argv matches its drifted declaration — this closes the false pass.
- **D3** — Inferred selection keeps the declared-pattern filter and the ambiguous verdict. After a single case is selected, the same drift check runs (post-selection, same code path as D2). When the declared filter leaves zero matches, one extra pass checks whether any candidate's *recorded* argv equals the input argv and that case has a drifted declaration; if so it refuses with the named error instead of `recording-missing: no case matches`. This turns the #672 second symptom (recorded argv dead-ended by its own drifted declaration) into a named refusal without a second matcher — same `patternMatches`, same files the reader already loads.
- **D4** — Only the selected case is checked; drift on a non-selected case never blocks an unrelated call (proven by the good-case replays test).
- **D5** — Stated limit preserved: a literal broadened into a `{slot}` still matches its recording (`patternMatches` direction is declaration → recorded). The scratch good case uses `{config}`/`{secret}` slots against recorded literals to prove replay still works.
- **D6** — `patternMatches` and the refusal condition are exported from `recording-replay.ts` (`isDeclarationDrifted` or equivalent small pure predicate) so the criterion-2 static check and tests reuse the one matcher. No second matcher, no permanent declaration scanner (exclusion).
- **D7** — The Workers wrapper file `wrangler-replay.ts` and the pages `_helpers/wrangler-replay.ts` are not modified. The propagation criterion is proven by a new test using a scratch pin.
- **D8** — `learnings/LESSONS.md` line 222 is removed; `learnings/history/2026-10-16-cases-json-argv-drift.md` gains `Applied 2026-11-18 by <leaf commit>: replay refuses a declaration that does not match its recording`. Note `merge=union` on LESSONS.md (merge-seat pitfall recorded in design).

## Condition trace (decision → criterion condition → case or reason)

| Condition | Decision | Case / reason |
|---|---|---|
| Refusal must name case + declared + recorded argv | D1 | Recording test asserts all three appear in the message |
| No caller's retry converts refusal into another case's replay | D1, D7 | Wrapper test: `select.default` set, drifted case selected, promise rejects `recording-declaration-mismatch` (a resolve with default stdout fails the test); reason: retry at line 57 tests `includes("ambiguous")` and the tag cannot match |
| Drifted declaration of another case must not block unrelated calls | D4 | Recording test: `good` case replays while `drifted` sits in the same `cases.json` |
| Refusal must hold for inferred selection | D3 | Recording test: input argv matching only the drifted declaration refuses |
| Ambiguous verdict must still fire before drift | D3 | Existing test `deploy under the emdash pin is ambiguous` keeps `recording-missing`/ambiguous for genuinely ambiguous argv; drift check runs only after a single selection or on the recorded-argv pass that cannot be ambiguous (recorded argv are unique literals per case) |
| Retryable ambiguous retry must still work | D7 | Existing wrapper test `the emdash pin replays ... select` keeps `deploy` → default path green |

## Interfaces needed

- `recording-replay.ts`: export the drift predicate (or run it inline in `replayRecording` plus export `patternMatches`); throw `recording-declaration-mismatch` at the two sites in D2/D3.
- No new files; no signature changes for callers (`replayRecording` throws, which all five call sites already handle by propagation).

## Units and waves

Every wave holds one unit → **serial-solo**.

- **U1 (wave 1)**: `.claude/skills/_shared/scripts/recording-replay.ts` — implement D1-D6, update header `Failures:` comment to name `recording-declaration-mismatch`.
- **U2 (wave 2)**: `learnings/LESSONS.md` (remove line 222) + `learnings/history/2026-10-16-cases-json-argv-drift.md` (append Applied line naming U1's commit). Needs U1's commit hash.

## Done-criteria → proof

| Criterion | Test / command | Observation |
|---|---|---|
| 1. Refusal on selected case, named + inferred, naming case/declared/recorded; propagates through `select.default`; undrifted case still replays | New cases in `recording-replay.test.ts` (scratch pin: `drifted` + `good` cases) and `wrangler-replay.test.ts` (scratch pin: `drifted` + `default-ok`). Run: `akrogon run-check --name crit1-recording -- bun test --isolate .claude/skills/_shared/scripts/recording-replay.test.ts` and `akrogon run-check --name crit1-wrapper -- bun test --isolate .claude/skills/dev-cf-workers-deploy/test/wrangler-replay.test.ts` | Boundary: `replayRecording`/`wranglerAnswer` return-or-throw. Before: drifted declaration silently replays a never-recorded argv or returns `recording-missing`. After: named refusal. Catches the #672 false pass. Size: seconds. Rerun trigger: any change to `recording-replay.ts`, `wrangler-replay.ts`, or these tests. |
| 2. Existing replay suites pass unchanged; no committed declaration refused | `akrogon run-check --name rec-replay -- bun run test:recording-replay`; `akrogon run-check --name workers-deploy -- bun run test:cf-workers-deploy`; `akrogon run-check --name pages-deploy -- bun run test:cf-pages-deploy`; static check: `bun -e` one-liner (below) over all committed `cases.json` printing drift count | The named suites are the product's own runners (exist at base, invocation locked). Static check: a `bun -e` one-liner (runner exists at base; no new machinery, not a permanent scanner) that globs `data/recordings/**/cases.json` + `.claude/skills/dev-cf-pages-deploy/data/recordings/wrangler-4.54.0/cases.json`, loads each declared case's `case.json`, applies `patternMatches(declared, recorded)`, prints each mismatch and exits 1 if any. Implementer's report reruns it at leaf head showing 0 mismatches. |
| 3. Lesson retired | `git diff` on `learnings/LESSONS.md` + history file | Line removed; `Applied ...` line present naming the commit. |

Static check command (implementation reruns at leaf head; expected `drift=0`, exit 0). It imports `patternMatches` from the leaf's `recording-replay.ts` so there is one matcher (D6), and covers every `cases.json` under `.claude/skills/*/data/recordings/`:

```sh
bun -e '
import { Glob } from "bun";
import { readFileSync } from "node:fs";
import { patternMatches } from "./.claude/skills/_shared/scripts/recording-replay";
let bad = 0;
for (const f of new Glob("**/cases.json").scanSync({ cwd: ".claude/skills", absolute: true })) {
  if (!f.includes("/data/recordings/")) continue;
  const decl = JSON.parse(readFileSync(f, "utf8"));
  const pinBase = decl.pin_file.split("/").pop();
  for (const c of decl.cases) {
    const rec = JSON.parse(readFileSync(f.replace(/cases\.json$/, "") + c.name + "/case.json", "utf8"));
    if (rec.pin_file.split("/").pop() !== pinBase) continue;
    if (!patternMatches(c.argv, rec.argv)) { bad++; console.log(`${c.name}: declared ${JSON.stringify(c.argv)} != recorded ${JSON.stringify(rec.argv)}`); }
  }
}
console.log(`drift=${bad}`); process.exit(bad ? 1 : 0);'
```

## Affected docs

- `.claude/skills/_shared/scripts/recording-replay.ts` header comment — one line adds `recording-declaration-mismatch` to `Failures:`.
- `learnings/LESSONS.md` — remove line 222.
- `learnings/history/2026-10-16-cases-json-argv-drift.md` — append `Applied ...` line.
- No other agent or human doc affected (recordings READMEs describe selection only; refusal is a new failure mode of the reader, not a doc contract).

## Open limitations

- Literal broadened into a `{slot}` still matches its recording (stated limit, B R5) — accepted, not fixed.
- The `missing()` `recording-missing` path stays for genuinely unrecorded argv; only drift changes failure mode.

## Test commit plan (this pass)

Cases added to `recording-replay.test.ts` and `wrangler-replay.test.ts`; both files run red via `akrogon run-check`; committed on the leaf branch with `Test-Change:` trailers.

## Red demonstration (planning)

- `check crit1-recording: 1 .../check-crit1-recording-1795002870371-4150525.log` — `declaration drift: replay refuses ...` failed: named-selection replay of the drifted declaration returned `drifted stdout` with no throw (the false pass); all 9 pre-existing tests green.
- `check crit1-wrapper: 1 .../check-crit1-wrapper-1795002872728-4151300.log` — `a declared-argv refusal propagates ...` failed: `wranglerAnswer` resolved with the drifted case's replay instead of rejecting; all 8 pre-existing tests green.

Both reds are the missing product behavior, not a test defect: no `recording-declaration-mismatch` exists at base.

Note on an earlier run of the same command without `./` prefix and before `bun install`: bun treated the path as a filter and a second attempt hit a missing `js-yaml`; resolved by running the configured `setup` (`bun install --frozen-lockfile --backend=copyfile` under the akrogon-install flock) and re-running with `./`-prefixed paths, matching `package.json` runner form.

## Implementation notes

- 2026-11-18: F1 repair gives declaration mismatches a distinct error class and excludes that identity from the Workers wrapper's ambiguity retry, as required by design's Leaf-review corrections (E). This implements that design requirement despite D1/D7's incorrect assumption that dynamic refusal text cannot contain `ambiguous`.
