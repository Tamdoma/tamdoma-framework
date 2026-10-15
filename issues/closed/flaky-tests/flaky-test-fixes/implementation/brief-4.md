# Brief 4 — W2-U1 checkout `.temp` writer moves (plan D4a)

Worktree: `/home/ivan/.akrogon/worktrees/framework/flaky-test-fixes-u4`

## 1. Goal

Move four scratch/evidence roots declared inside the checkout to `os.tmpdir()`-anchored mkdtemp roots. These are the writers that dirty `.temp` during `test_changed`/`hooks:selftest` runs and trip `checkout-guard`'s `new ignored entries` refusal plus `expectNoNewEntries`/`worktreeDirty` flakes. Plan decision **D4a**.

## 2. Acceptance criteria

1. `review-variants.mjs`: `SELF_TEST_OUT` becomes a `mkdtempSync(join(tmpdir(), 'rendered-variant-review-'))` root; self-test output no longer writes under `REPO_ROOT/.temp`; the printed path line stays so artifacts remain discoverable; cleanup on success if the file already had cleanup semantics (keep whatever cleanup exists today, do not silently leak more than before).
2. `run-fixture-network.ts`: `RUNS_DIR` moves to a `mkdtempSync(join(tmpdir(), 'fixture-network-runs-'))` root; every consumer of `RUNS_DIR`/`PHASE_RUNS` in `fixture-network/phases/phase-lib.ts` follows the same root (fix the shared source once, not per call site). If `PHASE_RUNS` joins `REPO/.temp` independently, give it the same moved root.
3. `run-context-acceptance.ts`: `EVIDENCE_BASE` moves to a `mkdtempSync(join(tmpdir(), 'context-acceptance-'))` root; every `path.join(CONSUMER, '.temp', 'context-acceptance', ...)` site is re-derived from the moved base (the writer sites at ~lines 631, 725, 745, 764, 831, 921). The debug log `ctx-acc-debug.log` moves with it.
4. `run-internal-gate-function-proof.ts`: `DEFAULT_OUT_DIR` moves to a `mkdtempSync(join(tmpdir(), 'internal-gate-function-proof-'))` root; `--out` arg override behavior unchanged.
5. `bun test ./.claude/hooks/tests/scratch-root-inventory.test.ts` loses these four entries from its violation list (the test itself stays red on the remaining sites owned by other units — do not edit the test).

## 3. Read-first

- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` (`SELF_TEST_OUT` :50, `selfTest`, existing rm/cleanup at ~:581)
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (`RUNS_DIR` :25) and `test/fixture-network/phases/phase-lib.ts` (`PHASE_RUNS` :23)
- `.claude/workflow/scripts/run-context-acceptance.ts` (`EVIDENCE_BASE` :49, all `'.temp', 'context-acceptance'` joins)
- `.claude/workflow/scripts/run-internal-gate-function-proof.ts` (`DEFAULT_OUT_DIR` :48)
- `.claude/hooks/tests/scratch-root-inventory.test.ts` (the audit naming these sites; read-only)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Files this unit owns:
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs`
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`
- `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/phase-lib.ts` (only if `PHASE_RUNS` anchors `.temp` independently)
- `.claude/workflow/scripts/run-context-acceptance.ts`
- `.claude/workflow/scripts/run-internal-gate-function-proof.ts`

Interfaces kept: CLI args and printed-path lines; any function taking an out-dir keeps its signature. Internal consumers of the moved constants read the constant, not a hardcoded `.temp` path.

Prerequisite that must land first: none (independent of wave 1).

## 5. Do-not

- Do not edit `.claude/hooks/tests/scratch-root-inventory.test.ts` or `scratch-writer-isolation.test.ts` (test files; the cases going green is your proof, the files themselves are A-owned).
- Do not create `.temp` under `os.tmpdir()` joins elsewhere; only these four roots move.
- Do not change what the writers write, only where.
- Do not relax `checkout-guard` or `.gitignore` — the guard stays strict.
- Return a mismatch with evidence instead of widening scope; exception is a revised brief from A.

## 6. Ordered steps

1. `review-variants.mjs`: move `SELF_TEST_OUT`; keep `mkdirSync` recursive creation and the printed `self-test output:` style line; run `bun .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs --self-test` with a private `TMPDIR` and confirm the repo `.temp` gains nothing (`ls .temp` before/after).
2. `run-fixture-network.ts` + `phase-lib.ts`: move `RUNS_DIR`/`PHASE_RUNS` to one shared mkdtemp root (derive PHASE_RUNS from the moved RUNS_DIR if they are related); run `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts --help`-style smoke or the smallest invocation that initializes the dirs; confirm no `.temp` write.
3. `run-context-acceptance.ts`: re-anchor `EVIDENCE_BASE` and all derived paths.
4. `run-internal-gate-function-proof.ts`: re-anchor `DEFAULT_OUT_DIR`.
5. `bun test ./.claude/hooks/tests/scratch-root-inventory.test.ts` — confirm your four sites dropped from the violation list (paste the remaining violations in the report).
6. `bun test ./.claude/hooks/tests/scratch-writer-isolation.test.ts -t 'review-variants|run-fixture-network'` if the lanes finish within their 480 s budgets; paste output either way.

Advisory size: ~5 files, under ~60 turns.

## 7. Commands

Resolved changed-test command (from the worktree root, `AKROGON_BASE=92b9f313162b73f26b369313bebe09d8449ab2c9`):

```bash
AKROGON_BASE=92b9f313162b73f26b369313bebe09d8449ab2c9 akrogon run-check --name 'test_changed' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run test:changed'"'"''
```

## 8. Done-when / report

Four roots moved, audit violations for them gone, smoke runs pasted; commit message names the moved roots. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
