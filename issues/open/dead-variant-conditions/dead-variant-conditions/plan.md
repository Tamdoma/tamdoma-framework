# Plan: dead-variant-conditions

Slot A, plan.synthesis. Base `2f1ce72a0d` (AKROGON_BASE). Product surface: front matter of four SKILL.md files plus one prose step in `dev-lens-connector`.

## Decisions

- D1: Delete the 14 `when: {subroutines: ...}` variant blocks — 6 in `write-content`, 7 in `dev-build-astro`, 1 in `design-create-design-system` — and the 9 `when: {target: ...}` variant blocks in `dev-lens-connector`. Every other variant stays: `dev-build-astro` keeps exactly its `when: {blueprint: [...]}` variant; `test-audit-technical-seo` is out of scope (C dissent stands, recorded only).
- D2: Remove keys the deletion empties: `inputs.variants` in `write-content` and `design-create-design-system`; the whole `inputs:` block in `dev-lens-connector` (it holds only an empty `optional:` plus `variants:`). `dev-build-astro` keeps `variants:` (the blueprint variant remains).
- D3: `dev-lens-connector` Startup step 4 becomes "Resolve the per-target required inputs declared in each selected subroutine's own front matter `inputs` for every target that will run. Never invent defaults for missing inputs." — same behavior, new pointer. Steps 1-3 and 5 unchanged.
- D4: No deleted variant's `required` keys are copied into any subroutine front matter. `unit_id` is a work-item field, not a receiver input; every other deleted key is already declared by the receiving subroutine's own `inputs` or a work-item field (D's check at charting).
- D5: The before/after binding record is `scanLiveProducerConsumerBindings()` filtered to phases whose `skill` or whose class/finding `producer` is one of the four, keyed `blueprint|phase|route|key|class-or-code|producer` — the form used in the charting observation. Base record already captured this pass (run `96281139-c97c-469d-b060-df8be42de38e`, check `binding-scan-base`). Expected head diff, measured by a simulated deletion at planning: −4 `classes` (`design_system_path|producer|design-create-design-system` on the `design-system` phase of `website/{local-business-website,national-brand-website,ecommerce-website}` and `landing-pages/advertising-landing-page`), −4 `walkFindings` (the same keys as `PRODUCER_PHASE_AFTER` lane `undetermined`); +0 everywhere. The two active `content_path` `walkFindings`/`operatorFindings` on `mockups-refine`/`design-components` of `landing-pages/advertising-landing-page` are excluded out-of-chart gaps (`EXCLUDED_WALK_GAPS`) and must persist unchanged.
- D6: No new manifest rule on `when` keys (E dissent stands); no credential needed (`akrogon status` shows no `Missing:` lines; `env_names` empty).

## Read-first paths

1. `issues/open/dead-variant-conditions/dead-variant-conditions/{brief,design}.md` (leaf folder).
2. `.claude/skills/{write-content,dev-build-astro,design-create-design-system,dev-lens-connector}/SKILL.md` — front matter `inputs` blocks; `dev-lens-connector` Startup steps at lines ~176-180.
3. `.claude/hooks/validation/validate-handoff-schema.ts` — `validateManifestStructure` (~483), `manifestShapeError` (~1400); `subroutines` rejected (`handoff-subroutines-removed`, `inputs-subroutines-removed`).
4. `.claude/hooks/validation/validate-producer-consumer-bindings.ts` — `scanLiveProducerConsumerBindings` (543), `WalkInputClassification`/`WalkFinding` types (~60-85), `EXCLUDED_WALK_GAPS` (~533).
5. `.claude/hooks/infrastructure/subroutine-registry.ts` — `resolveReceivingManifest` (294): first route entry's `inputs`, else skill manifest.
6. `.claude/hooks/tests/producer-consumer-bindings.test.ts` — live-scan test style and the `createTempProjectRoot` harness.

## Needed interfaces

- `scanLiveProducerConsumerBindings()`, `listAvailableBlueprints()`, `parseAllSelectablePhases()` — scan record and phase→skill map.
- `getSkillByName()`, `getSkillRegistry()` — registry `inputs` manifests (null for `dev-lens-connector` at head).
- `extractFrontmatter`, `isFrontmatterError`, `resolveInRepo` — raw-key presence checks (registry normalizes `inputs: {}` and absent `inputs` both to null; empties must be verified at the raw front-matter boundary).
- `validateManifestStructure(manifest, name)` — criterion-3 no-regression command; takes a manifest object, skip `null`.

## Checklist (waves)

Wave 1 — three units, disjoint owned paths, no shared test resource, no interdependency:

- U1: `.claude/skills/write-content/SKILL.md`, `.claude/skills/design-create-design-system/SKILL.md` — delete variant blocks per D1, drop emptied `variants:` per D2.
- U2: `.claude/skills/dev-build-astro/SKILL.md` — delete the 7 `subroutines` variants per D1, keep the `blueprint` variant (D1). Note: open leaf `redirect-rebuild-route` edits this file — minimal diff only, no rewrap of surrounding lines.
- U3: `.claude/skills/dev-lens-connector/SKILL.md` — delete the 9 `target` variants and the whole `inputs:` block (D2), rewrite Startup step 4 (D3).

The planned tests are committed by the planner on the leaf branch before this wave; implement runs them and edits no test.

Docs: no agent or human doc beyond the four edited SKILL.md files is affected — the deleted text carried no live contract to restate elsewhere.

## Criterion observations and proofs

### C1 — no variant keyed `subroutines`/`target`; startup step names subroutine front matter

- Boundary: the four files' front matter and `dev-lens-connector` prose. Before: 23 dead `when` blocks (listed in design). After: none; `blueprint` variant survives.
- Failure caught: dead enforcement-looking text returns.
- Proof commands:
  - `grep -A1 -E "^\s+- when:" .claude/skills/{write-content,dev-build-astro,design-create-design-system,dev-lens-connector}/SKILL.md` — output contains no `subroutines:` or `target:` line (the live `context_loading.targets.subroutines` maps at `write-content:148`, `dev-build-astro:194`, `design-create-design-system:31` are different keys and stay).
  - committed test `live: the four skills carry no variant keyed on subroutines or target` in `.claude/hooks/tests/producer-consumer-bindings.test.ts` — red at base (23 dead `when` keys + `variants`/`inputs` keys present + 8 dev-build-astro variants).
  - the Startup-step wording is read by the reviewing seat (no mechanical assertion; it is prose instruction, not a literal contract).
- Conditions checked: "variants keyed on other fields stay" → decision D1 could over-delete the `blueprint` variant → case: the committed test asserts dev-build-astro keeps exactly one variant keyed `blueprint`; natural red at base (8 variants). "A key left empty is removed" → D2 could leave `variants:`/`inputs:` shells → case: raw front-matter assertions; natural red at base. Startup-step content → reviewer read; traced reason: no checkable condition, the criterion assigns it to the reviewing seat.
- Size: seconds. Rerun trigger: any edit to the four files; inputs: the four SKILL.md paths; consumers replaying: `handoff-resolver`, `validate-handoff-schema`, `validate-producer-consumer-bindings`, `scan-skill-shape` all re-parse on next run.

### C2 — no live producer-consumer binding lost

- Boundary: `scanLiveProducerConsumerBindings()` over the live registry/blueprints. Before: base record (check `binding-scan-base`, run `96281139-c97c-469d-b060-df8be42de38e` at 2f1ce72a0d). After: same record minus the 8 entries in D5.
- Failure caught: a real binding silently dropped or a new gap introduced by the deletion.
- Proof commands:
  - `akrogon run-check --name binding-scan-head -- bun -e '<the script run for binding-scan-base; it prints the filtered, keyed scan JSON>'` at head; `implementation/report.md` diffs base vs head output and lists every difference — expected: the 8 removals in D5 and nothing else.
  - committed test `live: no undetermined walk finding remains on the four skills' phases` — asserts zero `undetermined`-lane `walkFindings` on relevant phases, zero relevant `blockedFindings`, and zero `design_system_path` classes on `design-system` phases; red at base (4 undetermined findings + 4 classes).
- Conditions checked: "every difference is a removed dead-variant branch and no finding is new" → D1/D2 could remove more than dead branches (e.g. the `blueprint` variant or a required key) → case: the diff record plus the undetermined-lane assertion; the scan is deterministic over the registry and the only registry-affecting change is the front-matter deletion (simulated diff recorded in D5). "The 4 undetermined `design_system_path` entries go" → the class/finding assertions. Traced, not testable alone: "no finding is new" needs the base→head comparison itself — a head-only count cannot express it; the report lists the raw diff for the reviewer.
- Size: seconds each run. Rerun trigger: rebase changing blueprints/registry, or any manifest/route edit. Inputs: skill registry + workspace blueprints; no model stage, no recording.

### C3 — manifests stay valid, skill shapes green, dev-build-astro under its line limit

- Boundary: registry manifest parse + `scan-skill-shape`. Before: valid at base (charting proof, all four `[]`). After: same.
- Failure caught: malformed front matter, shape-rule breakage, or the file growing past its budget (it removes lines, but the check stays the guard).
- Proof commands (all existing runners at AKROGON_BASE):
  - `bun -e "import { getSkillRegistry } from './.claude/hooks/infrastructure/skill-registry'; import { validateManifestStructure } from './.claude/hooks/validation/validate-handoff-schema'; for (const n of ['write-content','dev-build-astro','design-create-design-system','dev-lens-connector']) { const s = getSkillRegistry().skills.find((x) => x.name === n); console.log(n, JSON.stringify(s?.inputs ? validateManifestStructure(s.inputs, n) : [])); }"` — prints `[]` per skill (`dev-lens-connector` prints `[]` for its now-absent manifest).
  - `bun run skills:scan`
  - `bun test --isolate ./.claude/hooks/tests/producer-consumer-bindings.test.ts`
- Conditions checked: "manifests stay valid" is a state condition the command observes directly; a broken deletion is caught by the registry parse itself (malformed YAML → skill dropped → the C1 committed test fails on `getSkillByName` returning undefined). Line-limit condition → `skills:scan` line-budget rule.
- Size: seconds (scan) / seconds-minutes (test file). Rerun trigger: any SKILL.md edit.

## Red-show record

Both new cases fail at base for the missing deletion (natural red — the product state the criterion forbids still exists):

- `check test-manifest-dead-variants: 1` — `live: the four skills carry no variant keyed on subroutines or target` fails on the first `subroutines`-keyed variant it reads (`write-content`), log `check-test-manifest-dead-variants-1795008984939-2904633.log`. Proves C1.
- `check test-scan-dead-variants: 1` — `live: no undetermined walk finding remains on the four skills phases` fails listing the 4 `design_system_path|PRODUCER_PHASE_AFTER|undetermined` findings, log `check-test-scan-dead-variants-1795008985682-2904870.log`. Proves C2.
- Supporting: `check bun-install: 0`, `check hooks-typecheck: 0` on the test edit; `check binding-scan-base: 0` run `96281139-c97c-469d-b060-df8be42de38e` captured the D5 base record.

## Notes for review

- Brief/design agree; no conflict.
- `dev-lens-connector` criterion-2 selection includes classes whose `producer` is one of the four on any phase (e.g. `content_path|producer|write-content`) — those are producer-bindings data for phases whose own skill differs, kept so a dropped producer declaration would also surface.
- Known limitation the brief already names: the two `content_path` active findings on `landing-pages/advertising-landing-page` are `EXCLUDED_WALK_GAPS` out-of-chart gaps; they persist by design and are not this leaf's removal.
