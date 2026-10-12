# Plan: spec-restore

`debate: no` — synthesized directly from brief.md and design.md.

## Decisions

- **D1 — Restore-returning setter.** `setTestSpecRoot(specRoot: string): () => void` in `.claude/hooks/infrastructure/paths.ts`: capture `process.env[TEST_SPEC_ROOT_ENV]` before overwriting, return a closure that re-assigns the captured value or `delete`s the var when it was absent, then calls `resetWorkspaceCache()`. This is design Q1 1a verbatim.
- **D2 — `resetTestSpecRoot` deleted** from `paths.ts`; no exported API may drop `TAMDOMA_TEST_SPEC_ROOT`. No test-mode branch enters production code.
- **D3 — All 11 `resetTestSpecRoot` callers migrate in one commit** (atomicity, brief verbatim): the set call's return is captured into `let restoreSpecRoot: (() => void) | undefined` and invoked where `resetTestSpecRoot()` stood. Files that set more than once use `restoreSpecRoot ??= setTestSpecRoot(specRoot)` so `afterAll` restores the pre-file state. Callers of `setTestSpecRoot` that never reset (preload, module-scope file-lifetime overrides) ignore the return unchanged.
- **D4 — Caller shape per file** (all in the one migration commit):
  - `context-paging-walk.test.ts`: two in-loop `setTestSpecRoot(specRoot)` become `restoreSpecRoot ??= setTestSpecRoot(specRoot)`; `afterAll` calls `restoreSpecRoot?.()`.
  - `deliverable-verification.test.ts`: both set calls become `restoreSpecRoot ??=`; `afterAll` calls `restoreSpecRoot?.()`; module const `origSpecRoot` deleted.
  - `frontmatter-fence-closure.test.ts`: `const restoreSpecRoot = setTestSpecRoot(tempRoot)` hoisted above `try`; `finally` calls `restoreSpecRoot()`.
  - `session-lease-held.test.ts`: `beforeEach` captures `restoreSpecRoot = setTestSpecRoot(specRoot)`; `afterEach` calls `restoreSpecRoot?.()`; `PRELOAD_SPEC_ROOT` const deleted.
  - `slot-render-fit.test.ts`: `resetTestSpecRoot` let-binding deleted; `beforeAll` captures `restoreSpecRoot = setTestSpecRoot(specRoot)`; `afterAll` calls `restoreSpecRoot()`.
  - `spec-sandbox-paths.test.ts`: existing `setter normalizes…` test calls the returned `restore()` instead of `resetTestSpecRoot()`; `finally { setTestSpecRoot(sandboxRoot) }` stays as belt (harmless re-set).
  - `validation-profile.test.ts`: `envWithLogDispatch` captures `const restoreSpecRoot = setTestSpecRoot(specRoot)`; `finally { restoreSpecRoot() }`; `previousSpecRoot` deleted.
  - `v2-bindings/v2-close-order/v2-parallel.test.ts`: `beforeAll` captures `restoreSpecRoot = setTestSpecRoot(specRoot)`; `afterAll` calls `restoreSpecRoot?.()`.
  - `v2-resume.test.ts`: same capture; `afterAll` calls `restoreSpecRoot?.()` replacing the `previousSpecRoot` conditional; `previousSpecRoot` let deleted; stale comment at :86-88 reworded.
- **D5 — `paths.test.ts:31`** local annotation `setTestSpecRoot: (specRoot: string) => void` becomes `(specRoot: string) => () => void` — same migration commit.
- **D6 — Import cleanup** in the same commit: every file dropping `resetTestSpecRoot` usage drops it from the import/destructure/require line.
- **D7 — Criterion 3 proven manually once at implement end** (fresh-clone sequence below); no test machinery added — design's standing decision.

## Read-first paths

