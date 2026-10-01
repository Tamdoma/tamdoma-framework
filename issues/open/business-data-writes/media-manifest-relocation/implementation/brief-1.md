# Brief-1: producer declaration (plan items 1-2)

## 1. Goal

Declare `dev-build-astro` as the media-manifest producer (plan D1, D2, D3) so `skill-dependencies.yaml` carries the new workspace path with the `[workspace]` placeholder. No hook logic changes.

Binding facts: new pattern is `/.spec/workspaces/[workspace]/deliverables/development/media/media-manifest.json`. Old pattern is `/.spec/shared/business/media/media-manifest.json`.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-build-astro/SKILL.md` frontmatter contains a `produces` entry with key `media_manifest_path`, the new `output_path_pattern`, `format: json`.
2. `.claude/workflow/skill-dependencies.yaml` media_manifest_path entry has `producer_skill: dev-build-astro`, `output_path_pattern` and `canonical_paths` at the new pattern, and notes naming the `dev-build-astro` declared-subagent producer with no old-manifest-path reference.
3. `bun run contracts:verify` passes (yaml not stale).
4. The live write-lane scan passes with the new `produces` entry (no `PATH_ALLOWLIST_REJECTED` for it).

No new test file: criteria 3-4 are enforced by existing checks (trivial declaration, verified by contract).

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/business-data-writes/media-manifest-relocation/plan.md` (D1-D3)
- `.claude/skills/dev-build-astro/SKILL.md` (frontmatter, has no `produces` today; `output-type: log` allows `produces`, precedent: `admin-create-resume-state/SKILL.md:31-43`)
- `.claude/workflow/skill-dependencies.yaml:158-178` (media blocks)
- `.claude/workflow/scripts/generate-skill-deps.ts:40-100` (manual fields preserved on regen)
- `.claude/schemas/skill.schema.yaml:250-285` (`produces` schema: key `^[a-z_]+$`, format enum includes `json`)
- This skill folder's `ponytail.md`. Open the reference index only for a gap.

Pattern to copy: `admin-create-resume-state/SKILL.md` `produces` block shape.

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-build-astro/SKILL.md` frontmatter, `.claude/workflow/skill-dependencies.yaml`. No prerequisite chunks. Shared resource: none (no other unit touches these files).

Precise paths: worktree given at spawn; all paths repo-relative below.

- SKILL.md: insert a `produces:` block after the `inputs:`/`variants:` frontmatter (before `kit:`), following the admin-create-resume-state shape:
  `key: media_manifest_path`, `output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/development/media/media-manifest.json"`, `format: json`, plus one-line description.
- Run `bun run generate:deps` from the worktree root. It sets `producer_skill`/`output_path_pattern` from the contract and preserves manual fields (`description`, `note`, `canonical_paths`).
- Hand-edit the preserved manual fields after regen: `canonical_paths` to the new pattern; `media_manifest_path` note to state creation by the `dev-build-astro` declared subagent via `media/resolve-assets` (keep the prep ordering sentence; photo source `/.spec/shared/business/media/` stays); `media_manifest_mode` note's trailing manifest path to the new pattern.
- Do not touch `media_path` / `source_photos_path` entries.

Interfaces: `bun run generate:deps`, `bun run contracts:verify`.

## 5. Do-not, reasons and exceptions

- Do not edit `validate-orchestrator-work.ts` or any hook source (D4: no rule change; reason: the existing gate already enforces the new path). Exception: none; return a mismatch with evidence instead.
- Do not add `shared_business_mode` to the media entry (D3: it forces `shared_business`/`AMBIGUOUS` handling for business paths only). Exception: none.
- Do not hand-edit generated yaml fields (`producer_skill`, `output_path_pattern` on regenerated entries) to values differing from the SKILL contract (reason: `contracts:verify` would go stale). Exception: none; fix the SKILL contract and regenerate.
- Do not touch the 4 doc files owned by brief-2 or any test file (reason: wave independence; conflicting pick). Exception: none.
- Do not change scope or interfaces; return a mismatch with evidence to the plan author instead. Exception: a revised brief from A authorizing the change.

Restated: no hook edits, no shared_business_mode, generated fields only via regen, stay inside the 2 owned files, mismatches return with evidence unless A revises this brief.

## 6. Ordered steps

1. Read SKILL.md frontmatter + admin precedent (criterion 1). Add the `produces` block.
2. Run `bun run generate:deps`; inspect the media diff (criterion 2 partial).
3. Hand-edit manual `canonical_paths` + both media notes (criterion 2).
4. Run `bun run contracts:verify` (criterion 3); run `bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts` from repo root (criterion 4, live-scan test).
5. Grep the yaml media blocks for any surviving old-manifest-path reference; confirm `media_path` entries untouched.

Advisory size: 2 files, under 8 turns.

## 7. Commands

`export AKROGON_BASE=e9b0104bd61490c3cbe5abf4145e93412c3bdc58; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` (run from the worktree root).

## 8. Done-when, evidence and report

Done when criteria 1-4 hold and the section-7 command passes. Report pastes the `generate:deps` output, `contracts:verify` output, the write-lane test result, and the media yaml block. No end-to-end artifact required.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
