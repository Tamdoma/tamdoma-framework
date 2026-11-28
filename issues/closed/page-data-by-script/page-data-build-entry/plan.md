# Plan: page-data-build-entry

## Goal

One build entry command owns every framework build: media publish, then full page-data derivation, then the CSP policy compile, then `astro build`. Nothing outside extraction and derivation ever writes page data again. A writer page change (or composition, assignment manifest, forms.yaml, analytics config change) shows up in the build because derivation runs at build time from those inputs, not because some finalize step rewrote JSON afterwards.

Source of truth chain, restated as the test of correctness: writer page or spec -> composition -> derivation -> page data -> sections -> rendered HTML. Any step that writes `src/data/**` outside extraction/derivation is a defect this leaf removes.

## Committed context (already verified on this worktree, main @ 7a69026d41)

- `extract-template-family.ts` (`.claude/skills/dev-build-astro/scripts/`): required flags `--family --members --writer-manifest --writer` (line 149); `--kind secondary|status` XOR `--composition` (154-160); status needs `--meta-lookup` (163); write mode needs `--out --site-media-map --component-map` (166-169). `--check` is a bare flag that reads committed files only and prints `DERIVED`/`EXTRACTED`/`PAGE_DATA_MISFIT`. There is no all-sets orchestrator; callers loop per unit set (`prep/derive-page-data.md` shows the shape with a hardcoded `services` example). The per-set engine does not change; derive-once/then-check spine stages 6/7 already consume it (composition-spine.test.ts lines 2155-2161).
- `family-membership.ts check` (`.claude/skills/_shared/scripts/`): prints `{families: Record<stem, unitId[]>, custom: string[], secondary: string[], status: string[]}` on stdout, exit 0; template keys are `templates/<stem>.json` file stems; custom claims are `custom/<slug>.json` (slug field wins, else basename). Status units are route-derived through `status-kind.js`. This is the membership input the runner consumes.
- Media publish (`site-media-publisher.ts publish`): exit-0 requires the committed map to byte-match a recompute of its inputs (`SITE_MEDIA_MAP_STALE` otherwise), copies derivative bytes into `public/media/`, rewrites identity strings in existing `src/data/**/*.json` (lines 875-884: visits every json under src/data), and records `.published.json`. It must run before derivation so derivation builds on rewritten identity rows.
- CSP compile is today inline prose in `build-verify.md` lines 133-143 (pre-build step on both page-assembly-finalize and build-verify routes); the script `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts --project <path> [--analytics] [--forms] [--embed]...` already exists unchanged (no `compile` subcommand; it writes `public/_headers` and `csp-policy.json` under the project).
- `build-verify.md` Step 1 runs `(cd <project-path> && npm run build)`; `whole-skill-default.md` Step 7, `post-build-gate.md` commands block, and `.claude/workflow/orchestrator/parallel.md` rewrite-lane step 5 each run their own build. `rebuild.md` runs `npm run build` and is deliberately not touched (deploy freshness lane, no writer inputs).
- Deploy skills (`dev-cf-workers-deploy/prep/emit-deploy-config.md`, `resolve-deploy-target.md`, `validation/preflight.md`) reference `astro build` only as the resolution target of a project's package script; handover docs carry no build invocation. Neither becomes a build call site of the entry; rebuild stays as the build phase for already-built trees.
- Astro behavioral test harness exists: `build-routes.test.ts` symlinks the repo `node_modules` into a scratch project and runs real `astro build` (~tens of seconds, tests carry 300s timeouts). `composition-spine.test.ts` `spineBuild()` (line 2091) caches one real build of the buffalo stage-11 scaffold. `site-media-publisher.test.ts` builds real spec roots with `sharp`-generated rasters (`makeSpecRoot`, `PoolPhoto`) - copy that recipe for fixture media. `pass-image-fold` (`.claude/skills/dev-build-astro/test/extract-template-family-fixtures/`) is the minimal derivation fixture shape: compositions + assignment-manifest + site-media-map + writer pages + expected JSON.
- `offer-data-extraction-prep` and the whole offer lane keep their contracts byte-identical; all offer paths stay excluded from every edit.
- `hooks:selftest` excludes `validate-handoff-schema.test.ts` (package.json line 14); it runs standalone. `run-spine-tests.ts` assembles the heavier suite.
- Spine testing config (`spine-testing.json` hooks.selftest_skips) already lists the integration and proof suites; a new behavioral test file that spawns real astro builds belongs there or it will slow every `hooks:verify`.

## Decisions

### D1 - The build entry command

New script `.claude/skills/dev-build-astro/scripts/build-entry.ts`. Canonical invocation written into the route docs:

```bash
bun .claude/skills/dev-build-astro/scripts/build-entry.ts \
  --project <output_path>/<project_name> \
  --writer-content <writer_content_path> \
  --compositions <composition_maps_path> \
  [--component-map <path>] [--site-media-map <path>] [--meta-lookup <path>] \
  [--analytics <path>] [--forms <path>] [--embed <note.json>]... \
  [--image-slots <path>] [--design-system <path>] [--spec-root <path>]
```

Behavior, in strict order, each step aborting the chain non-zero on failure:

