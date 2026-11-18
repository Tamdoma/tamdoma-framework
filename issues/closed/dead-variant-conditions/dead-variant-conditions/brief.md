# Brief: dead-variant-conditions

## What

1. The 14 input variants keyed `when: {subroutines: ...}` are deleted: 6 in `.claude/skills/write-content/SKILL.md`, 7 in `.claude/skills/dev-build-astro/SKILL.md`, 1 in `.claude/skills/design-create-design-system/SKILL.md`. Variants keyed on other fields in those files stay. (A,B,C,D,E)
2. The 9 input variants keyed `when: {target: connectors/...}` in `.claude/skills/dev-lens-connector/SKILL.md` are deleted, and its Startup step 4 ("Resolve the per-target required inputs listed in frontmatter ...") points at each selected subroutine's own front matter `inputs`. (C,E)
3. A key left empty by a deletion (`variants:`, or a whole `inputs:` block) is removed. No deleted variant's required keys are added to a receiving subroutine. (B,C)

## Why

#666: `validate-handoff-schema.ts` rejects `subroutines` in both handoff and inputs, so a variant keyed on it can never match; it only looks like enforcement. `target` is neither a declared input nor set anywhere, and every `dev-lens-connector` route starts with a subroutine whose own `inputs:` is the receiving manifest, so those 9 are dead too, while Startup step 4 tells the model to read them. Every key the dead variants require is already declared by the receiving subroutine or carried as a work-item field.

## Done-criteria

1. No input variant in the four skills is keyed on `subroutines` or `target`, and the `dev-lens-connector` startup step names the subroutine front matter. Proof: the leaf report's `grep -A1 -E "^\s+- when:"` over the four SKILL.md files shows no `subroutines:` or `target:` line (the live `context_loading.targets.subroutines` maps stay); the reviewing seat reads the startup step. (A,C,E)
2. No live producer-consumer binding is lost: every difference between base and head in the binding scan's classes and findings, for the phases whose `skill` or `producer` is one of the four, is a removed dead-variant branch, each named in the leaf report, and no finding is new. The known expected removal: 4 undetermined `design_system_path` entries on the `design-system` phases, from the deleted `design-create-design-system` variant (C). Proof: the leaf report selects those phases with `listAvailableBlueprints()` and `parseAllSelectablePhases()` as the scanner does, records `scanLiveProducerConsumerBindings()` violations, classes, walkFindings, blockedFindings and operatorFindings for them keyed by blueprint, phase, route and input at base and head, and lists the differences. (B,D,E)
3. The four manifests stay valid, the skill shapes stay green, and `dev-build-astro/SKILL.md` stays within its line limit. Proof: the leaf report shows `validateManifestStructure` returning no errors for each of the four skills' registry manifests at head; `bun run skills:scan` and `bun test --isolate ./.claude/hooks/tests/producer-consumer-bindings.test.ts` pass on the leaf's head. (A,B,D)
