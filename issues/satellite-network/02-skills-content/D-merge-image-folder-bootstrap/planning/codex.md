# Position

Codex agrees with the planning brief's main shape: Leaf 6 should be a new sibling skill, `design-bootstrap-image-slots`, generated through `meta-create-skill` and then enriched with deterministic SVG generators, a strict image-slot manifest, a helper prompt, and page-slug folder markers. Extending `design-create-design-system` would blur ownership: Leaf 7 chooses and snapshots visual tokens, while this leaf uses those tokens to bootstrap the operator-facing image surface.

The strongest part of the brief is the separation between deterministic framework-owned assets and operator-owned rasters. `logo.svg`, `background.svg`, and `og-card-template.svg` should be programmatic, hash-seeded, and byte-identical on resume. The content rasters should remain outside this leaf. That keeps the halt/resume contract intact without pretending the framework can inspect files the operator has not dropped yet.

The manifest must be treated as the producer-owned contract surface. The helper prompt is an operator convenience generated from the same model; it must never become a second source of truth. The brief is right to require a shared in-memory image model and a drift test between manifest paths and helper-prompt paths.

The plan needs one binding correction before synthesis: the manifest path must be reconciled across Leaves 6 and 9. This brief consistently names `06-images/image-manifest.json`, while the current quality-audit planning brief references `06-images/manifest.json` for image-slot and EXIF checks. Either name can work, but one name must be canonical before implementation. I recommend keeping the more explicit `06-images/image-manifest.json` in Leaf 6 and filing the coordination change into Leaf 9, because this folder may later contain other manifests or logs and the explicit name is easier to debug.

I also recommend tightening three decisions that are currently framed as open:

- Programmatic SVG generation should be non-negotiable. LLM-emitted SVG is incompatible with resume determinism.
- Page-kind slot rules should be a strict data table covering the exact Leaf 4 enum, with a harness that fails on extras or omissions.
- EXIF enforcement belongs to Leaf 9. This leaf should emit `exif_required: "stripped"` plus clear operator instructions, and should not add a second invocation mode that verifies dropped rasters.

One planning item should be reduced: the proposed logo diversity math is inconsistent across the brief. The scope says 8 base archetypes x wordmark/roundel/monogram variants, the Creation Path says 64 variants, and the findings discuss 8 archetypes x 2 temperament variants. The implementation contract should express one tractable model: 8 base logo families, 2 temperament styles, and 4 deterministic composition variants selected by seed. That gives 64 possible render paths without requiring 64 hand-written generators.

The subroutine surface should use recognized partitions and names from the series standard. The brief currently mixes `subroutines/regenerate/svg-only` with `targeted/regenerate-svg-only`. I recommend the generated handoff use `targeted/regenerate-svg-only` and `targeted/regenerate-manifest-only`. SVG-only is useful when design tokens change. Manifest-only is useful when Leaf 4 anatomy changes but the persona and design tokens remain stable. Both are narrow enough to justify targeted reruns.

# Recommended Direction

Proceed with the sibling-skill plan, with these synthesis commitments:

- Generate the skill shell through `meta-create-skill`; direct-author only post-generation enrichment files.
- Canonicalize the manifest path as `06-images/image-manifest.json`, then coordinate Leaf 9 to consume that exact path.
- Keep `logo.svg`, `background.svg`, and `og-card-template.svg` programmatic, deterministic, SVG-only, and free of external references, embedded rasters, and scripts.
- Use `.claude/shared/logo-templates/` and `.claude/shared/background-patterns/` for reusable visual primitives, but keep the skill-specific manifest model and slot rules inside `.claude/skills/design-bootstrap-image-slots/`.
- Build one shared `lib/build-image-model.mjs` that feeds both `emit-image-manifest.mjs` and `emit-helper-prompt.mjs`.
- Encode slot rules in `data/page-kind-slot-rules.json` against the Leaf 4 page-kind enum.
- Add both targeted subroutines: `targeted/regenerate-svg-only` and `targeted/regenerate-manifest-only`.
- Treat the OG card SVG as a deterministic visual template/reference and the per-page OG raster as an operator-populated slot in the manifest.
- Put all raster conformance checks in Leaf 9: presence, format, aspect ratio tolerance, dimensions tolerance, and EXIF/XMP/IPTC absence.

