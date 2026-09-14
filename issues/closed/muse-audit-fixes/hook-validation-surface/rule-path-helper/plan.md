# Plan: rule-path-helper

Synthesis (debate: no). Sources: brief.md, design.md, live code at base f6fdcf4.

## Decisions

- **D1 — Helper location and name.** New file `.claude/hooks/infrastructure/enforcement/rule-path.ts` exporting `resolveRulePath(inputPath: string): string`. It must not live under `rules/`: `engine.ts` `loadRules` `require`s every `.ts` file in that directory and throws on any export whose `id` is not in `ALLOWED_RULE_IDS`, so a helper file there would fail closed at engine load.
- **D2 — Exact-copy policy.** `resolveRulePath` is the verbatim shared policy from both call sites: `const normalized = inputPath.replace(/\\/g, '/').replace(/^\/+/, '')`; if `normalized === '.spec' || normalized.startsWith('.spec/')` return `resolveRepoPathField(inputPath)` (original input, not normalized); if `inputPath.startsWith('/')` return `path.join(repoRoot(), inputPath.slice(1))`; if `!path.isAbsolute(inputPath)` return `path.join(repoRoot(), inputPath)`; else return `inputPath`. Imports: `path`, and `repoRoot`/`resolveRepoPathField` from `../paths`. The general `normalizeRepoRelative` is not used (S23 dropped, design spec-root-scope).
- **D3 — context-embed.ts.** `readUnitSpec` replaces its inline resolution block with `const resolvedPath = resolveRulePath(specPath)`. The `path` import and the `repoRoot`/`resolveRepoPathField` import from `../../paths` are removed (no remaining uses); `fs` stays. Error behavior unchanged: unreadable spec still blocks `context-embed-spec-unreadable`.
- **D4 — manifest-enforcement.ts.** Delete `resolveRepoRelativePath` and its comment; the call site uses `resolveRulePath(manifestPath)`. Import line becomes `{ rootSpecDir, workspaceSpecDir }` from `../../paths` plus `resolveRulePath` from `../rule-path`; `path` and `fs` stay (canonicalizeSpecBoundary still uses them). The `.spec` boundary check (`canonicalizeSpecBoundary`/`isUnderSpec`) is untouched.
- **D5 — pending-log-read.ts.** The block message ternary `invocation.tool === 'Skill' ? 'skills' : 'Tasks'` becomes the literal `'skills'`. The rule's `appliesTo.tools` is `['Skill']`, so the `'Tasks'` branch is unreachable. No other change.
- **D6 — New test.** `.claude/hooks/tests/rule-path.test.ts` uses `createTempProjectRoot` before requiring the module under test (repoRoot/specRoot cache on first call), then asserts the four branches with exact expected outputs: `.spec/...` → `path.join(rootSpecDir(), rest)`; `/x` → `path.join(repoRoot(), 'x')`; `x` → `path.join(repoRoot(), 'x')`; absolute → passthrough identical string. Include a backslash-normalized `.spec` input (e.g. `.spec\\orchestrator\\state.md` → spec-root join) since that is the normalization branch. Value import of `resolveRulePath` (type-only imports in tests are unverified — lesson 2026-09-14). No `return` inside `finally` (lesson 2026-09-14).
- **D7 — Checksums last.** `bun .claude/hooks/scripts/generate-checksums.ts` is the last write before the final commit and is rerun after any rebase; the new `rule-path.ts` and `rule-path.test.ts` are picked up by the generator's `.ts` walk (tests/ is already in checksums.json).

## Read-first paths

- `.claude/hooks/infrastructure/enforcement/rules/context-embed.ts` — `readUnitSpec` resolution block at :50-60
- `.claude/hooks/infrastructure/enforcement/rules/manifest-enforcement.ts` — `resolveRepoRelativePath` at :33-46, call site at :131, boundary check at :48-68
- `.claude/hooks/infrastructure/enforcement/rules/pending-log-read.ts` — message ternary at :52
- `.claude/hooks/infrastructure/enforcement/engine.ts` — `loadRules` at :51-103 (why the helper stays out of `rules/`)
- `.claude/hooks/infrastructure/paths.ts` — re-export surface for `repoRoot`, `resolveRepoPathField`, `rootSpecDir`, `workspaceSpecDir`
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveRepoPathField` at :120, `resolveRepoPathWithOps` at :99
- `.claude/hooks/tests/harness/temp-project-root.ts` — `createTempProjectRoot` env binding
- `.claude/hooks/tests/context-embed.test.ts`, `manifest-enforcement.test.ts`, `pending-log-read.test.ts` — must pass unedited
- `.claude/hooks/scripts/generate-checksums.ts` — `.ts` walk, skips `node_modules`/`scripts` only

## Interfaces

- `resolveRulePath(inputPath: string): string` — new named export from `.claude/hooks/infrastructure/enforcement/rule-path.ts`. No default export, no rule object.

## Ordered checklist

1. Create `.claude/hooks/infrastructure/enforcement/rule-path.ts` with `resolveRulePath` per D2.
2. Edit `context-embed.ts`: swap resolution block for `resolveRulePath(specPath)`; drop `path` import and `repoRoot`/`resolveRepoPathField` import (D3).
3. Edit `manifest-enforcement.ts`: delete `resolveRepoRelativePath`, call `resolveRulePath(manifestPath)`, fix imports (D4).
4. Edit `pending-log-read.ts`: literal `'skills'` (D5).
5. Create `.claude/hooks/tests/rule-path.test.ts` per D6.
6. Run `bun test ./.claude/hooks/tests/rule-path.test.ts ./.claude/hooks/tests/context-embed.test.ts ./.claude/hooks/tests/manifest-enforcement.test.ts ./.claude/hooks/tests/pending-log-read.test.ts` (`./` prefix required — bare path is a name filter).
7. `bun .claude/hooks/scripts/generate-checksums.ts` as the last write before the final commit; rerun after any rebase (D7).

## Verification

- `bun test ./.claude/hooks/tests/context-embed.test.ts ./.claude/hooks/tests/manifest-enforcement.test.ts ./.claude/hooks/tests/pending-log-read.test.ts` — all pass unedited.
- `bun test ./.claude/hooks/tests/rule-path.test.ts` — four branches asserted with exact outputs.
- `bun run hooks:parity` — exits 0, proving the loader still accepts the rules directory (helper outside `rules/`).
- `bun run contracts:verify` — exits 0.
- `grep -rn "resolveRepoRelativePath\|normalizeRepoRelative" .claude/hooks/infrastructure/enforcement/` — `resolveRepoRelativePath` gone; `normalizeRepoRelative` not imported by the helper or the two rules.
- `.claude/hooks/checksums.json` regenerated from committed bytes after the last code edit; entries exist for `infrastructure/enforcement/rule-path.ts` and `tests/rule-path.test.ts`.

## Open limitation

None beyond the brief's own scope: the helper copies the existing policy verbatim, including its asymmetries (`.spec` detection on the normalized path, leading-slash check on the raw input). Changing that policy is out of scope by design spec-root-scope.
