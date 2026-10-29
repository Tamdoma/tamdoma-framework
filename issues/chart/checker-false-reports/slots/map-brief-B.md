# Opening map brief, slot B

You are consultant slot B for a chart door (A) charting six framework issues in one chart. Work blind: do not read other slots' files under /home/ivan/Work/infra/tamdoma/framework/issues/chart/checker-false-reports/slots/.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once. Sections not yet read, changed content and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges.

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/checker-false-reports/INTAKE.md: issues #448, #449, #452, #453, #455, #458 verbatim and the operator's words. All six are website-build checkers reporting correct content as defects. The reports cite release 8e87f3ad / 7427df845 consumer copies; check each against the current framework source (HEAD on main). Operator values for picks: simplicity, function over form, removing over adding, systems thinking (loops, targets, sensors, inputs, outputs), speed and price.

## Live surfaces

- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js (EXTERNAL_SCHEME, looksLikeRef, propsMisfit, checkBinding, inventory builder) and its tests
- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-build-astro/scripts/check-extracted-entries.js (scheme regex, direct/joint/link passes, auditCoverage) and its tests
- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-build-astro/scripts/lib/architecture/rendering-checks.js (checkNestedParagraphSetHtml, checkContentAreaClasses, findComponentMapEntryForFile), /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js and its fixtures/tests
- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-build-astro/subroutines/phases/content-rendering-helpers.md and component-build.md (the rules the gate enforces)
- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/libraries/binding-resolution/index.js (resolvePropValue), /home/ivan/Work/infra/tamdoma/framework/.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js, and the section-shape contract that says how a writer section may feed an object prop
- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts, route-pairing.ts; /home/ivan/Work/infra/tamdoma/framework/.claude/hooks/tests/analytics-config-contracts.test.ts (the sink path contract)
- /home/ivan/Work/infra/tamdoma/framework/package.json `framework:verify*` (which tests the gate runs)
- /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

## Locks

None. Destination: framework. Route: lifecycle. Steps on main (edits under issues/) are the door's, not a leaf's.

## Task

Own territory map, proportional: per issue whether the defect still exists on HEAD and its mechanism with evidence (tier, source, date); the system view (why each false report reached consumers: duplicated rule copies, writer/checker rule drift, missing fixture cases); material forks with options, your pick, what each could break later; pitfalls and what removes each; a proposed leaf split (only real dependencies order work; independently checkable outcomes can be parallel leaves).

Do not change any repo file; measurements in a scratch copy only.

Return: write your map to exactly /home/ivan/Work/infra/tamdoma/framework/issues/chart/checker-false-reports/slots/map-B.md and end your turn.
