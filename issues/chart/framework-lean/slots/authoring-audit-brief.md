# Authoring rules audit: consultant brief, 2026-12-05

Do this after your q3-scale note. You are a consultant for door A. Read-only, no paid calls. Write `issues/chart/framework-lean/slots/authoring-audit-<your slot>.md`, under 80 lines, plain words, each claim with path:line.

Operator, verbatim: "Please look into this matter. Do we have duplicates? Do we have the skills as well as the rules for creating skills and subroutines? Are they conflicting?"

Files in scope (all under `.claude/`): `workflow/skill-shape-contract.md` (the rulebook), `workflow/patterns.md`, `workflow/phase-decomposition-rules.md`, `workflow/AREA.md`, `skills/AREA.md` if present, `skills/_template/` (SKILL.md and folders), `skills/_shared/common-boilerplate.md`, `skills/meta-create-skill/` (SKILL.md, kit, libraries, subroutines), `skills/meta-update-skill-subroutines/` (same), plus any validator or script that checks skill or subroutine shape (find them: hooks validators, `skills/*/scripts/validate*`, test files asserting SKILL.md shape).

A's first finds (verify):
- Two subroutine templates drifted: `skills/meta-create-skill/kit/feature-subroutine-template.md` (82 lines, no frontmatter, has the apply-change and metadata-boundary rules) vs `skills/meta-update-skill-subroutines/kit/feature-subroutine-template.md` (100 lines, has frontmatter, lacks those rules). In the repo 406 of 561 subroutine files start with frontmatter, 155 do not.
- Skill skeleton copies: `skills/_template/SKILL.md` (391 lines), `meta-create-skill/kit/skill-template.md` (251), `kit/partitioned-skill-template.md` (319), and an inline frontmatter example in `meta-create-skill/subroutines/phases/whole-skill-default.md:360-390`; `_template` vs `skill-template` differ in 348 lines.

Answer:
1. Duplicates: every rule or skeleton stated in more than one file. Give a table: rule, files, same or different.
2. Conflicts: where two files say different things a new skill author would follow (frontmatter required or not, context_loading shape, page lines, routes `default`, library listing, quickref/contracts, output rules). For each, which one matches the loader and validators in code today (code is the truth), and how many existing skills follow each side.
3. Roles: who owns what. Is `_template/` used by anything (grep callers)? Do the two meta skills each need their own templates, or should both read one copy? Is the rulebook the single owner, with skills only pointing to it?
4. Proposal: the smallest set of files after cleanup (one rulebook, one skill skeleton, one subroutine skeleton, or fewer), what gets deleted, and what each meta skill keeps. Tie it to Q3 scaling: whatever replaces list 2 is written once in the rulebook and the skeletons.

Research: one practitioner source from 2026-08 to 2026-12 on keeping one source of truth for agent skill authoring rules/templates, with date and quote.
