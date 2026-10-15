# Brief 2: formspark per-run port allocation

## 1. Goal

Give the formspark fixture server its own free port per run (plan D1, D2). Kills the fixed `8123` that collided two concurrent `npx playwright test` runs (brief criteria 1, 2). The fixture must stay self-contained inside its own folder — every file you need lives there or is a Playwright/node builtin.

## 2. Acceptance criteria

1. `serve.mjs` binds `127.0.0.1` on `Number(process.env.PORT)` when set, else `0`, prints the real bound port; `PORT=<occupied>` exits non-zero naming the port; exits on stdin EOF (same guard pattern as the motion-probe twin).
2. `playwright.config.ts` has no `webServer` key and no hardcoded `baseURL: 'http://127.0.0.1:8123'`; `baseURL` comes from `fixture-server.mjs`.
3. `formspark.spec.ts` imports `test`/`expect` from `./fixture-server.mjs`; the hardcoded `'http://127.0.0.1:8123'` in the `page_url`/`landing_url` expectations is replaced by the run's `baseURL` — accept `baseURL` as a fixture param and build the expected origin from it (design: expected origins derive from the allocated baseURL, old formspark.spec.ts:96-97).
4. `fixture-server.mjs` is a standalone copy of the same file this leaf adds to motion-probe (deliberate duplicate: AREA.md requires this fixture self-contained for consumers).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- All files in `.claude/skills/_shared/subroutines/validation/fixtures/formspark/` (serve.mjs, playwright.config.ts, formspark.spec.ts, static-*.html, botpoison-stub.mjs).
- The motion-probe twin brief sibling: `.claude/skills/test-audit-design-impeccable/test/motion-probe/` — if a `fixture-server.mjs` exists in your worktree there, copy it verbatim; otherwise write it yourself per §4.
- Planned proof (read, do not run): `.claude/hooks/tests/port-parallel.test.ts`, `port-contract.test.ts`.

## 4. Change list and needed interfaces

Paths this unit owns (all under `.claude/skills/_shared/subroutines/validation/fixtures/formspark/`):

- `serve.mjs` — same edits as the motion-probe twin: `PORT ?? 0` default, real-port log, `error` handler prints `port <PORT>: <err>` + exit 1, stdin-EOF exit (`if (!process.stdin.isTTY) process.stdin.resume(); process.stdin.on('end', () => process.exit(0))`).
- `fixture-server.mjs` (new) — spawn `node serve.mjs`, parse bound origin from stdout line `/http:\/\/127\.0\.0\.1:\d+/`, poll `fetch(origin + '/')` until status < 500 (deadline ~10s); `test = base.extend({ fixtureServer: [worker auto], baseURL: async ({fixtureServer}, use) => use(fixtureServer) })`; re-export `expect`. This fixture's `GET /` returns 200, so readiness is the same poll shape.
- `playwright.config.ts` — drop `webServer` and hardcoded `baseURL`; keep everything else.
- `formspark.spec.ts` — import change + make `page_url`/`landing_url` expectations derive from `baseURL` (accept `baseURL` in the test signature or read it from `page.url()`/test info; simplest: `new URL(page.url()).origin`).

No shared test resource; no prerequisite chunks. The duplicate `fixture-server.mjs` across the two fixture dirs is deliberate — do not extract a shared helper.

## 5. Do-not, reasons and exceptions

- Do not import from outside this fixture dir for runtime code (the fixture must copy standalone); dev-time imports from `@playwright/test` are fine.
- Do not write/edit tests; a wrong or red planned test is a mismatch.
- Do not add `reuseExistingServer`, do not probe-then-release ports, do not keep `webServer` — same reasons as criteria state.
- Do not change the stub html files or `botpoison-stub.mjs`.
- Do not use `pkill -f`/`killall`; kill only PIDs you started.
- Conflict → return a mismatch with evidence; exception: revised brief from A.

Restated: exclusions stand; only a revised brief authorizes deviation.

## 6. Ordered steps

1. Read the four files. (criteria 1-3)
2. Edit `serve.mjs`.
3. Write `fixture-server.mjs`.
4. Edit `playwright.config.ts`.
5. Edit `formspark.spec.ts` (import + origin derivation).
6. Run §7; green where reachable.
7. Commit one commit on worktree HEAD. The commit changes `formspark.spec.ts` (a `*.spec.*` test file): end the message with the trailer `Test-Change: .claude/skills/_shared/subroutines/validation/fixtures/formspark/formspark.spec.ts derives expected origins from the allocated baseURL and imports from ./fixture-server.mjs; no expectation semantics changed`.

Advisory size: ~4 files, under 20 turns.

## 7. Commands

Setup first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` at repo root.

From the fixture dir:

- `node serve.mjs &` → prints a real bound port; `curl -s http://127.0.0.1:<port>/` → 200; kill the PID you started.
- `PORT=<busy>` run → non-zero, names the port.
- Full spec once (this is the unit's targeted check): copy the fixture dir to a `mktemp -d` dir, symlink repo `node_modules` into it, run `bunx playwright test` there → all 3 cases pass on an allocated port (output shows a bound port that is not a fixed 8123 unless env set it).

## 8. Done-when, evidence and report

All criteria green in the copy-run; commands pasted; one commit; return commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
