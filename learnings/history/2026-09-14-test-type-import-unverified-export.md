# 2026-09-14: type-only import from a non-exporting module stays silent in tests

## Case

`gate-surface-prune` review (slot A): `.claude/hooks/tests/gates.test.ts` imports `type Gate` from `../infrastructure/gates`, but `gates.ts` only imports `Gate` for its own use and never re-exports it. `Gate` is defined in `../types`.

## Evidence

- `bun test` passes: Bun erases `import type` specifiers at transpile time, so the missing export is never resolved at runtime.
- `bun run hooks:typecheck` (`tsc --noEmit -p tsconfig.hooks.json`) stays clean: the tsconfig `exclude` list contains `.claude/**/tests/**`, so the test file is never typechecked.
- The plan itself specified this import shape (D3 / brief section 4), so the implementer followed instructions; the defect is latent, not live.

## Learning

A type-only import in a hooks test can name a symbol the source module does not export and nothing will flag it: Bun strips the import, tsc never sees the file. When writing or reviewing test imports under `.claude/hooks/tests/`, verify the named export exists in the source module by hand, or import shared types from `../types` where they are defined. If tests ever enter the typecheck scope, these imports become compile errors all at once.
Applied 2026-11-18 by tsconfig.hooks.json: hook tests compile under hooks:typecheck
