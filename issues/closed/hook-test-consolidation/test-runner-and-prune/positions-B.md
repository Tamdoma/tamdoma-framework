# Position B: test-runner-and-prune

## Recommendation

Implement the locked design as written: root `bunfig.toml` test preload, `bun test --isolate` as the single runner, every surviving file renamed `*.test.ts` and converted to `bun:test`, the 15 orphans dispositioned by audit, `resetHookState()` exported from `harness/index.ts`, checksums regenerated last. The conversion is codemod-assisted for the mechanical parts (imports, assert mapping, `finish()` removal) with a mandatory per-file ordering audit, because the harness ran `test()` bodies at the call site while `bun:test` collects first and runs after module evaluation.

Verified mechanics on this checkout (Bun 1.4.0):

- `bun test` discovers only `*.test.ts`, recursively. `test-*.ts` files are invisible to it, so the rename is not cosmetic — it is what wires files into the suite.
- `--isolate` re-runs the bunfig preload per file in fresh module state; `process.env` writes do not leak across files. Each file gets its own sandbox root, so cross-file `.spec` leaks cannot exist.
- `bun file.test.ts` (no runner) hard-errors on `bun:test` imports. Every script that invokes a renamed file with plain `bun` must switch to `bun test`.
- `bunfig.toml` is read from the process cwd only — `bun test` run from a subdirectory silently skips the preload and the sandbox. All invocations must run from the repo root.
- `test(name, fn, { timeout })` and `test(name, fn, ms)` both work.
- Root bunfig preload does not break the integrations suites: `bun test ./integrations/tests/` gives 217 pass / 1 fail identically with and without bunfig (the `lens-closure-proof` failure is pre-existing on this base, not caused by the preload).

## Concrete changes

1. `bunfig.toml` (new, root): `[test] preload = ["./.claude/hooks/tests/harness/spec-sandbox-preload.ts"]`.
2. `harness/`: add `index.ts` exporting `resetHookState(): void` calling `invalidateCache()` and `resetState()` from `hook-state-core` (both exist, lines 606/624). Keep `spec-sandbox-preload.ts`, `temp-project-root.ts`, `state-fixtures.ts`, `run-hook.ts`, `fixtures/`. Delete `test-harness.ts` and `asserts.ts`.
3. `package.json`:
   - `hooks:selftest` = `bun test --isolate .claude/hooks/tests` (replaces the 96-entry `&&` chain).
   - `hooks:parity` = `bun test --isolate .claude/hooks/tests/enforcement-parity.test.ts`.
   - Delete `hooks:test-git`.
   - `hooks:typecheck:state-fixtures`: update the two test paths to `state-fixtures.test.ts` / `temp-project-root.test.ts`.
   - `test:handoff-fixtures`, `framework:verify:core` (workspace-paths), `hooks:analytics-contracts`: switch `bun <file>` / `bun --preload … <file>` invocations to `bun test` on the renamed files.
4. Rename every `test-*.ts` under `.claude/hooks/tests/` to `<name>.test.ts` (strip the `test-` prefix); convert the two existing `*.test.ts` harness files (`browser-default-chain`, `default-browser-policy`) the same way. `scan-*.ts`, `_concurrent-writer-helper.ts`, `fixtures/` untouched.
5. Convert each surviving file: `import { test, expect } from 'bun:test'`; map `assert*` helpers to `expect` (`assertEqual(a,b,msg)` → `expect(a, msg).toBe(b)`, `assertContains` → `toContain`, `assertNull/NotNull` → `toBeNull()/not.toBeNull()`, `assertDeepEqual` → `toEqual`, `assert/True/False` → `toBe(true/false)`); delete `finish()` and every `process.exit`; audit module-scope code interleaved between `test()` calls and move it into `beforeEach`/`beforeAll` or the test body; replace `process.chdir` in the 4 files (`test-batch-prep-enforcement`, `test-enforcement-parity`, `test-rule-pipeline-order`, `test-satellite-approve-trust-boundary`) with spawn `cwd`; set explicit timeouts on the ~25 spawn-heavy files.
6. Dispositions for the 15 (audit-confirmed against live source):
   - Delete: `test-clause-splitting.ts` (its targets `splitIntentClauses`/`generateQueryVariants` no longer exist in `skill-registry.ts`); `test-checkpoint-gate-integration.ts` (destructive — runs the real posttool-agent hook with cwd = live worktree, see `learnings/history/2026-09-12-checkpoint-gate-worktree-destruction.md`); `test-hooks-selftest-sandbox-wiring.ts` (asserts the now-required thing is forbidden: "no repository bunfig preloads the hook spec sandbox"); the 2 `buildAgentCommitMessage` cases in `test-git-messages.ts` (the function does not exist in `infrastructure/git-messages.ts` — the file cannot compile today).
   - Fix and wire (sole coverage): `test-lock-ownership.ts`, `test-parallel-tracker.ts` (covers `hook-state-tracking.ts`), `test-gates-integration.ts` (sole coverage of `gates.ts`), `test-checkpoint-gate.ts` (checkpoint-gate null paths).
   - Fold into owner files: `test-paragraph-rhythm.ts`, `test-handoff-schema-blueprint-variant.ts` (→ `handoff-schema-*.test.ts` owner), `test-satellite-token-edge-registration.ts`, `test-satellite-token-location-gate.ts`, `test-satellite-token-output-contract.ts` (→ satellite owner files).
   - Convert and wire: `test-git-ops.ts`, `test-git-messages.ts`, `test-git-signal-queue.ts`, `test-git-executor.ts` (all already use temp repos; `test-git-signal-queue` already calls `invalidateCache()` — swap to `resetHookState()`).
