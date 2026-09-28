# Review B: variant-code-carry

Base: 661df5789552efe4c667a80e4c3f3c1f42072e3c
Reviewed head: 2d96c544fdaa5c0ac9887c11f3b3cbff77cfbabf
Verdict: nits

## Coverage

Judged the full diff (95 files) against plan D1-D12/C1-C22, design exclusions, and the implementation report. No AREA.md in diff, so no area-path check applies. Exclusions hold: only owned skill paths + package.json touched; font lines (component-construction 71-72), token templates, and sibling-leaf surfaces untouched. Kits byte-identical; leaf token grep clean (verified at implement).

Verified by reading: observer rewrite (computed stagger, 0ms fallback, data-delay override, arm-then-observe with catch cleanup), styles gating, motion-check variant block + self-test fixtures, both coverage self-test wirings, motion-runtime-fixtures.js assertions (0/40/80/250, three visibility modes, sabotaged-observer cleanup), full verify-variant-parity.ts (dual runs, forced CSS.supports override, 1px boxes, scenario engine, visibility checks, untested/reviewer-approved handling, expect.json mechanism), schemas vs design Interfaces, all doc diffs, and spot fixture pairs (stagger, init-failure arming cleanup order, fail-fallback mechanism). Report evidence (all C21 commands exit 0, red/green per unit) accepted without rerun; tree unchanged since those runs.

## Findings

- N1: parity `--self-test` fail-fixtures assert the named field appears among failures, not that it is the only failure. A future spurious extra failure in a fail-fixture would stay green. Suggest requiring every failure to contain the field (current fields are mode-agnostic, so this holds today).
- N2: contracts.md says manifest `styles[].file` is "the path under `_variant-code/styles/`" but the example is `styles/base.css` (relative to `_variant-code/`). Prose contradicts example; motion-check's `scripts/→scripts/variant/` mapping and all fixtures agree with the example form. One-word doc fix.
- N3: unknown scenario `status` values silently execute as automated. A typo'd status would run instead of erroring. Suggest failing on unrecognized status.
- N4: motion-check reads the manifest from `<project>/_variant-code/manifest.json`, but build docs never state the manifest is available at that path at check time. On real builds the order check may silently fall back to reference-only mode. Document or wire the path.
- N5: unarmed `[data-animate]` keeps effect transforms (e.g. 30px shift) at opacity 1, since only the hiding rule was gated per D8. Passes literal C13 (opacity 1) but JS-off content is displaced, not just revealed. Flag for operator: consider gating effect transforms on arming in a follow-up.

No Fix: every done criterion is met with evidence, all blocking checks green, no broken contract or wrong behavior found. N1-N5 are robustness/doc polish, each repairable without behavior change.
