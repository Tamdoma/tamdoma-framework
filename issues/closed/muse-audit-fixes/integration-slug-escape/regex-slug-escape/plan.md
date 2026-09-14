# Plan: regex-slug-escape

Synthesis direct from brief/design (`debate: no`). `assertImportBoundary` in `integrations/verify.ts` interpolates the integration slug raw into `new RegExp(`${integration}/([^'\"\\n]+)`, 'g')`, so a slug containing `.`, `+`, or another metacharacter silently widens the boundary check. Escape the slug, and prove it through the production CLI on a temp-repo fixture integration named `a.b`.

## Decisions

- **D1 — Escape at the single call site.** Add a module-level `escapeRegExp(value: string): string` helper in `integrations/verify.ts` (`value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')`) and build the pattern as `new RegExp(`${escapeRegExp(integration)}/([^'\"\\n]+)`, 'g')`. One helper, one call site. No slug grammar change in `integrations/_internal/config.ts` (design exclusion): `ensureString` accepts `a.b` today, which is exactly why the fixture slug loads through the real registry path.

- **D2 — Test through the spawned CLI, no export.** The brief offers two routes: spawn `verify.ts` on a fixture repo (hyperframes.test.ts:69 pattern) or export `assertImportBoundary` behind a main guard. Take the spawn route. It exercises the production check end to end (registry discovery → config load → boundary scan) and leaves `verify.ts` with no export surface or `import.meta.main` guard. The alternative adds a main guard to a file that currently runs unconditionally — more diff for less coverage.

- **D3 — New test file `integrations/tests/slug-escape.test.ts`.** Mirrors `hyperframes.test.ts`: `makeTempRepo` creates a temp repo with the four `integrations/docs/*.md` files, a parameterized `integrations/_runner.ts` source, and a config-only `a.b` integration (`config.yaml` with `integration: a.b` + `status: active`, `README.md`, `secret-env.md` — no `commands`/`cli`, so no `index.ts`/`SETUP.md` needed). Each test spawns `bun <abs>/verify.ts` with `cwd: repoRoot` via `spawnSync`.

- **D4 — Three assertions, the lookalike is the regression case.**
  - Allowed: runner source `import { x } from 'integrations/a.b/index';` → exit 0, `integrations: ok` on stdout.
  - Lookalike: runner source `import { y } from 'integrations/axb/internal';` with only `a.b` registered → exit 0. On pre-change code the unescaped `a.b/` pattern matches `axb/` and this fails — the required pre-change-failing case.
  - Rejected: runner source `import { z } from 'integrations/a.b/internal';` → non-zero exit, stderr names `integrations/a.b/internal`.
  - The allowed and lookalike sources can share one temp repo (one spawn asserts both) or run as separate tests; either satisfies the criterion.

- **D5 — No other surface moves.** `verify.ts` keeps its current structure; `main()` stays unconditional; no changes to `registry.ts`, `config.ts`, `_runner.ts`, or existing tests. Leaf branch carries code only — `plan.md` and any implementation artifacts live in the registered checkout's `issues/` tree, never the worktree's (leaf-artifacts lesson).

## Read-first paths

- `issues/open/muse-audit-fixes/integration-slug-escape/regex-slug-escape/{brief,design}.md`
- `integrations/verify.ts` — `assertImportBoundary` at the top, `main()` drives the scan over `Object.keys(registry)`
- `integrations/tests/hyperframes.test.ts` — `makeTempRepo` + `spawnSync('bun', [verify.ts], { cwd: repoRoot })` pattern (line ~69)
- `integrations/_internal/config.ts` — `ensureString` slug validation (no grammar; `a.b` loads)
- `integrations/_internal/registry.ts` — `isIntegrationDir` accepts `a.b`; config-only entries register with `module: null`
- `learnings/LESSONS.md` — bun-test `./` prefix lesson; leaf-artifacts-authoritative-checkout lesson

## Needed interfaces

- `bun:test` `describe`/`test`/`expect`/`afterEach` — existing runner.
- `node:child_process` `spawnSync`, `node:fs`, `node:os`, `node:path` — as in `hyperframes.test.ts`.
- `verify.ts` internal: `escapeRegExp(value: string): string` (new, module-private), `assertImportBoundary(source, sourceLabel, integration)` unchanged signature.
- No new exports, no new dependencies.

## Ordered checklist

1. `integrations/verify.ts`: add `escapeRegExp` helper; use it in the `importPattern` construction inside `assertImportBoundary`.
2. `integrations/tests/slug-escape.test.ts`: new file — `makeTempRepo(runnerSource)` helper plus the three assertions of D4.
3. Confirm the lookalike case fails on pre-change code (stash or `git show` the old `verify.ts` into a scratch run, or simply note the regex reasoning — prefer an actual run: `git stash` the verify.ts change, run the new test, expect the lookalike assertion to fail, unstash).
4. Run verification below.

## Verification

- `bun test ./integrations/tests/slug-escape.test.ts` → exit 0 (note the `./` prefix; bare path is a name filter that runs zero tests green).
- `bun test ./integrations/tests/hyperframes.test.ts` → exit 0 (done-criterion 2).
- `bun run test:integrations` → exit 0 (whole suite still green).
- `bun run hooks:parity` → exit 0 (done-criterion 3).
- `bun run contracts:verify` → exit 0 (done-criteria 2+3).
- Pre-change check: with the old unescaped `verify.ts`, the lookalike test fails — evidence the test guards the fix.

## Open limitation

The escape fixes the boundary regex only. A slug with metacharacters still flows raw into `ensureExists` path joins and error messages — harmless today (paths are literal), and slug grammar is explicitly out of scope. If a future leaf adds a slug grammar to `config.ts`, this escape stays correct as defense in depth.

## Dependencies

None. No sibling leaf touches `integrations/verify.ts` or `integrations/tests/`.
