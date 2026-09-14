# Implementation brief: regex-slug-escape

## 1. Goal

Escape regex metacharacters in the integration slug inside `assertImportBoundary` (`integrations/verify.ts`), and prove it with a new test that spawns the real verify CLI against a temp-repo fixture integration named `a.b`. Plan decisions D1–D5.

## 2. Acceptance criteria

1. `assertImportBoundary` builds its pattern from an escaped slug: `new RegExp(`${escapeRegExp(integration)}/([^'\"\\n]+)`, 'g')` with a module-private `escapeRegExp(value: string): string` helper (`value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')`).
2. New file `integrations/tests/slug-escape.test.ts` spawns `bun <abs>/verify.ts` with `cwd` = a temp repo containing a config-only `a.b` integration, and asserts:
   - runner source importing `integrations/a.b/index` → exit 0;
   - runner source importing `integrations/axb/internal` (lookalike, only `a.b` registered) → exit 0 — this case fails on pre-change code;
   - runner source importing `integrations/a.b/internal` → non-zero exit, stderr naming `integrations/a.b/internal`.
3. `bun test ./integrations/tests/slug-escape.test.ts` and `bun test ./integrations/tests/hyperframes.test.ts` pass.
4. Fail-first evidence: the lookalike case fails when run against the unescaped `verify.ts`.

## 3. Read-first list

- `integrations/verify.ts` — `assertImportBoundary` at top; `main()` scans `_runner.ts` for every registry slug.
- `integrations/tests/hyperframes.test.ts` — copy its `makeTempRepo` + `spawnSync('bun', [verify.ts], { cwd: repoRoot })` pattern.
- `integrations/_internal/config.ts` — `ensureString` accepts `a.b` (no slug grammar; do not change).
- `integrations/_internal/registry.ts` — `isIntegrationDir` accepts `a.b`; no `commands` → `module: null` → verify requires only `README.md` + `secret-env.md`.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

- `integrations/verify.ts`: add `escapeRegExp(value: string): string` (module-private, near the top helpers); use it in the `importPattern` construction. `assertImportBoundary(source: string, sourceLabel: string, integration: string): void` signature unchanged. `main()` stays unconditional — no export, no main guard.
- `integrations/tests/slug-escape.test.ts` (new): `bun:test` (`describe`/`test`/`expect`/`afterEach`), `node:child_process` `spawnSync`, `node:fs`/`os`/`path`. Temp repo needs: `integrations/docs/{README,app-api-contract,integration-contract,add-integration}.md`, parameterized `integrations/_runner.ts`, `integrations/a.b/{config.yaml,README.md,secret-env.md}` where config.yaml is `integration: a.b\nstatus: active\n`.
- No other files. No new exports or dependencies.

## 5. Do-not, reasons and exceptions

- Do not add a slug grammar to `config.ts` — design exclusion; the loose grammar is what lets the `a.b` fixture exercise the real path.
- Do not export `assertImportBoundary` or add an `import.meta.main` guard — plan D2 chose the CLI spawn route; the export adds surface for less coverage.
- Do not touch `registry.ts`, `_runner.ts`, existing tests, or anything under `issues/` in the worktree — leaf branches carry code only.
- Do not broaden the test into a generic regex-escape unit test — the criterion requires exercising the production check through the CLI.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Reasons restated: scope is the escape plus its production-path test; exclusions exist because the design foreclosed grammar changes and the plan foreclosed the export route. Exception: only a revised brief from B.

## 6. Ordered steps

1. Write `integrations/tests/slug-escape.test.ts` first (test before code). Run `bun test ./integrations/tests/slug-escape.test.ts` — the lookalike case must fail against the current unescaped `verify.ts` (red evidence for criterion 4). Note: the `./` prefix is required; a bare path is a name filter that runs zero tests green.
2. Edit `integrations/verify.ts`: add `escapeRegExp`, apply it in `assertImportBoundary`.
3. Re-run `bun test ./integrations/tests/slug-escape.test.ts` → green.
4. Run `bun test ./integrations/tests/hyperframes.test.ts` → green.

Advisory size: 2 files, under 12 turns.

## 7. Commands

Changed-test command (run as work lands):

```
AKROGON_BASE=2c99b787991d09c5b0e2762783c8cdae6502cfe2 bun run hooks:parity && bun run contracts:verify
```

Plus the targeted test runs named in section 6 (`bun test ./integrations/tests/slug-escape.test.ts`, `bun test ./integrations/tests/hyperframes.test.ts`).

## 8. Done-when, evidence and report

Done when: the escape is in place, all three assertions pass through the spawned CLI, red-then-green evidence for the lookalike case is recorded, and the changed-test command exits 0.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
