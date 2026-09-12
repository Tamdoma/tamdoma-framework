# Implementation brief: browser-tests

## 1. Goal

Fold 11 browser-area hook test files into one `<source-module>.test.ts` owner per exercised hook source module, per plan D1–D7. No case lost, no hook behavior changed, no test semantics changed.

## 2. Acceptance criteria

1. Each exercised source module has exactly one `.claude/hooks/tests/<module>.test.ts`; the 8 folded input names no longer exist.
2. All 116 input cases are present in owner files: `browser-policy.test.ts` 6, `path-security.test.ts` 8, `recipe-validator.test.ts` 11, `override-validator.test.ts` 8, `run-manifest-validator.test.ts` 7, `pack-registry.test.ts` 63; `default-browser-policy` 7, `browser-default-chain` 3, `browser-core-install` 5 stay in place.
3. `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` exit 0.
4. `checksums.json` regenerated after rebase; `bun run hooks:verify` passes.
5. No edited file imports `harness/` beyond `resetHookState`/preload, calls `process.exit`, or spawns a hook with checkout cwd.
6. Leaf log records the input→owner mapping with per-file case counts before and after, verbatim.

## 3. Read-first list

- `issues/open/hook-test-consolidation/browser-tests/{brief,design,plan}.md`
- `.claude/hooks/AREA.md` lines 22–24 (folding rule)
- The 11 input files under `.claude/hooks/tests/` (plan D1)
- `.claude/hooks/infrastructure/{browser-policy,path-security,recipe-validator,override-validator,run-manifest-validator,pack-registry}.ts`
- Pattern to copy: any existing owner-style file, e.g. `.claude/hooks/tests/enforcement-parity.test.ts` header/import style
- `ponytail.md` in this skill folder

## 4. Change list and needed interfaces

- New: `browser-policy.test.ts`, `path-security.test.ts`, `recipe-validator.test.ts`, `override-validator.test.ts`, `run-manifest-validator.test.ts`, `pack-registry.test.ts` under `.claude/hooks/tests/`.
- Deleted: `browser-policy-classifier`, `path-security-golden`, `browser-recipe-schema`, `recipe-pack-id-collision`, `browser-override-schema`, `override-ref-integrity`, `browser-run-manifest-schema`, `browser-pack-schema` (`.test.ts`).
- Unchanged: `default-browser-policy.test.ts`, `browser-default-chain.test.ts`, `browser-core-install.test.ts`, all `fixtures/`.
- Interfaces: `bun:test` `test`/`expect`/`beforeAll`/`afterAll` only; `invalidateCache` from `../infrastructure/pack-registry` stays in the pack round-trip block.

## 5. Do-not, reasons and exceptions

- Do not touch hook source files — leaf exclusion; behavior must not change.
- Do not touch `browser-path-policy*.test.ts`, `browser-packs-phase-field.test.ts`, `blueprint-pack-refs.test.ts`, `registry-path-normalization.test.ts`, `blueprint-output-declarations.test.ts`, `handoff-schema-subroutine-contracts.test.ts` — sibling-leaf inputs; shared-owner folding happens at merge (plan D3).
- Do not move or delete anything under `fixtures/` — shared with sibling files via cwd-relative paths.
- Do not add `resetHookState()` — no input needs it; `invalidateCache()` calls in the pack round-trip clear the pack-registry module cache and stay verbatim.
- Do not change test semantics: move `test()` bodies verbatim, merge imports, drop only `console.log` banner lines. `path-security-golden`'s top-level `require` becomes a static import.
- Do not edit `package.json`, `bunfig.toml`, or harness files — design exclusion.
- Return a mismatch with evidence instead of changing scope; exception is a revised brief from B.

## 6. Ordered steps

Delegated as two sequential sub-briefs:

1. `brief-1.md`: create `browser-policy.test.ts`, `path-security.test.ts`, `recipe-validator.test.ts`, `override-validator.test.ts`, `run-manifest-validator.test.ts`; delete their 7 input files. (~10 files, ~40 turns)
2. `brief-2.md`: create `pack-registry.test.ts` from `browser-pack-schema.test.ts`; delete the input. (~2 files, ~15 turns)
3. B: full suite + blocking checks, leaf-log mapping, commit.

## 7. Commands

Changed-test command (workers): `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=28912c0b5667bacf608c9508f457f84ac468c775`, plus `bun test .claude/hooks/tests/<owner>.test.ts` per new owner file, run from repo root.

## 8. Done-when, evidence and report

All criteria green with pasted command output; leaf log carries the verbatim mapping table.

## Leaf log — input→owner mapping (criterion 2)

| Input file (cases before) | Owner file (cases after) |
|---|---|
| browser-policy-classifier.test.ts (6) | browser-policy.test.ts (6) |
| path-security-golden.test.ts (8) | path-security.test.ts (8) |
| browser-recipe-schema.test.ts (10) + recipe-pack-id-collision.test.ts (1) | recipe-validator.test.ts (11) |
| browser-override-schema.test.ts (7) + override-ref-integrity.test.ts (1) | override-validator.test.ts (8) |
| browser-run-manifest-schema.test.ts (7) | run-manifest-validator.test.ts (7) |
| browser-pack-schema.test.ts (62 actual `test()` sites; grep's 63rd hit is `SECRET_ENV_NAME_PATTERN.test(...)`, a regex call) | pack-registry.test.ts (62) |
| default-browser-policy.test.ts (7) | unchanged owner (7) |
| browser-default-chain.test.ts (3) | unchanged owner (3) |
| browser-core-install.test.ts (5) | unchanged owner (5) |

Changed files and reasons: 6 new owner files under `.claude/hooks/tests/` (verbatim case folds); 8 input files `git rm`'d; `checksums.json` regenerated (test files are hashed).
Tests run: per-owner `bun test` all green (6/8/11/8/7/62 pass); `bun run hooks:selftest` 1469 pass / 0 fail across 110 files; `bun run hooks:parity` 35/0; `bun run contracts:verify` ok; `bun run hooks:verify` exit 0 on regenerated checksums.
Known limitations: `pack-registry.test.ts` round-trip writes a fixture pack under the checkout's `.claude/browser-packs/` (preserved verbatim; plan open limitation). Shared-owner fold with sibling leaves happens at merge (plan D3).
Unverified criteria: none.
