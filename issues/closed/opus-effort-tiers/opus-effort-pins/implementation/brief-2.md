# Brief 2: pin all live skills and retired notices

## 1. Goal

Plan D7 (live-skill and retired-notice part): every top-level skill ends on `claude-opus-5-5` with the design-table effort.

## 2. Numbered acceptance criteria

1. The 6 high skills are `claude-opus-5-5` / `high`.
2. The 8 live low skills are `claude-opus-5-5` / `low`.
3. The 2 retired notices gain `claude-opus-5-5` / `low`.
4. All other top-level skills stay `medium` on `claude-opus-5-5`; totals are 6 high, 10 low, 67 medium across 83 top-level `SKILL.md` files.
5. Changed-test command below passes.

## 3. Read-first list

- This brief's section 4 (the full binding table; nothing else to look up)
- `.claude/skills/admin-apply-framework-update/SKILL.md` (retired shape, has no pins today)
- `.claude/skills/arch-template-build-batch/SKILL.md` lines 1-15 (live pin line shape)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Binding table (copied from the locked design; all models become `claude-opus-5-5`):

- HIGH: `admin-design-mini-blueprint`, `arch-create-ia`, `arch-create-wireframe`, `test-audit-journey-strategy`, `test-audit-technical-seo`, `write-draft-landing-copy`.
- LOW (W2-A): `admin-satellite-help`, `admin-project-status`, `admin-factory-update`, `arch-define-entity`, `test-content-quality`.
- LOW (S-A): `write-satellite-content`, `arch-differentiate-satellite-anatomy`, `write-satellite-publish-cadence`.
- LOW (retired, add pins): `admin-apply-framework-update`, `admin-schema-sync`.
- MEDIUM: every other top-level `.claude/skills/<name>/SKILL.md`, including these 10 batch workers (model swap only): `arch-template-build-batch`, `design-compose-batch`, `design-shape-extraction-batch`, `design-variant-batch`, `dev-assemble-batch`, `dev-extract-batch`, `test-check-batch`, `test-meta-tag-batch`, `test-schema-batch`, `write-batch`.

Current state: all 75 live skills have a `model:` line (`claude-opus-4-8`, 11 `claude-fable-5-1`, 1 `sonnet`) and `effort: medium`. Slots and `_template` were pinned by brief 1.

- Live skills: replace the `^model:` line value with `claude-opus-5-5` and the `^effort:` line value with the target effort. Preserve any trailing `#` comment on those lines. A bash loop over the explicit name lists plus sed is the expected approach; do not reorder keys.
- Retired notices: insert `model: claude-opus-5-5` and `effort: low` lines inside the frontmatter just before the closing `---`.
- Verification greps: `grep -h "^model:" .claude/skills/*/SKILL.md | sort | uniq -c` shows 83 `claude-opus-5-5` lines; `grep -h "^effort:" .claude/skills/*/SKILL.md | sort | uniq -c` shows high 6, low 10, medium 67. Also check each of the 16 non-medium names individually.
- No new interfaces.

## 5. Do-not, reasons and exceptions

- Do not touch `meta-batch-slot-N/SKILL.md`, `_template/SKILL.md`, or the `meta-create-skill` scaffolds. Brief 1 owns them. Exception: none.
- Do not touch nested files such as `_shared/libraries/*/SKILL.md`. The leaf covers top-level skills only. Exception: none.
- Do not touch `contracts-verify.ts` or test files. Later briefs own them. Exception: none.
- Do not reorder frontmatter keys or reformat files. Exception: none.
- Do not change scope. Return a mismatch with evidence instead. Exception: a revised brief from B authorizing that change.
- Reasons restated: ownership stays clean, the diff stays minimal, scope stays locked unless B revises the brief.

## 6. Ordered steps

1. Precondition: check the 5 slots already carry `model: claude-opus-5-5` / `effort: medium`. If not, stop and return a mismatch (brief 1 did not land).
2. Script the model swap on all 75 live skills and the effort change on the 14 live non-medium skills (criteria 1, 2, 4).
3. Add pins to the 2 retired notices (criterion 3).
4. Run the count greps and the 16 per-name checks (criteria 1-4).
5. Run the section 7 command (criterion 5).

Advisory size: about 77 files via one script plus checks, under 16 turns.

## 7. Commands

Run from the worktree root, this command only:

`AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c bash -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`

## 8. Done-when, evidence and report

Done when criteria 1-5 hold. Paste the count greps, the 16 per-name checks, and the section 7 output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
