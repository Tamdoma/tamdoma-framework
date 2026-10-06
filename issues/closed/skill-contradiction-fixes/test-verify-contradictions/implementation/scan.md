# U1 scan — .claude/skills/test-verify/ contradiction/stale/wrong-fact candidates

Surface scanned: SKILL.md, all 15 subroutines/verify/*.md, schemas/redirect-coverage-report.schema.json, kit/fixtures/**/case.json (19 dirs), comments/docstrings in scripts/*.{ts,js} and test/*.ts. Evidence surfaces: gate-repairs.ts, inject-context.ts/context-build.ts, operator-invariants.ts, verify-h1-meta-content.js, meta-slice lib, mockup/render/image coverage libs, validate-handoff-schema.ts + tests, blueprints (local-business, journey-strategy-audit, technical-seo-fix), extension.yaml, sanctions-register/index.js, common-boilerplate.md, skill-shape-contract.md, compute-{content-}batch-assignments.md.

Note: brief/plan say "16 specs"; the directory holds 15 subroutine files. Treated as a count slip in the brief (the named surface still covers every file present), not a material surface change — flagged for review.

Evidence runs (all at base e612d10 worktree, read-only):
- `bun .claude/skills/test-verify/scripts/verify-spec-contracts.ts` → all checks passed
- `bun .claude/skills/test-verify/scripts/verify-invariant-adherence-fixtures.ts` → 7 passed
- `bun .claude/skills/test-verify/scripts/verify-proper-noun-consistency-fixtures.ts` → 8 passed
- `bun .claude/skills/test-verify/scripts/verify-report-coverage-fixtures.ts` → all checks passed
- `bun run test:meta-content-coverage` → 30 pass / cases pass
- `bun run test:redirect-continuity` → tsc clean + 26 fixtures passed

---

## True rows

### R1 (previous_phase_handoff_path: optional vs required)
- side A: "optional: - key: previous_phase_handoff_path" — .claude/skills/test-verify/SKILL.md:26-27; Step 0 "Extract `handoff.inputs.previous_phase_handoff_path` when present" — SKILL.md:162; spec bodies use it conditionally, e.g. "when needed for upstream render inputs" — subroutines/verify/meta-content-coverage.md:43
- side B: "required: - key: previous_phase_handoff_path" — subroutines/verify/meta-content-coverage.md:9 (same in content-writing-coverage.md:9, css-output-coverage.md:9, nav-render-coverage.md:9, proper-noun-consistency.md:9, report-coverage.md:9)
- class: true
- evidence: validate-handoff-schema.ts:1197-1210 (resolveEffectiveInputManifest unions subroutine manifests) + :886-888 (missing required → error); pin test validate-handoff-schema.test.ts:4600-4606 ("writing route union contains both entries required keys" expects previous_phase_handoff_path required) and the leaf-manifest table at :4521-4532 listing it required for six verify entries
- pinned: yes (validate-handoff-schema.test.ts:4600-4606, :4521-4532 name the manifest keys; SKILL.md wording unpinned)
- scope: in-skill (both sides inside the skill; validator tests are evidence only)
- notes: SKILL.md optional list vs six subroutine required entries cannot both hold; the validator enforces required. Judge still picks the side; evidence shows which side is pinned.

### R2 (unsupported recipe kind: HALT vs FAIL)
- side A: "Any other `verify_recipe.kind` must hard-fail with `HALT: INV_UNSUPPORTED_RECIPE_KIND: <value>`" — subroutines/verify/invariant-adherence.md:43
- side B: "FAIL if any referenced declaration is missing, uses an unsupported recipe kind, or fails its recipe check" — subroutines/verify/invariant-adherence.md:49; corpus case "unsupported recipe kind fails" expects "expect": "FAIL", "expect_code": "INV_UNSUPPORTED_RECIPE_KIND" — kit/fixtures/invariant-adherence/unsupported-recipe/case.json:18-20
- class: true
- evidence: verify-invariant-adherence-fixtures.ts:97 returns verdict FAIL with a HALT-prefixed citation; run output "[PASS] unsupported recipe kind fails". Same-file lines 43 vs 49 disagree (halt vs fail outcome); the corpus pins FAIL.
- pinned: partial — the code string INV_UNSUPPORTED_RECIPE_KIND is pinned by verify-spec-contracts.ts:217; the HALT-vs-FAIL verdict is pinned only by the corpus case
- scope: in-skill
- notes: also compare SKILL.md epilogue: a halt verdict writes neither findings.json nor repairs.json (SKILL.md:233), so HALT vs FAIL changes epilogue behavior.

### R3 (SANCTIONS_REGISTER_INVALID: "fail the verification" vs verdict halt)
- side A: "When the resolver exits 2 (`SANCTIONS_REGISTER_INVALID`), fail the verification and record the stderr detail." — SKILL.md:189
- side B: "Verdict `halt` (any `HALT:` outcome, including `SANCTIONS_REGISTER_INVALID`): write neither file and skip emit; a prior `repairs.json` stays untouched." — SKILL.md:233
- class: true
- evidence: gate-repairs.ts emit treats verdict "halt" as HALT_NOOP with no write; a "fail" verdict requires findings.json and emit. The two SKILL.md lines describe different epilogue outcomes for the same event.
- pinned: no
- scope: in-skill (same-file internal contradiction; gate-repairs.ts is evidence only)
- notes: "fail the verification" could be charitably read as "halt", but the epilogue names SANCTIONS_REGISTER_INVALID a halt-verdict trigger while Step 3 calls it a failed verification; a fail verdict would write findings.json, a halt writes neither.

## Seed candidates (a side sits outside .claude/skills/test-verify/)

### S1 (content-extraction manifest fallback path)
- side A: "else derive `<inputs.output_path>/manifest.yaml` (prep/compute-content-batch-assignments Step 4.5 writes it to `output_path`)" — subroutines/verify/content-extraction-coverage.md:61
- side B: "manifest.yaml writes to the same .spec context directory as _content-batch-assignments.yaml ... beside the staged candidate, not output_path ... When offer_slug is absent ... manifest.yaml writes to output_path" — .claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md:73-75
- class: true
- evidence: producer Step 4.5 makes the location conditional on offer_slug; the spec claims the unconditional output_path derivation. In-skill fix would drop or qualify the parenthetical.
- pinned: no
- scope: seed (side outside skill: .claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md)

### S2 (substrate-coverage declares a repairs output that can never be written)
- side A: "outputs: - key: repairs ... Repairs envelope at dirname(outputs.log_path)/repairs.json" — subroutines/verify/substrate-coverage.md:14-16
- side B: epilogue "Applies only when handoff.phase names a repairs gate — a key in the adapter route table (ROUTE_KINDS)" — SKILL.md:212; ROUTE_KINDS has no key the substrate phase matches — .claude/skills/_shared/scripts/gate-repairs.ts:13-21; the dispatching phase r0-substrate-verify has no repairs_with — .claude/workspaces/strategy/blueprints/journey-strategy-audit.md:40-42
- class: true
- evidence: ROUTE_KINDS keys are content-writing-verify, content-quality-check, content-verify, development-foundation-verify, development-render-verify, mockups-impeccable-audit, composition-maps-impeccable-audit; r0-substrate-verify is absent and the blueprint carries no repairs_with, so emit never runs for this subroutine. checkDoc also refuses emit on any route not in ROUTE_KINDS.
- pinned: no
- scope: seed (sides outside skill: gate-repairs.ts, journey-strategy-audit.md)
- notes: consistent siblings (css-output, invariant-adherence, mockup, remediation, report) carry no outputs.repairs declaration; substrate is the odd one out on a route that is never a gate.

### S3 (report-coverage spec vs blueprint-claimed verification surface)
- side A: "Read the rendered Journey Strategy report coverage slice for sections 3, 4, 11, and 15" — subroutines/verify/report-coverage.md:40 (whole spec is WHO/social-layer parity only)
- side B: "report-coverage verifies [§9 FCB grid, §10 market & chasm] against source parts... a named field is absent (fcb_quadrant_occupants ... fcb_honesty_label; diffusion_category_stage ... diffusion_honesty_label); the rendered quadrant, chasm placement, bridge mechanism, or locale/segment sequence drifts..." — .claude/workspaces/strategy/blueprints/journey-strategy-audit.md:247
- class: true
- evidence: the spec contains no fcb_*, diffusion_*, §9 or §10 check; corpus fixtures cover only the WHO gate (kit/fixtures/report-coverage/*). Blueprint scope is a reference-only side.
- pinned: partial — the spec's census line and gate are pinned by verify-spec-contracts.ts:26-33; the missing-checks claim is unpinned blueprint prose
- scope: seed (side outside skill: .claude/workspaces/strategy/blueprints/journey-strategy-audit.md)

### S4 (mockup coverage unit: paragraph vs sentence)
- side A: "PASS only if every non-skipped writer paragraph appears in every paired mockup HTML file" / "surface=every non-skipped writer paragraph" — subroutines/verify/mockup-content-coverage.md:44,50
- side B: "Split each block into sentences ... Sentences are the comparison unit on both sides" / "PASS only when every non-skipped writer sentence is contained in every paired mockup corpus" — .claude/skills/_shared/libraries/mockup-paragraph-coverage/INDEX.md:38,42
- class: true
- evidence: run-coverage splits on (?<=[.!?])\s+ per INDEX step 5; a writer paragraph can pass when all sentences appear non-contiguously — "paragraph appears" is not what the runner checks.
- pinned: no
- scope: seed (side outside skill: _shared/libraries/mockup-paragraph-coverage/INDEX.md + run-coverage.ts)

### S5 (boilerplate: "A phase without route: resolves the default route")
- side A: "Route resolution order: handoff.route ..., then the blueprint phase's route: key, then default. ... A phase without `route:` resolves the `default` route." — .claude/skills/_shared/common-boilerplate.md:86,92
- side B: "A blueprint phase on a skill with a `routes:` map that omits `route:` is refused; no `default` fallback exists." — .claude/workflow/skill-shape-contract.md:88; enforced by context-build.ts:143-144 ("declares no route; add route: to the phase") and validate-handoff-schema.ts:1392-1393 ("phase-route-required")
- class: true
- evidence: two independent code pins plus the canonical contract doc all refuse missing route.
- pinned: yes (context-build.ts:144 and validate-handoff-schema.ts:1393 raise on the missing-route case the boilerplate claims resolves default)
- scope: seed (both sides outside the skill; SKILL.md defers to the boilerplate anchors so the false claim reaches test-verify readers)

## Look-alikes

### L1 (redirect-continuity frontmatter name)
- side A: "name: verify/redirect-continuity" — subroutines/verify/redirect-continuity.md:2
- side B: "name: render-coverage" (bare leaf name in all 14 siblings) — subroutines/verify/render-coverage.md:2
- class: look-alike
- evidence: subroutine-registry.ts resolves ids from path segments and never reads fm.name; context-build.ts locates files by route token. No consumer of the name field found.
- pinned: no
- scope: in-skill
- notes: cosmetic inconsistency, no consumer either way.

### L2 (skill-level vs subroutine-level dist key names)
- side A: "dist_root" input — SKILL.md:39 and redirect-continuity.md:22
- side B: "dist_path" used in meta-content-coverage.md:71 and css-output-coverage.md
- class: look-alike; evidence: redirect-continuity.ts takes --dist-root while meta/css specs read producer-side dist_path; different inputs, not the same field renamed.
- pinned: no
- scope: in-skill

### L3 (image-coverage bare-path invocation)
- side A: "Run `.claude/skills/_shared/libraries/image-slot-coverage/scripts/run-coverage.ts --handoff ...`" — image-coverage.md:50
- side B: "bun .claude/.../run-coverage.ts" — render-coverage.md:45; "bun run .claude/..." — mockup-content-coverage.md:41
- class: look-alike; evidence: runner carries #!/usr/bin/env bun (run-coverage.ts:1) though mode is 644; agent-executed instructions tolerate interpreter omission. Style variance only.
- pinned: no
- scope: in-skill wording (runner side outside skill)

### L4 (catalog key inputs vs manifest placement)
- side A: "key inputs: phase_handoff_path, operator_invariant_refs" — SKILL.md:269
- side B: operator_invariant_refs is a top-level handoff field, not an inputs key — handoff-schema.md:76; validate-handoff-schema.ts:1091 reads h.operator_invariant_refs
- class: look-alike; evidence: catalog key-inputs column is advisory; the same table lists proper_noun_evidence_path which IS an inputs key.
- pinned: no
- scope: seed (validator side outside skill)

### L5 (substrate-coverage coverage_basis surface placeholders)
- side A: "surface=<slots, quoted claims, figures, ...>" — substrate-coverage.md:46
- side B: concrete surfaces in all 14 siblings, e.g. report-coverage.md:56
- class: look-alike; evidence: still names the searched surface and matches the SKILL.md template shape; odd, not contradictory.
- pinned: no
- scope: in-skill

### L6 (component-coverage unconditional kind: unmappable)
- side A: every FAIL finding "kind: unmappable" — component-coverage.md:65
- side B: emit prints UNMAPPABLE_FINDING and writes nothing — gate-repairs.ts:48, SKILL.md:241
- class: look-alike; evidence: intentional fail-closed design per spec text (component files are not extraction-batch units); consistent with emit semantics.
- pinned: no
- scope: seed (emit side outside skill)

### L7 (invariant-adherence missing-declaration FAIL has no spec code)
- side A: "FAIL if any referenced declaration is missing" — invariant-adherence.md:49 (no code named)
- side B: runner emits INV_DECLARATION_NOT_FOUND — verify-invariant-adherence-fixtures.ts:63, pinned by kit/fixtures/invariant-adherence/missing-declaration/case.json
- class: look-alike; evidence: the spec declares no FAIL code list for this subroutine; the runner adds granularity without conflicting.
- pinned: no
- scope: in-skill spec vs in-repo runner

## Unsure

### U1 (image-coverage optional inputs absent from manifests)
- side A: "optional `known_external_allowlist` / `approved_image_sources` / `local_provenance_exceptions`" — image-coverage.md:44-47
- side B: neither SKILL.md optional manifest (SKILL.md:26-45) nor the subroutine frontmatter (image-coverage.md:9-30) declares these keys
- class: unsure
- evidence: image-slot run-coverage reads them from inputs (image-slot-coverage/scripts/lib/handoff.ts TestVerifyInputs); the validator enforces only declared keys, so undeclared optionals pass through to the runner. Whether manifest omission is a defect is a schema-design question.
- pinned: no
- scope: in-skill spec side; runner outside
- notes: decide by whether leaf manifests are meant to declare every consumed input key.

## Checked and cleared (no row)

- META_* code sets, 60/160 caps, noindex filter, meta-mapping glob, both script paths — pinned green by verify-spec-contracts.ts + test:meta-content-coverage.
- artifact-* kinds mirror operator-invariants.ts:33 exactly; INV_UNSUPPORTED_RECIPE_KIND pinned.
- report-coverage: declared `gate: both` reproduces all 4 corpus verdicts; pass-single fixture locks the AND semantics.
- ROUTE_KINDS kinds match spec repairs tables and batch repairs maps (write-batch:35-37, dev-extract-batch:20, dev-assemble-batch:27).
- Sanctions resolver path/flags/exit-2 semantics match sanctions-register/index.js (usage exits 1, INVALID exits 2, JSON {matched}).
- redirect-continuity flags match verify-redirect-continuity.ts args; schema coverage_basis object enforced; produces path matches skill-dependencies.yaml.
- render HALT codes and .page-map.json root location match render-paragraph-coverage; image codes match image-slot INDEX; mockup HALT codes match mockup-paragraph INDEX.
- h1_count counts non-empty normalized H1s (meta-slice/index.js:65), consistent with the spec rule and emitter.
- inject-context --page 1..10 matches PAGE_COUNT=10 (context-pages.ts:8).
- common-boilerplate anchors exist; Step-0-first and ordered-dispatch wording in SKILL.md matches the boilerplate text.
- 16-slot list and names in substrate-coverage check A match input-distillation.md (counting brand+audience OCEAN as two); six diffusion_* fields in check G match audience-concept-substrate.md:76-81; `## Capabilities` + kind/source/date provenance match producer subroutines.
- Catalog table sorted lexicographically; multi-fit values legal; empty purpose/use-when cells violate the boilerplate column requirement descriptively but state no contradictory fact — noted, not a row.
- No stale-fact or wrong-by-math candidates found: no dated claims, no failing computations.
- remediation-coverage script names exist under dev-build-emdash/scripts/; bare `scripts/` prefix resolves inside that skill's convention.
- `bun run` vs `bun` prefixes are equivalent for direct file execution.