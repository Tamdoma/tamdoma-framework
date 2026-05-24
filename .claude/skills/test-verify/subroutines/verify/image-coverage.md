# Image Coverage

Render-layer slice: image-slot presence + src resolution.

Read:
- `phase_handoff_path`
- optional `previous_phase_handoff_path`
- optional `known_external_allowlist`
- the built output directory resolved by `.claude/skills/_shared/libraries/image-slot-coverage/`

Cross-reference:
1. Run `.claude/skills/_shared/libraries/image-slot-coverage/scripts/run-coverage.ts --handoff <test-verify-handoff-path>`.
2. Consume `.render-coverage-report.json` plus post-wiring data files as the primary slot inventory when present.
3. Fall back to `_component-map.json` `requiresImage: true`, satellite `image-manifest.json`, then rendered `data-slot="image"` markup.
4. Enumerate every rendered HTML page and resolve every literal `<img src>` against the build output or typed known-external allowlist.

PASS threshold:
- PASS only when every image-bearing slot resolves to `RESOLVED` or `KNOWN_EXTERNAL`, and every rendered `<img src>` resolves or is allowlisted.

FAIL threshold:
- FAIL with per-page citations for `EMPTY`, `BROKEN_SRC`, or `IMAGE_COVERAGE_NO_DIST`.
