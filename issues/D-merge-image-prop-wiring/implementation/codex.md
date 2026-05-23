# Position

Codex's independent implementation position is that the planning synthesis is sound, but the current implementation brief is not execution-grade yet: `implementation/plan.md` is still a placeholder, while `planning/plan.md` contains the real contract. The implementation synthesis should first rewrite `implementation/plan.md` from the planning decision before any `tamdoma-implement-issue` execution begins. That matters because framework execution is organized as Workspace -> Blueprint -> Phase -> Skill -> Subroutine, and the implementation must name the exact phase and subroutine surfaces it changes rather than treating "image wiring" as a loose behavior patch (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`).

The lowest-risk implementation path is a new `dev-build-astro` sibling subroutine, `phases/image-prop-wiring`, registered in `dev-build-astro/SKILL.md`, placed after media/data extraction and before page assembly, and verified through an explicit image-wiring predicate in `verify-composition-coverage.js`. This follows the skill-shape contract: procedure specific to one target belongs in `subroutines/<partition>/<name>.md`, and blueprint-selected `subroutines:` arrays are exact ordered execution targets, not advisory labels (`.claude/workflow/skill-shape-contract.md`).

The implementation should not widen `_shared/subroutines/prep/media-asset-preparation.md`. That shared prep subroutine owns `.spec/shared/business/media/` copy and security for website and landing-page media; satellite `06-images/` is a different source boundary and needs a narrow adapter in the new `dev-build-astro` subroutine. This preserves the framework's `.claude/` engine, `.spec/` project truth, and output-root boundary rather than turning a shared prep primitive into a catch-all copier (`.claude/docs/architecture.md`).

One planning-detail correction should be made during implementation synthesis: the provisional satellite source enum `"image-manifest-v1"` is not literally present in the live `design-bootstrap-image-slots/schemas/image-manifest.schema.json`; the live schema exposes `_schema_version: "1.0.0"` and an `$id` ending in `image-manifest.schema.json`. I would still keep a stable `SectionImage.source` literal, but pin it deliberately as `"image-manifest-v1"` only if the implementation contract defines that as the consumer-facing provenance label, not because the schema already names it.

# Recommended Direction

1. Rewrite the implementation plan first. Pull the synthesized planning decision into `implementation/plan.md`, replace all `Pending` sections, and record the implementation-specific nuance that blueprint frontmatter currently omits `subroutines:` on the relevant `dev-build-astro` phases. The plan must decide where explicit target arrays are safe before code changes happen.

2. Add the subroutine contract in `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` and register it in `.claude/skills/dev-build-astro/SKILL.md`. The subroutine should define one input/output story:
   - reads composition-aligned section entries from `src/data/pages/*.json` and template family data files;
   - reads component metadata from `_component-map.json`;
   - treats the resolved component entry's `requiresImage: true` as the only required-slot predicate;
   - normalizes `entry.images: SectionImage[]`;
   - writes `entry.image = entry.images[0]` only when exactly one image exists;
   - rejects unsafe paths, missing sources, and missing public assets with `IMAGE_PROP_*` HALTs.

3. Add explicit input plumbing for satellite image slots. `dev-build-astro` currently accepts `media_manifest_path` and `media_path`, but it does not advertise a `06-images` input. The implementation should add one narrow optional input, preferably `image_slots_path`, and wire the satellite-network runtime map/wrapper to pass the site `06-images` directory. Avoid implicit root guessing.

4. Integrate with the actual blueprint mechanics:
   - For website and landing-page `development-page-assembly` phases, adding explicit `subroutines:` can be safe only if the list includes every required target in order, likely `phases/image-prop-wiring` followed by `phases/page-assembly`.
   - For satellite `per-site-build`, do not blindly add a two-item explicit subroutine list if that phase depends on the whole `dev-build-astro` default path. Instead, update `phases/whole-skill-default.md` and the satellite handoff plumbing so image wiring runs inside the full build flow after content/media integration and before page generation.
   - This split is not a new product behavior; it is respecting the exact-target dispatch contract (`.claude/workflow/skill-shape-contract.md`).

5. Extend `.claude/skills/dev-build-astro/kit/contracts.md` Section F with the final `SectionImage` contract, including source precedence, treatment precedence, and the derived singular `image` alias. Also clarify `design-create-components/kit/contracts.md` so future components know that `requiresImage: true` means the downstream build must receive normalized image data.

