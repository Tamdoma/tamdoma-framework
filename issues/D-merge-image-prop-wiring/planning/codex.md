# Position

The planning brief is directionally right: this is a runtime wiring gap, not a per-consumer template-edit problem. The smallest framework-shaped fix is to make `dev-build-astro` own a normalized section-image contract between composition data, media manifests, asset staging, and page assembly, because every in-scope blueprint eventually delegates the build to that skill and page assembly already spreads structured section entries into the chosen component (`.claude/docs/framework-overview.md`, `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`).

Codex's recommendation is a hybrid data shape: `images[]` is the canonical stored field on section entries, while `image` is a derived compatibility prop for exactly-one-slot sections. This resolves the existing contract split: `dev-build-astro/kit/contracts.md` Section F preserves `images[]`, `design-create-compositions` examples still emit singular `image`, and `design-create-components` marks image variants with `requiresImage` / `imageTreatment` metadata rather than one uniform prop shape (`.claude/skills/dev-build-astro/kit/contracts.md`, `.claude/skills/design-create-compositions/SKILL.md`, `.claude/skills/design-create-components/kit/contracts.md`).

The owner should stay inside `dev-build-astro`, preferably as a focused extension to `phases/media-asset-integration` plus a named normalization subsection, unless implementation proves the procedure is too large and needs a sibling `phases/image-prop-wiring` subroutine. The skill-shape contract says subroutines own specific execution procedures under their parent skill, and `dev-build-astro` already owns the relevant procedures: content extraction preserves composition `images`, media integration provisions and validates public image assets, and page assembly renders the structured section entry (`.claude/workflow/skill-shape-contract.md`, `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`, `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`, `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`).

I would not make the post-render verifier the primary fix in this issue. The sibling `P-draft-render-image-coverage` is the natural rendered-HTML safety net, but this issue should fail earlier when the component contract says a selected image variant requires an image and no staged source can satisfy it. The verifier can prove the final page did not regress; it cannot be the only owner of populating props before render (`.claude/docs/validation.md`, `.claude/workflow/orchestrator.md`).

The plan also needs to treat the Phase Contracts row as work still to do. Live inspection found the checked blueprint advisory tables do not contain the claimed `P-draft-image-prop-wiring` advisory rows. That is now captured in `planning/plan.md` under `## Doc/Code Tensions`, and implementation should either add those rows or remove the "already carries" wording before promotion (`.claude/docs/framework-overview.md`, `.claude/docs/reference-index.md`).

# Recommended Direction

Use one normalized section image model:

```ts
type SectionImage = {
  slot: string;
  src: string;
  alt: string;
  source: "composition" | "media-manifest" | "satellite-image-manifest";
  treatment?: {
    objectFit?: string;
    aspectRatio?: string;
    overlay?: string;
    filter?: string;
    objectPosition?: string;
  };
};
```

Store normalized values as `entry.images: SectionImage[]`. When `entry.images.length === 1`, also write `entry.image = entry.images[0]` so existing singular-prop components receive what they already expect. For multi-slot components, keep the slot-indexed `images[]` array and do not invent synthetic top-level prop names.

For website and landing-page blueprints, reuse the existing media-manifest path. `media/resolve-assets` and `prep/media-asset-preparation` already copy user photos to `public/images/`, produce a `media-manifest-v1`, and verify manifest paths against `public/`. The missing step is translating composition `media_path` / manifest assignments into normalized section-level `src` values before page assembly, not building a parallel copier (`.claude/skills/_shared/subroutines/media/resolve-assets.md`, `.claude/skills/_shared/subroutines/prep/media-asset-preparation.md`).

For satellite-network, add a narrow adapter that reads `06-images/image-manifest.json` from the existing `per-site-build` input list, validates it against the bootstrap schema, stages `06-images/logo.svg`, `06-images/background.svg`, `06-images/og-card-template.svg`, and any required `06-images/pages/<slug>/<slot>.*` raster drops into `public/`, then emits the same `SectionImage[]` shape. Do not force the satellite manifest into `media-manifest-v1`; it has a different slot model and already has its own schema (`.claude/skills/design-bootstrap-image-slots/SKILL.md`, `.claude/skills/design-bootstrap-image-slots/schemas/image-manifest.schema.json`, `.claude/workspaces/seo/satellite-network/phase-input-map.json`).

Treat missing required sources as HALTs, not fallbacks. A base component variant can remain image-less. An image variant with `requiresImage: true`, a composition section with `variant: "image"`, or an explicit composition `image` / `images` declaration must either resolve to a staged public asset or halt with a specific code such as `IMAGE_PROP_SOURCE_MISSING`, `IMAGE_PROP_ASSET_MISSING`, or `IMAGE_PROP_UNSAFE_PATH` (`.claude/skills/design-create-components/kit/contracts.md`, `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`).

Keep verification split into two layers:

- Build-time wiring verification in this issue: normalized entries exist, unsafe paths are rejected, every normalized `src` exists in `public/`, and selected image variants have no empty required slot.
- Rendered-page verification in `P-draft-render-image-coverage`: every rendered `<img>` resolves and every rendered image-bearing slot has an actual image.

# Risks

The largest risk is accidentally treating all image-eligible components as image-required. `imageEligible: true` means the component can have an image variant; `requiresImage: true` on the selected image variant is the stronger runtime requirement. The implementation should HALT only when the resolved component/section actually selected the image-bearing path (`.claude/skills/design-create-components/kit/contracts.md`).

