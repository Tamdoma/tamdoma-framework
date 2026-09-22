# Brief 2: arch-discover-page-schema docs (SKILL, process, entity-intake)

## 1. Goal

Finish the reviewer deletion in arch docs and add the dossier-backed `providers_path` input. Plan decisions D3 (docs half), D4.

## 2. Numbered acceptance criteria

1. SKILL.md `inputs.optional` gains `providers_path` (type path, "Path to `00-network/providers.json`; required when `site_type` is `review_or_comparison`"); Input Rules state that requirement; the `seed` description no longer mentions reviewer draws (identity-binding hash only); process step 7's token list or step text covering substitution drops reviewer sourcing (no `seeded.review.author.name`, no pool draw).
2. process.md: step 3 resolve list gains `providers_path`; step 23 (reviewer draw) is deleted with later steps renumbered; Producer-Bound Token Sources rule 4 (`seeded.review.author.name`) is deleted; rule 5 becomes "`provider.name` resolves from sitemap page `provider_name`; `provider.website` resolves from the dossier geography record with that name (geography selected by the site's `target_city`)"; the error-code list drops `REVIEWER_POOL_EXHAUSTED`.
3. entity-intake.md: the "Editorial reviewer draw (non-identity)" section is deleted; the errors table drops the `REVIEWER_POOL_EXHAUSTED` row; NAP binding, hash, and forbidden lists otherwise unchanged.
4. `grep -rn "reviewRating\|review_rating_value\|#reviewer\|REVIEWER_POOL\|name-pools/reviewers" .claude/skills/arch-discover-page-schema` from the worktree root returns nothing.

## 3. Read-first list

- `.claude/skills/arch-discover-page-schema/SKILL.md` (inputs, Input Rules, step 7)
- `.claude/skills/arch-discover-page-schema/process.md` (steps 3, 23; error list; token rules 4-5)
- `.claude/skills/arch-discover-page-schema/entity-intake.md` (reviewer section, errors table)
- Copy pattern: how `entity_intake` documents "required when `site_type` is X" in SKILL.md.
- This skill folder's `ponytail.md` (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- Open the reference index only on a gap in this list.

## 4. Change list and needed interfaces

- SKILL.md: optional input entry + Input Rules sentence + seed reword + substitution-step touch-up. No routed subroutines exist in this skill, so the SKILL manifest is the only input declaration.
- process.md: edits per criterion 2; keep every other step byte-identical apart from renumbering after deleted step 23.
- entity-intake.md: deletions per criterion 3.
- No code, no new files, no interface changes.

## 5. Do-not, reasons and exceptions

- Do not touch templates, mapping.json, slots.md, schema.schema.json, fixtures, or name-pools (brief-1 owns them); reason: split ownership; exception: none.
- Do not add a `phaseInputPaths` rule or resolve `00-network/` anywhere; reason: owned by the parallel provider-dossier leaf; exception: none.
- Do not invent a new error code for missing `providers_path`; use `MISSING_INPUT`; reason: locked brief wording; exception: none.
- Do not change scope on surprise; return a mismatch with evidence instead; exception: a revised brief from B authorizing the change.
- Restated: data files stay with brief-1, no resolution rule, `MISSING_INPUT` only, and any scope surprise is a mismatch return, unless B revises this brief.

## 6. Ordered steps

1. Edit SKILL.md (criterion 1).
2. Edit process.md (criterion 2).
3. Edit entity-intake.md (criterion 3).
4. Run the criterion-4 grep from the worktree root and paste the empty result.
5. Run section 7 command.

Advisory size: about 3 files and under 16 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

From the worktree root only:

```bash
export AKROGON_BASE=92c08936e48657d5876b21bd13b4aef49ac3ebe9; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted grep output and pasted section-7 output. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
