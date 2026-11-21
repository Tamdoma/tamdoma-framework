# Seed decision #736

## Question

Tamdoma/tamdoma-framework#736: ## Operator decision (Ivan Juras, 2026-11-19)

## Findings

- pull time 2026-11-19T13:05:28Z (`akrogon pull`, framework: 31 open issues pulled)
- `gh api graphql` issue #736: author ivanjuras, lastEditedAt null, userContentEdits totalCount 0
- `gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`: admin

## Taken

## Operator decision (Ivan Juras, 2026-11-19)

Scope the default-route screenshot step to HTML artifacts.

In both `.claude/skills/test-audit-design-impeccable/SKILL.md` (Process step 6 and the checklist line) and `subroutines/phases/whole-skill-default.md` (step 6 and line 118):
- Desktop and mobile evidence is captured "of each audited HTML artifact".
- Add: "When no audited artifact is HTML (a design system's Markdown and YAML), capture nothing; this is complete coverage, not residue."

This was applied locally. The rerun audit of the design system passed with `coverage: complete`.

Done when: design-system-impeccable-audit on a Markdown and YAML design system ends DONE with complete coverage and no screenshots.


seed decision from Tamdoma/tamdoma-framework#736, taken at import on 2026-11-19, not asked, decided by ivanjuras
