# Report 2: dev-build-astro `docs:` adoption + dev-assemble-batch worker contract

Criteria 1-6 verified; criterion 7 partial (parity + contracts green, selftest red on size gate). Command output pasted below.

Changed files and reasons:
- `.claude/skills/dev-build-astro/SKILL.md` — added 4-entry `docs:` frontmatter (astro, svelte, tailwindcss, @astrojs/sitemap) per criterion 1.
- `.claude/skills/dev-build-astro/subroutines/phases/environment-check.md` — Step 0 preload plus dependency-selection boundary paragraph per criterion 2, log-metadata-only per criterion 5.
- `.claude/skills/dev-build-astro/subroutines/phases/plugin-dependency-setup.md` — Step 5 dependency-selection boundary paragraph per criterion 3, log rule per 5.
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` — Steps 4/6 version-sensitive-api / erroring-pattern boundary paragraph per criterion 4, log rule per 5.
- `.claude/skills/dev-assemble-batch/SKILL.md` — worker no-preload plus at-most-one lookup turn plus Turns counting plus metadata-only per criterion 6.

Tests run:
- `AKROGON_BASE=a948138732f0c8d081eed63481e58aac7e474b2c bun run hooks:parity` — 17 pass, 0 fail.
- `AKROGON_BASE=a948138732f0c8d081eed63481e58aac7e474b2c bun run contracts:verify` — `contracts: ok` (only pre-existing test-audit-backlink-portfolio warns).
- `bun run hooks:selftest` — 1497 pass, 2 fail (scan-skill-shape T-LIVE + T-LIVE-CLI on size).
- `buildSkillRegistry` docs parse — 4 entries with declared libraries and version_source values.

Known limitations: none known beyond the size mismatch below.

Unverified criteria: criterion 7 `hooks:selftest` green — mismatch. `dev-build-astro/SKILL.md` was exactly 500 lines at HEAD (threshold 500); the specified 14-line `docs:` block pushes it to 514. `scan-skill-shape` reports `size: Skill has 514 lines, above threshold 500` with no exemption allowed (T-LIVE asserts `exempt_via === null`). Staying green needs 14 deletions elsewhere or compacted YAML, both outside the brief docs-block-only scope for this file. Per section 5, returning mismatch, not workaround.

## Parity output

```
bun test v1.4.2 (744846f84)
.claude/hooks/tests/enforcement-parity.test.ts:
(pass) posttool-skill-baseline: skill_completion_sets_pending_log
(pass) posttool-skill-baseline: skill_halt_sets_pending_halt
(pass) posttool-skill-baseline: non_skill_tool_passthrough
(pass) pretool-skill-baseline: blocked_missing_handoff
(pass) pretool-skill-baseline: blocked_invalid_handoff_path
(pass) pretool-skill-baseline: allowed_valid_handoff
(pass) pretool-skill-baseline: non_skill_tool_passthrough
(pass) pretool-skill-baseline: non_framework_skill_passthrough
(pass) pretool-skill-baseline: allowed_positional_no_args
(pass) pretool-skill-baseline: allowed_slot_dispatch_writes_record
(pass) pretool-skill-baseline: blocked_occupied_slot
(pass) pretool-skill-baseline: blocked_unmapped_slot
(pass) write-edit-baseline: write_to_temp_directory_allowed
(pass) write-edit-baseline: write_to_unmatched_spec_path_allowed
(pass) write-edit-baseline: write_to_protected_spec_path_blocked
(pass) write-edit-baseline: write_to_protected_spec_core_blocked
(pass) read_tool_passthrough
 17 pass
 0 fail
```

## Contracts output (tail)

```
contracts: warn - .claude/skills/test-audit-backlink-portfolio/... (pre-existing warns)
contracts: ok
```

## Selftest output (tail)

```
(fail) T-LIVE function-level integration is clean and records migrated skill shape [73.83ms]
(fail) T-LIVE-CLI emits JSON and human output [87.78ms]
 1497 pass
 2 fail
Ran 1499 tests across 101 files.
error: script "hooks:selftest" exited with code 1
```

## Size evidence

```
HEAD lines: 500
worktree lines: 514
14  0  .claude/skills/dev-build-astro/SKILL.md
dev-build-astro: FAIL size: Skill has 514 lines, above threshold 500
violations: [{skill: dev-build-astro, kind: size, message: Skill has 514 lines, above threshold 500}]
```

## Docs parse

```
[{library: astro, version_source: installed:astro}, {library: svelte, version_source: installed:svelte}, {library: tailwindcss, version_source: installed:tailwindcss}, {library: @astrojs/sitemap, version_source: installed:@astrojs/sitemap}]
```
