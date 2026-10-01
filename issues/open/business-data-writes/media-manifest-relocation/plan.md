# Plan: media-manifest-relocation

## Decisions

- **D1 — Producer is `dev-build-astro`.** It is the only invoker of `media/resolve-assets` (grep-verified across `.claude/`). Its SKILL.md gains a `produces` entry: key `media_manifest_path`, `output_path_pattern` D2, `format: json`. Regeneration then sets `producer_skill: dev-build-astro` in `skill-dependencies.yaml`, replacing `null`.
- **D2 — New path is verbatim binding.** `output_path_pattern` and `canonical_paths` are `/.spec/workspaces/[workspace]/deliverables/development/media/media-manifest.json` (owners.md Q2). Verified live: `decideSpecPath` allows it as workspace agent deliverable; `decideSkillOutputPath` blocks it as `artifact`, so only agentId+window writes pass.
- **D3 — `shared_business_mode` is a no-op.** The media entries in `skill-dependencies.yaml:165-177` carry no such field (only `business_data_path`, `business_info_path`, `team_data_path` do). Resolver meaning confirmed at `handoff-resolver.ts:786`: `exact` selects `shared_business` source; any other value forces AMBIGUOUS. The relocated entry resolves as `canonical_path`. Nothing to drop.
- **D4 — No hook rule change.** Writer authorization uses the existing gate (`validate-orchestrator-work.ts:315-324`: non-empty `agentId` AND `matchDeclaredOutputWindow`). The dispatch running `media-asset-integration` declares `outputs.deliverable_dir` covering `/.spec/workspaces/<ws>/deliverables/development/media/`; the directory-root window admits the manifest write. Main-session and undeclared writes stay denied. `validate-orchestrator-work.ts` is not edited.
- **D5 — Docs state the `[workspace]` pattern; runtime resolves it.** `media-asset-integration` Step 1A sets `media_manifest_path` to the pattern resolved against the active workspace, never a hardcoded workspace name. `resolve-assets` Phase C writes that resolved path.
- **D6 — No migration of existing manifests.** Per design exclusion: a consumer reruns the resolver. The old business file is left untouched; business-root denial is owned by `info-gathering-business-writes`.
- **D7 — Photos and brand dirs stay.** Only the manifest moves. `media_path`, `source_photos_path`, brand-assets references keep `/.spec/shared/business/` paths.
- **D8 — Test placement.** Criterion 1 extends the caller matrix in `declared-output-window.test.ts` (existing `validateOrchestratorWork` × agentId × window pattern). Criterion 2 extends `handoff-resolver.test.ts` via live `loadSkillDependencies()`. Criterion 3 is a new `media-manifest-relocation.test.ts` scanning `.claude/`; it builds the stale literal by concatenation so the test cannot self-match (2026-09-27 lesson).
- **D9 — Checksums updated surgically.** `checksums.json` pins every `.ts` under `.claude/hooks/` including tests. After the final test edit, update only this leaf's touched/new entries with exported `generateChecksum` (2026-09-26 lesson); no full regen.

Brief/design agree; no conflict note needed. Design names no credentials; no env check applies.

## Read-first

- `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`
- `.claude/hooks/validation/validate-orchestrator-work.ts:187-240,310-330`
- `.claude/hooks/infrastructure/hook-state-tracking.ts:600-640`
- `.claude/hooks/infrastructure/handoff-resolver.ts:270-290,780-820`
- `.claude/hooks/validation/validate-spec-path.ts:150-170`
- `.claude/workflow/scripts/generate-skill-deps.ts:40-100`

## Needed interfaces

- `openDeclaredOutputWindow(normalizedHandoffPath, { handoff_path, exact_paths, directory_roots })` + `validateOrchestratorWork('Write', { file_path }, { agentId })` for the allow/deny matrix.
- `loadSkillDependencies()` + `draft({ skillName, workspace, manifest, dependencyRegistry, fileExists })` for the resolver proof.
- `bun run generate:deps` after the SKILL.md `produces` edit; manual `canonical_paths`/`note` fields in `skill-dependencies.yaml` edited by hand (generator preserves them).
- `generateChecksum` from `.claude/hooks/scripts/generate-checksums.ts` for D9.

## Checklist

Agent docs (one line each):

1. `.claude/skills/dev-build-astro/SKILL.md` — add `produces: [{ key: media_manifest_path, output_path_pattern: D2, format: json }]`.
2. `.claude/workflow/skill-dependencies.yaml` — regenerate; set media `canonical_paths`/`output_path_pattern` to D2, rewrite both media notes to name the `dev-build-astro` subagent producer and new path.
3. `.claude/skills/_shared/schemas/media-manifest.md` — canonical path to D2; Purpose "Created by the orchestrator" to `dev-build-astro` declared subagent via `media/resolve-assets`; photo source folder unchanged.
4. `.claude/skills/_shared/subroutines/media/resolve-assets.md` — Phase C, Output, Validation canonical paths to D2 (resolved per D5); keep `output_path_pattern` cross-reference true.
5. `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md` — Step 1A sets the D5-resolved path; state the `deliverable_dir` coverage precondition and that main-session writes stay denied.
6. `.claude/workflow/orchestrator/kit/input-verification-prompts.md` — media Glob to D2; Producer to `dev-build-astro`.

Human docs: none affected (old literal appears only in the 6 files above repo-wide outside `issues/` history).

Code and tests:

7. `.claude/hooks/tests/declared-output-window.test.ts` — new cases: declared subagent Write at resolved new path allowed; main-session (`agentId` null/empty) denied; undeclared path denied; `matchDeclaredOutputWindow` false for old business path with producer window open; live registry asserts no `produces`/`output_path_pattern`/`canonical_paths` equals the old path.
8. `.claude/hooks/tests/handoff-resolver.test.ts` — new cases: live registry media entry carries `[workspace]` placeholder at new path; `draft()` for workspace `acme` resolves `media_manifest_path` to the `acme`-interpolated path.
9. `.claude/hooks/tests/media-manifest-relocation.test.ts` (new) — walk `.claude/` excluding test fixtures, fail on any `business/media/media-manifest.json` reference; literal built by concatenation.
10. `.claude/hooks/checksums.json` — D9 surgical update for files 7–9, last write before commit.

## Verification

- **C1 (auth matrix).** Proof: `bun run hooks:selftest`. Catches: producer write denied at new path, or main/undeclared write admitted, or old path still produced. Size: minutes. Rerun when hook validators, window logic, or producer declaration change.
- **C2 (registry + resolver).** Proof: `bun run hooks:selftest` and `bun run contracts:verify`. Catches: stale `skill-dependencies.yaml` (missing producer/placeholder) or resolver failing `[workspace]` interpolation. Size: minutes. Rerun when SKILL frontmatter, generator, or resolver change.
- **C3 (stale literal).** Proof: `bun run hooks:selftest`. Catches: any surviving `business/media/media-manifest.json` reference under `.claude/` outside fixtures. Size: seconds. Rerun when any doc under `.claude/` changes.

## Open limitation

The orchestrator must dispatch the media-generating `dev-build-astro` run with `outputs.deliverable_dir` covering the media dir (D4). Blueprint phase files name no manifest path today, so no phase definition changes here; if a future phase hardcodes a narrower `deliverable_dir`, that phase's dispatch contract must be widened to cover the media dir.