7. `test-verify-script-graph.ts` → `verify-script-graph.test.ts`, converted; remove any assertion pinning `hooks:selftest` script content (current file asserts only wrapper graph shape — confirm at implementation). `test-hooks-selftest-hermeticity.ts` → `hooks-selftest-hermeticity.test.ts`, converted, internal path references updated.
8. `.claude/hooks/AREA.md`: replace the `&&`-chain and `--preload` lines with the rule — one test file per source module named `<module>.test.ts`, `bun:test` only, never spawn the real hooks against the checkout cwd.
9. `.claude/hooks/checksums.json`: regenerate as the last step before commit, after the rebase (lesson: rebase changes generator inputs).

## Risks

- R1 Collection-order semantics: module-scope setup interleaved with `test()` calls silently runs before any test body under `bun:test`. Mitigation: the per-file audit in change 5; this is the conversion step that cannot be codemodded.
- R2 Sandbox bypass by cwd: preload only applies from repo root (verified). A `bun test` run from a subdirectory executes tests against the real `.spec`. Mitigation: all scripts invoke from root; AREA.md records the rule.
- R3 Rename breakage: every script, typecheck path, and test-internal path reference to `test-*.ts` must be swept in the same change or `hooks:verify:core` fails.
- R4 `checksums.json` regenerated before a rebase goes stale (lesson `2026-09-12-checksums-after-rebase`). Order: rebase → regenerate → commit.
- R5 Spawn-heavy files exceeding the default per-test timeout. Mitigation: explicit timeouts per B4.
- R6 `bun test` discovers `*.test.ts` recursively — a stray `.test.ts` under `fixtures/` would run. Keep fixtures free of that suffix.
- R7 `test-git-signal-queue` and `test-checkpoint-gate` share hook state across cases inside one file; `resetHookState()` must be called explicitly between cases, never globally — automatic reset is foreclosed and would break the two files that share state on purpose.

## Simpler alternative considered

Minimal-touch conversion: keep `asserts.ts` reimplemented over `expect`, swap only the `test`/`finish` imports, skip the ordering audit. Rejected on two grounds: the design forecloses it (`asserts.ts` is deleted), and it is insufficient — skipping the audit ships silent collection-order bugs, which is exactly the false-failure class this leaf exists to remove.

## Acceptance evidence

- `bun run hooks:selftest` resolves to `bun test --isolate .claude/hooks/tests`, exit 0, hermeticity test green.
- `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:verify`, `bun run test:integrations` exit 0 (the one pre-existing lens-closure-proof failure is baseline on this branch — confirm it fails identically on main before and after).
- Greps: zero `harness/test-harness` / `harness/asserts` imports, zero `process.exit`, zero `process.chdir` under `.claude/hooks/tests/`; `test-harness.ts` and `asserts.ts` absent; every test file matches `*.test.ts`; no script lists individual hook test files except `hooks:parity`; `hooks:test-git` and `test-hooks-selftest-sandbox-wiring` gone.
- Leaf log carries one disposition line per each of the 15 files; `lock-ownership`, `parallel-tracker`, `gates.ts`, and checkpoint-gate null paths each still named by a passing test.
- `harness/index.ts` exports `resetHookState()` calling `invalidateCache()` + `resetState()`; `checkpoint-gate.test.ts`, `git-messages.test.ts`, `git-signal-queue.test.ts` pass isolated and in the full run.
- `checksums.json` regenerated post-rebase; `bun run hooks:verify` checksum check passes.
- `.claude/hooks/AREA.md` states the naming/runner/cwd rule.
