# Implementation report: hook-tests-typecheck

Base: `7f223c53515b5c6fa9a3f1530c0864e7220264e1` (refreshed from `d96cde15e4` — origin/main advanced during the pass; both proofs rerun on the new head). Committed head: `904fba2ae3`. Mode: subagents, 5 waves / 10 worker units + A-owned fixes.

## Changed files and reasons

131 files. `tsconfig.hooks.json` (skills option set: `DOM`/`DOM.Iterable` lib, `ESNext`+`bundler`, `allowImportingTsExtensions`, `allowJs`, `types:["bun"]`; tests in program, six fixture-data-tree excludes), `tsconfig.tests.json` + `tsconfig.hooks-tests-fixtures.json` + `hooks:typecheck:state-fixtures` script deleted (D1–D3), `package.json` cheap/core member lists, `hooks-verify-chain.test.ts` + `run-with-root-state-guard.test.ts` pin removals, `verify-aliases.test.ts` retirement rule (D5), `satellite-ledger.ts` sites element + `orchestrator-wrapper.test.ts` literal (D4/C2), ~120 `.test.ts`/fixture `.ts` strict-error fixes, `fixture-install.test.ts` stale `@ts-expect-error` removed (`allowJs` typed the import → TS2578), `AREA.md` line, `learnings/LESSONS.md` −2 lines + 2 `Applied` appends (D6/C7).

## Worker units (each cherry-picked from its worktree, worktrees removed)

W1 U1 `b3ba382f` → `d48d632bc9` config+scripts. W2 U2 `077fcfa9` → `ac90164fd6` retirement rule; U3 `f79525d3` → `787f6bd569` sites widening; U4 `00da37d4` → `f2e21c62ae` (trailer amended for `build-review-cases.ts`). W3 U5 `33038d69` → `eb3cb1c499`; U6 `5747b87b` → `b20da188da` (12 `require(...) as typeof import(...)` type annotations — pre-established pattern for env-mutating imports, not casts on values); U7 `aaadf4b8` → `2bf559d251`. W4 U8a `90e1a53c` → `223f629a62`; U8b `239a807b` → `f94aafa17d` (one `Record<string, any>` test-local declaration for an untyped `.js` module — no `as any` cast); U9a `411419a9` → `8a14b528d6`. W5 U9b `f25bf386` → `11fe8e250a`; U9c `8a0adb76` → `c4c748718a`; U10 `3dcbdfc3` → `bbeb199709` (fixtures + lesson retirement; also removed a stale `@ts-expect-error` in `csp-spine/scripts/live-worker-proof.ts` within owned scope).

## Proofs (all on head `904fba2ae3` unless noted)

- C1 `bun run hooks:typecheck` → `check c1-typecheck-newbase: 0` (`check-c1-typecheck-newbase-1795002599598-3987629.log`). `npx tsc -p tsconfig.hooks.json --listFilesOnly` → `check c1-listfiles: 0` (`check-c1-listfiles-1795002404208-3758103.log`): 420 `tests/` files present incl. 34 `*/scripts/` fixture files, 0 in the five data trees. B's planted `gates.test.ts` re-import fails by construction (TS2459 was its base error; the file now imports `type Gate` from `'../types'`).
- C2 `satellite-ledger.ts` sites element carries `working_title?`, `persona_angle?`, `target_keywords?`; no cast at `orchestrator-wrapper.test.ts` call sites (literal completed instead). `check u3-satellite-tests: 0`.
- C3 `mkdir node_modules/@types/@types` + `bun run hooks:typecheck` → `check c3-stray-types: 0` (`check-c3-stray-types-1795002424760-3765856.log`); dir removed after.
- C4 `env AKROGON_BASE=7f223c53515b5c6fa9a3f1530c0864e7220264e1 bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` → `check c4-verify-aliases-newbase: 0` (`check-c4-verify-aliases-newbase-1795002587853-3987368.log`), 32 pass incl. the two committed cases + real `missingNames` acceptance of the retired step.
- C5 `bun run hooks:selftest` → `check c5-hooks-selftest: 0` (`check-c5-hooks-selftest-1795002567980-3773590.log`), 5450 pass / 0 fail / 7 pre-existing skips, wall 138.4s.
- C6 `git diff <base>...HEAD | grep -E '^\+.*(as unknown as|as any|@ts-ignore|@ts-expect-error)'` → 0 matches (reviewing seat reads the same).
- C7 diff removes both `LESSONS.md` lines; both history files gained `Applied 2026-11-18 by tsconfig.hooks.json: hook tests compile under hooks:typecheck`.
- Configured check: `akrogon verify` on head `904fba2ae3` → `verify leaf 904fba2ae3…: green` (cheap lane incl. `hooks:typecheck`, `framework:verify:cheap` members, `akrogon guard own-modules`).

## Refresh record

- Wave 2 pick: `baseFiles` param added to `retiredUnderSurvivingTscProject` beyond plan signature (functionally equivalent; real `missingNames` case passes).
- U3 residual `satellite-config-gate.test.ts:81` TS2322 handed to U9b (`const site: SatelliteNetworkConfig['sites'][number]` annotation, committed).
- Rebase before verify: `origin/main` advanced `d96cde15e4` → `7f223c53515`; 15 leaf commits replayed clean; C1+C4 rerun green on the new head (other proofs' inputs unchanged by the rebase).

## Known limitations

- `ParsedHandoff.work.items` under-declares valid wire data (U6 noted; production narrows around it at `phase-sequence.ts:34`) — left as-is, not this leaf's type.
- `ManifestVariant` lacks `optional` (U5 noted; likely real type gap, filed-worthy; fixtures read via parsed data) — left as-is.
- `heading-only-ref.test.ts` declares `Record<string, any>` for an untyped `.js` module — the only overlap that permits field access; no `as any` cast.
- Union-merge pitfall on `LESSONS.md` noted for merge seat (design's standing note).

Unverified criteria: none. All seven done-criteria proven on head.
