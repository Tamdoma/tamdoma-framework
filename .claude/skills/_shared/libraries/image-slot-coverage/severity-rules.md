# Severity Rules

| State | Trigger | Verdict |
|---|---|---|
| `RESOLVED` | Local `src` resolves to a file under the build output. | PASS |
| `KNOWN_EXTERNAL` | `src` matches a typed known-external allowlist entry. | PASS |
| `EMPTY` | Expected image-bearing slot has no rendered `<img>` or an empty `src`. | FAIL |
| `BROKEN_SRC` | `src` is unsafe, external and unallowlisted, outside the build output, or missing on disk. | FAIL |
| `IMAGE_COVERAGE_NO_DIST` | No build output can be resolved from the handoff or build fallback. | FAIL |

Failure citations use:

```text
FAIL: <classification>: <page_route>: <component_or_section_id>: <slot_id>: <broken_or_empty_src>: <remediation_hint>
```
