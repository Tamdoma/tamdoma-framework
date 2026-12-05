# Plan: flatten-variant-optional

Seat A plan.synthesis, 2026-12-02. Slot A. No operator blockers: no credential is named by the design and `akrogon status` shows no `Missing:` lines. No paid or live model input in any proof; all proofs are local `bun test` invocations, `bun run skills:scan` and a grep. No slow-run leaf: no restart boundaries needed. No sibling-leaf collision: `status-lead-seed` and `small-truth-fixes` are absent from `issues/open/` on this date; the leaf touches no other leaf's named file.

## Decisions

- D1. In `validateManifestStructure` (`.claude/hooks/validation/validate-handoff-schema.ts`), inside the existing `manifest.variants` walk, before the `when`/`required` checks: refuse every key of the variant object other than `when` and `required`, one error per key, message `Malformed manifest at ${skillName}.inputs.variants[${i}]: key '<key>' is not allowed (variant keys are limited to when and required)` or equivalent wording that names the skill, the variant index and the key. Live caller impact is ordering-safe: a manifest carrying such a key today fails at the same handoff admission point where other malformed-manifest errors already surface. Locked by brief criterion 1 and design Q1 b.
- D2. In `checkSubroutineInputShape` (`.claude/hooks/scripts/scan-skill-shape.ts`): delete the `sections.push({ label: variants[i].optional, entries: record.optional })` line and add, per variant, one `subroutine_input_shape` finding per key other than `when` and `required`, message naming `variants[<index>]` and the key, path the subroutine file. `variants[i].required` entries keep their existing shape walk. The finding kind is already `blocking`, so the scan exits 1. Locked by brief criterion 2 and the design's scan section. The validator and scan state the same rule through the type `ManifestVariant` (`when` and `required` only), which is the design's named shared rule; no second copy or agreement test is added because the two implementations carry no shared free-text constant.
- D3. Flatten the 15 manifests by hand edits (no migration script; the set is fixed and small, and merges need judgment per entry):
  - Non-duplicate keys move into the manifest's top-level `inputs.optional` verbatim: same key, type and description. These are `deploy_at_planned` (dev-cf-pages-deploy/SKILL.md), `zone_id` (dev-cf-workers-deploy SKILL.md + 3 subroutine manifests), `old_origin`, `url_lists_root`, `approved_redirect_map_path` (test-audit-technical-seo/SKILL.md).
  - Duplicate keys (`target_url` in `scope: setup` variants, `business_schema_type` in `scope: planning` variants, `target_url` in the `redirect-inventory` variant) are deleted, and any scope wording the variant description carries that the top-level description lacks is merged into the top-level description. Where the top-level description already covers the variant wording (`business_schema_type`: top-level already says "Required when scope=planning and business_scope=LOCAL"), the top-level text stays unchanged. Merging judgment for `target_url`: top-level is generic, so the scope words "during preflight" (setup) and the old-site origin scope (redirect-inventory) are appended.
  - A variant left with no `required` after the flatten is removed whole: the `scope: setup` and `scope: redirect-inventory` variants in the 9 test-audit-technical-seo files. All other flattened variants keep their `required` arrays untouched.
