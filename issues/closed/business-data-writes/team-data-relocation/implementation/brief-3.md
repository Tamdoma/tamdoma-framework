# Brief-3: handoff-resolver stub plus team-data resolution test

## 1. Goal

Point the `handoff-resolver.test.ts` stub registry at the new deliverable path and prove resolution for a named workspace. Plan D6. Hook source stays untouched.

Binding facts: new stub pattern `/.spec/workspaces/[workspace]/deliverables/development/data/team-data.json`, no `shared_business_mode`. Named workspace `acme` resolves to `/.spec/workspaces/acme/deliverables/development/data/team-data.json`.

## 2. Numbered acceptance criteria

- AC1: The `dependencyRegistry.team_data_path` stub uses the new `[workspace]` pattern for `output_path_pattern` (plus `canonical_paths` when the stub shape carries it) with `producer_skill: null` and no `shared_business_mode`.
- AC2: One test resolves `team_data_path` for workspace `acme` with `fileExists` containing the concrete new path, asserting `draft_handoff.inputs.team_data_path` equals the concrete path and status `RESOLVED`.
- AC3: The `services_path` non-exact AMBIGUOUS test is unchanged and still passes.
- AC4: The file-scoped run of this test file exits 0.

## 3. Read-first list

- `.claude/hooks/tests/handoff-resolver.test.ts` (stub registry lines 142-180, `ia_path` test near line 190, `services_path` test near line 403, helpers `existsFromSet` and `setWorkspace`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the `ia_path` single-file resolution test. Open the reference index only for a gap.

## 4. Change list and needed interfaces

- `.claude/hooks/tests/handoff-resolver.test.ts` only:
  - Rewrite the `team_data_path` stub entry per AC1, mirroring the neighboring `ia_path`/`writer_content_path` stub shape.
  - Add one test after the `ia_path`-style tests: manifest `required: [{key: 'team_data_path', type: 'path'}]`, `skillName: 'dev-build-astro'`, `workspace: 'acme'`, `fileExists: existsFromSet(['.spec/workspaces/acme/deliverables/development/data/team-data.json'])`, assert status and concrete input value per AC2.
- Needed interface: `draft({skillName, mode, manifest, dependencyRegistry, workspace, project, fileExists})`; `candidatePaths` interpolates `[workspace]`.
- Chunks that must land first: none. Paths this unit owns: `.claude/hooks/tests/handoff-resolver.test.ts`. Shared resources: none. Consumed output: none.

## 5. Do-not, reasons and exceptions

- Do not touch hook source or any other test file: the leaf freezes hook source and splits tests by unit. Exception: a revised brief from A.
- Do not change the `services_path` stub or its test: it proves non-exact mode still goes AMBIGUOUS. No exception.
- Do not hardcode a workspace other than the `workspace: 'acme'` input plus `[workspace]` pattern: the point is placeholder interpolation. No exception.
- Do not weaken existing assertions to fit: a red existing test is a mismatch with evidence. Exception: a revised brief from A.
- Return a mismatch with evidence to A instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: this file only, services test frozen, placeholder interpolation, no weakened assertions; mismatch goes back to A.

## 6. Ordered steps

1. Read the stub registry and the `ia_path` test (AC1, AC2).
2. Rewrite the stub (AC1) and add the test (AC2).
3. Run `bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts` from the worktree root for red/green evidence (AC4); confirm the services test still passes (AC3).
4. Run the section 7 command.
- Advisory size: 1 file, under 6 turns.

## 7. Commands

From the worktree root only:

```text
export AKROGON_BASE=e9b0104bd61490c3cbe5abf4145e93412c3bdc58
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run `bun install` in the worktree first when `node_modules` is absent. Do not run the full suite; A runs it.

## 8. Done-when, evidence and report

Done when AC1-AC4 hold with pasted command results. Link AC2 to the new test name and AC4 to the file-scoped run output. No end-to-end artifact applies.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
