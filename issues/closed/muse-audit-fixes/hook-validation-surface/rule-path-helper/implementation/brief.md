# Implementation brief: rule-path-helper

## 1. Goal

Extract the duplicated repo-path resolution policy from two enforcement rules into one shared helper, per plan D1–D7. Also fix the unreachable `'Tasks'` ternary branch in pending-log-read.ts.

## 2. Acceptance criteria

1. `bun test ./.claude/hooks/tests/context-embed.test.ts ./.claude/hooks/tests/manifest-enforcement.test.ts ./.claude/hooks/tests/pending-log-read.test.ts` passes unedited.
2. New `.claude/hooks/tests/rule-path.test.ts` covers the four resolution branches with exact expected outputs and passes.
3. `resolveRepoRelativePath` is gone from manifest-enforcement.ts; neither rule imports `normalizeRepoRelative`; the helper does not use it.
4. `bun run hooks:parity` and `bun run contracts:verify` pass (loader still accepts rules/; helper lives outside it).
5. `bun .claude/hooks/scripts/generate-checksums.ts` is the last write before the final commit; checksums.json gains entries for `infrastructure/enforcement/rule-path.ts` and `tests/rule-path.test.ts`.

## 3. Read-first list

- `.claude/hooks/infrastructure/enforcement/rules/context-embed.ts` — resolution block at :50-60 inside `readUnitSpec`
- `.claude/hooks/infrastructure/enforcement/rules/manifest-enforcement.ts` — `resolveRepoRelativePath` at :33-46, call site ~:131, boundary check at :48-68
- `.claude/hooks/infrastructure/enforcement/rules/pending-log-read.ts` — message ternary at :52
- `.claude/hooks/infrastructure/enforcement/engine.ts` — `loadRules` :51-103 (why helper stays out of rules/)
- `.claude/hooks/infrastructure/paths.ts` — re-exports `repoRoot`, `resolveRepoPathField`, `rootSpecDir`, `workspaceSpecDir`
- `.claude/hooks/tests/harness/temp-project-root.ts` — `createTempProjectRoot` binds CLAUDE_PROJECT_DIR + TAMDOMA_TEST_SPEC_ROOT
- `.claude/hooks/tests/pending-log-read.test.ts` — pattern to copy: createTempProjectRoot at module top, then require/import modules
- Skill folder `ponytail.md`

## 4. Change list and needed interfaces

New file `.claude/hooks/infrastructure/enforcement/rule-path.ts`:

```ts
import * as path from 'path';
import { repoRoot, resolveRepoPathField } from '../paths';

export function resolveRulePath(inputPath: string): string {
  const normalized = inputPath.replace(/\\/g, '/').replace(/^\/+/, '');
  if (normalized === '.spec' || normalized.startsWith('.spec/')) {
    return resolveRepoPathField(inputPath);
  }
  if (inputPath.startsWith('/')) {
    return path.join(repoRoot(), inputPath.slice(1));
  }
  if (!path.isAbsolute(inputPath)) {
    return path.join(repoRoot(), inputPath);
  }
  return inputPath;
}
```

This is the verbatim shared policy from both call sites (plan D2). Keep the explanatory comment from manifest-enforcement.ts's deleted function if useful, adapted: drive-absolute and backslash-prefixed inputs pass through unchanged; not interchangeable with a paths.ts resolveInRepo composition.

`context-embed.ts`: in `readUnitSpec`, replace the `const normalized … resolvedPath` block with `const resolvedPath = resolveRulePath(specPath);`. Remove the `import * as path` line and the `repoRoot, resolveRepoPathField` import (no remaining uses — verify with grep). `fs` stays. Add `import { resolveRulePath } from '../rule-path';`.

`manifest-enforcement.ts`: delete `resolveRepoRelativePath` and its comment; call site becomes `const resolvedPath = resolveRulePath(manifestPath);`. Import line: `{ rootSpecDir, workspaceSpecDir }` from `../../paths` (drop `repoRoot`, `resolveRepoPathField`); add `import { resolveRulePath } from '../rule-path';`. `path` and `fs` stay (canonicalizeSpecBoundary uses them).