- D4. `.claude/hooks/tests/validate-handoff-schema.test.ts`: delete the `JSON.parse(JSON.stringify(variant))` cast and the `variants.optional` collection in `collectInputEntries`, delete `variants.optional` from the `section` type union, and delete every `variants.optional` arm in `requiredOptionalConflicts` and the `skillBuildEnv`/`subroutineBuildEnv` checks. The behavioral coverage of object-input lint and required/optional conflicts is preserved because every flattened key now lives in top-level `optional`, which these walks already read. `EXPECTED_WORKSPACE_ARTIFACT_ROOT_BINDINGS` needs no edit: none of the moved keys carries `path_class: workspace-artifact-root` (verified by parsing all 15 manifests on 2026-12-02: moved keys are `deploy_at_planned` string, `zone_id` string, `target_url` string, `old_origin` string, `url_lists_root` path, `approved_redirect_map_path` path, none with path_class).
- D5. The flipped T50 fixture in `.claude/hooks/tests/scan-skill-shape.test.ts` is the scan refusal proof: one offending variant carrying `optional` beside one clean variant carrying only `when`/`required`; the test asserts exit 1, exactly one `subroutine_input_shape` finding, the message naming `variants[1]` and `optional`, and the path naming `prep/start.md`. The single-finding count is the traced negative control for false-positive refusals on clean variants, not a count over cases where the condition holds.
- D6. No code change in `handoff-resolver.ts`. `allManifestEntries` already lists top-level `optional` and `applyRemainingOverlayInputs` already runs `checkOverlayEntryPath` for each key in that map; the route-less draft uses the SKILL.md manifest through `resolveReceivingManifest` when no route and no manifest override is given. Criterion 4 is proven purely by flattening the manifest plus the new resolver test. Recorded for review: the brief's observable result for criterion 4 is achieved with zero resolver diff, which matches the design's Resolver paragraph.
- D7. `old_origin`, `url_lists_root`, `approved_redirect_map_path` at top level of test-audit-technical-seo/SKILL.md are optional for every scope once flattened, including non-redirect scopes. This is the design's accepted outcome: the flattened flat manifest is the one-way declaration the brief asks for; the `redirect-inventory` route keeps its own subroutine manifest with the keys in its own top-level `optional`, so route dispatch shape is unchanged. No new mechanism re-creates per-scope optionality.
- D8. Verification commands use the repo runner semantics: `bun test --isolate ./<path>` per file (the `./` prefix is required — learnings 2026-09-13/2026-10-03 — and the three files are run in separate invocations, not one multi-file command, per lesson 2026-10-17's shared-process env race). No `merge_checks` or whole-suite requirement is added: the brief names no whole run, so `hooks:selftest` is not a leaf proof.
- D9. Doc impact: no agent or human doc is affected. `.claude/workflow/orchestrator/input-manifest.md` already documents variants as `when` + `required` only (verified 2026-12-02); no kit doc in the three skills references `variants[].optional` as a declaration surface (grep of `.claude/skills/{test-audit-technical-seo,dev-cf-workers-deploy,dev-cf-pages-deploy}/kit` hits only recordings and report templates); moved keys are not removed, so the 2026-09-13 stale-kit-docs lesson does not apply. Implementation report must still record one line for each moved key's destination so review can check the flatten.

## Read-first paths

- `.claude/hooks/validation/validate-handoff-schema.ts` — `validateManifestStructure` variants loop (~line 487-560).
- `.claude/hooks/scripts/scan-skill-shape.ts` — `checkSubroutineInputShape` (~line 580-625) and `FINDING_CLASSIFICATION` (subroutine_input_shape is blocking).
- `.claude/hooks/infrastructure/handoff-resolver.ts` — `allManifestEntries` (~line 175), `checkOverlayEntryPath` (~line 860), `applyRemainingOverlayInputs` (~line 1109), `resolveReceivingManifest` use (~line 1210).
- `.claude/hooks/types/contracts.ts` — `ManifestVariant` (the shared rule statement).
- `.claude/skills/test-audit-technical-seo/SKILL.md` — the eight variants; `.claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md` — the route manifest with the keys already top-level.
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — `collectInputEntries` (~line 1670-1720), `input-manifest-vocabulary` describe, `LEAF_DECLARED_INPUTS` (~line 4200).
- `learnings/LESSONS.md` 2026-09-13 manifest-variant-optional-undermodelled line — the lesson this leaf retires the mechanism of; the leaf does not touch the line.

## Interfaces

No new interfaces. `validateManifestStructure`, `checkSubroutineInputShape`, `draft` signatures unchanged. `ManifestVariant` unchanged.

## Waves

Two waves. Wave 2's units share no files with each other and are parallel-safe; wave 1 must land first because the validator refusal (U2) would fail the live-manifest scans in `validate-handoff-schema.test.ts` and the scan refusal (U3) would fail `T-LIVE`/`skills:scan` while unflattened manifests still carry `variants[].optional`.

### Wave 1

U1 — Flatten the 15 manifests.
Owns:
- `.claude/skills/dev-cf-pages-deploy/SKILL.md`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/resolve-deploy-target.md`
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md`
- `.claude/skills/dev-cf-workers-deploy/subroutines/validation/preflight.md`
- `.claude/skills/test-audit-technical-seo/SKILL.md`
- `.claude/skills/test-audit-technical-seo/subroutines/planning/{ecommerce-meta-tag-generation,ecommerce-schema-recommendation,meta-tag-generation,national-meta-tag-generation,national-schema-recommendation,schema-recommendation}.md`
- `.claude/skills/test-audit-technical-seo/subroutines/validation/{content-cluster-validation,ecommerce-seo-validation,security-audit}.md`
No shared test resource (edits are declarative YAML; proofs read the files). Depends on: nothing. Criteria served: 3, 4.

### Wave 2

U2 — Validator refusal. Owns `.claude/hooks/validation/validate-handoff-schema.ts` and `.claude/hooks/tests/validate-handoff-schema.test.ts` (the cast/`variants.optional` branch removal of D4). Depends on U1 (T-LIVE-equivalent live scans must pass). Criteria served: 1, 5 (handoff-schema part).

U3 — Scan refusal. Owns `.claude/hooks/scripts/scan-skill-shape.ts` and `.claude/hooks/tests/scan-skill-shape.test.ts` (T50 flip already committed at plan time; U3 implements the refusal). Depends on U1 (T-LIVE must stay green). Criteria served: 2, 5 (scan part).

U2 and U3 own disjoint paths, share no test resource, and depend only on U1: they share wave 2. Wave 1 holds one unit and wave 2 holds two, so the run is not serial-solo: implement-issue's normal wave rule applies (wave 2 at most 3 units, here 2).

## Criterion proofs and verification

Proof commands run through `akrogon run-check --name <label> -- <cmd>`. All sizes: seconds-to-minutes. Rerun trigger for all: any change to the exercised file; no model or outside stage exists, so the recorded-output rule does not apply and no paid call exists in this leaf.

### Criterion 1 — validator refuses disallowed variant keys

- Tests (written and committed red at plan.synthesis, 2026-12-02): `manifest-variant-key-refusal > variant holding optional is refused naming skill, variant index and key` and `manifest-variant-key-refusal > variant holding a key other than when and required is refused at its own index` in `.claude/hooks/tests/validate-handoff-schema.test.ts`.
- Proof command: `bun test --isolate -t "variant holding" ./.claude/hooks/tests/validate-handoff-schema.test.ts` (filtered run for the criterion; the whole-file run is criterion 5's proof).
- Red evidence at planning: `check c1-variant-key-refusal-red: 1` — both tests fail with `Variant optional must be refused, errors: []` and `Variant stray key must be refused, errors: []`, i.e. the base validator accepts every stray key. Log: implementation/check-c1-variant-key-refusal-red-1796223837377-2772238.log.
- Observation mapping: the real boundary is `validateManifestStructure`, the exact function the handoff admission path runs; before-state errors `[]` vs after-state refusal error naming skill/index/key; the product failure it catches is a manifest declaring `variants[].optional` (or any stray key) passing admission silently — the brief's observable result.
- Traced conditions (decision D1 vs the criterion's conditions):
  - "any key other than when and required": covered by two cases — `optional` (the key the brief names) at variants[0] and `notes` (an arbitrary stray key) at variants[1]; the second case pins the index naming so a message that hardcodes index 0 or omits the index fails. Both shown red at planning (the refusal is absent on the base, which is the violation itself; no temporary edit is needed because the defect is the missing refusal — the red output records errors `[]`).
  - "naming the skill, the variant index and the key": each case asserts all three substrings; a refusal that drops any one fails the case.
  - No freshness/retry/between condition exists in the criterion.
- Clean-pass condition: a variant holding only `when`+`required` must not be refused — covered by variants[0] of the second case being clean while only variants[1] errors; the assertion set is over exact error contents.

### Criterion 2 — scan refuses disallowed variant keys in subroutine manifests

- Test (written and committed red at plan.synthesis): `T50 subroutine variant holding optional is refused naming variants[1] and optional` in `.claude/hooks/tests/scan-skill-shape.test.ts` — the flipped fixture the brief (C) names.
- Proof command: `bun test --isolate -t "T50" ./.claude/hooks/tests/scan-skill-shape.test.ts` (filtered run; whole-file run is criterion 5).
- Red evidence at planning: `check c2-scan-variant-opt-red: 1` — exit code 0 where 1 is expected; the base scan reads `variants[].optional` as a valid section and reports nothing. Log: implementation/check-c2-scan-variant-opt-red-1796223842433-2772693.log.
- Observation mapping: the real boundary is `scanRepo`/`toExitCode` on a fixture subroutine manifest; before-state exit 0 vs after-state exit 1 with the finding; catches subroutine manifests declaring extra variant keys passing the repo scan.
- Traced conditions (D2):
  - "refuses the same keys instead of reading variants[i].optional": the fixture's offending variant holds `optional`; refusal of arbitrary keys is the same key-set loop as D1's (traced reason: the scan walk iterates `Object.keys` filtering `when`/`required`, so the key identity cannot change the outcome — the covered `optional` case exercises the only branch that emits findings). Recorded as traced reason rather than a second fixture because the loop has one refusal path for all keys.
  - "naming the file and the key": assertions on `findings[0].path` and the `optional` substring.
  - False-positive control: clean variants[0] with only `when`/`required` beside the offending one, `findings.length === 1` pins that clean variants earn no finding.
  - Blocking behavior: `subroutine_input_shape` is classified `blocking` in `FINDING_CLASSIFICATION`, so exit 1 is the scan's own refusal path; the exit-1 assertion is the proof.

### Criterion 3 — no live manifest holds a disallowed variant key; scan green; moved entries keep name/type/description

- Proof 1: `bun run skills:scan` exits 0 on the repo (covers subroutine manifests: the flattened files plus every other subroutine; after U3 lands, any variant key residue in a subroutine is blocking). This command exists at base (`package.json` script, runs the scanner directly).
- Proof 2 (grep covering the three SKILL.md files, recorded verbatim in the implementation report): `grep -rn -E "^      optional:" .claude/skills/dev-cf-pages-deploy/SKILL.md .claude/skills/dev-cf-workers-deploy/SKILL.md .claude/skills/test-audit-technical-seo/SKILL.md` returns nothing at head. The 6-space indent matches the variant-key column in all three files today; the report records the command output verbatim (lesson 2026-09-28: quoted grep commands are re-run verbatim; this one is a plain literal grep with `-E` and no alternation). Additionally the whole-file run of `validate-handoff-schema.test.ts` (criterion 5) exercises `validateManifestStructure` over every live SKILL.md manifest inside `input-manifest-vocabulary`, which after D1 refuses stray variant keys — the behavioral net; the grep is the brief-named evidence form.
- Proof 3 (name/type/description preservation): implementation-time YAML comparison of base vs head for the 15 files, run as a one-off comparison command recorded in the implementation report: for each moved key the head top-level entry carries the same key, type and (for non-duplicate keys) identical description string as the base variant entry; for deleted duplicate keys the merged scope wording is visible in the top-level description or the report records why the existing top-level wording already covers it. This is report evidence, not a kept test: the flatten is a one-time migration, so a permanent test comparing against base would be a hand-copied fixture of transient state.
- Size: seconds. Failure caught: flatten that drops, renames, retypes or rewords entries beyond the merge rule.

### Criterion 4 — route-less overlay traversal refusal

- Tests (written and committed red at plan.synthesis): two cases in `.claude/hooks/tests/handoff-resolver.test.ts`, `test-audit-technical-seo route-less handoff refuses traversal overlay url_lists_root with invalid_overlay_path_security` and the same for `approved_redirect_map_path`, both carrying `scope: 'redirect-inventory'`, no route, overlay value `../outside/escape`, asserting status `AMBIGUOUS`, field reason `invalid_overlay_path_security`, and the value absent from the draft.
- Proof command: `bun test --isolate -t "route-less handoff refuses" ./.claude/hooks/tests/handoff-resolver.test.ts` (filtered run; whole-file run is criterion 5).
- Red evidence at planning: `check c4-routeless-overlay-red: 1` — both cases report status `MISSING` (the traversal value is copied unchecked into the draft because the keys are absent from `allManifestEntries` on the base manifest), which the brief's B probe predicted (no refusal on the base). Log: implementation/check-c4-routeless-overlay-red-1796223845757-2773008.log.
- Observation mapping: the real boundary is `draft` end-to-end through the real SKILL.md manifest resolution (`resolveReceivingManifest` with no route) — not a mocked manifest; before-state copies the traversal value vs after-state `AMBIGUOUS` + `invalid_overlay_path_security` + no copy; catches a route-less handoff smuggling path inputs past `validatePathSecurity` through undeclared keys.
- Traced conditions (D3/D6):
  - "carrying url_lists_root or approved_redirect_map_path": both keys have one case each; the keys are independent entries in the manifest and either could be dropped or mistyped by the flatten independently.
  - "the same way the redirect-inventory route refuses it today": the same refusal path (`checkOverlayEntryPath` → `addOverlayPathSecurityAmbiguity`) is asserted by identical reason strings; no separate route case is added because today's route behavior is pre-existing covered behavior (the design notes the subroutine manifest already declares the keys top-level, so the route is inside `allManifestEntries` on the base — the mechanism is one code path, and a parity case would assert nothing the two red-first cases do not).
  - "so the resolver uses the SKILL.md manifest": no `manifest` override and no route are passed; if resolution ever stopped reading the SKILL.md manifest the keys would again be absent from the entries map and the test goes red.
  - No freshness/retry/between condition exists in the criterion.

### Criterion 5 — existing tests pass with branches and cast removed

- Proof commands (whole files, separate invocations):
  - `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts`
  - `bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts`
  - `bun test --isolate ./.claude/hooks/tests/scan-skill-shape.test.ts`
- Observation mapping: these are the three files the brief names; pass at head after D4/D5 edits and the flatten. Failure caught: behavioral regressions in object-input lint, required/optional conflict detection, vocabulary scans, LEAF_DECLARED_INPUTS pins, resolver behavior and scan fixture suite. Note: `validate-handoff-schema.test.ts` is excluded from `hooks:selftest` (`--path-ignore-patterns`), so the whole-file direct invocation is the authoritative proof; the brief names these test files, and this proof adds no `merge_checks` requirement.
- Size: minutes for the two large files, seconds for the scan file.
- Hygiene (not a criterion): `bun run hooks:typecheck` passes at head — the D4 removals touch typed unions. Base state verified at planning: `check plan-typecheck: 0`.

## Tests committed at plan.synthesis

One commit on the leaf branch before any product code, carrying `Test-Change:` trailers for each touched test file:
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — the two `manifest-variant-key-refusal` cases (criterion 1).
- `.claude/hooks/tests/scan-skill-shape.test.ts` — the flipped T50 case (criterion 2).
- `.claude/hooks/tests/handoff-resolver.test.ts` — the two route-less overlay cases (criterion 4).

Intended reds are recorded above and are never compared at plan.synthesis. The cast removal and branch deletion of D4 are implementation work (they require the flatten to keep the file meaningful), not part of the red-test commit.

## Notes for review

- Brief/design agreement check: no conflict found; brief item (C) marks and the design's B/C markers are consistent with the proofs above.
- Open limitation preserved: `activeVariantInputs`/`activeManifestEntries` in validate-handoff-schema.ts have no production caller (design records this for the operator); this leaf does not touch them. Top-level `required_in_production_mode` and `embed_as` remain under-modeled in `contracts.ts` per the kept 2026-09-13 lesson; this leaf does not touch that line either.
- Deviation risk to watch in implementation: YAML anchors or comments inside the flattened frontmatter blocks must survive the edit; implementation diffs are per-file and small.

## Implementation notes

(none yet)