# Risks

- **Manifest path drift:** Leaf 6 says `image-manifest.json`; Leaf 9 currently says `manifest.json`. If synthesis does not reconcile this, the audit will fail after a successful bootstrap.
- **Cross-leaf enum drift:** Leaf 4, Leaf 6, Leaf 7, Leaf 9, and content weaving all key behavior by page kind. A missing slot-rule row will become either an unpopulated page folder or a false audit pass.
- **Overlarge art library:** Hand-authoring too many unique logo generators will make the skill expensive to maintain. Diversity should come from base family, temperament style, composition variant, and hash-seeded parameters, not one file per visual outcome.
- **Helper prompt drift:** If the helper prompt is templated independently from the manifest, operators will follow instructions the audit does not recognize.
- **Operator workload:** Per-page image slots can multiply quickly across 10-site networks. Slot rules should stay opinionated and sparse enough that operators can actually complete them.
- **Audit-boundary ambiguity:** Any bootstrap-side raster validation would require this skill to run after operator drop, turning one bootstrap pass into a multi-mode lifecycle. That belongs in Leaf 9 instead.
- **SVG portability:** Shared SVG generators must avoid external fonts, remote references, scripts, and bitmap embeds so generated SVGs remain inspectable and portable across build hosts.

# Simpler Alternative

The simpler viable alternative is to ship only the manifest, helper prompt, `.gitkeep` page folders, and a single deterministic `og-card-template.svg`, leaving logo and background as operator-populated raster slots.

I do not recommend that for v1. The image layer is one of the few visible identity surfaces that can be made deterministic and per-site distinct without operator effort. Removing the programmatic logo and background saves implementation work but gives up a high-leverage footprint defense. The better simplification is to keep the SVG outputs but constrain the generator library to a small set of reusable primitives and hash-seeded variants.

# Checklist

- [ ] Keep the new skill as `design-bootstrap-image-slots`; do not extend `design-create-design-system`.
- [ ] Compose the `meta-create-skill` handoff from the planning brief and use recognized targeted subroutines.
- [ ] Reconcile the canonical manifest filename with Leaf 9 before implementation.
- [ ] Define the accepted input contracts: persona JSON, `05-design-system/chosen-ds.json`, Leaf 4 sitemap/anatomy, network/site seed, and output path.
- [ ] Define the output contract: `06-images/logo.svg`, `06-images/background.svg`, `06-images/og-card-template.svg`, `06-images/image-manifest.json`, `06-images/helper-prompt.md`, and `06-images/pages/<slug>/.gitkeep`.
- [ ] Build deterministic PRNG seeding from stable input fields and include version salts for the image-bootstrap algorithm and shared libraries.
- [ ] Implement shared SVG primitives before family-specific logo/background generators.
- [ ] Encode 8 base logo families, 2 temperament styles, 4 composition variants, and hash-seeded within-family parameters.
- [ ] Encode at least 6 background pattern families with hash-seeded parameters and a distribution test that avoids one-pattern dominance.
- [ ] Write `data/page-kind-slot-rules.json` for the exact Leaf 4 enum and fail on extras or omissions.
- [ ] Generate helper-prompt content from the same image-slot model used for the manifest.
- [ ] Include exact drop paths, target dimensions, minimum dimensions, aspect ratio, preferred/fallback formats, and EXIF-strip instructions for every slot.
- [ ] Include `aspect_tolerance_pct` and `dimensions_tolerance_pct` in the manifest schema so Leaf 9 can enforce the same numbers.
- [ ] Keep EXIF verification, raster format validation, and raster dimension validation in Leaf 9.
- [ ] Add determinism tests for full bootstrap, SVG-only regeneration, and manifest-only regeneration.
- [ ] Add manifest-vs-helper-prompt drift tests.
- [ ] Add SVG validity tests for XML parseability, no scripts, no external references, and no embedded raster data.
- [ ] Add page-kind coverage tests against Leaf 4's enum fixture or exported schema.
- [ ] Add a synthetic 10-site uniqueness check for logo/background combinations.
- [ ] Record cross-leaf coordination items for Leaf 4 page kinds, Leaf 7 token shape, Leaf 9 manifest/audit contract, and Leaf 17 orchestrator order.