- `.claude/hooks/infrastructure/paths.ts` (setter/remover at :314-321; `resetWorkspaceCache` at :309)
- `.claude/skills/_shared/libraries/repo-paths/index.ts` (`specBaseDir` reads env live at :146-149; `rootSpecDir` thin wrapper)
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts` (installs `TAMDOMA_TEST_SPEC_ROOT` via bunfig `[test] preload`)
- `.claude/hooks/tests/spec-sandbox-paths.test.ts` (proves criteria 1-2; already extended on this branch)
- `.claude/hooks/tests/harness/run-hook.ts` (child env propagation — the leak vector)
- `.claude/hooks/AREA.md` (test conventions)
- `learnings/history/2026-09-28-operator-photos-repo-root-cache.md`, `learnings/history/2026-10-08-bun-test-isolate-zombie-stall.md` (isolation/caching context)

## Interfaces

```ts
// .claude/hooks/infrastructure/paths.ts
export function setTestSpecRoot(specRoot: string): () => void;
// returns restore: resets process.env[TEST_SPEC_ROOT_ENV] to the value
// captured at call time (or deletes when absent) and calls resetWorkspaceCache().
```

## Checklist

### Wave 1

- **U1 — API change plus all 11 caller migrations, one commit.**
  - Owns: `.claude/hooks/infrastructure/paths.ts`, `.claude/hooks/tests/paths.test.ts` (annotation only), `.claude/hooks/tests/{context-paging-walk,deliverable-verification,frontmatter-fence-closure,session-lease-held,slot-render-fit,spec-sandbox-paths,validation-profile}.test.ts`, `.claude/workspaces/seo/satellite-network/test/v2-{bindings,close-order,parallel,resume}.test.ts`.
  - Shared test resource: the spec-sandbox env, but units do not coexist (single unit).
  - Depends on: nothing (planned tests already committed).
  - One commit; `Test-Change:` trailer per modified test file (12 files) citing locked design Q1 1a.
- **Docs:** no agent or human doc references `setTestSpecRoot`/`resetTestSpecRoot` (grep over `*.md` outside `issues/` is empty); `.claude/hooks/AREA.md` describes conventions, not this API. No doc affected.

## Criterion → proof

| Criterion | Proof command | Failure caught | Size | Rerun trigger |
|---|---|---|---|---|
| 1 (no exported remover; no `resetTestSpecRoot` caller outside `issues/`) | `grep -rn "resetTestSpecRoot" --include="*.ts" .claude/` → no hits; `grep -rn "delete process.env.TAMDOMA_TEST_SPEC_ROOT" --include="*.ts" .claude/hooks/ .claude/skills/_shared/libraries/` → hits only inside the three excluded inline-restore test files; test `paths exports no API that removes the spec override` in `spec-sandbox-paths.test.ts` | re-added export or missed caller | seconds | any `paths.ts` or test-file change |
| 2 (restore brings back set and absent states) | `bun test ./.claude/hooks/tests/spec-sandbox-paths.test.ts` — cases `restore returns the previous spec root when one was set`, `restore removes the spec root only when it was absent` | restore assigns wrong value, skips delete, or misses workspace-cache reset | seconds | any `paths.ts` change |
| 2+3 regression net | `bun run hooks:selftest` (leaf `selftest` check) | caller migration defects, env leaks to spawned hooks | ~4 min (214s observed) | any hooks test or `paths.ts` change |
| v2 callers | `bun run test:satellite-network` | v2 migration defects, spawned-CLI env leaks | minutes | any `v2-*.test.ts` change |
| 3 (fresh checkout ends without `.spec`) | `git clone <repo> /tmp/spec-restore-fresh && cd /tmp/spec-restore-fresh && git checkout <leaf-head> && bun install --frozen-lockfile && bun run hooks:selftest && bun run test:satellite-network && test ! -e .spec` | any caller still dropping the preload var → hook writes `.spec` into checkout | ~10 min, once | leaf head moves; `.spec/` is gitignored so `git status` cannot show it — `test ! -e` only |

## Recorded intended reds (commit a5e672a20)

`bun test ./.claude/hooks/tests/spec-sandbox-paths.test.ts`:

- `paths exports no API that removes the spec override` — `Expected: false / Received: true`
- `restore returns the previous spec root when one was set` — `TypeError: restore is not a function`
- `restore removes the spec root only when it was absent` — `TypeError: setTestSpecRoot(tempRoot) is not a function`

`bun run hooks:selftest` after that commit: **3544 pass, 3 fail — exactly the three planned reds above.** No other suite breakage.

## Notes and limitations

- Files whose `setTestSpecRoot` calls ignore the return (preload, `paths.test.ts`, `content-path-matching`, `close-attempt-records`, `declared-output-window`, `phase-close-obligations`, `retirement-signals`, `shared-promotion`, `slot-dispatch`, `stop-excluded-worker`, `subagent-stop-completion`, `unit-outcome-spine`, `retirement-retry`, `batch-admission`) are file-lifetime overrides, not leaks; unchanged.
- Inline `delete process.env.TAMDOMA_TEST_SPEC_ROOT` in `unit-outcome-spine.test.ts`, `step-commit.test.ts`, `batch-scripts.test.ts` stays — design-excluded (they pin `CLAUDE_PROJECT_DIR` to temp roots). Criterion 1's wording allows test files; the export-ban is what the new test enforces.
- Design wins over brief where they differ: none found — brief's 11-caller count matches grep exactly (7 hooks + 4 v2).
- No env vars, grants, or external resources required (`env_names: []`, readiness empty).
