# Brief 2: SKILL.md manifest + delete DNA surfaces

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/variant-brief-planner`. Run all commands from there.

## 1. Goal

Retarget `design-create-mockup/SKILL.md` to brief-driven variants and delete the DNA library + trends subroutine (plan D1, D8; brief C1 SKILL part, C2, C16, C17 manifest part).

## 2. Numbered acceptance criteria

1. `inputs.required` gains `client_direction` (type string); `variant_styles` optional entry is replaced by `reskin` (type boolean, optional); `one_of` mode is `at_most_one` for `[reference_site_path, reference_url]`.
2. No `design-dna` reference remains in SKILL.md (library entry, `full`, all subroutine targets).
3. `research/industry-trends` context_loading target and catalog row 218 are gone; `prep/variant-planner` target keeps an empty or non-DNA library list.
4. `unique_inputs` is `brief_path`, `section_ids`; `parallel_notes` describes 3 brief-driven variants, one worker each.
5. DNA ownership row (~246) and reference-constraint rule (~253) rewritten: brief ownership; reference binds only when `reskin: true`, else inspiration or absent.
6. Line 159 (`units_per_agent_per_round: 8`) and any `landing` input entry byte-identical (prove with `git diff` showing no hunk there).
7. `libraries/design-dna.md` and `subroutines/research/industry-trends.md` deleted; `bun run skills:scan` exits 0; D1 grep over SKILL.md returns nothing.

## 3. Read-first list

- `.claude/skills/design-create-mockup/SKILL.md` (the file itself is the pattern to copy for frontmatter shape)
- `.claude/hooks/AREA.md` (scan commands), plan D1/D8 (copied into this brief)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

- SKILL.md frontmatter: required += `- key: client_direction, type: string, description: "Operator direction for this job; hard requirements plus softer guidance. 'explore freely' is valid."`; optional `variant_styles` block replaced by `- key: reskin, type: boolean, description: "True only when the job re-skins the reference; reference binds only then."`; one_of mode `exactly_one`→`at_most_one`, description → `"Accept at most one reference site source: reference_site_path OR reference_url (or none)"`.
- Remove `libraries.required` entry for `design-dna.md`; remove every `context_loading` line naming it; remove the `research/industry-trends:` target block; remove catalog row 218; rewrite `unique_inputs`, `parallel_notes`, Universal Rules DNA row, reference rule.
- Delete the 2 files with `rm` (same pass, scans stay green).
- Fixed literals: mode `at_most_one`; keys `client_direction`, `reskin`, `brief_path`, `section_ids`.

## 5. Do-not, reasons and exceptions

- Do not touch line 159 or any `landing` input entry: sibling-owned (isolated-variant-workers, landing-variant-route). Exception: none.
- Do not edit subroutine bodies or routes: other units/siblings own them. Exception: a revised brief from B.
- Do not leave any of the 7 grep terms in SKILL.md (`design-dna|industry-trends|variant_dna|variant_style|Fit Category|unconventional|Trends Applied`): criterion 1 is file-level here. Exception: none.
- Do not widen scope on mismatch: return a mismatch with evidence to B. Exception: a revised brief from B.
- Reasons restated: sibling scope, unit scope, file-level criterion; exceptions restated: none, except B's revised brief.

## 6. Ordered steps

1. Edit SKILL.md inputs + one_of. (File: SKILL.md; criterion 1.)
2. Edit SKILL.md libraries + context_loading + catalog row + rules + unique/parallel. (File: SKILL.md; criteria 2-5.)
3. Delete the 2 files. (Criteria 7.)
4. Prove criterion 6 via `git diff` hunks; run D1 grep on SKILL.md; run `bun run skills:scan`; run section 7 command; paste all. (Criteria 6, 7.)

Advisory size: about 1 file + 2 deletions, under 8 turns; work clearly beyond it returns a mismatch with evidence.

## 7. Commands

```bash
export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-7 hold with pasted diff/grep/scan/section-7 evidence. No end-to-end artifact. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