The second risk is hiding the existing singular/multi-slot split behind a lossy adapter. If the implementation only writes `image`, multi-slot grids lose their per-card assignments. If it only writes `images[]`, existing singular components may keep rendering fallbacks. The plan should explicitly require both canonical storage and derived compatibility.

The third risk is using `prep/media-asset-preparation` for satellite sources without adjusting its source boundary. That shared prep contract currently expects sources under `/.spec/shared/business/media/`; `06-images/` is a per-site output under the SEO satellite flow. Satellite staging needs its own explicit allowed source or a carefully scoped extension, not an implicit bypass (`.claude/skills/_shared/subroutines/prep/media-asset-preparation.md`, `.claude/docs/architecture.md`).

The fourth risk is claiming Phase Contracts coverage before it exists. The live blueprints did not contain the issue advisory row, so synthesis should require implementation to reconcile the Phase Contracts surface before moving to execution.

# Simpler Alternative

The tempting simpler alternative is to teach `design-create-compositions` to always emit singular `image` props and leave `media-asset-integration` mostly unchanged. I do not recommend it. That only covers one-slot components, leaves raw `/.spec/...` paths unbuildable, does not stage satellite `06-images/`, and duplicates media assignment logic outside the skill that already owns public asset validation.

A safer reduced version, if implementation must be smaller, is to land only the `dev-build-astro` normalizer for website / landing-page `media-manifest-v1` first, while documenting satellite support as blocked. But that would not satisfy the current user intent, which explicitly includes every blueprint that runs `dev-build-astro`.

# Checklist

- [ ] Update the planning synthesis to choose `images[]` as canonical section-entry storage and singular `image` as a one-slot compatibility projection.
- [ ] Define normalized `SectionImage` fields in `dev-build-astro/kit/contracts.md`, including source precedence and treatment precedence.
- [ ] Extend `phases/media-asset-integration` or add `phases/image-prop-wiring` under `dev-build-astro`; do not add a new top-level skill.
- [ ] For `media-manifest-v1`, translate composition `image` / `images` and manifest assignments to public `src` values after asset provisioning and before page assembly.
- [ ] For `06-images/image-manifest.json`, add a satellite adapter that validates the schema, stages required assets to `public/`, and emits the same normalized section image model.
- [ ] Fail closed for selected image variants with missing sources or missing staged files; keep base variants image-less when no image requirement exists.
- [ ] Add fixtures for CUSTOM page singular image, template page singular image, multi-slot grid, composition override precedence, missing-source HALT, missing-public-file HALT, and satellite `06-images` staging.
- [ ] Update the five blueprint Phase Contracts surfaces so the advisory rows actually exist before promotion, then promote to blocking after the runtime owner lands.
- [ ] Keep `P-draft-render-image-coverage` as the rendered-output safety-net handoff rather than duplicating its full verifier scope here.
- [ ] Update `.claude/docs/reference-index.md` for any added, renamed, or removed contract files.
- [ ] Run `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`.

## Rebuttal Addendum

Claude's position is correct about one narrow governance point: this sibling should stay advisory until the runtime owner lands, then promote the Phase Contracts row to blocking with a real enforcement layer. That matches the framework rule that blueprints classify phase-boundary promises as blocking, advisory, or intentionally no-blocking, and `framework:verify` scans those declarations so downstream phases do not rely on unnamed enforcement (`.claude/docs/framework-overview.md`, `.claude/docs/validation.md`).

But Claude's position is not sufficient as a planning answer for this issue. It treats the problem mostly as Phase Contracts row hygiene and does not resolve the runtime choices the synthesis must decide: canonical `image` vs `images[]`, where the normalizer lives, how `media-manifest-v1` and satellite `06-images/image-manifest.json` converge, how brand/SVG assets are staged to `public/`, and which missing-source cases HALT before page assembly. Those are not implementation details; they are the core framework contract the user asked us to plan.

I would merge Claude's row-promotion requirement into the final plan, but only as a governance workstream. The runtime workstream still belongs in `dev-build-astro`, because that skill already owns content extraction, media integration, and page assembly, and the skill-shape contract says subroutines are the correct home for a specific execution procedure under a parent skill (`.claude/workflow/skill-shape-contract.md`, `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`, `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`, `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`).

Claude also assumes the advisory row exists, while live inspection found no `P-draft-image-prop-wiring` row in the checked blueprint advisory tables. That does not weaken the idea of an advisory row; it strengthens the need for synthesis to call it out explicitly as work still required. The plan should not say the blueprints already carry the row unless implementation actually adds it.

Finally, Claude's proposed evidence path, `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, may be acceptable for the Phase Contracts promotion if it is extended to cover image wiring, but the final plan should not silently reuse it without naming the new predicate. Existing live evidence around image wiring is elsewhere: `media-asset-integration` verifies manifest paths and `public/images/`, `content-extraction` preserves composition `images[]`, and `design-bootstrap-image-slots` produces a separate satellite manifest. The promotion criterion should require the evidence script or fixture set to prove those surfaces now join into one section-image contract (`.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`, `.claude/skills/dev-build-astro/kit/contracts.md`, `.claude/skills/design-bootstrap-image-slots/SKILL.md`).

## Addendum Log

- 2026-05-20: File seeded as part of the portable-report import. Awaiting Codex's independent planning position.
- 2026-05-23: Wrote Codex's independent planning position from `planning/plan.md`, framework docs, and live framework surfaces only; did not read `planning/claude.md`.
- 2026-05-23: Wrote Codex's rebuttal addendum against Claude's independent planning position only; did not read or answer Claude's rebuttal addendum.
