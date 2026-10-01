# Plan: team-data-relocation

Debate off (`debate: "no"`); synthesized directly from brief and design. Live surfaces verified 2026-10-01 in the worktree. No brief/design conflict.

## Decisions

- D1: New contract is `/.spec/workspaces/[workspace]/deliverables/development/data/team-data.json` in `.claude/workflow/skill-dependencies.yaml` for both `canonical_paths[0]` and `output_path_pattern`. For workspace `acme` it resolves to `/.spec/workspaces/acme/deliverables/development/data/team-data.json`. `producer_skill` stays `null`. `shared_business_mode` is dropped: resolver treats `exact` as `shared_business` source and any other value as `AMBIGUOUS no_contract_for_shared_business_candidate` (`handoff-resolver.ts:786,796`), so a deliverable path must carry no mode to resolve via `canonical_path`. Edit the yaml directly despite the GENERATED header: this entry is manual-only (no skill `produces` it) and `generate-skill-deps.ts` preserves such entries verbatim; `contracts:verify` proves stability.
- D2: `.claude/skills/_shared/subroutines/prep/parse-team-csv.md` moves only the `output_path` example to `/.spec/workspaces/<ws>/deliverables/development/data/team-data.json`. `csv_path`, `photos_dir`, `When to Use` CSV dir, and both `"source"` examples stay in `/.spec/shared/business/team/` (operator-owned inputs). Add one Invocation rule: the orchestrator dispatches a Skill subagent whose handoff declares `outputs.deliverable_dir` covering the target dir plus `outputs.log_path`, so pretool opens the declared-output window; the main session never Writes the artifact. No frontmatter key change (`required: [csv_path]`, `optional: [team_members_path, photos_dir]` stay).
- D3: `.claude/skills/_shared/schemas/team-data.md` Purpose names the new artifact location (workspace deliverable path with `<ws>`) and keeps the source as the business CSV dir. The `"source"` JSON example stays. The three `grep <team_data_path>` validation commands are unchanged (placeholder, no literal).
- D4: `dev-build-astro` reader stays path-agnostic, no edit. `SKILL.md` `team_data_path` input plus `team-data-integration.md`, `content-extraction.md` Step 6, and `whole-skill-default.md` team section take the path from the handoff and name no old-path literal. Prove with a grep for the old literal under `dev-build-astro/` returning zero hits.
- D5: Authorization proof lives in new `.claude/hooks/tests/team-data-relocation.test.ts`, in-process via `validateOrchestratorWork('Write', {file_path}, {agentId})` plus `openDeclaredOutputWindow`, following the `caller-matrix` pattern in `declared-output-window.test.ts`. The test sets active workspace to the named ws (e.g. `acme`) so `decideSkillOutputPath` matches the workspace deliverable pattern, and restores after. Three assertions at the new concrete path: (a) agentId plus open window covering the dir allows, (b) main session (no agentId) with window open denies, (c) agentId with no window denies. No hook source change, no bypass.
- D6: `.claude/hooks/tests/handoff-resolver.test.ts` stub `team_data_path` becomes the new `[workspace]` pattern with no `shared_business_mode`. One test resolves for named workspace `acme` with `fileExists` containing the concrete new path and asserts `draft_handoff.inputs.team_data_path` equals it with status `RESOLVED`, following the `ia_path` test. The `services_path` non-exact AMBIGUOUS test stays untouched.
- D7: The old-reference scan lives in the same new test file as a TS `fs` walk under `.claude/`, excluding `.claude/hooks/tests/fixtures/` and the test file itself. It fails on any occurrence of the substring `business/team/team-data.json`. The literal is built via concatenation to avoid self-match. No shell grep.
- D8: No hook source change. `validate-orchestrator-work.ts`, `hook-state-tracking.ts`, `handoff-resolver.ts` untouched. No business-root rule change, no migration of existing consumer files, no main-session deliverable bypass. A consumer reruns the parser.
- D9: `bun run hooks:selftest` (`--isolate`) is the authoritative signal; file-scoped runs use the `./` prefix from the repo root.

## Read-first

- `.claude/skills/_shared/subroutines/prep/parse-team-csv.md`
- `.claude/skills/_shared/schemas/team-data.md`
- `.claude/workflow/skill-dependencies.yaml` (`team_data_path` entry) plus `.claude/workflow/scripts/generate-skill-deps.ts`
- `.claude/hooks/validation/validate-orchestrator-work.ts` (`decideSkillOutputPath`, `:315-324`)
- `.claude/hooks/pretool/declared-output-window.ts` (`buildDeclaredOutputAuthority`)
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (`matchDeclaredOutputWindow`)
- `.claude/hooks/infrastructure/handoff-resolver.ts` (`candidatePaths`, `shared_business_mode`)
- `.claude/hooks/tests/declared-output-window.test.ts` (caller-matrix pattern)
- `.claude/hooks/tests/handoff-resolver.test.ts` (`ia_path` test, stub registry)
- `.claude/skills/dev-build-astro/subroutines/phases/team-data-integration.md`
- `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`, `.claude/skills/AREA.md`
- `learnings/LESSONS.md` (2026-09-27 grep self-match, 2026-09-13 bun test `./` prefix, 2026-09-26 shared-process ordering, 2026-09-28 BRE pipe)

