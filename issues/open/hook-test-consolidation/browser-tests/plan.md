# Plan: browser-tests

## Decisions

- **D1 — Input set is 11 files.** The brief's "browser-policy" names `browser-policy-classifier.test.ts` only. `browser-path-policy.test.ts` and `browser-path-policy-hooks.test.ts` exercise `enforcement/rules/browser-path-policy.ts` and are not in the 11 — they belong to `remaining-module-tests`. `browser-packs-phase-field.test.ts` exercises `phase-actor.ts`, not `pack-registry`, and is likewise out. The 11 inputs: `browser-policy-classifier`, `default-browser-policy`, `browser-default-chain`, `path-security-golden`, `browser-recipe-schema`, `recipe-pack-id-collision`, `browser-override-schema`, `override-ref-integrity`, `browser-run-manifest-schema`, `browser-pack-schema`, `browser-core-install` (all under `.claude/hooks/tests/`).

- **D2 — Owner map.** One owner file per exercised source module; inputs already named `<module>.test.ts` are their own owners and are not renamed.
  - `browser-policy-classifier.test.ts` (6 cases) → `browser-policy.test.ts` (new)
  - `path-security-golden.test.ts` (8 cases) → `path-security.test.ts` (new)
  - `browser-recipe-schema.test.ts` (10) + `recipe-pack-id-collision.test.ts` (1) → `recipe-validator.test.ts` (new)
  - `browser-override-schema.test.ts` (7) + `override-ref-integrity.test.ts` (1) → `override-validator.test.ts` (new)
  - `browser-run-manifest-schema.test.ts` (7) → `run-manifest-validator.test.ts` (new)
  - `browser-pack-schema.test.ts` (63) → `pack-registry.test.ts` (new)
  - `default-browser-policy.test.ts` (7), `browser-default-chain.test.ts` (3), `browser-core-install.test.ts` (5) → stay as owner files.

- **D3 — Shared owners fold at merge, not at write.** `browser-policy.ts`, `path-security.ts` and `pack-registry.ts` are also exercised by sibling-leaf files (`browser-path-policy.test.ts`, `blueprint-output-declarations.test.ts`, `handoff-schema-subroutine-contracts.test.ts`, `blueprint-pack-refs.test.ts`, `registry-path-normalization.test.ts`). Per the design's second-ships-folds rule: this leaf creates the owner files now; after the merge rebase, if a sibling owner file exists, fold this leaf's cases into it and delete the duplicate so exactly one owner remains. The same obligation applies in reverse — a sibling shipping second folds into these owners.

- **D4 — Fold is verbatim case movement.** Move each `test()` body unchanged into the owner file; merge import statements (normalize `path-security-golden`'s top-level `require` to a static import); keep `beforeAll`/`afterAll` fixture lifecycles and the direct `invalidateCache()` calls in the pack round-trip block (they clear `pack-registry`'s module cache, not hook state — `resetHookState()` is not needed by any input). Drop only `console.log` banner lines; they are not assertions. No `process.exit`, `process.chdir`, or checkout-cwd spawn exists in the 11 inputs — nothing to remediate.

- **D5 — `browser-core-install.test.ts` is its own owner.** It exercises no hook source module — it defines `resolveBrowserCoreInstall` locally and checks real-HOME install presence for `.claude/browser-core/scripts/install.mjs`. It stays put, already correctly named, and doubles as the framework:verify install-presence check.

- **D6 — Fixtures untouched.** `fixtures/browser-policy/`, `fixtures/recipes/`, `fixtures/overrides/` are referenced by cwd-relative paths and shared with sibling files (`browser-path-policy*` uses `fixtures/browser-policy/hook-cases.json`). No fixture moves or deletes.

- **D7 — Checksums last.** `generate-checksums.ts` hashes every `.ts` under `.claude/hooks/` including tests, so `checksums.json` is regenerated after the merge rebase as the final step (checksums-after-rebase lesson).

## Read-first paths

- `issues/open/hook-test-consolidation/browser-tests/{brief,design}.md`
- `.claude/hooks/AREA.md` (folding rule, lines 22–24)
- `.claude/hooks/tests/` — the 11 input files listed in D1
- `.claude/hooks/infrastructure/{browser-policy,default-browser-policy,browser-default-chain,path-security,recipe-validator,override-validator,run-manifest-validator,pack-registry}.ts`
- `.claude/hooks/tests/harness/index.ts` (`resetHookState` — available, unused by these inputs)
- `.claude/hooks/scripts/generate-checksums.ts`, `.claude/hooks/checksums.json`
- `learnings/LESSONS.md`, `learnings/history/2026-09-12-checksums-after-rebase.md`, `learnings/history/2026-09-12-injector-and-routes.md` (leaf-log verbatim recording)

## Needed interfaces

- `bun:test` `test`/`expect`/`beforeAll`/`afterAll` — already in use by all 11 inputs.
- No new harness helpers; no script or bunfig changes (design exclusion).

## Ordered checklist

1. Create the six new owner files per D2; fold cases verbatim per D4; delete the eight folded input files (`browser-policy-classifier`, `path-security-golden`, `browser-recipe-schema`, `recipe-pack-id-collision`, `browser-override-schema`, `override-ref-integrity`, `browser-run-manifest-schema`, `browser-pack-schema`).
2. Run each new owner file in isolation: `bun test .claude/hooks/tests/<owner>.test.ts` from repo root.
3. `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` — all exit 0.
4. Record the input→owner mapping with per-file case counts before and after in the leaf log (criterion 2; verbatim per the injector-and-routes lesson).
5. At merge: rebase onto `test-runner-and-prune` (dependency), apply D3 fold if a sibling owner exists, then regenerate `checksums.json` (D7) and run `bun run hooks:verify`.

## Verification

- `bun run hooks:selftest` → `bun test --isolate .claude/hooks/tests`, exit 0.
- `bun run hooks:parity`, `bun run contracts:verify` exit 0.
- `bun run hooks:verify` passes on regenerated `checksums.json` post-rebase.
- Greps under `.claude/hooks/tests/`: none of the 8 folded input names exist; each of `browser-policy`, `default-browser-policy`, `browser-default-chain`, `path-security`, `recipe-validator`, `override-validator`, `run-manifest-validator`, `pack-registry` has exactly one `<module>.test.ts`; no edited file imports `harness/` beyond `resetHookState`/preload, calls `process.exit`, or spawns a hook with checkout cwd.
- Case-count check: owner files contain all 116 input cases (6+8+10+1+7+1+7+63 folded; 7+3+5 already in place).

## Open limitation

`browser-pack-schema.test.ts`'s round-trip block writes a fixture pack into the checkout's `.claude/browser-packs/` and removes it in `afterAll`; an aborted run can leave residue. Preserved verbatim — fixing it is hook-surface scope outside this leaf.

## Dependencies

`test-runner-and-prune` must merge first (state `blocked-by`); this worktree already sits on its tip (28912c0b), so implementation can proceed against the live bun:test surface.
