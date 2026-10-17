# Focused check: project block map answer (2026-10-16)

The operator answered the project-block-map round. Check the proposed final shape below once, as defined for late mechanism changes in "Blind peer exchange" of /home/ivan/.claude/skills/chart-issues/assets/questions.md. Context: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-convert-fit/forks/project-block-map.md and slots/fit-merged.md Q3. Read-only: change no code, run no live call.

Operator, verbatim: "1a | 2 - just build the different component according to the framework standards. But tell the operator first to decide |"

## Proposed final shape
Q1 1a, as merged Q3: a project-owned rows file `<composition_maps>/block-map.project.json` in the kit row shape, additions only, validated before writes (kit role reused, `toSchemaSlug` collision, duplicate project roles, invalid rows, null `blockType`), one loader for build-seed and add-offer.

Q2 (operator's answer, A's reading): two different components under one role are still a fit finding before any write, naming the role and both components (nothing is silently dropped, `block-mapping.ts:161`). The finding's fix is stated as "build the second design as its own block": a new project role and project row for it, its component meeting the framework's section standards (the section-shape contract `SECTION_SHAPE_VOCABULARY` in dev-build-astro, row shape `{ role, blockType, pageFields, fields }`), and the sections that use it switched to the new role in the project's own composition files. The convert route stops and shows the finding to the operator; only after the operator says yes does the agent running the convert route make that split, then the fit check runs again from the start. The operator may instead choose one design for both. No new script: the split edits only project-owned files, and the fit check and the rows-file validation prove the result. No kit file is edited and no same-role variant support is built.

Questions for you: is any part of this shape wrong or unbuildable on the current code (file:line), and does "its component meeting the framework's section standards" name the right standard?

Return: disagreements only with file:line evidence and date, or exactly "No disagreement." Slot B writes /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-convert-fit/slots/block-map-check-B.md, slot C writes /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-convert-fit/slots/block-map-check-C.md.
