# Image Slot Coverage

Shared deterministic verifier for rendered image-slot coverage after Astro page assembly.

## Contract

Runtime entrypoint:

```bash
bun .claude/skills/_shared/libraries/image-slot-coverage/scripts/run-coverage.ts --handoff <test-verify-handoff-path>
```

The handoff path is the `test-verify` handoff. The runner reads `inputs.phase_handoff_path`, optional `inputs.previous_phase_handoff_path`, optional `inputs.known_external_allowlist`, optional `inputs.approved_image_sources`, optional `inputs.local_provenance_exceptions`, and `outputs.log_path`, then writes the JSON image coverage report to `<log_path>.image-coverage.json` next to `outputs.log_path`. The runner never writes `outputs.log_path` itself; the skill run owns the log.

Exit codes:
- `0`: PASS
- `1`: FAIL

## Algorithm

1. Resolve the verifier handoff and producer handoff.
2. Resolve `dist_path`: explicit verifier or producer handoff field first, existing `dist/` under the project second, project build fallback third.
3. Discover image-bearing slots in source-precedence order.
4. Enumerate every rendered `.html` page under `dist_path`.
5. Parse every literal `<img>` and `<video>` with `node-html-parser`; `<video>` emits one entry per `poster`, `src`, and `source` binding as `media_kind: 'video'` (a missing poster binding is `EMPTY`). A video's file is its `src`, else its `data-src`.
6. Resolve each `src` against the built output.
7. Open each page with an `EMPTY` image slot or poster once in the shared browser. Measure at 1440 px, then resize to 360 px. A browser startup error stops the check. Without such a finding the browser stays closed.
8. For each missing slot, find `[data-section="<name>"]` using the component id without `comp-section-`, `comp-block-` or `comp-`, or use `[data-component="<id>"]`. Scroll the section into view and wait two frames. Read visible, nonzero background layers on the section, its descendants and their `::before` and `::after` boxes. Skip `data:`. Only a listed SVG may fill a slot. At each width reserve exact `expected_src` matches first, then assign remaining photos in document order, once per slot and photo.
9. Check each video's own box in its enclosing section at each width. A shown background box must cover the video and its layer must paint at least the video's width or height (1 px tolerance). Use that layer's `background-size` and natural image size. A qualifying photo at either width can supply the poster and also fill a slot.
10. Resolve every distinct CSS file found, including responsive variants. Check approval for each local slot filler, including CSS, when authority is present. Posters require resolution only. Record local stand-ins as review citations.
11. Emit a stable JSON report with per-page citations and `approved_authority`.

## Source Precedence

1. `.render-coverage-report.json` `renderCoverage.imagePropWiring.perPage` as a freshness witness, paired with canonical post-wiring `images[]` data files for per-slot identity.
2. `_component-map.json` entries whose component metadata carries `requiresImage: true`, cross-referenced against route data files.
3. Satellite `06-images/image-manifest.json` when the handoff names `image_slots_path`.
4. Rendered HTML `data-slot="image"` markup fallback, limited to the rendered element.

The first source that declares a route/component/slot identity wins. Later sources do not duplicate that slot.

## Classification

| classification | Meaning | Verdict |
|---|---|---|
| `RESOLVED` | A local `src` resolves to a file under the built output. | PASS |
| `KNOWN_EXTERNAL` | The `src` matches a typed known-external allowlist entry. | PASS |
| `EMPTY` | A required or markup slot has neither a nonempty `<img src>` nor an eligible CSS photo. A video needs both a playback source and a poster (attribute or qualifying CSS photo). | FAIL |
| `BROKEN_SRC` | A rendered `src` is unsafe, external and unallowlisted, outside `dist_path`, or missing on disk. | FAIL |
| `STAND_IN_SRC` | A present local image resolves to a known stand-in source. | PASS (review finding, recorded in `classifications`/citations) |
| `UNAPPROVED_SRC` | A slot-bearing local image resolves but is absent from the approved-source set while approved authority is present. Approval applies to each CSS slot filler. An unlisted SVG cannot fill a slot. Posters are exempt from approval. | FAIL |
| `IMAGE_COVERAGE_NO_DIST` | No explicit built output exists and no project build fallback is available. | FAIL |

## Known External Allowlist

The verifier accepts entries shaped as:

```json
{ "type": "host", "value": "cdn.example.com" }
{ "type": "prefix", "value": "https://cdn.example.com/v2/" }
```

`host` entries match a parsed URL host exactly. `prefix` entries match when the trimmed `src` begins with the declared value. Prefix entries are the explicit escape hatch for otherwise unsafe forms such as `data:image/`.

## Approved Image Provenance

Approved image provenance means the rendered local image source can trace to an approved design asset. `inputs.approved_image_sources` is the final verifier authority and uses built-output-normalized entries:

```json
{ "src": "/assets/hero.abc123.jpg" }
```

When this list is non-empty, the report emits `approved_authority: "present"` and expected slots plus rendered `data-slot="image"` fallback slots must resolve to one of those sources unless `inputs.local_provenance_exceptions` contains the same normalized local source. A CSS background that fills a slot takes the same check. When the list is empty, the report emits `approved_authority: "absent"` and `UNAPPROVED_SRC` cannot fire. `known_external_allowlist` remains only for external sources. An SVG CSS background fills a slot only when this list names it; a `data:` CSS background never does. The approved check does not apply to a CSS poster.

## Src Resolution

The browser skips `data:` backgrounds before resolution. It checks files for other URL layers even when they cannot fill a slot.

Allowlist matching runs first. Without an allowlist match:
- `data:`, `javascript:`, protocol-relative, and traversal forms are rejected.
- Absolute site paths resolve under `dist_path`.
- Relative paths resolve against the rendered HTML file directory.
- HTTP(S) URLs are `BROKEN_SRC` unless allowlisted.
- Existing local `placeholder.svg` classifies as `STAND_IN_SRC`, a PASS-level review finding.
- Existing local sources with `placeholder`, `stock`, or `generic` as boundary tokens classify as `STAND_IN_SRC` unless locally excepted.

## Build Output Shape

The plan's Phase-1 grep target `.claude/hooks/schemas/handoffs/` is not present in the live checkout. The live handoff schema surfaces are centralized under `.claude/hooks/` and `.claude/workflow/orchestrator/`; those surfaces do not declare a framework-owned `dist_path` field today. The verifier therefore consumes optional `dist_path` fields when present, otherwise uses `<project>/dist` after the project build fallback when a project path and `package.json` build script exist.

## Satellite-Network Exclusion

Website and landing-page blueprints wire this verifier into `development-render-verify`. The satellite-network blueprint stays excluded because `.claude/skills/test-audit-satellite-network/subroutines/validation/check-image-slots-and-exif.md` already owns the rendered image-slot and EXIF audit lane for that workspace.

## V1 Limits

- Literal `<img src>` and `<video>` bindings (file is `src`, else `data-src`), plus CSS `background-image` read in a browser only for pages with a missing-picture finding, at 1440 and 360 px, in the slot's section.
- No `<picture>` parsing and no `image-set()` backgrounds.
- No `<svg><image>` parsing.
- Dimensions are used for visibility and poster coverage only. No optimization, format, or perceptual checks.
- No design-system class-signature inference.
- Markup fallback is limited to rendered elements carrying `data-slot="image"`.

With zero declared slots the verifier still checks literal images, video sources and posters. Any failing classification blocks PASS.
