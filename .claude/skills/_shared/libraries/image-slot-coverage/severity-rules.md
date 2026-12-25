# Severity Rules

| State | Trigger | Verdict |
|---|---|---|
| `RESOLVED` | Local `src` resolves to a file under the build output. | PASS |
| `KNOWN_EXTERNAL` | `src` matches a typed known-external allowlist entry. | PASS |
| `EMPTY` | Expected or markup-fallback image-bearing slot has no rendered `<img>`, no eligible showing CSS background in its section, or an empty `src`; a video with neither a `poster` attribute nor a qualifying CSS poster is `EMPTY` on its poster binding. | FAIL |
| `BROKEN_SRC` | `src` is unsafe, external and unallowlisted, outside the build output, or missing on disk. | FAIL |
| `STAND_IN_SRC` | Present local `src` resolves to a known stand-in source. | PASS (review finding, recorded in `classifications`/citations) |
| `UNAPPROVED_SRC` | Slot-bearing local `src` resolves but is absent from the approved-source set while approved authority is present. CSS slot fillers take this check; CSS posters do not, and an SVG CSS background the approved list does not name is left out instead, leaving the slot `EMPTY`. | FAIL |
| `IMAGE_COVERAGE_NO_DIST` | No build output can be resolved from the handoff or build fallback. | FAIL |

Failure citations use:

```text
FAIL: <classification>: <page_route>: <component_or_section_id>: <slot_id>: <broken_or_empty_src>: <remediation_hint>
```
