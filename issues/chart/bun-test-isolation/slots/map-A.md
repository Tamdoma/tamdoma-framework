# Opening map: A

## Forks

1. Isolation mechanism.
   - `--isolate` on each script: a fresh global per file, removes the whole leak class (fetch, Bun.spawn, Bun.sleep, module caches). Verified on Bun 1.4.4 with a two-file probe (intake findings).
   - `--parallel`: implies isolate and is faster, but runs files at once. The framework already saw full suites fail timeouts under shared load (Tamdoma/akrogon#118, LESSONS "isolated green reruns" 2026-10-05). It adds a new failure class while removing one.
   - Preload restore (bunfig preload `spec-sandbox-preload.ts` resetting fetch/spawn/sleep after each test): covers only the globals listed, and breaks files that install a stub in `beforeAll` for several tests.
   - Fix each leaking test: removes today's case only. 33 files assign `globalThis.fetch`.
2. Which scripts get it.
   - Every `bun test` script: one rule with no file counting. On a single file it changes nothing.
   - Only directory or multi-file scripts (about 35): smaller diff, but the guard must count files and a script that grows from one file to two slips past.
3. Drift guard.
   - A check that reads package.json and refuses any script whose `bun test` call lacks `--isolate` (or `--parallel`). Home: `contracts-verify.ts` already parses package.json scripts and runs in `framework:verify:cheap`. Matches standing design "read the source, assert the property".
   - No guard: rely on LESSONS.md:105. That lesson existed since 2026-09-26 and today's stall still happened.

## Practitioner questions

- What does `--isolate` cost in wall time on the slowest suites (emdash-conversion, cf-workers-deploy)? hooks:selftest already pays it, so the cost is accepted there.
- Do any tests pass only because an earlier file left state behind? Isolation would turn them red. Every changed script must run before and after.
- Does `bun test` invoked from inside scripts (run.js files, `sh -c` chains, `bun run --parallel` fan-outs) also need the flag? The guard sees package.json only.

## Pitfalls

- Within-file leaks remain: `launch-sequence.test.ts` still leaves its stubs for later tests in the same file. Isolation does not cover that. Record, do not widen.
- Agents typing raw `bun test <dir>` bypass the scripts. That guidance lives in akrogon skills (other destination).
- A guard written as an exact-string match on `bun test --isolate` would refuse valid forms (`bun test --timeout=1 --isolate`). It should check for the flag anywhere in the `bun test` call.

## Fog

- Whether any currently green script turns red under isolation. Settled only by running them.
