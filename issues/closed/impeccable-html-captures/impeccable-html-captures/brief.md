# Brief: impeccable-html-captures

## What

The default-route screenshot step of test-audit-design-impeccable captures 1440px and 390px evidence only of audited HTML artifacts and captures nothing when no audited artifact is HTML, with the #736 decision's wording in `SKILL.md` (Process step 6 and the browser-evidence checklist line) and `subroutines/phases/whole-skill-default.md` (step 6 and the checklist line). Other routes are unchanged.

## Why

The default route ended LOG_RESIDUE on a design system because step 6 required 1440/390 screenshots of a Markdown/YAML artifact (Tamdoma/tamdoma-framework#736).

## Done-criteria

1. Lock #736, "design-system-impeccable-audit on a Markdown and YAML design system ends DONE with complete coverage and no screenshots": the recorded run Buffalo Exterminators handoff 66cd8352 (log `.spec/workspaces/website/logs/testing/test-audit-design-impeccable/2026-11-19-66cd8352-3497-4cb8-aa3e-8138f413f00f.md` in that consumer repo, read 2026-11-19) ran on these exact instruction lines and recorded `result: DONE`, `coverage: complete` and "Browser evidence: none required, no audited artifact is HTML". The leaf's diff to the two files equals the consumer hunks quoted in design.md, which the reviewing seat reads against the recording's quoted facts. No fresh model run (the model-facing input equals the recording's).
