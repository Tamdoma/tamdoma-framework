# Worker 2 report — U2 build call sites, blueprints, prepass deletion

Commit: `fb5fe7a587e32c7051e81f8cf8f133a156fe389c` (detached HEAD in worktree h1-from-seo-plan-u2, parent `1935eb39ea`)

## Changed files and reasons

15 files, 48 insertions, 58 deletions.

### Criterion 1 — phases/build-verify.md
`--meta-mapping <meta_mapping_path>` added to the build entry command block with a guidance line ("pass whenever bound"); `meta_mapping_path` moved out of `inputs.optional` into `inputs.variants[].required` for the three website blueprints, matching the `writer_content_path` entry shape.

### Criterion 2 — phases/post-build-gate.md
Frontmatter optional inputs gained `meta_mapping_path`; build entry command block gained the optional flag.

### Criterion 3 — phases/whole-skill-default.md
Phase 15 build entry command block gained `[--meta-mapping <meta_mapping_path>]`. Frontmatter already declared the input with no meta-lookup mention, so no description edit.

### Criterion 4 — phases/content-extraction.md
- Website Lane command block: `[--meta-lookup <output_path>/src/data/shared/meta-lookup.json]` → `[--meta-mapping <meta_mapping_path>]`.
- Deleted: the `meta-lookup.json` pre-pass output bullet; the concurrency-note mention of `meta-lookup.json`; both lookup-override bullets in Step 2 (`data.meta` override + WARN `META_PLAN_OVERRIDE`); the `meta-lookup.json` references in the offer-scoped paths paragraph and in the Execution Model item 1 sentence; the "Meta mapping is also a pre-pass output" paragraph (it described deleted prepass Step 4).
- Judgment call, disclosed: the "Normalize the output route before lookup…" bullet in Step 2 was also deleted. The criteria named only the override and WARN bullets, but the normalize bullet describes lookup mechanics that no longer exist anywhere in the doc, so keeping it would be dead instruction.

### Criterion 5 — prep/derive-page-data.md
Input table row and frontmatter description rewritten: `meta_mapping_path` now binds `--meta-mapping <meta_mapping_path>` verbatim; command block swapped; the "Omit `--meta-lookup`" guidance became "Omit `--meta-mapping` when the input is not bound"; the runner-contract line that said status units halt "naming the missing file" became "naming the missing input" (the file no longer exists).

### Criterion 6 — targeted/apply-change.md, targeted/apply-site-annotations.md
Both gained the `meta_mapping_path` optional input (exact brief wording); both build entry command strings gained `[--meta-mapping <meta_mapping_path>]`. apply-change's guidance sentence now names passing `--meta-mapping` when bound; apply-site-annotations' existing "omit only when its input was unbound" sentence already covers the flag generically.

### Criterion 7 — .claude/workflow/orchestrator/parallel.md
The build entry command block (line ~115) gained `[--meta-mapping <meta-mapping-path>]`, dash placeholder style. Only one build entry command block exists in this file (grep-verified), despite the criterion mentioning two.

### Criterion 8 — _shared/scripts/batch-lane.ts
`SITE_ANNOTATION_INPUT_KEYS` gained `'meta_mapping_path'`. One line, the only script edit.

### Criterion 9 — three website blueprints
All three (`local-business-website`, `national-brand-website`, `ecommerce-website`): `development-build-verify` inputs gained the `meta_mapping_path` binding; `development-page-assembly-finalize` gained a new `inputs:` block with the same binding (it had none). `development-data-extraction-prep` already bound it in all three — verified, not duplicated. `development-page-assembly` and `development-data-extraction` bindings untouched.

### Criterion 10 — prep/shared-data-prepass.md
Step 4 (Meta-Mapping Lookup Generation) deleted whole; `meta_mapping_path` removed from frontmatter optional inputs and the Input table; the offer-scoped meta-lookup sentence clause deleted; the Output section `meta-lookup.json` bullet deleted; the Validation Checklist meta-lookup line deleted; the frontmatter description's "and meta-lookup.json" removed (also adjusted the outputs `shared_datasets` description and the Purpose paragraph, which both listed the lookup). No renumbering — Step 5 keeps its number per the brief; no other "Step 4" reference existed in the file.

### Criterion 11 — prep/compute-content-batch-assignments.md
Deleted: the offer-lane `context_paths` meta-lookup bullet; the four `- [output_path]/src/data/shared/meta-lookup.json` example lines in the manifest YAML; the "A unit whose site produced the meta lookup" bullet; trimmed the `context_paths` intro prose ("the page's composition map and the page's component files", dropping "the shared meta lookup"); Validation Checklist line rewritten so `context_paths` names composition map and component files only.

### Criterion 12 — dev-build-astro/SKILL.md
Line ~386 prepass summary: "(navigation, site chrome, canonical datasets)" — "meta-lookup" dropped.

## Tests run

- `akrogon run-check --name u2-grep-clean -- grep -rn "meta-lookup\|meta_lookup" <all owned paths>` → pass: `check u2-grep-clean: 0 …/check-u2-grep-clean-1795619211264-2675390.log` (criterion 13, first half)
- `akrogon run-check --name u2-grep-ce -- grep -n "META_PLAN_OVERRIDE\|meta-lookup" content-extraction.md` → pass: `check u2-grep-ce: 0 …/check-u2-grep-ce-1795619241173-2679640.log` (criterion 13, second half)
- `akrogon run-check --name u2-setup -- bun install --frozen-lockfile --backend=copyfile` → pass: `check u2-setup: 0 …/check-u2-setup-1795619225816-2677051.log` (fresh worktree had no node_modules; required before tests)
- `akrogon run-check --name u2-build-routes-q4 -- bun test --timeout 120000 ./.claude/hooks/tests/build-routes.test.ts -t "Q4"` → pass, 1 pass / 0 fail: `check u2-build-routes-q4: 0 …/check-u2-build-routes-q4-1795619228307-2677710.log` (first attempt failed on missing js-yaml before the install: `check u2-build-routes-q4: 1 …/check-u2-build-routes-q4-1795619221832-2676725.log`)

## Known limitations

- No test covers these docs directly (per the brief); verification is the grep sweeps plus build-routes Q4 above.
- `meta_mapping_path` in `build-verify.md` moved out of `inputs.optional` per the brief's "moves" wording. No blueprint other than the three website blueprints binds it at build-verify anywhere in the repo, so nothing breaks, but a non-blueprint dispatch of build-verify can no longer pass `meta_mapping_path` as a declared optional input.
- `--meta-mapping` is documented at the call sites but the scripts do not implement the flag yet — that is unit 1's scope; these docs are written to the final interface as the brief instructs.

## Unverified criteria

None. All 13 criteria verified by the greps and Q4 above; criteria 1–12 are doc/content edits confirmed in the committed diff.