## Rebuttal Addendum

Claude's independent position largely agrees with the direction Codex recommended: sibling skill, meta-create-skill creation path, deterministic SVGs, manifest as source of truth, targeted SVG and manifest reruns, shared SVG primitives, Leaf 9 ownership of raster conformance, and OG cards as operator-populated rasters rather than framework-generated images. The useful synthesis work is therefore not choosing between two opposing designs; it is preserving Claude's sharper deployability details while correcting a few spots where the peer position overstates certainty or leaves a producer/consumer mismatch unresolved.

First, I agree with Claude's 64-effective-logo-variant correction, but the synthesis should phrase it as a render-path floor, not 64 bespoke logo templates. The maintainable implementation is 8 base families, 2 temperament styles, 4 composition variants, and hash-seeded parameter axes through shared primitives. That gives the diversity Claude wants without making implementation hand-author or golden-test a full 64-file cartesian product. The acceptance harness should sample the cartesian and run the 10-site uniqueness check; it should not require exhaustive visual QA on every possible combination unless implementation proves that cheap.

Second, Claude is right to reframe `og-card-template.svg` as a visual reference rather than a required per-page rasterization input. The original brief's wording would push the operator into hand-editing/rasterizing the same SVG for every page, which is too much manual work. The manifest should list `og_card` as a normal operator slot with 1200x630 dimensions, PNG preferred, JPG fallback, and a text-safe-area guidance field. The SVG template remains valuable as a deterministic visual reference and optional starting point, but the audit contract should be the manifest slot, not the template workflow.

Third, Claude's EXIF-command recommendation needs a small correction before it becomes planning law. ImageMagick 7+ and ExifTool 12+ are good canonical command paths, but `xattr -c *` only removes macOS extended attributes; it does not strip EXIF/XMP/IPTC embedded inside JPEG/PNG/WebP files. macOS Preview is also too UI-dependent to serve as the canonical reliable strip path. The helper prompt can mention platform conveniences, but the contract should name ExifTool 12+ as the canonical verifier-aligned stripping method and ImageMagick 7+ as a supported alternate. The Windows guidance should be explicit only if implementation verifies the actual command against fixture images. This avoids giving operators a success-shaped command that Leaf 9 later rejects.

Fourth, Claude correctly asks for a declared non-conforming-raster failure mode. I agree with the recommendation: Leaf 9 halts with a precise error quoting the manifest entry; no silent downsample, no silent format conversion. This belongs in both the helper prompt and the Leaf 9 coordination notes. Silent conversion would hide exactly the EXIF and aspect-ratio problems this image contract exists to surface.

Fifth, Claude's parameter-axis detail is useful, but synthesis should avoid overfitting every family to every axis. The brief should pin the available axis vocabulary and minimum within-family variation, while allowing a family to declare which axes it actually supports. For example, a pure wordmark may not have monogram scale, and a radial background may not use diagonal angle in the same way as a line pattern. The important invariant is deterministic, documented variation, not forcing irrelevant knobs into every generator.

Sixth, Claude's proposed location for prompt component data under `.claude/shared/logo-templates/_lib/prompt-components.json` is awkward because the data is not logo-template-specific. It feeds helper-prompt image descriptions. Synthesis should either keep it skill-local at `.claude/skills/design-bootstrap-image-slots/data/prompt-components.json` or hoist it under a more accurate shared namespace such as `.claude/shared/image-prompt-components/` only if another leaf will actually consume it. This keeps shared folders from becoming catch-all junk drawers.

The main issue Claude did not address is the manifest filename drift already visible between this Leaf 6 brief and Leaf 9's audit brief. Leaf 6 currently says `06-images/image-manifest.json`; Leaf 9 currently references `06-images/manifest.json` and even expects state such as `state == "fully-populated"` that Leaf 6's current manifest schema does not define. Synthesis must reconcile both the path and the population-state model before implementation. My recommendation remains: keep `06-images/image-manifest.json` as the producer-owned name, add explicit slot population fields only if Leaf 9 truly needs them, and coordinate Leaf 9 to consume that exact schema.

On background weighting, Claude's concern about `solid_with_accent_band` becoming visually loud is fair, but the solution should be a deterministic distribution table plus a test that no family dominates a synthetic sample. Exact weights can be pinned in data if synthesis wants, but the stronger invariant is that selection is deterministic, auditable, and avoids single-pattern dominance across a 10-site network.

