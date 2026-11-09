# Plan: repo-root-follows-env

Slot A, phase plan.synthesis, 2026-11-08. Sources: leaf `brief.md` + `design.md` (locked), `docs/reference-index.md`, `learnings/LESSONS.md`, live surfaces below. No `Missing:` env lines in `akrogon status` (`env_names: []`, no produces, no grants); no model, paid or outside calls; no operator blockers.

Design/brief agreement check: no conflict. Open-for-the-plan item answered as D5. Stated limits preserved: chdir-only root switches and other root-derived module caches (`.claude/hooks/infrastructure/paths.ts` `cachedWorkspace`) are not keyed; `--isolate` stays the runner contract and this leaf removes the leak without promising every plain shared run is green; the `2026-09-28-operator-photos-repo-root-cache` lesson line stays.

## Read-first paths

1. `.claude/skills/_shared/libraries/repo-paths/index.ts` — `detectRepoRoot` (cache check at top, env-with-checkout-guard, cwd walk-up, `__dirname` walk-up), `claudeDir` (own `cachedClaudeDir`), `setRepoRootOverride`, `resetRepoRootCache`, `CLAUDE_REL`.
2. `.claude/hooks/tests/repo-paths.test.ts` — existing 7 cases spawn one `bun -e` child per scenario; the leaf's `CODE_ENV_KEYED` script pattern (warm → rewrite env → re-read) already lands here this pass.
3. `.claude/hooks/tests/harness/temp-project-root.ts` — `createTempProjectRoot` captures `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT` at creation; `cleanup()` restores both and removes the root, idempotent via `completed`.
4. `.claude/skills/arch-discover-providers/test/pool-parity.test.ts` — line 42 `const project = createTempProjectRoot('pool-parity-')`, line 43 `afterAll(() => rmSync(project.root, …))`, `stage()` re-pins env + `resetRepoRootCache()` per test.
5. `.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts` — criterion-5 victim; pins env to `runRoot` and restores it in `finally` without a cache reset (unchanged by this leaf).
6. `.claude/hooks/infrastructure/operator-invariants.ts` — `loadSchema` reads `.claude/schemas/operator-invariant.schema.yaml` through `repoRoot()`; this is the consumer that ENOENTs against a deleted temp root.
7. `learnings/history/2026-10-10-env-cwd-guard-vs-in-process-pins.md` — env pins in test processes and deliberate foreign reads via the override; the guard stays.
8. `learnings/history/2026-09-28-operator-photos-repo-root-cache.md` — the original stale-cache report this leaf fixes at the source; chdir-only switches remain the stated limit.
9. `issues/config.yaml` — `checks.cheap = bun run framework:verify:cheap`; `hooks:selftest` runs `repo-paths.test.ts` under `--isolate` in merge context.

## Decisions

