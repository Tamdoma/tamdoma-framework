# Severity Rules

| State | Trigger | Verdict |
|---|---|---|
| `RESOLVED` | Local `src` resolves to a file under the build output. | PASS |
| `KNOWN_EXTERNAL` | `src` matches a typed known-external allowlist entry. | PASS |
| `EMPTY` | A required or markup slot has neither a nonempty `<img src>` nor an eligible CSS photo. A video needs both a playback source and a poster (attribute or qualifying CSS photo). | FAIL |
| `BROKEN_SRC` | `src` is unsafe, external and unallowlisted, outside the build output, or missing on disk. | FAIL |
| `STAND_IN_SRC` | Present local `src` resolves to a known stand-in source. | PASS (review finding, recorded in `classifications`/citations) |
| `UNAPPROVED_SRC` | Slot-bearing local `src` resolves but is absent from the approved-source set while approved authority is present. Approval applies to each CSS slot filler. An unlisted SVG cannot fill a slot. Posters are exempt from approval. | FAIL |
| `IMAGE_COVERAGE_NO_DIST` | No build output can be resolved from the handoff or build fallback. | FAIL |

Failure citations use:

```text
FAIL: <classification>: <page_route>: <component_or_section_id>: <slot_id>: <broken_or_empty_src>: <remediation_hint>
```
