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
6a. When a page still has a missing-picture finding (an `EMPTY` slot, or an `EMPTY` video poster), open that page once in the shared browser at 1440 and 360 px and read the CSS `background-image` photos that show in the slot's section (`[data-section="<name>"]`, the component id without `comp-section-`/`comp-block-`/`comp-`, or `[data-component="<id>"]`), pseudo-elements included. Hidden elements and elements with no size do not count. The first eligible background in the section (preferring the slot's `expected_src` when shown) fills the slot through the same file-existence and approved-source checks as an `<img>`; a `data:` background never fills a slot, and an SVG background fills one only when the approved list names it. The first CSS background on a shown element covering the video box and painted at least as wide or as tall as the video (1px rounding tolerance; painted size from `background-size` and the file's natural size) also clears that video's missing poster, for a video found in the section by its `data-component`/`data-slot`; the file must resolve like a `poster` attribute (exist locally or match the allowlist), but no approved-list check applies to a poster and only `data:` backgrounds are left out for posters. A page with no missing-picture finding never starts a browser. When a needed browser cannot start, the check stops with that browser error: it neither passes nor reports `EMPTY`.
7. Record local stand-in sources such as `placeholder.svg` and boundary-token stand-ins as `STAND_IN_SRC` review findings after file existence is proven.
8. When approved image authority is present, compare slot-bearing local sources against the approved set.
9. Classify every expected slot, markup fallback slot, and unmatched rendered image.
10. Emit a stable JSON report with per-page citations and `approved_authority`.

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
| `EMPTY` | An expected or markup-fallback image-bearing slot has no rendered `<img>`, no eligible showing CSS background in its section, or an empty `src`; a video with neither a `poster` attribute nor a qualifying CSS poster is `EMPTY` on its poster binding. | FAIL |
| `BROKEN_SRC` | A rendered `src` is unsafe, external and unallowlisted, outside `dist_path`, or missing on disk. | FAIL |
| `STAND_IN_SRC` | A present local image resolves to a known stand-in source. | PASS (review finding, recorded in `classifications`/citations) |
| `UNAPPROVED_SRC` | A slot-bearing local image resolves but is absent from the approved-source set while approved authority is present. CSS slot fillers take this check; CSS posters do not, and an SVG CSS background the approved list does not name is left out instead, leaving the slot `EMPTY`. | FAIL |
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

CSS backgrounds from the browser second look are pre-filtered before this order: `data:` backgrounds and SVG backgrounds the approved list does not name (posters: `data:` only) never reach resolution, so the allowlist cannot rescue them and a left-out slot background leaves the slot `EMPTY` rather than `BROKEN_SRC`.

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
- No dimensions, optimization, format, or perceptual checks.
- No design-system class-signature inference.
- Markup fallback is limited to rendered elements carrying `data-slot="image"`.

If no upstream source and no `data-slot="image"` markup declare a slot, the verifier passes with zero slots. That silent-PASS surface is intentional for v1; the upstream remediation is stricter `requiresImage` discipline in `design-create-components`.