6. Extend `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` with a named image-prop-wiring predicate. The predicate should use component metadata, composition maps, project data files, and `public/` assets to verify:
   - every resolved `requiresImage: true` component has non-empty `entry.images`;
   - singular image components also get `entry.image` when exactly one image exists;
   - every normalized `src` points under `public/`;
   - no normalized path escapes the public boundary;
   - TS data modules that cannot be inspected deterministically fail closed with an `UNVERIFIABLE_IMAGE_PROP_WIRING`-style diagnostic instead of passing silently.

7. Add verifier fixtures beside the existing canonical data-source fixture pattern. The current fixture runner around `verify-composition-coverage.js` is a good local model; add an image-prop fixture runner rather than inventing a separate test harness. Deterministic verification is the framework's preferred enforcement layer for this kind of cross-phase promise (`.claude/docs/validation.md`).

8. Update Phase Contracts rows in the five blueprint files after the verifier predicate exists. Do not create advisory rows and leave them advisory in the final implementation. The final state should be blocking rows backed by the extended `verify-composition-coverage.js`, plus any needed upkeep note for `meta-update-skill-subroutines`. Phase Contracts are scanned by `framework:verify`, so the rows need to match live allowed values and evidence paths (`.claude/docs/framework-overview.md`, `.claude/docs/validation.md`).

9. Update `.claude/docs/reference-index.md` for every added framework file and every changed verification surface. If the implementation adds `image-prop-wiring` as a named framework concept beyond the skill-local contract, update `.claude/docs/framework-overview.md`; otherwise keep the concept local to `dev-build-astro` to avoid documentation sprawl.

# Risks

- **Placeholder implementation plan.** The largest immediate workflow risk is that `implementation/plan.md` does not yet encode the synthesized decision. Running implementation from it would be under-specified.
- **Exact-target blueprint semantics.** Adding a `subroutines:` list to a blueprint phase changes dispatch semantics. If the list omits `phases/page-assembly` or collapses a whole-build satellite phase into two targets, the framework can skip required work by following the contract exactly (`.claude/workflow/skill-shape-contract.md`).
- **Satellite input gap.** The planning decision says the new adapter reads `06-images/image-manifest.json`, but `dev-build-astro` does not currently advertise that input. Without explicit handoff plumbing, the adapter will either guess paths or never run for satellite.
- **Verifier false confidence.** `verify-composition-coverage.js` currently has component-map and data-key machinery, but not image metadata validation. Reusing it without a named predicate would satisfy the Phase Contracts evidence path while failing the issue's actual invariant.
- **TS data files.** Some template data surfaces are TypeScript modules. If image validation only JSON-parses page data, it will miss template lanes. The implementation should either parse the concrete TS shape deterministically or fail closed when it cannot inspect the image fields.
- **Over-widened copy authority.** Expanding `prep/media-asset-preparation` to accept arbitrary `06-images/` sources would weaken its source-boundary contract. Keep satellite staging narrow and local.

# Simpler Alternative

The simplest acceptable implementation is smaller than the planning checklist suggests:

- add only the new `phases/image-prop-wiring` markdown subroutine;
- register it in `dev-build-astro/SKILL.md`;
- update `kit/contracts.md`;
- extend `verify-composition-coverage.js` and fixtures;
- wire website/landing page assembly phases through an exact ordered target list where safe;
- wire satellite through `whole-skill-default` plus explicit `image_slots_path`;
- update Phase Contracts and the reference index.

I would defer a shared `SectionImage` JSON Schema unless the implementation actually finds an existing schema-registration pattern that will consume it. The contract can live in `dev-build-astro/kit/contracts.md` and the verifier fixtures first.

# Checklist

- [ ] Rewrite `issues/I-draft-image-prop-wiring/implementation/plan.md` from the synthesized planning decision before execution.
- [ ] Add `phases/image-prop-wiring` to `dev-build-astro/SKILL.md` subroutine catalog.
- [ ] Create `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md`.
- [ ] Add explicit satellite image-slot input plumbing (`image_slots_path` or equivalent) to `dev-build-astro` and satellite-network handoff/runtime surfaces.
- [ ] Extend `dev-build-astro/kit/contracts.md` Section F with final `SectionImage` semantics.
- [ ] Clarify `design-create-components/kit/contracts.md` around `requiresImage: true` as the downstream required-image predicate.
- [ ] Update website and landing-page `development-page-assembly` phases only with exact ordered subroutine targets that preserve page assembly.
- [ ] Update satellite `per-site-build` through the full-build path rather than accidentally replacing the whole build with a narrow target list.
- [ ] Extend `verify-composition-coverage.js` with a named image-prop-wiring predicate and human-readable diagnostics.
- [ ] Add image-prop-wiring verifier fixtures using the existing fixture-runner style.
- [ ] Add or promote Phase Contracts rows in all five blueprints only after the verifier predicate exists.
- [ ] Update `.claude/docs/reference-index.md` for added subroutine, fixtures, and verifier changes.
- [ ] Run `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`.

