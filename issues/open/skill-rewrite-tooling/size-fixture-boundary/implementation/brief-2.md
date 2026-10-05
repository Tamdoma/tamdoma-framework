# Brief 2 — Wave 2: slot-render-fit.test.ts onto the fixture

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/size-fixture-boundary-u2

> Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal

Rewrite `.claude/hooks/tests/slot-render-fit.test.ts` so the claimed-slot `context-over-limit` proof runs on the fixed-size fixture worker `size-fit-batch` inside a copied `.claude/` tree instead of real write-batch. Implements plan.md D3, D5, D6, D9.

## 2. Acceptance criteria

1. The test no longer references `write-batch` as the context/slot-render driver; the worker is `size-fit-batch` and `unit_type` is `service-page` (the only type the fixture maps).
2. All modules the test uses (`context-build`, `context-pages`, hook `paths`, `hook-state`, `normalize`, `handoff-schema` rule) are dynamically imported from the copy via `await import(path.join(copyRoot, '.claude', ...))` — one consistent module set anchored at the copy root. No production-tree import of those modules remains.
3. Premise asserted at the crossing item count: `renderCut.bodies.length > PAGE_COUNT` AND `contextCut.bodies.length <= PAGE_COUNT` (already in the flow — make both explicit `expect`s so a silently skipped premise cannot pass).
4. The rule assertion stays specific: a `blocks` entry containing `reason=context-over-limit`, plus `resolveDispatchIdentity` returns the fixture worker, `claimSlotDispatch`/`releaseSlotDispatch` used as today.
5. `makeSizeFitCopy()` + `pinCopyEnv(copyRoot, specRoot)` from `./fixtures/size-fit/size-fit-copy` provide the copy; spec handoff/spec files live under the per-test `mkdtemp` spec root (same as today); env restored and `cleanup()` called in `afterAll`.
6. `bun test --isolate ./.claude/hooks/tests/slot-render-fit.test.ts` passes; test still ends with the `never crossed` error if no crossing occurs within the item bound (bound may be raised if measurement requires; crossing at S≈80K lands ~item 1,500 of 2000).
7. Commit message ends with trailer: `Test-Change: .claude/hooks/tests/slot-render-fit.test.ts <source and reason>` — cite: "brief done-criteria require the size test off real write-batch text (leaf plan D5/D9); no production behavior changed, the same rule+slot+limit are exercised on a fixed fixture".

## 3. Read-first list

- `plan.md` in this leaf folder (D3, D5, D6, D9)
- `.claude/hooks/tests/slot-render-fit.test.ts` — the file being rewritten
- `.claude/hooks/tests/fixtures/size-fit/size-fit-copy.ts` — the helper to use (landed by wave 1; if missing in your worktree, that is a mismatch — return it)
- `.claude/skills/_shared/scripts/context-build.ts` — module-relative root; `resolveHandoffPath` maps `/.spec/...` via `TAMDOMA_TEST_SPEC_ROOT`
- `.claude/hooks/validation/validate-handoff-schema.ts` ~:1671 — dispatch-time fit path the rule triggers
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owns: `.claude/hooks/tests/slot-render-fit.test.ts` only.
Consumes: `makeSizeFitCopy(): { copyRoot: string; cleanup(): void }`, `pinCopyEnv(copyRoot: string, specRoot: string): () => void` from `./fixtures/size-fit/size-fit-copy`.
Prerequisite: wave 1 (fixture tree + helper).
Shared test resource: none (own copy root, own spec root).

Rewrite sketch: replace top imports of rule/normalize/hook-state/paths/context-build/context-pages with `let` bindings populated in `beforeAll` (or module-top async setup matching repo test style — check how other tests do dynamic imports) from `makeSizeFitCopy()` + `pinCopyEnv`; keep the per-test `mkdtemp` spec root and `setTestSpecRoot` flow but call it through the copy's `paths` module (or `pinCopyEnv` may accept the spec root — follow the landed helper's actual signature); `worker = 'size-fit-batch'`; handoff items use `unit_type: 'service-page'`.

## 5. Do-not, reasons and exceptions

- Do NOT edit `batch-size-fit.test.ts` — separate unit.
- Do NOT edit the fixture tree or `size-fit-copy.ts` — wave 1 owns it; an actual defect there is a mismatch return, not a local fix.
- Do NOT import any of the six modules from the real tree — mixed module state is the failure mode this rewrite removes.
- Do NOT keep `write-batch` as a fallback path — that defeats the leaf.
- Do NOT weaken the `context-over-limit` assertion to "any block" — specificity is the proof.
- Mismatch: if the landed helper signature differs from section 4, adapt the test to the real signature; if the helper is broken, return a mismatch with evidence.

Reasons: a silently-skipped fit check (`buildSeesProjectDir`/`skillBuildable` gating) or split module state makes the block never fire and the test still pass.

## 6. Ordered steps

1. Read the landed `size-fit-copy.ts`; write the rewrite — AC2, AC5.
2. Worker/unit_type swap + premise expects — AC1, AC3.
3. `bun test --isolate ./.claude/hooks/tests/slot-render-fit.test.ts` green — AC6. If `never crossed` fires, measure the real crossing `n` once and either enlarge the bound or, better, log-and-assert the crossing; do not delete the bound.
4. Changed-checks command (section 7).
5. Commit with the `Test-Change:` trailer — AC7.

## 7. Commands

Changed-checks: `AKROGON_BASE=852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c bun run hooks:parity && bun run contracts:verify`
Targeted: `bun test --isolate ./.claude/hooks/tests/slot-render-fit.test.ts`
Run `bun install` in your worktree first if `node_modules` is absent.

## 8. Done-when, evidence and report

Commit ID, pasted targeted run (pass, expect counts), changed-checks output, the crossing item count observed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
