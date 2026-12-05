# Sub-brief 2: emdash-kit fixture-root disposal (unit U2)

## 1. Goal

Implement plan decision D3 sites S1, S2 and S6: fix the `createFixtureRoot` leak paths in `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts` and `.claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts` so a throw after the create always reaches a disposal. `process.on('exit')` never runs under `bun test` (#987), so the library's exit handler is not a disposal path — the test file itself must dispose.

## 2. Numbered acceptance criteria

1. S2 (`worker-response.test.ts` module top): a throw anywhere in the module-top boot region — after `siteFx` creation, inside the requires, `Bun.serve`, or the awaits before the existing protective `try` — still reaches the catch that disposes `siteFx` and stops `control`. Implementation: hoist the protective region so creation and every await sit inside it; the existing `control.stop(true); siteFx.dispose(); throw` catch shape is preserved. After your change the module-top boot either fully succeeds or fully cleans up.
2. S1 (`worker-response.test.ts` `bootWithStaticBuild`): every root the helper creates is disposed in the file's existing `afterAll(..., 60_000)` AFTER its worker stops (the helper boots a Miniflare worker from files inside the root, so disposal must follow worker disposal). Collect each created `scratchFx` in a module-scope list the existing afterAll drains. Additionally, a throw inside the helper between the create and the push (e.g. the `writeFileSync` or `bootWorker` failing) disposes that root inline — wrap the create/boot so the premature path cannot leak. `teardown-timeout.test.ts` requires every `afterAll` in this file to keep an explicit timeout — keep `60_000`.
3. S6 (`local-dev-deadline.test.ts` `slowFixture`): the config edit after the create is wrapped in try/catch that disposes the root before rethrowing.
4. The green path: a full green run of `worker-response.test.ts` leaves zero `site-*` fixture roots behind (proof test exists, see section 7). Today it leaks exactly 3.
5. `fixture-dispose.test.ts` and `teardown-timeout.test.ts` still pass unchanged — they pin behaviors you must not break (no fixture removal in hooks in `local-dev.test.ts`; explicit timeouts in `worker-response.test.ts`).

The planned proof tests already exist in the branch (`.claude/hooks/tests/test-run-isolation-fixture-roots.test.ts`). You write and edit no test: a wrong or red planned test returns a mismatch with evidence, never a test fix.

## 3. Read-first list

- `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts` — main file; read it fully first.
- `.claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts` — second file.
- `.claude/skills/_shared/libraries/fixture-install/index.mjs` — `createFixtureRoot` semantics (self-cleans on creation failure; the leak is after success).
- `.claude/skills/dev-build-astro/test/emdash-kit/teardown-timeout.test.ts` and `fixture-dispose.test.ts` — the constraints.
- `.claude/hooks/tests/test-run-isolation-fixture-roots.test.ts` — the probe mechanics (copies your fixed file, injects a throw, counts leftovers). Read the PROBES table so you know exactly which windows are tested:
  - module-top probe injects right after the `siteFx` create line;
  - bootWithStaticBuild probe injects after the static-build `writeFileSync`, before `bootWorker`, and runs `-t` on the always-slash test;
  - slowFixture probe injects after the config `writeFileSync`, before `return root`.
- `<skill folder>/ponytail.md`.

## 4. Change list and needed interfaces

Owns exactly two files:
- `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts`
- `.claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts`

No other file may be edited. No `using`, no new hook kind, no library change — plain `try`/`finally`/`catch` or the file's existing `afterAll`, per the locked design.

Both files are test files matched by the test-files path rule: your commit message ends with `Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts <source and reason>` and `Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts <source and reason>` trailers, one per file. Source and reason: the leaf's design Q3-a decision fixing the createFixtureRoot throw-path leaks (#987); no existing expectation changes — the edits only restructure disposal timing around identical test logic.

Creation commit: 569416dd1192022f1297e73543e94965e70cc657. No chunks must land first — wave 1.

## 5. Do-not, reasons and exceptions

- Do NOT edit any other file, especially not the proof tests, the fixture-install library, `fixture-dispose.test.ts` or `teardown-timeout.test.ts`. Exception: none — a conflict returns as a mismatch with evidence.
- Do NOT change what the tests assert — restructure disposal wiring only. The test bodies, expectations and boot logic stay byte-identical where possible.
- Do NOT use `using` declarations or add any hook — locked design rejection (the shared-cleanup primitive is ruled out).
- Do NOT run `git stash` in any form — every worktree shares one stash; use a second worktree of the base for base behavior. To set work aside: commit as WIP and before returning `git reset --soft 569416dd1192022f1297e73543e94965e70cc657`, then make the unit's single returned commit.
- You run commands unattended: nothing that waits on a human, no poll/sleep loops — slow commands run once in the foreground with the tool timeout above the expected time, waiting on exit inside your turn. Re-express harness denials inside the same grant and identity, never around secrets or `.env`; if impossible, mismatch with the denial verbatim. Never name an env file path on a command line. No exception.
- Never stop a process by command-line pattern (`pkill -f`, `killall`): use `akrogon stop-run <run-id>`; report what you cannot stop as stuck.

Restated: scope/interface changes come back as mismatch with evidence, the exception being a revised brief from A; the stash ban and unattended-command rules have no exceptions.

## 6. Ordered steps

1. Read both target files fully, plus the probe file's PROBES table.
2. Fix S2/S1 in worker-response.test.ts.
3. Fix S6 in local-dev-deadline.test.ts.
4. Typecheck `bun run hooks:typecheck` and lint must stay clean.
5. Run the targeted commands in section 7 in order. The probes copy your fixed file and inject throws — each must exit with zero leftover roots. Budget: worker-response probes boot real Miniflare workers; each probe can take minutes.
6. Commit once per section 5's reset rule, with both Test-Change trailers.

Advisory size: 2 files, under 16 turns.

## 7. Commands

First, once in your worktree: `bun install --frozen-lockfile --backend=copyfile` if `node_modules` is absent.

```
akrogon run-check --name u2-typecheck -- bun run hooks:typecheck
akrogon run-check --name u2-probe-moduletop -- bun test --isolate --timeout=600000 ./.claude/hooks/tests/test-run-isolation-fixture-roots.test.ts -t "worker-response module-top"
akrogon run-check --name u2-probe-bootwithstatic -- bun test --isolate --timeout=600000 ./.claude/hooks/tests/test-run-isolation-fixture-roots.test.ts -t "bootWithStaticBuild"
akrogon run-check --name u2-probe-slowfixture -- bun test --isolate --timeout=600000 ./.claude/hooks/tests/test-run-isolation-fixture-roots.test.ts -t "local-dev-deadline slowFixture"
akrogon run-check --name u2-green-count -- bun test --isolate --timeout=660000 ./.claude/hooks/tests/test-run-isolation-fixture-roots.test.ts -t "green run leaves no fixture roots"
akrogon run-check --name u2-teardown-timeout -- bun test --isolate --timeout=120000 ./.claude/skills/dev-build-astro/test/emdash-kit/teardown-timeout.test.ts
akrogon run-check --name u2-fixture-dispose -- bun test --isolate --timeout=300000 ./.claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts
akrogon run-check --name u2-worker-response-selftest -- bun test --isolate --timeout=300000 ./.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts
```

The last two verify you broke nothing in the file itself: worker-response must still pass fully green (it is the file you edited).

## 8. Done-when, evidence and report

Done when: both files restructured, every section-7 command exits 0. Paste the `check <label>: <exit> <path>` lines. Report the before/after shape of each fix in two lines each.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