## Interfaces

- `validateOrchestratorWork('Write', {file_path}, {agentId})` returns `{allowed, type?, message?}`; main session passes no `agentId`.
- `buildDeclaredOutputAuthority(handoffPath, handoff)` maps `outputs.log_path` to `exact_paths` and `outputs.deliverable_dir` to `directory_roots`; `openDeclaredOutputWindow(key, authority)` registers it, `matchDeclaredOutputWindow(path)` checks it.
- `decideSkillOutputPath(normalized, workspace)` blocks workspace deliverable paths only when the active workspace matches.
- Resolver `draft({skillName, mode, manifest, dependencyRegistry, workspace, project, fileExists})`; `candidatePaths` interpolates `[workspace]`; missing `team_data_path` with `producer_skill: null` yields an `ask_user` next step.
- `skill-dependencies.yaml` manual-only entry shape: `canonical_paths`, `output_path_pattern`, `producer_skill: null`, no `shared_business_mode`.

## Acceptance criteria

- AC1: yaml `team_data_path` has the `[workspace]` pattern in both fields, `producer_skill: null`, no `shared_business_mode`.
- AC2: Resolver test resolves `team_data_path` to the concrete new path for named workspace `acme`.
- AC3: Declared subagent write at the new concrete path is allowed.
- AC4: Main-session and undeclared writes at the new concrete path are denied.
- AC5: No occurrence of `business/team/team-data.json` under `.claude/` outside `tests/fixtures/`.
- AC6: Source CSV, `team/` dir, and photos examples still point at `/.spec/shared/business/team/`.
- AC7: `dev-build-astro/` contains zero old-literal hits; reader behavior unchanged.
- AC8: No hook source file changed; no bypass added.

## Ordered checklist

1. `.claude/workflow/skill-dependencies.yaml` team entry per D1 → AC1, criterion 2 (yaml half).
2. `.claude/skills/_shared/subroutines/prep/parse-team-csv.md` per D2 → AC6, criterion 1 (invocation doc).
3. `.claude/skills/_shared/schemas/team-data.md` per D3 → AC6, criterion 2 (schema follows path).
4. `.claude/hooks/tests/team-data-relocation.test.ts` (new) per D5 plus D7 → AC3, AC4, AC5; criteria 1 and 3.
5. `.claude/hooks/tests/handoff-resolver.test.ts` stub plus test per D6 → AC2, criterion 2 (resolver half).
6. Grep proof for D4 (zero old-literal hits in `dev-build-astro/`, zero hook source diff) → AC7, AC8.
7. Full verification below → AC1-AC8.

## Docs affected

- Agent doc `.claude/skills/_shared/subroutines/prep/parse-team-csv.md`: output example moved, subagent invocation rule added.
- Agent doc `.claude/skills/_shared/schemas/team-data.md`: artifact location moved to workspace deliverable, source stays.
- Agent contract `.claude/workflow/skill-dependencies.yaml`: `team_data_path` pattern moved to `[workspace]` deliverable, mode dropped.
- Human docs: none affected.

## Verification

From the repo root:

```text
bun test --isolate ./.claude/hooks/tests/team-data-relocation.test.ts
bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts
bun run hooks:selftest
bun run contracts:verify
bun run hooks:parity
git diff --stat -- .claude/hooks/validation .claude/hooks/infrastructure .claude/hooks/pretool
```

Expect exit 0 on all test/verify commands and empty diff on the last line. If `contracts:verify` reports stale yaml, run `bun run generate:deps` once and re-verify; the only regen delta allowed is `last_updated`.

## Done-criteria proof map

- C1 (declared allow, main/undeclared deny at new path): proof `bun run hooks:selftest` covering the new test file. Catches a bypass (main allowed) or a broken window (declared denied). Size: minutes. Rerun when hook tests, resolver, or yaml change.
- C2 (yaml `[workspace]` pattern plus resolver resolves for named ws): proof `bun run hooks:selftest` plus `bun run contracts:verify`. Catches a hardcoded workspace, a kept business path, or a stale/regenerated yaml. Size: minutes. Rerun when yaml, generator, or resolver test change.
- C3 (scan fails on old `business/team/team-data.json` ref): proof `bun run hooks:selftest` covering the scan test. Catches a missed old-path edit. Size: seconds (part of selftest). Rerun when any `.claude/` doc changes.

Not a slow-run leaf; no restart boundaries.

## Open limitation

Existing consumer files already at the old business path are not migrated and go stale; a consumer reruns the parser to get the per-workspace artifact. Team data is now duplicated per workspace instead of shared.

## Dependencies

None.

## Credentials

The design names no env vars; no credential check applies.