## Rebuttal Addendum

Claude's independent implementation position is largely compatible with Codex's. I agree with the important refinements: derive the satellite `SectionImage.source` label deliberately from the image-manifest schema major, split page-slot staging from shared bootstrap outputs, keep `IMAGE_PROP_*` HALTs separate from media-asset-integration HALTs, and consume the treatment decision already made by media-asset-integration instead of recomputing it. Those all reduce ambiguity without widening the issue.

My main pushback is on execution surface, not the runtime contract. Claude's "insert `phases/image-prop-wiring` in every blueprint that runs dev-build-astro" wording is too broad unless the implementation plan also spells out the current dispatch mechanics. The live framework contract treats non-empty `subroutines:` arrays as exact ordered execution targets. Website and landing page assembly phases may be able to use an explicit ordered list, but satellite `per-site-build` likely needs integration through the full `dev-build-astro` path and handoff plumbing so the build does not accidentally bypass content extraction, media integration, finalization, or page assembly (`.claude/workflow/skill-shape-contract.md`, `.claude/docs/framework-overview.md`).

I also think Claude's proposed subroutine frontmatter needs one more synthesis pass before it becomes execution-grade. Names like `data_files_path`, `component_map`, `composition_maps_path`, `image_manifest_path`, and `media_path` should be reconciled with the live `dev-build-astro` input surface and the satellite runtime map. In particular, the existing satellite phase-input map exposes a `06-images` artifact, while `dev-build-astro` currently has media inputs but no explicit image-slot input. The synthesized implementation plan should choose and wire one narrow input, such as `image_slots_path` or a fully resolved `image_manifest_path`, instead of leaving the subroutine to infer roots from project layout (`.claude/docs/architecture.md`).

The source-adapter boundary should also be phrased carefully. I agree with Claude that website and landing inputs should read existing media manifest and staged asset outputs. That should mean image-prop-wiring does not invoke the shared media prep copier again for those lanes. The new phase's job is data normalization plus validation; copy/staging authority remains with media-asset-integration for `.spec/shared/business/media/` and with the narrow satellite image adapter for `06-images/`.

On verification, I agree with extending `verify-composition-coverage.js`, but I would avoid pinning the package script target until the implementation inspects the current runner pattern. The contract needs a named image-prop-wiring predicate, fixtures, and Phase Contracts rows backed by that predicate; whether the fixture runner is invoked through `framework:verify`, `contracts:verify`, or another existing script should follow the repository's actual verification wiring (`.claude/docs/validation.md`). I would also keep Codex's fail-closed requirement for uninspectable TS data lanes. A verifier that only handles JSON page files can still produce false confidence for template families.

Finally, Claude's new HALTs are acceptable if they stay issue-scoped and fixture-backed. `IMAGE_PROP_SCHEMA_MAJOR_MISMATCH` is a useful boundary for the provisional `"image-manifest-v1"` provenance label, and `IMAGE_PROP_COMPONENT_NOT_FOUND` is better than silently treating an unresolved component as not requiring imagery. The implementation plan should document those exact HALTs in the new subroutine and avoid creating a broader error taxonomy than the image-prop contract needs.

Net position: adopt Claude's schema/versioning, treatment, and satellite-slot refinements; retain Codex's constraints on execution readiness, exact-target blueprint dispatch, explicit satellite input plumbing, verifier fail-closed behavior, and minimal shared-surface changes.

## Addendum Log

- 2026-05-20: File seeded as part of the portable-report import. Awaiting planning synthesis.
- 2026-05-23: Codex independent implementation position written from `implementation/plan.md`, synthesized `planning/plan.md`, framework docs, and live `dev-build-astro`/blueprint surfaces. Did not read `implementation/claude.md`.
- 2026-05-23: Codex rebuttal addendum written against Claude's independent implementation position only. Did not read or respond to Claude's rebuttal addendum.
