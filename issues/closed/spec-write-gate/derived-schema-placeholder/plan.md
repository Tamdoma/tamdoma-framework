# Plan: derived-schema-placeholder

Synthesized directly from `brief.md` + `design.md` (`debate: "no"`). The design is locked: exempt the exact root artifact `.spec/schema.md` from the deliverable placeholder gate at `validate-placeholders.ts:133-137`; no Bash-rule change, no suffix match, no control-plane-family widening.

## Decisions

- **D1 — Exemption is an exact repo-relative match on `.spec/schema.md`, computed via `normalizeRepoRelative`.** `shouldEnforcePlaceholders` gains one early return: `if (normalizeRepoRelative(filePath) === '.spec/schema.md') return false;` before the existing `.spec/` enforcement check. `normalizeRepoRelative` (`infrastructure/paths.ts:84`) strips the repo root, the test spec root, leading slashes and `./`, so `<root>/.spec/schema.md`, `/.spec/schema.md`, `./.spec/schema.md` and `.spec/schema.md` all normalize to the same string. A path outside the repo root keeps its interior segments (`/other/repo/.spec/schema.md` → `other/repo/.spec/schema.md`), so the exemption cannot leak to foreign roots — this is what makes the match root-scoped, which a raw `endsWith('/.spec/schema.md')` would violate. `validate-orchestrator-work.ts:292` already uses this exact-match form (`matchesSpecPath(normalizedPath, '.spec/schema.md', { exact: true })` over `normalizeRepoRelative` output) to classify the same artifact as orchestrator-owned, so both hooks agree on what the root artifact is — the design's stated intent, without widening to the control-plane family.
- **D2 — New import only; no signature or behavior change for any other path.** Add `import { normalizeRepoRelative } from '../infrastructure/paths';` to `validate-placeholders.ts`. No cycle exists: `infrastructure/paths.ts` imports only `frontmatter-utils`, `hook-logger` and `_shared/libraries/repo-paths`, none of which import `validate-placeholders`. `repoRoot()` throwing on undetectable root is not a new risk: `validateOrchestratorWork` already calls `normalizeRepoRelative` upstream in the same pipeline (`index.ts:133`), so a resolution failure already aborts the Write before placeholders run. `isTemplatePath` is untouched: `.spec/` paths are never templates there, and the exemption returns before it is reached.
- **D3 — Tests live in `write-lane-reachability.test.ts`, asserting `validatePlaceholders` directly.** The file already owns write-lane enforcement coverage and imports `preWriteValidation`; add `validatePlaceholders` to the existing `require('../index')`-adjacent imports (it is exported from `validation/validate-placeholders.ts`, required directly like `classifySpecBashMutation`). Three assertions: (a) `validatePlaceholders('<tempRoot>/.spec/schema.md', content)` with content containing `[YYYY-MM-DD]` and `lorem ipsum` → `allowed: true`; (b) `validatePlaceholders('<tempRoot>/.spec/workspaces/website/deliverables/x/schema.md', same content)` → `allowed: false`; (c) `validatePlaceholders('<tempRoot>/.spec/config.md', same content)` → `allowed: false`. Direct calls, not `preWriteValidation`: criterion 2's workspace path would be blocked by `spec-path`'s workspace-namespace check before placeholders in the full pipeline, which would prove the wrong gate. The positive case may additionally assert `preWriteValidation('.spec/schema.md', content).allowed === true` since `.spec/schema.md` is orchestrator-owned (`validate-orchestrator-work.ts:292`) and control-plane (`validate-spec-path.ts:336`), so no other gate blocks it — this proves the canonical Write path end-to-end.
- **D4 — No other file changes.** `classify-spec-bash-mutation.ts`, `hooks/index.ts` wiring, `admin-select-blueprint/SKILL.md`, and `validate-spec-path.ts` are all out of scope per design. The existing `spec-bash-write-unresolved` spawned-hook test (`write-lane-reachability.test.ts:668`) is untouched and must still pass.

## Read-first paths

- `issues/open/spec-write-gate/derived-schema-placeholder/{brief,design}.md`
- `.claude/hooks/validation/validate-placeholders.ts` — `shouldEnforcePlaceholders` (:133), `isTemplatePath` (:124), `validatePlaceholders` (:201)
- `.claude/hooks/infrastructure/paths.ts` — `normalizeRepoRelative` (:84)
- `.claude/hooks/validation/validate-orchestrator-work.ts` — `matchesSpecPath` (:82), `isOrchestratorOwnedPath` (:288, exact `.spec/schema.md` at :292)
- `.claude/hooks/validation/validate-spec-path.ts` — root control-plane `schema.md` pattern (:336), `normalizePath` (:381)
- `.claude/hooks/tests/write-lane-reachability.test.ts` — temp-root harness (:10-19), direct-validator test style (:496+), `spec-bash-write-unresolved` test (:668)
- `.claude/hooks/tests/harness/temp-project-root.ts` — `createTempProjectRoot` sets `CLAUDE_PROJECT_DIR` + `TAMDOMA_TEST_SPEC_ROOT`
- `learnings/LESSONS.md` — leaf artifacts go to the authoritative checkout; `bun test` needs `./` prefix

## Needed interfaces

- `validate-placeholders.ts`: `import { normalizeRepoRelative } from '../infrastructure/paths';` — already exported (`paths.ts:84`, re-exported from `_shared/libraries/repo-paths`).
- Test file: `const { validatePlaceholders } = require('../validation/validate-placeholders')` — already exported (:201).

## Ordered checklist

1. `validate-placeholders.ts`: add the `normalizeRepoRelative` import and the exact-match early return in `shouldEnforcePlaceholders`.
2. `write-lane-reachability.test.ts`: add the `validatePlaceholders` require and one `test(...)` covering the three path assertions plus the optional `preWriteValidation` positive per D3.
3. Run `bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts` — new test passes, `spec-bash-write-unresolved` test at :668 still passes.
4. Run `bun run hooks:parity && bun run contracts:verify` — exit 0.

## Verification

- `bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts` → exit 0; new test name present in output.
- `bun run hooks:parity && bun run contracts:verify` → exit 0 (done-criterion 4).
- `git diff` shows changes only in `validate-placeholders.ts` and `write-lane-reachability.test.ts`; `classify-spec-bash-mutation.ts` unchanged.
- Spot-check the exemption is exact: `bun -e "const {validatePlaceholders}=require('./.claude/hooks/validation/validate-placeholders.ts'); console.log(validatePlaceholders('.spec/schema.md','[YYYY-MM-DD] lorem ipsum').allowed, validatePlaceholders('.spec/config.md','[YYYY-MM-DD]').allowed)"` from the worktree root → `true false`.

## Open limitation

The exemption is path-based, not provenance-based: any Write to `.spec/schema.md` is exempt whether or not it came from `admin-select-blueprint`. That is the locked design (exact-artifact exemption at the existing path boundary); typed derived-output metadata was explicitly foreclosed.

## Dependencies

None.
