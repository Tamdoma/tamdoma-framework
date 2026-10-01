# Brief-4: repair red selftest (skill-shape size)

## 1. Goal

Restore green `hooks:selftest` by bringing `dev-build-astro/SKILL.md` back to ≤500 lines while keeping plan D1 functional (leaf implement, repair round 1).

Binding facts: base file is 497 lines; brief-1 added a 5-line `produces` block → 502; gate fails when `lines > 500` (`scan-skill-shape.ts:747`, HARD_THRESHOLD 500). Failing tests: `scan-skill-shape.test.ts` T-LIVE (`Expected live exit 0, got 1 with 1 violations and 0 shape findings`; violation: `{ skill: dev-build-astro, kind: size, message: "Skill has 502 lines, above threshold 500" }`) and T-LIVE-CLI (`Expected JSON CLI exit 0, got 1`). Schema (`.claude/schemas/skill.schema.yaml:250-285`) requires only `key` in a `produces` entry; `description`/`format` are optional and no contract rule requires them (grep-verified). The yaml keeps its manual `description` regardless.

## 2. Numbered acceptance criteria

1. `dev-build-astro/SKILL.md` has ≤500 lines and still declares `produces` with key `media_manifest_path` and the new `output_path_pattern`.
2. Regenerated `skill-dependencies.yaml` still has `producer_skill: dev-build-astro` with new-pattern `output_path_pattern`/`canonical_paths` for `media_manifest_path`.
3. `bun test --isolate ./.claude/hooks/tests/scan-skill-shape.test.ts` passes 60/60.
4. `bun run contracts:verify` passes; the brief-3 resolver assertions still hold (rerun that one test file).

## 3. Read-first list

- This brief's binding facts above (complete; no plan re-read needed)
- `.claude/skills/dev-build-astro/SKILL.md` frontmatter `produces` block (as landed)
- `.claude/schemas/skill.schema.yaml:250-285`
- This skill folder's `ponytail.md`

Fix shape (do not redesign): shrink the `produces` entry to its schema minimum — `produces:` + `- key: media_manifest_path` + `output_path_pattern:` (3 lines total, drop `format:` and `description:` lines) → exactly 500 lines. Then `bun run generate:deps`.

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-build-astro/SKILL.md` (2-line deletion), `.claude/workflow/skill-dependencies.yaml` (regen output). Prerequisite: lane HEAD (all brief-1..3 chunks landed). Shared resource: none.

Interfaces: `bun run generate:deps`, `bun run contracts:verify`, `bun test --isolate` on the two named test files.

## 5. Do-not, reasons and exceptions

- Do not delete or rewrite any other SKILL.md line (reason: minimal diff; unrelated edits risk new findings). Exception: none — if 500 is unreachable by the fix shape, return a mismatch with the measured count.
- Do not add a tracker exemption row (reason: T-LIVE asserts zero live exemptions). Exception: none.
- Do not touch tests or checksums (reason: no `.ts` change, checksums unaffected). Exception: none.
- Do not run the full selftest suite (reason: belongs to A). Exception: none.
- Do not change scope; return a mismatch with evidence instead. Exception: a revised brief from A.

Restated: only the 2-line produces trim + regen, no exemptions, no test/checksum edits, no full suite, mismatches return with evidence unless A revises this brief.

## 6. Ordered steps

1. Confirm `wc -l` is 502 and read the produces block (criterion 1).
2. Delete the `format:` and `description:` lines; confirm `wc -l` is 500.
3. Run `bun run generate:deps`; inspect the media diff — producer and new paths intact (criterion 2).
4. Run the scan-skill-shape file (criterion 3), `contracts:verify` + handoff-resolver file (criterion 4).

Advisory size: 2 files, under 8 turns.

## 7. Commands

`export AKROGON_BASE=e9b0104bd61490c3cbe5abf4145e93412c3bdc58; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` (run from the worktree root).

## 8. Done-when, evidence and report

Done when criteria 1-4 hold and the section-7 command passes. Report pastes `wc -l` before/after, the produces block, the yaml media diff, and each command result, plus the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
