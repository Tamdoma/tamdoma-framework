# Brief-3: hook tests + checksums (plan items 7-10)

## 1. Goal

Prove the relocation through hook tests (plan D4, D8, D9): declared-subagent write allowed at the new path, main/undeclared denied, old path produced by nothing, resolver resolves the new path, stale-literal scan green.

Binding facts: new pattern `/.spec/workspaces/[workspace]/deliverables/development/media/media-manifest.json`; resolved example `.spec/workspaces/acme/deliverables/development/media/media-manifest.json`; old path `.spec/shared/business/media/media-manifest.json`. Prerequisite: brief-1 and brief-2 chunks landed (SKILL produces + yaml + docs at new path).

## 2. Numbered acceptance criteria

1. `declared-output-window.test.ts` new cases pass: with a directory-root window on `.spec/workspaces/acme/deliverables/development/media/`, `validateOrchestratorWork('Write', { file_path: <new resolved> }, { agentId: 'worker-1' })` is allowed; same path with no agentId and with `agentId: ''` is denied with `caller=main`; a sibling path outside the window with worker agentId is denied; `matchDeclaredOutputWindow('<old path>')` is false while the producer window is open.
2. Same file: live registry assertions pass — no skill contract `produces` entry and no `skill-dependencies.yaml` `output_path_pattern`/`canonical_paths` value equals the old path (proves no declared window is produced for it).
3. `handoff-resolver.test.ts` new cases pass: live `loadSkillDependencies()` media_manifest_path entry carries the `[workspace]` placeholder at the new path; `draft()` with `workspace: 'acme'` and the manifest input `media_manifest_path` resolves it to the `acme`-interpolated path with source `canonical_path`.
4. New `media-manifest-relocation.test.ts` passes: walks `.claude/` excluding `tests/fixtures` dirs and fails on any `business/media/media-manifest.json` reference; the test builds that literal by string concatenation so it cannot self-match.
5. `checksums.json` entries for exactly the touched/new test files match recomputed hashes (surgical update, no full regen); `bun run contracts:verify` passes.

## 3. Read-first list

- Plan D4, D8, D9 (same leaf folder as brief-1)
- `.claude/hooks/tests/declared-output-window.test.ts:1-120` (TEMP_ROOT sandbox, `authority()` helper, `clearStateArtifacts()`), `:390-460` (in-process `validateOrchestratorWork` matrix pattern to copy)
- `.claude/hooks/tests/handoff-resolver.test.ts:1-60,130-180` (`existsFromSet`, mock registry shape) and `:1115-1130` (live-registry test pattern to copy)
- `.claude/hooks/infrastructure/paths.ts` `activeWorkspace`/`resetWorkspaceCache` + `tests/harness/state-fixtures.ts` `writeActiveWorkspaceState` (fixture workspace setup)
- `.claude/hooks/scripts/generate-checksums.ts` `generateChecksum` export
- This skill folder's `ponytail.md`. Open the reference index only for a gap.

## 4. Change list and needed interfaces

Owns: `.claude/hooks/tests/declared-output-window.test.ts` (append cases), `.claude/hooks/tests/handoff-resolver.test.ts` (append cases), `.claude/hooks/tests/media-manifest-relocation.test.ts` (new), `.claude/hooks/checksums.json` (surgical entries). Prerequisite: brief-1 + brief-2 commits on the lane. Shared resource: none.

Needed interfaces (copy, do not redesign):

- Window matrix: `clearStateArtifacts(); openDeclaredOutputWindow(normalizePath(HANDOFF_PATH), { handoff_path: HANDOFF_PATH, exact_paths: [], directory_roots: ['.spec/workspaces/acme/deliverables/development/media/'] })` then `validateOrchestratorWork` assertions per criterion 1. Workspace-form deliverable paths only block when the workspace is active: set the fixture workspace first with `writeActiveWorkspaceState(path.join(TEMP_ROOT, '.spec', 'orchestrator', 'state.md'), 'acme')` (it resets the cache) and restore `null` at the end of the new cases so file order cannot leak state.
- Registry assertions: `getSkillRegistry()` + `getSkillContract(name)` from `infrastructure/skill-registry` (see `write-lane-reachability.test.ts:400-412` duplicate-key scan for the iteration shape); `loadSkillDependencies()` from `infrastructure/handoff-resolver` for the yaml side.
- Resolver: `draft({ skillName: 'dev-build-astro', mode: 'direct', workspace: 'acme', manifest: { required: [{ key: 'media_manifest_path', type: 'path', description: 'Media manifest' }] }, dependencyRegistry: loadSkillDependencies(), fileExists: existsFromSet(['.spec/workspaces/acme/deliverables/development/media/media-manifest.json']), userOverlay: { outputs: { log_path: '.spec/test/logs/path-policy.md' } } })`; assert `draft_handoff.inputs.media_manifest_path` equals the interpolated path.
- Scan: recursive walk from repo root `.claude/`, skip any path containing `tests/fixtures`; read text files, fail listing hits. Literal assembled as `'business/media/' + 'media-manifest.json'`.
- Checksums: `bun -e` script importing `generateChecksum`, updating only the 3 test-file entries, preserving `_generated`/`_version` and all other entries byte-identical.

## 5. Do-not, reasons and exceptions

- Do not edit hook sources, SKILL.md, yaml, or the 4 brief-2 docs (reason: prerequisites own them; conflicting pick). Exception: none; a prerequisite defect returns as mismatch with evidence.
- Do not assert exact block-message prose beyond the existing `caller=`/`windows=` fragments (reason: 2026-09-30 lesson, prose-coupled tests reject equivalent wording). Exception: none.
- Do not write the stale literal verbatim in the new test (reason: self-match fails the scan). Exception: none.
- Do not full-regen checksums (reason: D9, drifted-base noise). Exception: none.
- Do not run the full selftest suite (reason: belongs to A after the final worker). Run only the touched test files plus section 7. Exception: none.
- Do not change scope or interfaces; return a mismatch with evidence to the plan author instead. Exception: a revised brief from A authorizing the change.

Restated: tests + checksums only, no prose assertions, no verbatim stale literal, surgical checksums, no full suite, mismatches return with evidence unless A revises this brief.

## 6. Ordered steps

1. Read the named test regions + helpers (all criteria). Write criterion-1 cases first, run `bun test --isolate ./.claude/hooks/tests/declared-output-window.test.ts` from repo root: red before any fix is N/A (new behavior), green after.
2. Append criterion-2 registry assertions to the same file; rerun it.
3. Append criterion-3 resolver cases; run `bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts`.
4. Write the new scan test (criterion 4); run `bun test --isolate ./.claude/hooks/tests/media-manifest-relocation.test.ts`; verify it fails if the old literal is temporarily reintroduced in a scratch copy (do not commit that).
5. Surgical checksums update (criterion 5); diff `checksums.json` to confirm only 3 entries changed/added.

Advisory size: 4 files, under 16 turns.

## 7. Commands

`export AKROGON_BASE=e9b0104bd61490c3cbe5abf4145e93412c3bdc58; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` (run from the worktree root).

## 8. Done-when, evidence and report

Done when criteria 1-5 hold and the section-7 command passes. Report pastes each touched-file test result, the section-7 result, the checksums diff stat, and the commit ID. No end-to-end artifact required.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
