# Sub-brief 3: cf-workers-deploy fixture-root disposal (unit U3)

## 1. Goal

Implement plan decision D3 sites S3, S4 and S5: fix the `createFixtureRoot` leak paths in `.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts`, `media-range.test.ts` and `upload-review-rejection.test.ts`. `process.on('exit')` never runs under `bun test` (#987), so a throw after the create must reach a disposal path inside the file itself.

## 2. Numbered acceptance criteria

1. S3 (`emdash-build-site.test.ts`, the second test `kit site builds through buildEmdashProject's real spawn and fails without the SITE injection`): the `green` and `red` `createFixtureRoot` calls move inside the `try` as its first statements (object-literal assignment in one step), so a throw in the second create — or anywhere after — reaches the `finally` that disposes both. The first test (`emdash site fresh clone builds…`) already disposes in its own `finally`; leave it as is.
2. S4 (`media-range.test.ts`): the module-top `fixtureFx` creation and everything up to the `afterAll(cleanup)` registration sit inside one protective region: any throw — in `createFixtureRoot`'s aftermath, the requires, the top-level `bootWorker`/`bootAssetsOracle` awaits — disposes every created resource (`fixtureFx` and any booted worker dirs) before the module dies. Implementation shape: hoist the region so the assignments happen inside the `try`; the `catch` disposes what exists and rethrows. Keep `afterAll(cleanup)` semantics for the success path unchanged.
3. S5 (`upload-review-rejection.test.ts`): same hoist for its module top — the sync `requireFromFixture` block and the boot `try` move inside the protective region covering the `fixtureFx` creation. The existing inner boot catch (disposes mf + workerDir) stays; the new outer protection covers `fixtureFx` and rethrows.
4. No `using`, no new hook kind, no library change — plain `try`/`finally`/`catch` or the file's existing `afterAll`, per the locked design.
5. The files' own tests still pass green as before (their assertions are untouched).

The planned proof tests already exist in the branch (`.claude/hooks/tests/test-run-isolation-fixture-roots.test.ts`). You write and edit no test: a wrong or red planned test returns a mismatch with evidence, never a test fix.

## 3. Read-first list

- The three target files — read each fully.
- `.claude/skills/_shared/libraries/fixture-install/index.mjs` — createFixtureRoot semantics.
- `.claude/hooks/tests/test-run-isolation-fixture-roots.test.ts` — the PROBES table; know exactly which windows are tested:
  - emdash-build-site probe injects between the `red` create and the `try` (`anchor: '  try {\n    symlinkSync('`, position before) and runs `-t '^kit site builds through buildEmdashProject'`;
  - media-range probe injects right after the module-top `fixtureFx` create line;
  - upload-review probe injects just before the `// Boot the deployed review shape` comment (after the requires).
- `<skill folder>/ponytail.md`.

## 4. Change list and needed interfaces

Owns exactly three files:
- `.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts`
- `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts`
- `.claude/skills/dev-cf-workers-deploy/test/upload-review-rejection.test.ts`

No other file may be edited.

All three are test files matched by the test-files path rule: your commit ends with one `Test-Change: <exact path> <source and reason>` trailer per file. Source/reason: design Q3-a fixing createFixtureRoot throw-path leaks (#987); no existing expectation changes — only disposal timing restructured around identical test logic.

Hoist shape hint for S4/S5 (implementer's latitude inside it): use a module-scope holder object or reordered declarations so the `try` can assign bindings created inside it; the catch disposes `fixtureFx` when present plus any booted `{mf, workerDir}` already collected, then rethrows. Keep types strict — no `any`.

Creation commit: 569416dd1192022f1297e73543e94965e70cc657. No chunks must land first — wave 1.

## 5. Do-not, reasons and exceptions

- Do NOT edit any other file — especially not the proof tests or the fixture-install library. Exception: none — conflicts return as mismatch with evidence.
- Do NOT change what the tests assert — restructure disposal wiring only; expectations and boot logic byte-identical where possible.
- Do NOT use `using` or add hooks — locked design rejection.
- Do NOT run `git stash` in any form — shared stash across worktrees; use a second worktree for base behavior. To set work aside: WIP commit, then before returning `git reset --soft 569416dd1192022f1297e73543e94965e70cc657` and make the single returned commit.
- You run commands unattended: nothing that waits on a human, no poll/sleep loops — slow commands once in the foreground, tool timeout above expected run time, wait on exit inside your turn. Re-express harness denials inside the same grant and identity, never around secrets or `.env`; if impossible, mismatch with the denial verbatim. Never name an env file path on a command line. No exception.
- Never stop a process by command-line pattern (`pkill -f`, `killall`): use `akrogon stop-run <run-id>`; report what you cannot stop as stuck.

Restated: scope/interface changes come back as mismatch with evidence, the exception being a revised brief from A; the stash ban and unattended-command rules have no exceptions.

## 6. Ordered steps

1. Read the three files and the probe file's PROBES table.
2. Fix S3 in emdash-build-site.test.ts (smallest).
3. Fix S4 in media-range.test.ts, then S5 in upload-review-rejection.test.ts.
4. Typecheck `bun run hooks:typecheck` clean.
5. Run section-7 commands in order. The probes copy your fixed files and inject throws — zero leftover roots required. media-range/upload-review probes are cheap (module dies before boots); emdash-build-site's probe pays the green root's install plus boots — minutes.
6. Commit once per section 5 with all three Test-Change trailers.

Advisory size: 3 files, under 18 turns.

## 7. Commands

First, once in your worktree: `bun install --frozen-lockfile --backend=copyfile` if `node_modules` is absent.

```
akrogon run-check --name u3-typecheck -- bun run hooks:typecheck
akrogon run-check --name u3-probe-emdash-build-site -- bun test --isolate --timeout=600000 ./.claude/hooks/tests/test-run-isolation-fixture-roots.test.ts -t "emdash-build-site creates before try"
akrogon run-check --name u3-probe-media-range -- bun test --isolate --timeout=600000 ./.claude/hooks/tests/test-run-isolation-fixture-roots.test.ts -t "media-range module-top"
akrogon run-check --name u3-probe-upload-review -- bun test --isolate --timeout=600000 ./.claude/hooks/tests/test-run-isolation-fixture-roots.test.ts -t "upload-review-rejection require before try"
akrogon run-check --name u3-media-range-selftest -- bun test --isolate --timeout=300000 ./.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts
akrogon run-check --name u3-upload-review-selftest -- bun test --isolate --timeout=300000 ./.claude/skills/dev-cf-workers-deploy/test/upload-review-rejection.test.ts
```

The last two verify you broke nothing in the edited files themselves: they must still pass fully green. Note `emdash-build-site.test.ts` is NOT in the self-test list on purpose — its full run costs up to 10 minutes (fresh clone build); the probe covers your edit's window.

## 8. Done-when, evidence and report

Done when: the three files restructured, every section-7 command exits 0. Paste the `check <label>: <exit> <path>` lines. Report the before/after shape of each fix in two lines each.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