1. **Media publish**: spawn `site-media-publisher.ts publish --project-path <project> --spec-root <spec-root> --compositions <compositions> [--design-system] --map-path <project>/public/site-media-map.json`. `--spec-root` defaults to the nearest ancestor of `--project` containing `.spec/`; halt `INVALID_INPUT: spec-root` when none is found. Publish runs on every website-lane build, even with an empty media pool, because it is the committed-map byte gate. Skip publish only when `--offer-slug` is passed (offer lane, out of scope).
2. **Derivation**: spawn the new runner `derive-page-data.ts` (D2). Skipped when `--offer-slug` is passed; otherwise `--writer-content` and `--compositions` are required and their absence halts `INVALID_INPUT` naming the missing input. Derivation failure (extract non-zero, membership errors, misfit output) fails the build entry before any `astro build` runs.
3. **CSP compile**: spawn `_shared/libraries/csp/scripts/write-policy.ts --project <project>` passing `--analytics`/`--forms`/`--embed` only when bound. Unchanged semantics, moved verbatim out of the `build-verify.md` pre-build prose.
4. **Build**: spawn `npm run build` with cwd `<project>`. Non-zero exit fails the entry with the astro output in stderr.

No state files, no caching, no skip detection beyond what publish and extract already implement. The entry is a chain, not a planner.

### D2 - The derivation runner

New script `.claude/skills/dev-build-astro/scripts/derive-page-data.ts`. It owns the loop prep/derive-page-data.md performs by hand today:

