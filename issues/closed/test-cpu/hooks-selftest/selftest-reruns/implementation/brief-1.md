# Fix brief 1: restore prerequisite-negative assertions (review B F1)

## 1. Goal

Restore the three prerequisite-negative assertions deleted under plan D3, so each MISSING_PREREQ path is exercised without spawning a test file or self-test (leaf decision D1 unchanged). Review finding: `review-B.md` F1.

## 2. Acceptance criteria

- `prereq-fails.test.ts` asserts, and the assertion passes: (a) `run-fixtures.ts --only 'headless chrome'` exits nonzero with `MISSING_PREREQ(headless Chrome)` when no browser resolves; (b) the csp-spine stage-1 recording check throws `MISSING_PREREQ(csp-spine stage-1 recording)` for an absent path; (c) the manifest-enforcement symlink prereq throws `MISSING_PREREQ(unprivileged symlink creation)` when the symlink attempt genuinely fails; (d) the lens-closure symlink prereq throws `MISSING_PREREQ(unprivileged symlink creation)` the same way.
- No `*.test.*`/`*.spec.*` path literal and no `--self-test`/`--selfcheck` flag is added to `prereq-fails.test.ts` — the guard `.claude/hooks/tests/selftest-reruns.test.ts` must stay green.

## 3. Read-first list

- `.claude/hooks/tests/prereq-fails.test.ts` (current post-deletion shape)
- `.claude/hooks/tests/csp-spine.test.ts:373-382` (stage-1 `load()` with the MISSING_PREREQ throw)
- `.claude/hooks/tests/manifest-enforcement.test.ts:420-445` (nested try/catch symlink attempt)
- `integrations/tests/lens-closure-proof.test.ts:723-731` (symlink try/catch)
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (the `--only` interface and `fail('MISSING_PREREQ(headless Chrome)...` at ~3493)
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owned paths: `.claude/hooks/tests/prereq-fails.test.ts`, `.claude/hooks/tests/csp-spine.test.ts`, `.claude/hooks/tests/manifest-enforcement.test.ts`, `integrations/tests/lens-closure-proof.test.ts`. Lands first in the leaf; no shared test resource. Concurrent sibling unit edits only `dev-cf-*`/`dev-render-satellite` test files — disjoint.

- **csp-spine**: extract the stage-1 presence check into an exported function the existing `load()` calls, e.g. `export const requireStage1Recording = (sessionPath: string): void => { if (!fs.existsSync(sessionPath)) throw new Error('MISSING_PREREQ(csp-spine stage-1 recording): ...existing text...') }`. Keep the throw text identical. `prereq-fails` imports it and calls it with a path inside a fresh `mkdtemp` (absent) inside `expect(() => ...).toThrow(/MISSING_PREREQ\(csp-spine stage-1 recording\)/)`. Importing the test file module runs its module-scope code but not its tests — acceptable, and verify the import does not hang or spawn at module scope (inspect its top level; if it runs hooks/spawns at import, instead extract the helper into `.claude/hooks/tests/harness/prereq.ts` and import from there in both files).
- **manifest-enforcement**: extract the nested try/catch attempt into an exported function, e.g. `export const tryCreateEscapeLinks = (outsideFile, outsideDir, fileLinkPath, dirLinkPath): string` returning the invocation path or throwing the existing `MISSING_PREREQ(unprivileged symlink creation)` error verbatim. Test calls it; prereq-fails calls it with link paths whose parent is `mkdtemp() + '/nonexistent/'` — the real ENOENT hits the same catch, so the prereq throw is genuinely exercised.
- **lens-closure**: same extraction for its single symlink attempt (`export const linkEvidenceOutside = (target, link): void` or minimal equivalent), same nonexistent-parent negative in prereq-fails.
- **missing browser**: in `prereq-fails.test.ts`, restore `pathWithoutChrome()` (symlink a minimal bin dir: git/bun/which/node; `CDP_BROWSER_BINARY:''`, `CHROME_PATH:''`, `PLAYWRIGHT_BROWSERS_PATH` → empty dir) and one test running `spawnSync(BUN, [RUN_FIXTURES, '--only', 'headless chrome'], {env})` expecting nonzero status and `MISSING_PREREQ(headless Chrome)` in output. Do NOT restore the positive chrome rerun or the csp/manifest/lens spawn cases.

## 5. Do-not

- No `bun test` child, no `.test.` path literal, no self-test flag in `prereq-fails.test.ts` (leaf criterion 1; the guard test enforces it). Exception: none.
- Do not edit `run-fixtures.ts`, `deny-*-preload.ts` (deleted), or any file outside the four owned paths. Return a mismatch with evidence instead.
- Do not weaken the throw texts or skip messages. Exception: none.
- Do not create new helper files unless csp-spine's module scope forces it (then `harness/prereq.ts`, smallest possible).
- Restating: banned spawns and scope creep return a mismatch, not improvisation.

## 6. Ordered steps

1. Read the four files; decide harness extraction vs same-file export for csp-spine (check module-scope side effects at its top level).
2. Extract + rewire in csp-spine, manifest-enforcement, lens-closure. (AC b, c, d)
3. Write the four assertions in `prereq-fails.test.ts`. (AC a–d)
4. Run the commands below; commit with `Test-Change:` trailers for every changed existing test file.

Advisory size: 4 files, under 16 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/prereq-fails.test.ts ./.claude/hooks/tests/selftest-reruns.test.ts`
- `bun test ./.claude/hooks/tests/csp-spine.test.ts -t 'stage 1'` (still green)
- `bun test ./.claude/hooks/tests/manifest-enforcement.test.ts -t 'symlink under .spec/ that resolves outside'`
- `bun test ./integrations/tests/lens-closure-proof.test.ts -t 'symlinked evidence path'`
- `bun run hooks:typecheck`

## 8. Done-when, evidence and report

All criteria green on your worktree head; commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
