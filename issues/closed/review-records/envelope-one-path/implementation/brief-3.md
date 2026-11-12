# Brief 3: gateReceiptDirs canonical candidate (plan U3, wave 2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/envelope-one-path-u3` (detached at the leaf head). Run `bun install --frozen-lockfile --backend=copyfile` there first (no node_modules in a fresh worktree; without it Bun resolves sharp from the global cache and can hang rasterising SVGs).

## 1. Goal

Give `gateReceiptDirs` the canonical rendered-review envelope directory as its first candidate for the `network-review-verify` gate. Plan decision D7. The export `reviewEnvelopePath(networkRoot)` is already on this head in `.claude/workspaces/seo/satellite-network/lib/network-paths.ts`; `networkArtifactRoot(networkId)` is exported beside it.

## 2. Acceptance criteria

1. `gateReceiptDirs(handoff, phaseOutputs?)`: when `handoff.phase === 'network-review-verify'` and `handoff.inputs?.network_id` is a non-empty string, the returned list starts with `dirname(reviewEnvelopePath(networkArtifactRoot(inputs.network_id)))` — i.e. `<repo>/seo/satellite-network/<id>/08-review` — before the existing `report_dir` candidate.
2. When `phase === 'network-review-verify'` but `inputs.network_id` is missing, `undefined`, a non-string, or `''`: no canonical candidate is added, every other candidate stays, and the function never throws.
3. Every other phase's candidate list is byte-identical to before; `gateRunDir` and the rest of `gate-repairs.ts` are untouched (it still serves content-verify and other gates).
4. The committed red-first tests in `.claude/hooks/tests/gate-repairs-adapter.test.ts` go green without editing them: bound case puts canonical first and still contains `<deliverable>/_variant-review`; unbound case adds no candidate and does not throw; other-gates case returns `[<fixture>/logs/gate-other]` for `content-verify` and a phase-less handoff.

## 3. Read-first list

- `.claude/skills/_shared/scripts/gate-repairs.ts` — `gateReceiptDirs` ~198, `GateHandoffLike` ~67, `strField`, `pushDir`, `resolveRepoPathField` usage.
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` — landed `reviewEnvelopePath`, `networkArtifactRoot`.
- `.claude/hooks/tests/gate-repairs-adapter.test.ts` ~800–858 — the three committed red-first cases (bound / unbound / other-gates).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Must land first: U1 (already on this head).

Owned paths (this unit only):
- `.claude/skills/_shared/scripts/gate-repairs.ts`

Shared test resource: none.

Concrete change: in `gateReceiptDirs`, immediately after `const id = gateHandoffIdOf(handoff)` / before the `reportDir` push (so the canonical dir lands first), add the guarded push:

```ts
const verifyNetworkId =
  handoff.phase === 'network-review-verify' && isRecord(handoff.inputs)
    ? strField(handoff.inputs.network_id) // or the equivalent non-empty-string check the file already uses
    : null;
pushDir(
  verifyNetworkId === null
    ? null
    : dirname(reviewEnvelopePath(networkArtifactRoot(verifyNetworkId))),
);
```

Use the file's own idioms (`isRecord`, `strField` or inline `typeof === 'string'` matching surrounding code — `inputs` is `Record<string, unknown> | undefined` on `GateHandoffLike`). Import `reviewEnvelopePath` and `networkArtifactRoot` from the relative path the file already uses for cross-package imports (`../../../workspaces/seo/satellite-network/lib/network-paths` — check existing import style; `repo-paths/index` import is `'../libraries/repo-paths/index'`). `dirname` and `join` are already imported. One ordering note: the canonical dir must be pushed before `report_dir` so `dirs[0]` is canonical; `pushDir` dedupes, so a `report_dir` already equal to canonical collapses into one entry — that is correct.

Do not change `gateRunDir`, the CLI, `emitRepairs`, or any other function.

## 5. Do-not, reasons and exceptions

- Edit no test file; the planned tests are committed and must pass as written. A red planned test with correct code returns a mismatch with evidence.
- Do not add the candidate for any other phase — criterion 5 locks other gates' lists.
- Do not let a missing/non-string `network_id` throw — the unbound test asserts no throw.
- Do not resolve `networkArtifactRoot` through `consumerRoot` or `setRepoRootOverride` handling — `networkArtifactRoot` resolves through the repo-paths layer, which the pinned test already exercises.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. Make the import + guarded push edit.
3. Run section 7 commands; confirm the bound test's `dirs[0]` is canonical, unbound adds nothing, other gates unchanged.
4. `bun run hooks:typecheck` green.
5. Commit as one commit.

Advisory size: 1 file, under 12 turns.

## 7. Commands

- `akrogon run-check --name receipt-dirs -- bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts` — expect all pass.
- `akrogon run-check --name typecheck -- bun run hooks:typecheck`.

Cite the printed `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

AC1–AC4 met, adapter tests green, typecheck green. Commit ID in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
