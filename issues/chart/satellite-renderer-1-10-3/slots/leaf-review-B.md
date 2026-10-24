# Leaf contract review: Slot B

## R1. Interface and freeze ownership are incomplete

The architecture requires changing `PlacedPhoto`, but its defining file is outside the listed owned surfaces. The encoder question also permits changes to freeze closure/runtime handling without owning the freeze writer.

Evidence: `.claude/skills/dev-render-satellite/templates/context.ts`, `PlacedPhoto`; `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`, `main`, closure and `runtimes.json` writes. Tier: direct code, inspected 2026-10-23.

Exact replacement: append this sentence to Owned surfaces:

> Also owned: `templates/context.ts` for the hero derivative candidate interface, and `scripts/freeze-renderer.ts` for any encoding dependency assets or runtime metadata required by the new freeze. Changes remain limited to 1.10.3 and do not rewrite historical bundles.

## R2. Criterion 3 would add a lede to hero-plain

`hero-plain` renders `title` only. The blanket requirement that every variant render “the h1 and lede” conflicts with preserving existing copy behavior and adds unrequested content.

Evidence: `.claude/skills/dev-render-satellite/scripts/render-page.ts`, `heroModule`, `hero-plain` branch. Tier: direct code, inspected 2026-10-23. `slots/hero-scope-merged.md`, Shared ground, records retaining the existing lede. Tier: exchange record, 2026-10-23.

Exact replacement in criterion 3, replace “the h1 and lede render in white on the scrim over the photo with no card behind them” with:

> the h1 and any lede the variant already emits render in white on the scrim over the photo with no card behind them; `hero-plain` remains title-only and not-found pages retain their existing lede omission

## R3. Encoder planning must include the frozen import restriction and provenance

“Sharp resolvable from render.js” is insufficient. The existing frozen import check rejects every non-built-in import/require specifier. The encoder is currently inline in the optimizer, not an exported reusable encoder. Dist hashes cover derivative bytes, but `closure.json` covers files in the renderer version directory, not generated site assets. These are concrete constraints on the open question, not interchangeable consumers.

Evidence: `.claude/skills/dev-render-satellite/test/record-expectations.ts`, `importCheck`; `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`, `main`; `.claude/skills/_shared/scripts/photo-intake-optimizer.ts`, inline sharp rotate/resize/sRGB/WebP pipeline. Tier: direct code, inspected 2026-10-23. Intake Agent findings requires encoder reuse with separate source ownership, derivative identity and provenance. Tier: carried authority, already read this session, 2026-10-23.

Exact replacement for the entire “New derivative files” bullet under State changes and their consumers:

> - New derivative files under `07-build/dist/assets/`. Consumers: browser `srcset` selection and `record-expectations.ts` dist hashes. `closure.json` covers the frozen encoder code and any shipped encoding assets, not generated site derivatives. Open for the plan: choose the encode boundary while preserving `record-expectations.ts` `importCheck`'s built-in-only frozen imports and the historical pinned-output contract. The optimizer's sharp pipeline is inline, so identify the smallest reusable encoding unit and any narrowly required extraction ownership without changing that surface's behavior. Name how the renderer keeps derivative identity and source provenance, which encoding runtime/version affects bytes, and how repeated renders remain byte-identical. Do not merely externalize sharp and assume that resolvability satisfies the frozen import check.

Otherwise: no disagreement.
