# Opening map: merged (A, B)

## Evidence

- Leak source: `launch-sequence.test.ts:953,970,971` replace Bun.spawn, Bun.sleep, fetch. `afterEach` at `:37` restores none of them. `offer-hub.ts` poller swallows fetch errors until a ~180s deadline, so a leaked stub looks like a slow server. (A,B)
- `--isolate` gives each file a fresh global. `--parallel` implies isolate. `--no-isolate` turns it off. bunfig `[test] isolate = true` does nothing. A probe on 2026-10-27 with a two-file leak pair: no flag 1 fail, `--isolate` 0 fail, `--parallel=2` 0 fail, `--parallel=2 --no-isolate` 1 fail. Same result on PATH Bun 1.4.4 and project Bun 1.4.3-canary.1+620b50f6a. (A, probe; B from help text and docs)
- Inventory: 65 script bodies contain `bun test`. 6 have `--isolate`, 1 isolates via `--parallel=4` (`test:render-satellite`), 58 have neither. (B)
- Earlier lesson (LESSONS 2026-09-26) is the same class through module state, so restoring three functions in one file cannot close it. (A,B)

## Options

1. Mechanism.
   - CLI flag on each package-script invocation, keeping paths, timeouts, wrappers, chains and worker counts. Recommended. (A,B)
   - bunfig key: ignored by Bun, gives false confidence. Rejected. (A,B)
   - Launcher script: a new execution surface, must preserve the checkout guard at `package.json:8`. Rejected. (B)
   - Preload restore of named globals: misses module state, breaks `beforeAll` stubs. Rejected. (A)
   - Fix each leaking test: today's case only, 33 files assign fetch. Rejected. (A,B)
   - Add `--parallel` everywhere: faster but a second behavior change, and shared-load timeouts already hurt this repo (akrogon#118). Rejected. (A,B)
2. Scope: every `bun test` invocation in package.json, single-file included, so no file counting. (A,B)
3. Accepted spellings: `--isolate` anywhere in the invocation, or `--parallel` without `--no-isolate`. `--no-isolate` is unsafe. (B; A accepted `--parallel`, did not cover `--no-isolate`)
4. Check unit: per `bun test` invocation, not per script body. Wrappers (`:8`) and `&&` chains (`:31`, `:37`) must work, and one safe call must not hide an unsafe one. (B; A said "anywhere in the bun test call", same intent)
5. Drift guard, one owner only. (A,B)
   - `contracts-verify.ts`: already reads package scripts (`:1030`) and runs in `framework:verify:cheap`. Must scan the whole scripts object, not `reachableScriptNames`, because `test:emdash-conversion` is not reachable from the lanes. Finding must reach `toExitCode`. A recommends. (A,B)
   - `verify-aliases.test.ts`: smaller, already has `bunTestInvocations` (`:154`) splitting on `&&`. Runs in hooks:selftest. (B as alternative)

## Pitfalls and the step that removes each

- Per-file preload rerun costs time and scratch roots. Measure the slowest suites before and after, check scratch cleanup. (A,B)
- A test that passes only because an earlier file left state behind turns red. Run every changed multi-file script before and after. (A)
- Within-file leaks remain (`launch-sequence.test.ts` later tests). Record, do not widen. (A,B)
- Overclaiming that every emdash failure was contamination. Proof is that a leaked global stops crossing files, not that emdash goes green. (B)
- Exact-string guard rejects valid forms. Test the guard on safe, unsafe, wrapped, chained, parallel and opt-out cases, plus one leaked-fetch behavior case. (A,B)
- Raw `bun test <dir>` typed by agents bypasses scripts. akrogon destination, off route. (A,B)

## Open questions

- Guard owner: contracts-verify (blocks cheap verify) or verify-aliases test (blocks hooks:selftest). (A,B differ in lean only)
- Runtime cost on emdash-conversion and cf-workers-deploy. Measured during implementation. (A,B)

## Where slots differ

- A leans to contracts-verify as guard home. B leaves the owner to the operator with verify-aliases as smaller alternative.
- B adds `--no-isolate` as an explicit unsafe case and invocation-level checking. A did not name these.