- **D1 — env-keyed cache in `detectRepoRoot`.** Replace the unconditional `if (cachedRepoRoot) return cachedRepoRoot` with an explicit-override-first ordering: `repoRootOverride !== null` returns the override; a cached root is reused only while `process.env.CLAUDE_PROJECT_DIR` equals (`===`) the value captured when it was cached — a `string | undefined` key, so absence-vs-set is part of the key; otherwise fall through to the existing env-with-guard → cwd walk-up → `__dirname` walk-up chain and record the result with the current env value. Override checked before the cache so a warmed cache never hides a newly bound override (leaf-review correction already in the design).
- **D2 — `claudeDir` derives, no own cache.** `claudeDir()` becomes `path.join(detectRepoRoot(), CLAUDE_REL)`; `cachedClaudeDir` is removed and the join sites inside `detectRepoRoot` no longer populate it. First read after an env restore therefore reflects the restored root.
- **D3 — reset and signatures unchanged.** `resetRepoRootCache()` still clears override, cached root and the env key; `repoRoot`, `resolveInRepo`, `resolveInClaude`, `resolveRepoPathField`, `resolveDeclaredArtifact`, `rootSpecDir`, `resolveRepoPathWithOps` keep signatures and route through `detectRepoRoot`/`claudeDir`.
- **D4 — pool-parity teardown.** `afterAll(() => rmSync(project.root, …))` becomes `afterAll(() => project.cleanup())`: env values captured before any `stage()` are restored and the root is removed; `stage()` (env pin + `resetRepoRootCache()` per test) is untouched, so in-flight behavior is identical.
- **D5 — caller inventory re-run at base (design's open question).** In-process `CLAUDE_PROJECT_DIR` writers outside tests at `cbc1a8d3ba`: `run-batch-lane-trace.ts`, `run-shape-inline-trace.ts`, `run-lookup-tools-proof.ts`, `run-extract-worker-reads-proof.ts`, `run-internal-gate-function-proof.ts` delete it before lookups; `run-residue-triage-proof.ts` and `check-apply-change-proof.ts` reset the cache where they set it; `run-unit-outcome-proof.ts` uses `setRepoRootOverride` (keeps precedence); `run-log-facts-proof.ts` sets it mid-run expecting effect — its consumer is a foreign git init, so it already throws the checkout guard at base cold-start and now throws on re-resolution instead (no new failure class); `repo-paths/scripts/verify-fixtures.ts` sets a non-git sandbox after prior in-checkout reads and restores it — re-resolution now returns the sandbox root, matching its intent (fixtures verified at charting, re-checked here). No caller relies on the old root surviving an env change. Readers (`hook-logger.ts`, `validate-handoff-schema.ts`, `integrations/seo-spider/shared.ts`, `regenerate-fixture.ts`) are untouched.
- **D6 — test mechanism.** Criterion-1–3 cases live in `.claude/hooks/tests/repo-paths.test.ts` via `CODE_ENV_KEYED`: one `bun -e` child warms the cache under `SCENARIO_A`, rewrites `CLAUDE_PROJECT_DIR`, re-reads `repoRoot()`/`claudeDir()` and prints each observed root so the parent asserts lines. Real git-inited tmpdirs and real `git rev-parse`, per the file's existing style; no fs/git mocks; each case cleans its tmpdirs.
- **D7 — docs.** `.claude/skills/AREA.md:15` names repo-paths "the canonical path resolver used by hooks and scripts" — true before and after, unchanged. No other agent or human doc describes the cache. Line: no doc is affected.

## Interfaces

Unchanged public surface; internal state becomes:

```ts
let cachedRepoRoot: string | null = null;
let cachedEnvKey: string | undefined = undefined; // CLAUDE_PROJECT_DIR at cache time
let repoRootOverride: string | null = null;
// cachedClaudeDir: removed

export function detectRepoRoot(): string;   // override → env-keyed cache → existing chain
export function claudeDir(): string;        // join(detectRepoRoot(), CLAUDE_REL)
```

`TempProjectRoot.cleanup()` in `temp-project-root.ts` is the existing interface pool-parity now calls.

## File/criterion checklist — waves

### Wave 1 (single wave, 2 units, disjoint paths, no shared resource, no dependency)

- **U1 — env-keyed root cache** (owns `.claude/skills/_shared/libraries/repo-paths/index.ts`, `.claude/hooks/tests/repo-paths.test.ts`). Criteria 1–3.
- **U2 — pool-parity teardown** (owns `.claude/skills/arch-discover-providers/test/pool-parity.test.ts` line 43 only). Criterion 4. Criterion 5 needs no unit — the keyed cache covers `prepare-briefs-live-plan.test.ts` and `live-plan-run.ts` unchanged (design exclusion).

Not serial-solo: two units share wave 1.

Docs: no agent or human doc is affected (D7).

## Done-criterion → proof map

Proof commands run through `akrogon run-check --name <label> -- <cmd>` from the leaf worktree. All runners exist at `AKROGON_BASE` (`bun test`); test-file changes land in this leaf's commits.

### Criterion 1 — env-keyed cache follows set/restore/delete, `claudeDir` first-read after restore

- Observation: `bun test --isolate ./.claude/hooks/tests/repo-paths.test.ts` — new case `cached root follows an env restore, a delete and a subdirectory env` asserts `warm=`, `afterB=`, `claudeDir=`, `afterC=` lines of one child process.
- Boundary: in-process env → `detectRepoRoot`/`claudeDir` (the real selection point). Product failure caught: stale cached root returned after an env change.
- Size: seconds. Rerun trigger: any change to `repo-paths/index.ts` selection order or env handling.
- Red at base (recorded): `check crit1-env-keyed: 1 …/check-crit1-env-keyed-1794161772770-2046789.log` — `afterB` returned the deleted temp root `/var/tmp/…/repo-paths-scenario-AEg8fJ` instead of the checkout subdir.
- Condition trace (per design-check): "next `repoRoot()`/`claudeDir()` returns the root for the current value" is violated only by reusing `cachedRepoRoot` on an env mismatch (D1's removed early return) or by `claudeDir` serving `cachedClaudeDir` (D2). Both are the same case above; no other code path reaches the root. "With no `resetRepoRootCache()` call" holds by construction — the child script calls none in this scenario.

### Criterion 2 — bound override wins across env changes until reset

- Observation: same command, case `a bound override wins across env changes until resetRepoRootCache` asserts `afterOverrideEnv=`, `overrideClaudeDir=`, `afterEnvBack=` = bound root and `afterReset=` = current env root.
- Product failure caught: cache returned over a bound override, or an env change dropping the bound root.
- Size: seconds. Rerun trigger: override/cache ordering changes.
- Red at base: `check crit2-override: 1 …/check-crit2-override-1794161775510-2048716.log` — warmed cache (`repo-paths-a-rUbDah`) masked `setRepoRootOverride(repo-paths-override-cIeV80)`.
- Condition trace: the only way a bound root stops being the answer is `resetRepoRootCache()` (D3) or a cache/override precedence bug — the case's `afterReset=` line covers the reset path, `afterEnvBack=` covers persistence across a second env change. An env change to a foreign checkout under a bound override stays on the override (override exempt from the guard) — exercised by `o` being a git checkout while env `a`/`b` are non-git tmpdirs.

### Criterion 3 — env change to foreign checkout raises checkout-mismatch

- Observation: same command, case `an env change to a foreign checkout after caching raises the checkout-mismatch error` asserts `afterB=error:…` naming both the env dir and the cwd toplevel.
- Product failure caught: guard skipped by the cache short-circuit.
- Size: seconds. Rerun trigger: guard or cache-order changes.
- Red at base: `check crit3-foreign: 1 …/check-crit3-foreign-1794161775510-2048717.log` — `afterB` returned the cached `repo-paths-a-…` root instead of refusing.
- Condition trace: "raises the existing error naming both paths" is produced only by the guard inside the env branch; the cache early return is the single bypass, shown red. The error text and both named paths are asserted unchanged — the guard is re-ran, not weakened (D1).

### Criterion 4 — pool-parity teardown restores env; later files resolve under the real repo

- Observation: `bun test ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts ./.claude/skills/write-satellite-content/test/batch-admission.test.ts ./.claude/skills/write-satellite-content/test/writer-handoff-no-layout-key.test.ts ./.claude/workspaces/seo/satellite-network/test/rework-content-review.test.ts ./.claude/workspaces/seo/satellite-network/test/v2-bindings.test.ts ./.claude/workspaces/seo/satellite-network/test/v2-close-order.test.ts ./.claude/workspaces/seo/satellite-network/test/v2-resume.test.ts` exits 0 with no `Unhandled error between tests`; satellite-network tests resolve `operator-invariant.schema.yaml` and the `satellite-network-v2` blueprint under the real repo.
- Boundary: real one-process `bun test` over existing files — the consumer-visible symptom. Product failure caught: env left pinned to a deleted root (ENOENT) or stale cache serving it.
- Size: minutes (~7 s observed at base). Rerun trigger: changes to `temp-project-root.ts`, pool-parity teardown, or repo-paths env keying; no model or outside stage, so no recorded-output replay applies.
- Red at base: `check crit4-pool-parity-base: 1 …/check-crit4-pool-parity-base-1794161785734-2051362.log` — 10 fail, 3 ENOENT blocks for `<tmp>/pool-parity-tSiOmC/.claude/schemas/operator-invariant.schema.yaml`.
- Condition trace: "env holds the values captured at creation (absent stays absent) and the root is removed" is violated only by teardown that removes without restoring — the `rmSync`-only `afterAll` D4 replaces. A keyed cache alone cannot prove restore happened; the plain run observes it end-to-end.
- Green proof is recorded in `implementation/report.md` at implement.

### Criterion 5 — live-plan env restore leaves later files resolving under the real repo

- Observation: `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts ./.claude/skills/write-satellite-content/test/batch-admission.test.ts` exits 0 with no `Unhandled error between tests`; no edit or cache-reset added to that test or `live-plan-run.ts`.
- Boundary: real one-process `bun test` over the reported pair. Product failure caught: cache holding the deleted `runRoot` after the test's own restore.
- Size: seconds (~2 s at base). Rerun trigger: same as criterion 4.
- Red at base: `check crit5-live-plan-base: 1 …/check-crit5-live-plan-base-1794161790266-2059152.log` — ENOENT for `<tmp>/prep-live-plan-wy16yj/.claude/schemas/operator-invariant.schema.yaml`.
- Condition trace: "no cache-reset call added" is a diff property, checked at review; "resolve under the real repository" is violated only by a stale env-keyed cache — covered by criterion-1's unit case plus this end-to-end run.
- Green proof recorded in `implementation/report.md` at implement.

## Supporting verification (not criterion proofs)

- `bun .claude/skills/_shared/libraries/repo-paths/scripts/verify-fixtures.ts` — `resolveRepoPathField` fixtures still pass after the env-key change (chart proof 3 precedent).
- Whole `repo-paths.test.ts` file green at head: 7 existing cases + 3 new (`check repo-paths-file-base` recorded 7 pass / 3 fail at base — the 3 are this leaf's new cases).
- `hooks:selftest` runs under merge (`framework:verify` via `merge_checks`), unchanged by this leaf's criteria.

## Commit plan

1. `repo-paths.test.ts` criterion cases — already written, shown red above; commit first with the `Test-Change:` trailer naming the file and brief criteria 1–3 (trailer rule per `learnings/history/2026-10-24-test-change-trailer-single-line.md`).
2. Product commits: `index.ts` (D1–D3) and `pool-parity.test.ts` teardown (D4), then green proof runs.
