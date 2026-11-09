# raster-rule: blind notes B

Observed 2026-11-08. Scope: intake #569 only. No other seat's notes for this fork were read.

## 1. Pick, reason and cost

**D1. Specify both obligations, separately.** An authored raw `<img>` must not bypass the approved image component for a local raster, even when it supplies width and height. Independently, a permitted raw image must have explicit width and height. Adding dimensions to a PNG does not provide responsive candidates or optimization. Replacing PNG with WebP does not by itself satisfy the component contract either.

Local raster means a local pixel image, not merely `.png` and `.jpg`. Include JPEG, WebP, AVIF, GIF and other supported raster inputs. This is a rendering-path rule, not a requirement to convert every format. A logo's exemption from publisher re-encoding does not exempt it from the rendering rule.

SVG is outside the raster requirement. Remote HTTP(S) images are outside local raster processing. Permit authored raw SVG and remote images only with dimensions. Prefer the existing OptimizedImage remote form, especially for Shopify candidates. This permission does not override the separate prohibition on external decorative assets. A source expression whose local/remote/SVG status cannot be established must use the approved component instead of receiving an automatic exemption.

**D2. Enforce authored source under the existing owner.** Add a separate blocking image check in `scripts/lib/architecture/structure-checks.js`, called and reported by `scripts/verify-astro-architecture.js`. Walk all project `src/**/*.astro`, including components, layouts and offer subtrees. Keep Check 2's independent composition-only page rule. The new image check needs no built HTML and must report the source file, line, violated obligation and repair. It must fail in ordinary and strict modes, with no waiver.

The approved OptimizedImage implementation may contain its necessary raw tags. Identify that implementation narrowly, rather than exempting any file named OptimizedImage or any whole shared directory. Astro Image and approved wrapper output may contain `<img>` in dist. Do not prohibit that output.

**D3. Align the declarations with that precise contract.** Replace SKILL.md's undefined “where the image component contract applies” with the local-raster requirement and the dimension requirement for permitted raw SVG/remote tags. Rewrite Prohibition 0 around the same cases, with an example showing that a dimensioned local raster is still forbidden. SKILL.md names the verifier as executable owner and prohibitions.md as the explanation. Update the architecture gate description to state its source coverage. Do not claim a universal image-byte, performance or runtime-value guarantee.

Cost: one source check within an existing module, verifier wiring, focused regression tests and aligned wording. The typed header's raw dynamic logo without dimensions must be brought into this contract. Raw dynamic image callers may need migration to the approved wrapper. That compatibility cost is preferable to retaining an unprovable exemption.

## 2. Rejected options

- **O1. Dimensions only.** A large local PNG with width/height still bypasses optimization and passes. It does not remove the reported failure.
- **O2. Ban only literal PNG/JPG references.** Extension and expression changes evade it, including `src={image.src}`. Raster format is not the contract boundary.
- **O3. Ban every `<img>` in dist.** Both Astro Image and the approved wrapper produce these tags. Built output does not identify the authoring path.
- **O4. Replace this rule with a dist format or weight gate.** A different policy, with new thresholds and exceptions. Useful asset checks cannot establish that authors used the required component.
- **O5. Keep Check 2 as the claimed enforcement.** Moving the same image from a page into a component defeats it. Components are the intended rendering surface.
- **O6. Rely on the publisher, first-paint or Lighthouse.** Those have different input boundaries and contracts. None is the named source prohibition, and a performance score does not prove component use.

## 3. Evidence, tier, source and date

Paths below are relative to `.claude/skills/dev-build-astro/` unless stated otherwise.

