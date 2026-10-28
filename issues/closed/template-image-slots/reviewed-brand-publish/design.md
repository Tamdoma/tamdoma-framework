# Design: reviewed-brand-publish

## Binding decisions, verbatim

### Template images (issues/chart/template-image-slots/forks/template-images.md, `## Taken`; A's autopilot pick, not operator words)

**Q4 → 4a.** A reviewed assignment resolves through the reviewed bundle, else through the brand lane by exact contained path under `.spec/shared/business/brand/assets`, with the recorded hash checked against source bytes before encoding and the verbatim identity aliased to the same planned item and URL. No basename or hash joining; other project paths stay refused. Rejected: 4b copying screenshots into the mockup bundle; bypassing the publisher.

### Locks carried

- Operator values (INTAKE.md Source: operator 2026-10-27T19:03Z, verbatim): "Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality."

Excluded: Q1 (owned by secondary-census-audit), Q2 and Q3 (owned by template-member-images).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: criteria are proven at the publisher's exported `computeMediaMap`/`publishMedia` boundary (or its CLI) in `.claude/hooks/tests/site-media-publisher.test.ts`, with a temporary project holding a real PNG, a bundle with provenance and an `assignment-manifest.json` written the way `image-slot-assignment.ts assign` writes it. Criterion 1 fails before the change with the reported message (red-first, reproduced by B on main 8d960a461). Criterion 5 extends stage 6 of the existing spine `.claude/hooks/tests/media-intake-spine.test.ts` with a reviewed custom assignment (no template leaf needed). No model or outside call, no live run, no new machinery. (A,B)

## Leaf architecture

Owned: `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts` `collect` (reviewed assignment branch, brand lane), and the publisher phase docs `subroutines/phases/site-media-map.md` / `site-media-publish.md` where they describe reviewed identities (`entries` keyed by "the verbatim reviewed assignment `media_path`").

- The brand lane already plans brand-folder rasters (PNG to WebP through `encodeBrandRaster`) with `sourceHash` of the raw bytes; the recorded `derivative_hash` from `assign` is the raw-byte SHA-256, so the comparison is against `sourceHash`.
- Today the assignments loop runs before the brand lane and throws on a bundle miss. Open for the plan: order the work so the brand item exists before the alias is pushed (move the brand scan, or resolve the brand item for the assignment directly), keeping `push`'s identity dedup and the existing name-collision check.
- A brand file that a reviewed assignment names joins the brand lane even when it is not a chrome/SEO name, a declared file or an encodable raster. Open for the plan: whether that case exists for screenshots (PNG is encodable) or needs an explicit rule.
- Consumer: `image-prop-wiring` resolves `media_path` by `entries[identity]` lookup in `site-media-map.json`; the alias entry under the verbatim identity is what it reads. Not changed.

Exclusions: assignment and checks (secondary-census-audit, template-member-images).