`pending-log-read.ts`: `invocation.tool === 'Skill' ? 'skills' : 'Tasks'` → literal `'skills'` in the pushBlock message.

New `.claude/hooks/tests/rule-path.test.ts`: `createTempProjectRoot('rule-path-')` at module top before importing the helper (repoRoot caches on first call). Assert exact outputs:
- `resolveRulePath('.spec/orchestrator/state.md')` === `path.join(rootSpecDir(), 'orchestrator', 'state.md')`
- `resolveRulePath('.spec\\orchestrator\\state.md')` === same (backslash normalization branch)
- `resolveRulePath('/.temp/x.yaml')` === `path.join(repoRoot(), '.temp', 'x.yaml')`
- `resolveRulePath('relative/dir/file.md')` === `path.join(repoRoot(), 'relative/dir/file.md')`
- `resolveRulePath(abs)` === `abs` for an absolute path outside the repo (e.g. `path.join(os.tmpdir(), 'rule-path-abs', 'f.md')`)

Import `rootSpecDir`, `repoRoot` from `../infrastructure/paths` for expected values. Value-import `resolveRulePath` (type-only imports in tests are unverified). No `return` inside `finally`. Register `project.cleanup()` via `afterAll`.

## 5. Do-not, reasons and exceptions

- Do not put the helper under `rules/` — engine.ts requires every `.ts` there and throws on unregistered rule ids; engine load would fail closed.
- Do not use `normalizeRepoRelative` or `resolveInRepo` for this helper — S23 dropped; design spec-root-scope says only the `.spec` branch routes through `resolveRepoPathField`, every other input resolves exactly as today.
- Do not touch `canonicalizeSpecBoundary`, `isUnderSpec`, the engine allowlist, or the loader — out of scope.
- Do not edit the three existing test files — they must pass unedited.
- Do not edit `deliverable-verification.ts` — sibling leaf owns it.
- Do not weaken the verbatim policy: `.spec` detection runs on the normalized path, leading-slash and absolute checks run on the raw input. That asymmetry is the contract.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Reasons restated: the loader constraint and the verbatim-policy constraint are the two ways this leaf fails closed; everything else is scope. Exception to any exclusion: a revised brief from B.

## 6. Ordered steps

1. Write `.claude/hooks/tests/rule-path.test.ts` first (criterion 2). Run it — expect red (module does not exist).
2. Create `.claude/hooks/infrastructure/enforcement/rule-path.ts` (criterion 3). Rerun the new test — expect green.
3. Edit `context-embed.ts` (criterion 1): swap block, fix imports, grep to confirm no `path.`/`repoRoot`/`resolveRepoPathField` uses remain.
4. Edit `manifest-enforcement.ts` (criteria 1, 3): delete function, swap call, fix imports.
5. Edit `pending-log-read.ts` (criterion 1): literal `'skills'`.
6. Run the changed-test command (section 7). All green.
7. `bun .claude/hooks/scripts/generate-checksums.ts` as the last write (criterion 5).

Advisory size: about 5 files, under 25 turns.

## 7. Commands

Changed-test command (run as work lands):

```bash
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

with `AKROGON_BASE=f6fdcf4caac77d7f4ca98c836d15a5ebafd7567a`.

Also run the targeted tests directly:

```bash
bun test ./.claude/hooks/tests/rule-path.test.ts ./.claude/hooks/tests/context-embed.test.ts ./.claude/hooks/tests/manifest-enforcement.test.ts ./.claude/hooks/tests/pending-log-read.test.ts
```

(`./` prefix required — a bare path is a bun test name filter that runs zero tests green.)

## 8. Done-when, evidence and report

All five acceptance criteria verified with pasted command output. checksums.json regenerated after the last code edit. No files under `issues/` on the branch.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
