# Plan: cheap-checks

Debate is off (`debate: no`); this plan is A's direct synthesis of the brief and locked design. Verified against the live worktree 2026-10-10: installed `node_modules/bun` is `1.4.2-canary.20261008.1+620b50f` (bin rev `620b50f6abea…`), host `/usr/bin/bun` is 1.4.2 (rev `744846f…`). Verified mechanism: `bun run <script>` prepends the checkout's `node_modules/.bin` to PATH, so a `bun <file>` step inside a package script runs the pinned binary; `bun <file>` or `bun test` typed directly runs the host binary (that is exactly what this leaf's assert catches, and it is why `bun-runtime-pin.test.ts` fails when run as bare `bun test`).

## Decisions

- D1. One cheap group: new package script `framework:verify:cheap` = `bun run --sequential --no-exit-on-error` over, in order: `bun:verify-pin` (the Bun assert, first), `hooks:parity`, `contracts:verify`, `hooks:typecheck`, `hooks:typecheck:state-fixtures`, `skills:typecheck`, `fingerprint:typecheck`, `lint`, `test:schema-version-bumps`, `validators:verify-secret-env`, `validators:verify-secret-env-index`. `framework:verify:fast` becomes `bun run --sequential --no-exit-on-error framework:verify:cheap hooks:selftest` and nothing else. `test:schema-version-bumps` is removed from `framework:verify:rest-a`. `lint` becomes `biome lint .claude integrations shared`. `framework:verify`, `framework:verify:core`, `framework:verify:rest-b` unchanged. Design note honored: the second `hooks:parity` inside `hooks:selftest` (~1.5 s) is accepted.
- D2. Bun assert: `.claude/hooks/scripts/verify-bun-pin.ts`, wired as package script `bun:verify-pin` = `bun .claude/hooks/scripts/verify-bun-pin.ts`. Repo root = `path.resolve(import.meta.dir, "../../..")` so it binds the checkout that contains the script, never cwd. Checks, in order, each with a distinct named JSON error on stderr and exit 1:
  1. `node_modules/bun/package.json` absent or unparsable → `BunPinPackageMissing` (this is the unpinned-root case from the brief).
  2. `package.json` `devDependencies.bun` differs from installed `version` minus its `+<hash>` suffix → `BunPinMismatch` (carries pin and installed version).
  3. `Bun.revision` does not start with the installed version's `+`-suffix hash → `BunRuntimeRevisionMismatch` (carries revision and required prefix). Exit 0 otherwise, one line naming the pinned revision.
  Pass under `bun run` because the script's `bun` step resolves `node_modules/.bin/bun` (rev 620b50f, matches package suffix).
- D3. `schema-producer-gate.ts` base resolution: `runProducerGate(cwd, opts)` gains a base parameter resolved once as `--base <ref>` argv value if present, else `process.env.AKROGON_BASE` if non-empty, else throw `UsageError` whose message names both `AKROGON_BASE` and `--base` (the existing `UsageError` machinery already emits a named error and exit 1). The resolved base replaces every hard-coded `main`: `resolveCommit(cwd, base)`, `merge-base <base> HEAD`, and the index/worktree diffs keep comparing against that merge base. `baseline` in the result becomes `{ base_input, base_ref, head_ref, merge_base }` where `base_input` is the flag/env string and `base_ref` its resolved SHA — this records the resolved base in evidence. Nothing compares HEAD or the worktree against itself; an applied stack still diffs against the provided base's merge base.
- D4. `verify-aliases.test.ts`: `fastBaseline` becomes the cheap list in D1 order (`bun:verify-pin` first, `hooks:selftest` absent). The fast-body test asserts `framework:verify:fast` = `bun run --sequential --no-exit-on-error framework:verify:cheap hooks:selftest`. One new test asserts `test:schema-version-bumps` is reached exactly once inside the `framework:verify` closure (cheap yes, `framework:verify:rest-a` no).
- D5. Scope exclusions kept: no `issues/config.yaml` edit (door step on main), no `framework:verify` wrapper or stage-print changes (fail-fast leaf), no `run-test-changed.ts` (selected-check leaf). fail-fast also edits `package.json:165` and `verify-aliases.test.ts`; whoever merges second rebases — per design, no prevention here.
- D6. No doc changes. The only doc mention found, `.claude/skills/AREA.md:27` "wired into `framework:verify:core`", stays true: fixture tests remain in core (the gate's own fixtures ship under `test:factory-update` in `rest-a`). No other doc names `lint` scope, `framework:verify:fast`, or the gate's `main` behavior.

## Read-first

- `package.json` — scripts at :8-19, :127-131, :162-166, :171-176; pin at `devDependencies.bun` :242; engines :226.
- `biome.json` — `files.includes` :10-19 already limits to `.claude`/`integrations`/`shared`; the `lint` script's `.` is what pulls in `issues/worktrees/` and `.temp/` trees.
- `.claude/hooks/scripts/run-with-root-state-guard.ts` — sibling script conventions under `.claude/hooks/scripts/`.
- `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts` — the gate; `captureProducerSnapshot` hard-codes `main`.
- `.claude/skills/admin-factory-update/scripts/schema-version-check.ts` — `runGit`, `resolveCommit`, `UsageError`/`isKnownGateError`/`formatKnownError` to reuse, not duplicate.
- `.claude/skills/admin-factory-update/test/schema-gate.fixtures.ts` — synthetic-repo harness (`repo()`, `runGate`, `expectFlagged`, `expectClean`); auto-globbed by `run-fixtures.ts`.
- `.claude/hooks/tests/verify-aliases.test.ts` — `fastBaseline`, traversal/coverage helpers (`reachableScriptNames`, `effectiveSteps`).
- `.claude/hooks/tests/bun-runtime-pin.test.ts` — existing pin rationale and `PINNED_REVISION_PREFIX = '620b50f6a'` precedent; red under bare `bun test`, green under `bun run hooks:selftest`.
- `tsconfig.hooks.json` — `.claude/hooks/**/*.ts` included, so the new script needs no tsconfig edit; biome `files.includes` covers it too.
- `learnings/LESSONS.md` — 2026-10-05 "leaf worktree needs bun install" and 2026-09-30 "missing deps poison tsc baseline": run `bun install --frozen-lockfile` first in this worktree (done 2026-10-10 by A, this pass).

## Interfaces

- `bun run framework:verify:cheap` — sequential, every failure shown, non-zero on any failure.
- `bun run framework:verify:fast` — cheap then `hooks:selftest`.
- `bun run bun:verify-pin` — Bun runtime/pin assert; exit 0 or named JSON error + exit 1.
- `bun run lint` — `biome lint .claude integrations shared`.
- `bun .claude/skills/admin-factory-update/scripts/schema-producer-gate.ts [--base <ref>]` — env `AKROGON_BASE` or `--base`; neither → `UsageError` naming both; result carries resolved `base_input`/`base_ref` in `baseline`.

## Checklist (waves, ≤3 per wave)

### Wave 1

- U1 package.json script surface. Owns: `package.json`. Changes: add `bun:verify-pin`, add `framework:verify:cheap`, rewrite `framework:verify:fast`, rewrite `lint`, drop `test:schema-version-bumps` from `framework:verify:rest-a`. No shared test resource; no prerequisite. Criteria touched: 1, 2, 3.
- U2 Bun assert. Owns: `.claude/hooks/scripts/verify-bun-pin.ts`, `.claude/hooks/tests/verify-bun-pin.test.ts`. Test spawns the pinned `node_modules/.bin/bun` on the script (green) and mutates a copied `node_modules/bun/package.json` version/`package.json` pin in a temp consumer copy for the named-error reds (`BunPinMismatch`; `BunRuntimeRevisionMismatch` and `BunPinPackageMissing` covered through the pure decision path plus a live planted run). No shared test resource; no prerequisite on U1 (test spawns the script file directly). Criteria touched: 5.
- U3 schema-producer-gate base. Owns: `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts`, `.claude/skills/admin-factory-update/test/schema-gate.fixtures.ts`. Existing fixtures updated to pass `--base main`; new fixtures: `AKROGON_BASE=main` resolves without the flag; committed change on a branch flags against `--base main`; no base → exit 1 naming `AKROGON_BASE` and `--base`; resolved `base_input`/`base_ref` appear in `baseline`. Synthetic tmp repos only; no shared resource; no prerequisite. Criteria touched: 4.

### Wave 2

- U4 verify-aliases assertions. Owns: `.claude/hooks/tests/verify-aliases.test.ts`. Prerequisite: U1 (asserts the landed cheap list and fast composition). No shared resource. Criteria touched: 1, 2.

Doc lines: no agent or human doc is affected (D6; AREA.md:27 remains true).

## Done-criterion → proof map

| # | Proof command | Failure caught | Size | Rerun trigger |
|---|---------------|----------------|------|----------------|
| 1 | `AKROGON_BASE=<merge-base SHA> bun run framework:verify:cheap` clean, then each plant: a lint error under `.claude`, a type error, an unbumped schema change; and once with `AKROGON_BASE` unset | cheap skipping a member, wrong order, or the gate silently passing without a base | minutes | package.json, gate, assert, or any member script edits |
| 2 | `AKROGON_BASE=<SHA> bun run framework:verify:fast` (observed order: cheap members then hooks:selftest) + `bun test ./.claude/hooks/tests/verify-aliases.test.ts` under `bun run` | fast carrying more than cheap+selftest; schema gate running twice across fast and core | minutes | package.json or verify-aliases.test.ts edits |
| 3 | `bun run lint` in a checkout holding a nested-`biome.json` copy under `.temp/` or `issues/worktrees/` (exit 0), then with a planted error under `.claude` (exit ≠0) | lint still traversing `issues/`/`.temp` trees | seconds | lint script or biome.json edits |
| 4 | `bun .claude/skills/admin-factory-update/test/run-fixtures.ts` (updated + new gate fixtures) | gate resolving `main`, missing base accepted, resolved base absent from evidence, committed/indexed/worktree/untracked changes missed | seconds–minutes | gate or fixture edits |
| 5 | `bun run bun:verify-pin` on this worktree (exit 0); same script under `/usr/bin/bun` (named `BunRuntimeRevisionMismatch`); consumer copy with pin edited (named `BunPinMismatch`) and with `node_modules/bun` absent (`BunPinPackageMissing`) | assert missing a revision or pin drift, or failing the pinned runtime | seconds | assert script or pin edits |
| 6 | `time` both `bun run framework:verify:cheap` and `bun run hooks:selftest` once each; record wall times in implementation report | none — record-only criterion | minutes | final implementation run |

Restart boundaries: none — no long-running service; every proof is a bounded command. Live planted-error runs happen in the worktree, reverted before merge; fixture repos live under `os.tmpdir()`.

## Open limitations

- The gate's `--base`/env is an operator/seat contract; `test_changed` does not export `AKROGON_BASE` itself (the door's `issues/config.yaml` edit adds the guard).
- `bun-runtime-pin.test.ts` stays red under a bare `bun test` invocation by design (host runtime); the sanctioned runner is `bun run hooks:selftest`.
- Worktree `node_modules` was installed during planning (`bun install --frozen-lockfile`); without it the assert fails `BunPinPackageMissing` — intended.

## Implementation notes (2026-10-10)

- Fixture env isolation: `runGate` in `schema-gate.fixtures.ts` must strip `AKROGON_BASE` from the spawned env by default (A's shell exports it during checks), or the missing-base and flag-precedence cases lie.
- Fourth named error: an installed `node_modules/bun` version with no `+` suffix cannot satisfy the revision-prefix rule, so the assert emits `BunPinMissingRevisionHash` rather than silently passing.
- Gate evidence shape: `baseline` becomes `{ base_input, base_ref, head_ref, merge_base }`; `main_ref` is renamed to `base_ref`, one consumer-visible field rename sanctioned by "records the resolved base in its evidence".
- `--base` wins over `AKROGON_BASE` when both are present (explicit flag over ambient env).
- Workers run their changed tests with the resolved `test_changed` command from `akrogon config` plus the targeted file runs named in each brief.