- **F1 | operator | chart INTAKE.md, source #569 | read 2026-11-08.** The consumer report identifies raw public PNG/JPG components and an absent enforcer. Its reproduction was source-based, not a fresh fixture. Treat its production counts and timing as reported observations, not measurements repeated here.
- **F2 | better-than-training | SKILL.md:482; libraries/prohibitions.md:11–29 | inspected 2026-11-08.** The row cites optimization and the architecture verifier. Prohibition 0 begins with missing width/height and CLS, then says always use Image or OptimizedImage. These are ambiguous together. D1–D3 are a proposed resolution, not a claim that current text already defines it precisely.
- **F3 | better-than-training | scripts/lib/architecture/structure-checks.js, checkInlineHtmlInPages; scan-helpers.js, DENIED_TAGS | inspected and exercised 2026-11-08.** The function scans only `src/pages/**/*.astro`. `img` is a denied composition tag. It does not inspect src, format or dimensions.
- **F4 | better-than-training | local eight-case probe invoking that exported function | measured 2026-11-08.** Component PNG without dimensions: pass. Component PNG with dimensions: pass. Page PNG without dimensions: fail. Page PNG with dimensions: fail. Component SVG without dimensions: pass. Component remote without dimensions: pass. Page SVG with dimensions: fail. A dist-only PNG without dimensions: pass. Each case used a fresh temporary root, removed afterward. This proves Check 2's boundary, not that a complete fixture passed every build gate.
- **F5 | better-than-training | scripts/verify-astro-architecture.js, imports and main Check 2; verification-gates.json, architecture-compliance; phases/pre-page-gate, Gate 2 | inspected 2026-11-08.** The CLI calls this page check. No dedicated image-contract check is wired. Architecture is already a blocking registered gate, and the pre-page phase already invokes the verifier. The CLI also has built-output checks, so describing the entire verifier as source-only would be inaccurate.
- **F6 | better-than-training | kit/pattern-optimized-image-template.astro, string-source branches and render; kit/typed-header-template.astro:88 | inspected 2026-11-08.** The approved wrapper legitimately emits raw `<img>`. Remote and candidate-bearing string branches require dimensions. The candidate-free string branch accepts optional dimensions and emits src as supplied. The typed header renders a raw dynamic logo with neither dimension. These prevent claiming that template use currently guarantees all images meet the proposed rule.
- **F7 | better-than-training | scripts/site-media-publisher.ts, encodeBrandRaster and brand collection; phases/site-media-map, Step 2; phases/component-build, Step 5 | inspected 2026-11-08.** Publishing processes defined media inputs and preserves some originals, including chrome/SEO and declared logos. Photo candidates and the SectionImage wrapper contract already exist. This is not a blanket transformation of arbitrary public images.

No external research was needed to resolve this repository-owned contract. The intake and executable source provide direct evidence.

## 4. Pitfalls and what removes each

- **R1. Unknown `src` silently treated as allowed.** Require a provable SVG/remote exception, otherwise the approved component. Do not attempt arbitrary data-flow inference.
- **R2. A wrapper filename becomes a bypass.** Tie the exemption to the actual approved implementation. Prove a lookalike file containing raw local raster markup still fails.
- **R3. Dimensions in source can evaluate to undefined.** Do not describe attribute presence as runtime proof. Make raw exceptions statically provable, or route dynamic cases through the component's validated input contract. Existing Astro compilation is not a guarantee that an HTML attribute evaluates to a positive dimension.
- **R4. Comments, script strings or frontmatter examples trigger findings.** Scan authored markup, accounting for those non-markup regions. Reuse existing scan helpers where they cover the syntax. Include multiline tags, expression attributes containing `>`, query/fragment suffixes and commented examples in focused tests.
- **R5. Wrapping `/images/x.png` is presented as proof of optimization.** The current string pass-through does not prove that. Keep this fork's promise precise: raw-tag enforcement. A stronger guarantee that every wrapper source is imported metadata or a known publisher entry requires explicit source-boundary enforcement, not a component-name test.
- **R6. A green unit test does not prove gate wiring.** Acceptance must exercise the actual CLI and the existing registered gate on a valid fixture: raw component raster fails with and without dimensions, approved Image/wrapper passes, SVG and remote cases follow the chosen dimension rule, unknown dynamic raw src fails, and built `<img>` from the approved wrapper remains allowed. Include a component added after initial generation. The new check must be usable before dist exists even though other existing CLI checks may independently require build artifacts.

## 5. Questions this fork does not ask

- **Q1.** Should every wrapper string source be restricted to the publisher map or an allowed remote form? This closes the existing pass-through hole, but exceeds a raw-tag prohibition.
- **Q2.** Should CSS backgrounds, injected HTML and framework integrations receive their own output asset policy? Do not imply the `.astro` source check covers them.
- **Q3.** Which asset weights or responsive-image budgets are required? Those belong to a separate measurable output contract, not this rule's definition.

Recommendation: define both obligations, enforce the raw-tag contract in authored `.astro` source through the existing architecture owner, and retain legitimate wrapper-generated HTML.