1. Run `family-membership.ts check --compositions <compositions> --writer-manifest <writer-content>/manifest.yaml --secondary <secondary-file>` (the secondary list file resolution matches the prep doc's rule; when prep resolves it from the manifest or a sibling file the runner does the same).
2. For each family key in `families`: spawn `extract-template-family.ts --family <stem> --composition <compositions>/templates/<stem>.json --members <ids> --writer-manifest <manifest> --writer <manifest-dir>/<unit.path>... --out <project>/src/data --site-media-map <project>/public/site-media-map.json --component-map <component-map>` (defaults for map and component-map match the prep doc: `public/site-media-map.json` and `<project>/component-library/_component-map.json` unless flags override).
3. For each custom slug: same with `--composition <compositions>/custom/<slug>.json --family pages` matching prep's custom handling.
4. For `secondary` non-empty: spawn with `--kind secondary`; for `status` non-empty: `--kind status --meta-lookup <path>` (halt when status units exist and no meta-lookup resolves, same rule as prep).
5. **Sweep** (D3) after every derivation invocation has exited 0. Any non-zero extract exit aborts before the sweep: a partial derivation never deletes.

The runner is also what `prep/derive-page-data.md` step 3 now invokes (replacing the hand-written per-family command loop), so prep-time derivation and build-time derivation are the same code path. The sweep running at prep time is safe: everything derivation does not own is either skipped by the prefix rules or written by extraction upstream, and finalize writes are removed by D6.

### D3 - Deletion semantics (criterion 2)

- Scope: `*.json` recursively under `<project>/src/data/`, except any path containing a `shared/` segment and any path segment beginning with `_` (`_section-map.ts`/`_types.ts`/`_registry.ts` are `.ts` and never match anyway; `_approved/` is excluded by the underscore rule; `analytics.public.json` at `src/data/analytics.shared.json`-style paths is preserved because it lives under `shared/` or carries no `derived` marker - see below).
- Ownership: a file is derivation-owned when its parsed JSON carries top-level `derived: true`. The extract write mode stamps `derived: true` at top level on every file it writes (template, custom, secondary, status). This marker is the whole ownership rule: no route heuristics, no folder inference.
- Deletion: after a fully successful derivation run, delete every derivation-owned file whose `<out>`-relative path is not in the union of paths written this run. Never delete directories. `pages/offers/*/thanks.json` receipt files carry no marker and are never touched; generator-seeded `/404` and offer-receipt data carry no marker and survive (the generator seeds only missing files, and seeded files are not derivation output).
- The marker is additive metadata. Risk: committed goldens in `extract-template-family-fixtures/pass-*/expected/` and spine stage-10 stage-inputs gain one top-level key; the byte-equal harness compares committed expected files, so updating those fixtures is part of implementation. `normalizePage` does not strip unknown top-level keys today; check `deriveNormalizeKey` treatment before assuming envelope parity - if normalize breaks, the marker moves under a normalize-exempt position or normalize learns to ignore it. Implementation must verify against `spineBuild` harness; do not weaken spine assertions to make it pass.

### D4 - Build call-site rewiring

All in `build-verify.md`:

1. Step 1's `(cd <project-path> && npm run build)` becomes the canonical entry invocation with the route's bound inputs. `writer_content_path` and `composition_maps_path` are already inputs of the route; `media_manifest_path`/`image_slots_path`/`team_data_path`/`annotations_path` do not enter the entry command.
2. The pre-build CSP policy compile prose (lines 133-143) is deleted; the CSP freshness pre-check paragraph in post-build-gate keeps its meaning but references the entry's CSP step as what it recomputes.
3. `whole-skill-default.md` Step 7's build invocation becomes the same entry invocation.
4. `post-build-gate.md`'s commands block `(cd <project-path> && npm run build)` becomes the entry invocation (the gate reruns the build for its own evidence).
5. `parallel.md` rewrite-lane step 5: `.claude/skills/dev-build-astro/scripts/approved-page-data.js save --root <data-root>`, then build` loses the approved-save (a post-derivation page-data write) and the build becomes the build entry. Steps 3/4 of that lane (extraction rewrite/re-sync, rerun data-extraction-finalize) keep their manifest/status roles, but any sentence claiming they write page JSON is corrected to derivation-at-build-entry wording.
6. `rebuild.md`, deploy skills, handover docs: no edits. A doc-pin test proves rebuild still invokes `npm run build` directly.

`page-assembly-finalize.md` currently also carries the CSP pre-build prose per the brief's call-site list; treat it the same as build-verify: the build it leads into is the entry. (Verify during implementation whether page-assembly-finalize actually runs a build itself; if it only prepares, the prose deletion is the whole change.)

### D5 - Wiring/team/media subroutine edit shapes (criterion 3)

`phases/image-prop-wiring.md` (runs in data-extraction-finalize and page-assembly-finalize):

- Inputs unchanged. Step 4's byte-verify retry loop keeps its halt conditions (`SITE_MEDIA_BYTES_MISSING`/`_MISMATCH`) because the published-byte check must stay after publish.
- Step 5's write-back: the mutation of `<data-files-path>/<templateType>/<slug>.json` for derived website entries is deleted. What remains for the website lane is validation-only: missing/invalid typed-prop image assignments still halt or warn exactly as today, because derivation surfaces the same defects through PAGE_DATA_MISFIT at build time. The exact deletion unit is every sentence that writes or rewrites a page-data file for a website (non-offer) entry; the offer-data and satellite-adapter write-back paragraphs stay byte-identical. Implementation reads the full step and cuts precisely - do not paraphrase neighboring offer text.
- Step 6's note update mentioning data files is corrected only where it claims the step wrote page data.

`phases/media-asset-integration.md` Steps 4/4B/5 and `phases/team-data-integration.md` Step 5/6: same deletion shape - every write of galleryImages/images/team data into `src/data/` page data for the website lane is removed; validation, halts, and offer-lane writes stay. `check-team-page-coverage` and team-manifest validation are unaffected (they read writer inputs, not page data).

`verify-image-prop-wiring-fixtures.js` website fixtures: the byte-pin harness (image-prop-wiring-steps.test.ts lines 695-942) currently expects Step 5 mutations. The fixtures move to typed-prop data: the fixture's composition `component_props` carries the image prop and `prop_bindings` wires it, so `verify-composition-coverage.js` image gates keep their cases (leaf page-data-derivation already made `normalizePage`/`validatePageDataAgainstComposition` treat typed `image` props through `component_props`/`prop_bindings`). Implementation rewrites the fixture inputs and expectations to the typed-prop shape; the harness assertions on halt/misfit behavior stay.

`offer-scoping/run-fixtures.ts` changes only if a fixture it assembles relies on a removed write; verify by running it green.

### D6 - Targeted apply rounds gain writer/composition inputs (criterion 4 closure)

`check-review-edit.ts` + `apply-site-annotations`: already carry `writer_content_path`/`composition_maps_path` optional inputs and `source_files` in evidence. No edits beyond `source_files` validation (below).

`dev-build-astro/subroutines/targeted/apply-change.md`: add optional inputs `writer_content_path` (data-type folder) and `composition_maps_path` (data-type folder) to the frontmatter input list, matching the apply-site-annotations wording. No step changes: inputs exist so closure proof can bind them.

`dev-build-astro` `whole-skill-default.md` frontmatter: `writer_content_path` becomes required (the design says website blueprints already require it; the subroutine frontmatter currently lists it optional - align it). `build-verify.md` frontmatter: `writer_content_path` and `composition_maps_path` move to the required group IF AND ONLY IF every blueprint binding them supplies values (website blueprints do; check `development-build-verify` entries in all four blueprints before editing). `image-prop-wiring` keeps its inputs untouched.

`validate-handoff-schema.ts`: `source_files` validation - array of non-empty forward-slash strings, no leading `/`, no `..` segments, no backslashes. Reject anything else with the schema error naming the field. **Brief inaccuracy, recorded:** the brief claims the schema already carries `source_files`; it appears nowhere in the codebase today (grep-verified). `edit_evidence` entries today carry `paths`/`present`/`absent` (apply-site-annotations.md Step 5). Implementation therefore adds `source_files` to the edit-evidence contract of the targeted apply rounds: the input source files (writer pages, composition files) the round's edits derive from, complementing `paths` which names the edited Astro owners. The apply-site-annotations/apply-change contract text gains one field paragraph; both routes declare `edit_evidence` in their frontmatter `outputs:` so handoff validation sees it (today it is an invisible passthrough key); validation enforces its shape. This stays inside the brief's intent ("extending it to require source_files on edit evidence entries is one small clause addition") - the field is new, the clause addition is what the brief describes.

### D7 - What does not change

`extract-template-family.ts` write/check semantics (beyond stamping `derived: true`), offer-data extraction, rebuild/deploy/handover docs, `developer-platform` blueprint, `parallel.md` outside the build step, spine stages 6/7 contract, `image-prop-wiring` halts, CSP compile script itself.

## Implementation order

1. `build-entry.ts` + `derive-page-data.ts` scripts with `derived: true` stamping and the sweep.
2. `prep/derive-page-data.md` rewrite to invoke the runner.
3. build-verify/whole-skill-default/post-build-gate/page-assembly-finalize/parallel.md call-site rewiring.
4. image-prop-wiring/media/team step deletions + fixture moves.
5. Targeted inputs + handoff schema validation.
6. Test fixture goldens (`derived` key) and spine stage-10 inputs updated; full verification.

## Test plan (written in this slot, red before implementation)

### T1 - `.claude/hooks/tests/page-data-build-entry.test.ts` (new, behavioral)

Scratch site harness modeled on `build-routes.test.ts` (symlinked repo `node_modules`, real `astro build`, cached per describe, 300s timeouts), with media fixtures modeled on `site-media-publisher.test.ts` (`sharp`-generated webp in a tmpdir spec root, real `map` command run during fixture setup so publish's staleness recompute matches) and derivation inputs modeled on `pass-image-fold`. Writer manifest + one service writer unit with an image-bound hero composition; one secondary unit; one status unit if the harness cost stays flat (drop status to a doc-pin when it forces meta-lookup complexity - decision recorded in the test header either way).

- **C1 passage**: fresh content edit -> edit the writer page body copy after an initial entry run, run the entry again with no other command, assert the rebuilt `dist` HTML carries the new copy and the derived JSON carries it byte-identically to a fresh `extract-template-family.ts` write into a scratch `--out`.
- **C1 ordering**: assert the committed-map/publish step ran before derivation by observing that a data file's rewritten identity row survives derivation (the published URL form, not the raw identity, appears in derived JSON) and `public/media/**` bytes exist; assert CSP compile ran before the build by `dist/_headers` existing with the marked region when forms.yaml is bound (fixture binds a minimal forms.yaml + analytics config - reuse the smallest shape `write-csp-policy` accepts; confirm from the script's schema during implementation).
- **C2 deletion**: initial run derives units plumbing + ants; remove ants from the writer manifest and compositions, rerun the entry, assert `src/data/services/ants.json` is gone, `src/data/services/plumbing.json` remains, and decoy files survive byte-identically: `src/data/shared/site.json`, `src/data/analytics.public.json` placed wherever the real generator places it (confirm path from generator scripts during implementation; if it lives under `shared/` the decoy is redundant - drop it and say so), `src/data/pages/offers/x/thanks.json` without marker, a hand-authored `src/data/pages/contact.json` without marker. Also assert no directory was deleted (empty `src/data/services/` survives when it has no remaining members is NOT required - only files are swept).
- **C2 no-partial-delete**: make one family derivation fail (misfit writer page), assert the sweep did not run: a stale owned file from the previous run still exists.
- **C3a image rewire**: change the composition `images[].by_page` alt or the assignment manifest binding, rerun entry, assert derived JSON `images[]` carries the new value with no image-prop-wiring step in between.
- **C5 build failure**: corrupt the writer page so extract exits non-zero (use an existing fail-* fixture pattern, e.g. missing hero subheadline); assert entry exit is non-zero and no `dist/` output was produced or updated (mtime/content unchanged from pre-run snapshot).
- **Negative compile-time guard**: the test file lives outside the hooks selftest glob or is registered in `spine-testing.json` `hooks.selftest_skips`, matching how build-routes/composition-spine heavies are handled - check how build-routes.test.ts is excluded today and copy the mechanism exactly.

### T2 - `.claude/hooks/tests/page-data-build-entry-docs.test.ts` (new, cheap doc-pins, runs in hooks:selftest)

Pin per file, exact strings the implementation writes (implementer adjusts doc wording to satisfy these, not vice versa - they encode the decisions above):

- `build-verify.md`, `whole-skill-default.md`, `post-build-gate.md`: contain `scripts/build-entry.ts`; do not contain a shell-line `npm run build` invocation (regex anchored to command context, not prose mentions).
- `build-verify.md`: no longer contains the `write-csp-policy.ts compile` invocation line as a standalone pre-build step outside the entry reference; contains `--writer-content` in the entry invocation.
- `parallel.md` rewrite lane: no `approved-page-data.js save`; contains `build-entry.ts`.
- `rebuild.md`: unchanged behavior pin - still contains `npm run build` and does not contain `build-entry.ts`.
- `prep/derive-page-data.md`: contains `derive-page-data.ts` and no hand-written per-family `extract-template-family.ts --family` loop invocation.
- `image-prop-wiring.md`: contains the offer-lane preservation tokens (`site-media-publisher`, `offer`, byte-verify halt codes `SITE_MEDIA_BYTES_MISSING`/`SITE_MEDIA_BYTES_MISMATCH`); does not contain the removed write instruction token - implementer picks the exact post-edit wording; the pin asserts the website write-back imperative sentence is gone (pin by matching today's exact sentence text as absent).
- `media-asset-integration.md`, `team-data-integration.md`: same shape - present validation/halt tokens, absent write-into-page-data imperative sentences as they read today.
- `apply-change.md` frontmatter: `writer_content_path` and `composition_maps_path` entries present; `apply-site-annotations.md` unchanged-inputs pin.
- Blueprint scan: every phase whose route is `build-verify`, `whole-skill-default` (step 7), `rebuild` (excluded), or `post-build-gate` across `.claude/blueprints/*.yaml` either references the entry through its route doc (structural - no blueprint edit needed) or, for `development-build-verify`, binds `writer_content_path`/`composition_maps_path` in inputs. Assert `rebuild` phases exist unchanged.
- Offer-lane byte-freeze: hash-pin `offer-data-extraction-prep.md` and `extract-offer-data.ts` unchanged vs main (use `git show main:<path>` comparison or a committed sha256 - copy the existing freeze-test mechanism; several leaf tests already do this, find one and replicate).

### T3 - validate-handoff-schema.test.ts additions

- Positive: evidence with `source_files: ["src/components/Hero.astro"]` validates.
- Negative: `source_files` as a string, containing `../x`, containing backslash, empty string entry, or non-array each fail validation naming the field.
These tests are red today (parser ignores/passes-through) and must pass unmodified after implementation.

### T4 - Existing suites that must pass unmodified (except golden updates for the `derived` key)

`extract-template-family.test.ts` (goldens updated for the marker, assertions unchanged), `composition-spine.test.ts` (stage-10 inputs updated, stage 6/7 logic untouched), `image-prop-wiring-steps.test.ts` (fixture move per D5), `verify-composition-coverage` gates, `lens-closure-proof` suites, `audit-image-crop` suites, `bun run hooks:typecheck`, `bun run hooks:verify` (or the exact split commands when verify excludes heavies).

## Verification scenario (the human-scale proof)

Buffalo-style walk: a service writer page's hero copy is edited in the writer file only. The operator runs the single build entry command. The built `dist` HTML shows the new copy. No other command ran. Then the writer unit is deleted from the manifest and compositions; the next entry run removes `src/data/services/<slug>.json` while `shared/`, analytics, 404 and receipt files sit untouched. Finally the writer page is corrupted; the entry fails before astro runs and `dist` is unmolested.

## Red evidence at planning (recorded per skill rule)

All red output logs live in `implementation/`:

- `check-plan-red-docs-*.log` - `bun test ./.claude/hooks/tests/page-data-build-entry-docs.test.ts`: 20 fail / 5 pass. Failures: build-entry tokens absent in all four call-site docs, `npm run build` command lines present in build-verify/whole-skill-default/post-build-gate, `approved-page-data.js save` present in parallel.md, runner scripts missing, write-back imperatives present in image-prop-wiring/media/team docs, apply-change missing inputs and source_files, build-verify frontmatter missing required writer/composition inputs. Passes: freeze pins and rebuild.md pin (correctly green already).
- `check-plan-red-behavioral-*.log` - `bun test ./.claude/hooks/tests/page-data-build-entry.test.ts`: 9 fail / 2 pass, key line `error: Module not found ".../scripts/build-entry.ts"`. The fixture harness itself (sharp raster pool, real `map` command, symlinked astro project) ran clean - failures localize exactly to the missing entry. The two vacuous passes (`published media bytes` walk over a missing dir collecting zero files, `criterion 5` with absent dist) are harness artifacts of the missing implementation; they become real assertions once run 1 succeeds.
- `check-plan-red-schema-*.log` - `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "edit-evidence source_files"`: 6 fail (all negatives), 2 pass (positives pass vacuously because the validator ignores unknown output keys today; they become meaningful once edit_evidence is a declared validated output).

## Criterion-to-proof map

| Criterion | Proof tests | Command |
|---|---|---|
| 1 passage (writer edit visible after one build entry run) | T1 `a writer-page copy edit shows in the rebuilt HTML` + `initial entry run` | `bun test ./.claude/hooks/tests/page-data-build-entry.test.ts` |
| 1 ordering publish/derivation/compile/build | T1 `published media bytes`, `published URL form`, `dist/_headers` tests | same |
| 2 deletion by file, decoy survival, no folder deletion | T1 criterion-2 describe | same |
| 2 no-partial-delete | T1 `a failed derivation never sweeps` | same |
| 3 writes removed from wiring/media/team; fixtures moved | T2 write-absence pins + image-prop-wiring-steps.test.ts + verify-composition-coverage suites (existing, must pass unmodified) | `bun test ./.claude/hooks/tests/page-data-build-entry-docs.test.ts`; existing suites per T4 |
| 3a typed-prop image authority end-to-end | T1 `criterion 3a` test | T1 command |
| 4 closure inputs + source_files validation | T2 input pins + T3 schema tests | `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "edit-evidence source_files"` |
| 5 build failure halts before astro | T1 `criterion 5` test | T1 command |
| offer-lane byte-identity | T2 freeze pins + existing offer-scoping run-fixtures (unchanged) | T2 command; `bun .claude/skills/dev-build-astro/test/offer-scoping/run-fixtures.ts` |

Size: minutes (real astro builds). Rerun trigger: any change to the entry scripts, extraction, publisher, or the pinned docs. No paid/model stage anywhere in these proofs; all consumers are local scripts.

## Condition-trace cases (skill rule: what must hold between)

| Condition | Decision that could break it | Case or traced reason |
|---|---|---|
| Decoy files survive the sweep byte-identically | D3 sweep scope/predicate | T1 `decoys survive the sweep byte-identically` plants one file per protected class and compares content after a deleting run |
| A partial derivation never deletes | D2 sweep-after-success ordering | T1 `a failed derivation never sweeps` snapshots the previous good file across a failing run |
| The build does not run when derivation fails | D1 ordering | T1 `criterion 5` snapshots dist content and mtime |
| Publish runs before derivation consumes URLs | D1 ordering | T1 `published URL form` test: derivation output carries `/media/` URLs whose bytes only publish copies; if derivation ran first against a missing map it would fail or carry identities |
| The CSP compile runs before astro build | D1 ordering | T1 `dist/_headers` test: only the pre-build write can land in dist because astro copies public/ verbatim |
| Validation survives write removal | D5 | T2 presence pins for `IMAGE_PROP_SOURCE_MISSING`/`IMAGE_PROP_ASSET_MISSING`/`image-slot-assignment` and the derivation-authority sentence |
| The offer lane does not drift | D7 | T2 byte-freeze pins versus main for offer-reservation.md, offer-routes.ts, advertising-landing-page.md |
| `derived: true` does not break byte-parity consumers | D3/R1 | existing extract-template-family goldens and spine stage 6 byte-equality must pass with the marker; normalize risk is the named R1 - implementation verifies against spineBuild before choosing final marker placement |

## Implementation checklist in waves (serial-solo)

Every wave shares one test resource: the single behavioral harness in `page-data-build-entry.test.ts` whose assertions span all units. Shared-test-resource units cannot parallelize, so every wave holds exactly one unit; per the skill rule this run is **serial-solo** and A implements the plan itself with no workers.

**Wave 1 - the entry and runner (owns scripts + prep doc).** Paths: `.claude/skills/dev-build-astro/scripts/build-entry.ts` (new), `scripts/derive-page-data.ts` (new), `scripts/extract-template-family.ts` (marker stamp only), `subroutines/prep/derive-page-data.md`. Depends on: nothing.

**Wave 2 - build call-site rewiring (owns route docs).** Paths: `subroutines/phases/build-verify.md`, `subroutines/phases/whole-skill-default.md`, `subroutines/phases/post-build-gate.md`, `subroutines/phases/page-assembly-finalize.md` (CSP prose only, if present), `.claude/workflow/orchestrator/parallel.md` (rewrite lane step 5). Depends on: wave 1 (the command must exist to be referenced, though docs can land in the same commit).

**Wave 3 - write removal and fixture moves (owns wiring/media/team docs + fixtures).** Paths: `subroutines/phases/image-prop-wiring.md` (Step 5/6 edit), `subroutines/phases/media-asset-integration.md` (Steps 4/4B/5), `subroutines/phases/team-data-integration.md` (Step 5/6), `.claude/skills/dev-build-astro/test/verify-image-prop-wiring-fixtures.js` + harness expectations, `extract-template-family-fixtures/pass-*/expected/**` goldens (marker), spine stage-10 inputs if byte-compared. Depends on: wave 1.

**Wave 4 - closure inputs and schema validation (owns targeted contracts + validator).** Paths: `subroutines/targeted/apply-change.md`, `subroutines/targeted/apply-site-annotations.md` (contract paragraphs + outputs declaration), `.claude/hooks/validation/validate-handoff-schema.ts` (source_files validation), frontmatter of `build-verify.md`/`whole-skill-default.md` (required-input alignment per D6, conditional on the variants mechanism). Depends on: nothing in waves 1-3 technically, but shares the test harness; serial-solo anyway.

## Affected docs (one line each)

- `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` - entry invocation replaces Step 1 build + CSP prose; writer/compositions become required inputs.
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` - Phase 15 build becomes the entry invocation.
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` - commands block build becomes the entry; freshness pre-check wording references the entry's CSP step.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly-finalize.md` - inline CSP pre-build prose removed if present (verify whether it builds at all).
- `.claude/workflow/orchestrator/parallel.md` - rewrite lane step 5 drops approved-save, builds through the entry.
- `.claude/skills/dev-build-astro/subroutines/prep/derive-page-data.md` - invokes derive-page-data.ts.
- `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` - Step 5 write-back removed/lane-scoped; derivation authority sentence added.
- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md` - Steps 4/4B/5 write removal.
- `.claude/skills/dev-build-astro/subroutines/phases/team-data-integration.md` - Step 5 write removal.
- `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md` - new optional inputs + edit_evidence output declaration.
- `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md` - source_files contract paragraph + outputs declaration.
- `.claude/skills/dev-build-astro/subroutines/phases/rebuild.md` - pinned unchanged.
- `.claude/skills/dev-build-astro/subroutines/phases/setup.md` - line 88 write-policy contract stays (the entry absorbs the invocation; verify whether the setup prose needs a cross-reference edit or none).
- `.claude/skills/dev-build-astro/SKILL.md` - no route changes required (verify during implementation).

No agent-facing doc outside this list is affected.

## Risks

- **R1 - `derived: true` marker vs normalize byte-parity.** Largest design risk. Mitigation: verify `deriveNormalizeKey`/`normalizePage` behavior first; if top-level unknown keys break parity, marker placement moves (still inside extract's writer, never a heuristic). Do not weaken spine tests.
- **R2 - publish staleness recompute in fixtures.** The behavioral fixture needs a self-consistent media pool or publish halts `SITE_MEDIA_MAP_STALE`. Mitigation: generate the map with the real `map` command during fixture setup over a tiny sharp-generated pool, exactly as `site-media-publisher.test.ts` does.
- **R3 - build entry cost.** Every build now pays publish-recompute + full derivation. Derivation is deterministic local parsing (fast); publish recompute decodes planned photos with sharp (already bounded in practice). Acceptable per the brief's "cheaper by removing steps" direction: finalize write-back steps disappear.
- **R4 - first walk ordering.** Derivation now runs at prep AND build; prep-time derivation output is what finalize validations read. If finalize steps still validate against data files, they read derived data, which is correct. Confirm no finalize validation depended on the write-back mutations being present.
- **R5 - post-build-gate reruns the entry.** The gate's re-build becomes a full re-derivation. This is intended (freshness), but doubles cost in the gate. Accepted: correctness over minutes.

## Operator blockers

None. Worktree is clean at main HEAD, all three upstream leaves merged, no grant-consuming steps in this plan (all tests are local scripts and astro builds; no paid LLM launches).

## Read-first list for implementation

1. `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` (write/check modes, validation lines 334-343, 786-801)
2. `.claude/skills/dev-build-astro/subroutines/prep/derive-page-data.md` (the loop the runner absorbs)
3. `.claude/skills/_shared/scripts/family-membership.ts` (output shape, stem keys)
4. `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts` lines 887-945 (publish ordering + rewrite pass)
5. `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` lines 84-146 and `.claude/skills/dev-build-astro/subroutines/phases/setup.md` line 88 (the write-policy contract the entry absorbs) (current Step 1 + CSP prose being replaced)
6. `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` Step 4-6 full text before cutting
7. `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-image-fold/` (fixture anatomy)
8. `.claude/hooks/tests/build-routes.test.ts` (scratch astro harness) and `.claude/hooks/tests/site-media-publisher.test.ts` lines 1-120 (media fixture recipe)
9. `.claude/workflow/orchestrator/parallel.md` rewrite lane (step 5 edit)
10. `.claude/blueprints/*.yaml` `development-build-verify` blocks (input bindings check for D6)

## Implementation notes

Deviations and resolutions recorded against the plan as implemented (leaf worker, serial-solo):

- **D6 input mechanism.** build-verify.md keeps its `variants:` mechanism rather than moving `writer_content_path` to base-required: base-required would break the advertising-landing-page dispatch, whose entry skips derivation under `offer_slug`. The variants block already required `writer_content_path` for local-business/national-brand/ecommerce on main; the leaf adds the dispatch-time supply as blueprint `inputs:` bindings of `writer_content_path` and `composition_maps_path` on `development-build-verify` in the three website blueprints. The docs pin was corrected accordingly (variants + blueprint bindings).
- **Blueprint bindings verified.** `development-data-extraction-prep` already bound both inputs on main (M4 was discharged by spine-rerecord); no blueprint edit was needed there.
- **Marker placement.** `extract-template-family.ts` appends `"derived": true` in write mode immediately before serialization, after all derivation logic. Byte-parity goldens that pin extractor output were regenerated by rerunning the real script per the committed harnesses: composition-spine stage-10 inputs, composition-spine `extract-script/` goldens, reader-consistency fixture data. The buffalo-pages exact key-set assertions gained the `derived` key. No assertion was weakened; key-set equality and byte equality still hold.
- **Derivation runner contract.** `derive-page-data.ts` writes a shared staging dir for member lists; when the compositions directory has no `_secondary-units.txt` it falls back to an empty staging file and never writes into input directories. Custom/secondary/status units write under `--family pages` (custom with `--composition custom/<slug>.json`, secondary/status with `--kind`); template families under their own stem. The sweep's written set is the union of those paths; it runs only after every extraction exited zero, deletes files (never directories) marked `"derived": true` outside `shared/` and underscore-leading segments.
- **Missing-fields.** Design line "targeted/missing-fields is deleted for the website lane" conflicts with line 190, which scopes that deletion to remove-agent-extraction ("removal drops website dispatches only"). Resolved per line 190: this leaf drops no dispatch; the route file and SKILL.md registration are unchanged.
- **Write-back lane rule.** The read-only rule is lane-scoped, not marker-scoped, because offer-lane census output also carries the marker by sharing `extract-template-family.ts` while the freeze requires offer write-back behavior to survive: writes in image-prop-wiring Step 5, media-asset-integration Steps 4/4B/5 and team-data-integration Step 5 survive only for `offer_slug`-bound lanes and hand-written data outside the derivation census. Validations, halt tokens, slot rechecks and report lines are byte-preserved and run for every lane.
- **Fixture moves mostly unnecessary.** The image-prop-wiring fixture data already carries the typed-prop shape (`images[]`/`image` canonical, matching `foldSectionImages` output), because write-back and derivation output were byte-identical shapes; `verify-image-prop-wiring-fixtures.js` passes unmodified. `offer-scoping/run-fixtures.ts` passes unmodified because the offer-scoped doc anchors it pins survive in the lane-scoped write rules.
- **edit_evidence validator.** `validate-handoff-schema.ts` validates `outputs.edit_evidence` entries only when the field is present: each entry's `source_files` must be an array of non-empty repo-relative forward-slash strings (no leading slash, no `..` segment, no backslash). Absent `edit_evidence` is not an error at the validator; both targeted route contracts declare it in outputs so dispatch-time production supplies it. `apply-change` had no edit_evidence contract before this leaf; its contract text was added with the derived page-data round rules.
- **parallel.md.** The rewrite lane step 5 now builds through the entry with writer-content/compositions flags; the post-finalize "ends at finalize, approved save, build" sentence was rewired to "ends at finalize, the build entry". `data-extraction-finalize` rerun (step 4) is unchanged — its website page-data behavior is remove-agent-extraction scope.
- **EmDash note.** The derive runner never runs for emdash projects because no emdash blueprint route invokes build-verify or whole-skill-default derivation inputs; the build-entry `--offer-slug` skip covers offer lanes. No emdash surfaces were touched, per design.

- 2026-11-25 slot B: By brief criteria 2, 3 and 5, T1 will compare every named protected file byte-for-byte, observe a stale unit across a failed derivation, verify media was published before the data write and run the extractor’s existing `--check` after publish, and assert file and line on the first-walk misfit.

## Implementation notes — check.fix corrections, 2026-11-25

Corrections recorded under the check.fix rule after both slots' reviews. None weakens the brief or design; each resolves a missed consequence of the taken decisions.

1. **Media producer inputs (B F1, A F2).** The publisher treats `--spec-root` as the repository root and resolves `.spec/shared/...` beneath it (`site-media-map.md`: "`--spec-root` is the repository root"). The build entry must resolve and forward that same root shape (the directory *containing* `.spec`), accept `--bundle-root` and `--map-path`, and every call site must forward `--design-system` when bound. Executable check: `page-data-build-entry.test.ts` producer-shaped media case (bundle-bound asset, repo-root spec layout, no explicit `--spec-root`).
2. **Component-map and embed wiring (B F2, A F1).** Design decision 3 bound writer/composition inputs but missed the extractor's existing `--component-map` requirement and the CSP compiler's `--embed` pass-through. The component map is an input at every derivation invocation site (blueprints bind `component_library_path` on build-verify; call-site commands pass `--component-map <component_library_path>/_component-map.json`); the runner's `<project>/component-library/` fallback is deleted — nothing in the real pipeline writes there. `--embed` is passed per provider-embed note on both routes exactly as `--analytics`/`--forms` are. Executable check: the same test file's map-outside-project invocation plus docs pins in `page-data-build-entry-docs.test.ts`.
3. **Assignment rebind (B F3).** Design decision 1 ordered publish before derivation but missed that a *changed* assignment invalidates the committed map: the entry's media step runs the publisher's `map` command with the same producer inputs before `publish`, so a rebind is reflected instead of refused. Executable check: `page-data-build-entry.test.ts` rebind case asserting the new image's published URL in built HTML.
4. **No-writer lane mode (A F3).** Design Q4 removed mid-pipeline page-data writes for the website lane but the `whole-skill-default` legacy lane (no writer content, no compositions) still builds: the entry accepts absent writer/composition inputs as the legacy mode — media publish and CSP/build run, derivation is skipped — while exactly-one-of-two remains `INVALID_INPUT`. The legacy lane's mid-pipeline writer-integration steps are scoped out of composition-driven lanes and the lane rule is explicit in the phase docs. Executable check: `page-data-build-entry.test.ts` legacy-mode case.
5. **Lens closure provenance (B F5).** Design decision 4's "source paths in their own field" missed that the durable parser discards the field: a source-only edit is indistinguishable from a direct derived-file edit, which the next derivation silently reverts. `closure-proof.ts` retains `source_files` and verification requires each `present` literal in the source files too (and no `absent` literal there), mirroring the two-root mockup rule; the handoff validator requires `edit_evidence[].paths` members in `affected_files` when both outputs exist, so provenance reaches the deploy list; the site-review fix-loop dispatch binds writer and composition inputs. Executable check: `lens-closure-proof.test.ts` source-file provenance cases plus schema-validator cases.
6. **Coverage gate vs producer metadata (B F7/B F6 tail).** `verify-composition-coverage.js` strict scan treats the derivation's top-level `derived` ownership marker as a possible orphan key on custom pages. The gate's custom top-key scan excludes the fixed producer-envelope keys (`slug`, `route`, `pageType`, `sections`, `derived`). Executable check: typed image-prop-wiring fixtures green.

## Implementation notes — check.fix corrections round 2, 2026-11-25

Corrections recorded under the check.fix rule after slot B's re-review of round 1. None weakens the brief or design.

7. **Configured map destination reaches derivation (B F9).** Correction 1 made the entry accept and forward `--map-path` to the media commands but missed the derivation half: `derive-page-data.ts` reads only the default `<project>/public/site-media-map.json`. The entry forwards its `--map-path` to the derivation as `--site-media-map`; `derive-page-data.ts` gains an optional `--site-media-map` override whose default stays `<project>/public/site-media-map.json`, so callers of the shared runner without the override keep today's behavior. Executable check: `page-data-build-entry.test.ts` configured-map case — the producer's explicit map destination publishes and the derivation consumes it.
8. **Site-annotations dispatch inputs (B F5).** Design decision 4 bound the subroutine inputs but missed the dispatch boundary: the `site-client-review` repair loop dispatches `dev-assemble-batch` work items, and neither the batch handoff nor the items carried the subroutine's source and producer inputs, so a derived-target round could not read its writer/composition sources or rebuild with the producer's bindings. The repair emitter copies the gate handoff's bound inputs onto `site_annotations` work items and the blueprint binds the producer inputs on `site-client-review`, matching `development-build-verify`. Executable check: a dispatch-level proof that exercises a derived edit through the repair envelope and emitted handoff into the worker contract, observing the applied-annotations manifest round and the deploy file list.
9. **Site-annotations unit shape, precise (B F5, refines 8).** The input copy is kind-scoped: `batch-lane.ts repair` copies the producer input keys (`writer_content_path`, `composition_maps_path`, `component_library_path`, `bundle_path`, `site_media_map_path`, `design_system_path`) from the gate handoff's inputs onto a unit whose `repair.kind` is `site_annotations`, only when present in the gate inputs and absent on the entry — the review loop is the single annotations producer, the copy stays blind in every other repair lane, and envelope-authored keys win. The unit inputs the emitter cannot know are envelope-authored pass-through keys the blueprint's fix-loop paragraph documents: `project_path` and `annotations_path` in the output_dir-relative form `path` already uses. The envelope's `output_dir` is the workspace deliverables root (`/.spec/workspaces/[workspace]/deliverables`): the round writes under two sibling roots — the writer pages directory and the project — and the batch write window (the deliverables directory root the handoff's `outputs.deliverable_dir` declares, against which pretool-write normalization compares plain repo-relative paths) must cover both. `path` names the artifact the round produces — `<project>/site-review/_applied-annotations.json` relative to output_dir — because unit-outcomes hashes the output artifact's bytes and a directory or an input artifact would record nothing meaningful; `items` carries the annotation ids applied this round. `site_media_map_path` is bound on `site-client-review` only when the media map binds a non-default destination; the default project lane carries no binding and no input. Blueprint scope is `local-business-website.md` alone: national-brand and ecommerce carry no built-site client-review phase. The batch worker contract names the repair write scope: a repair unit writes per its injected subroutine's contract, not only to `output_path`.