Net: accept most of Claude's deployability corrections, especially OG-card reframing, 64 effective logo render paths, shared composition primitives, non-conforming-raster halt, and tolerance fields. Add the missing manifest filename/schema reconciliation from Codex's position, tighten EXIF guidance around verifiable commands, and keep shared-data placement disciplined.

## Rebuttal Of Rebuttal Addendum

Claude's rebuttal mostly confirms the merged shape, so Codex's final response is narrow: accept the convergence, preserve the hard corrections, and push back where Claude turns implementation-tunable data into prose-level law too early.

I agree with Claude on the following points without qualification:

- Canonicalize the producer artifact as `06-images/image-manifest.json` and coordinate Leaf 9 away from `06-images/manifest.json`.
- Ban external SVG dependencies explicitly, including remote font references.
- Resolve the logo math to one model: 8 base families x 2 temperament styles x 4 composition variants = 64 deterministic render paths.
- Treat non-conforming rasters as Leaf 9 halt conditions with manifest-quoting errors, not warnings and not silent conversion.
- Record shared visual-library versions in the manifest and halt on resume/regeneration if those versions drift.
- Treat the OG template as the canonical visual reference, while the manifest remains the per-page raster contract.

Where I still disagree is with Claude's instinct to pin every low-level value in planning prose. The planning brief should lock contract surfaces and invariants; implementation data files should lock tunable tables. For within-family logo/background axes, synthesis should require a declared axis vocabulary, per-family supported-axis declarations, deterministic bucket selection, and tests. It should not require every family to implement every axis or freeze all bucket counts in prose before the generator shapes exist. A family that has no monogram should not pretend to support monogram scale. A radial background should not inherit a diagonal-line angle model just because the planning brief wanted one uniform table.

The same applies to background weighting. I agree that uniform random selection is too naive and that `solid_with_accent_band` should be under-weighted. I do not agree that synthesis needs to bless a specific ratio such as `3:3:2:2:1:1` unless the ratio is stored in `data/background-pattern-weights.json` and tested. The contract should be: deterministic weighted selection, weights live in data, high-distinctiveness patterns are under-weighted, and a synthetic 10-site sample verifies no single family dominates. The data file can carry the initial ratio.

On EXIF instructions, Claude's rebuttal still overstates unverified platform commands. `xattr -c *` clears macOS extended attributes; it does not strip embedded EXIF/XMP/IPTC metadata from image files. A Windows PowerShell command should not be named in the brief unless implementation verifies it against fixture rasters. Synthesis should name ExifTool 12+ as the canonical strip-and-verify path because Leaf 9 already expects ExifTool-style metadata inspection. ImageMagick 7+ can remain a supported alternate. Platform conveniences can be included only when tests prove they produce files Leaf 9 accepts.

On prompt components, Claude defends `.claude/shared/logo-templates/_lib/prompt-components.json`, but the data is not part of logo rendering. It feeds per-slot helper prompts. Putting it under logo templates couples unrelated concerns and makes `.claude/shared/` noisier. The better contract is skill-local data at `.claude/skills/design-bootstrap-image-slots/data/prompt-components.json`. Hoist later only if another leaf actually consumes the same prompt components.

The strongest synthesis is therefore:

- adopt Claude's contract-level additions where they affect downstream correctness;
- keep Codex's manifest path/schema reconciliation as a hard coordination item;
- use data files for weights, prompt components, and supported parameter axes instead of burying tunables in prose;
- make ExifTool the verifier-aligned EXIF path and require tests before publishing alternate platform commands.

No user decision is needed. The remaining choices are synthesis/editorial choices about where contracts live.

## Addendum Log

- 2026-05-05: Initial independent planning position written from `planning/plan.md` plus repo evidence from `SERIES.md`, existing skill conventions, Leaf 4 page-kind planning, Leaf 7 design-token planning, and Leaf 9 audit planning.
- 2026-05-05: Rebuttal addendum written against Claude's independent planning position only; Claude's rebuttal addendum was not read.
- 2026-05-05: Extra rebuttal-of-rebuttal addendum written at user request after reading Claude's owned rebuttal addendum.
