---
name: text-contrast-measurement
parent_skill: test-verify
inputs:
  required:
  - key: phase_handoff_path
    type: path
    description: Handoff JSON for the phase being verified
  optional:
  - key: previous_phase_handoff_path
    type: path
    description: Previous phase handoff when verification needs upstream context
  - key: dist_root
    type: path
    description: Freshly rebuilt Astro dist directory.
  - key: project_path
    type: path
    description: Astro project root holding .build-published.json; the report lands at <project_path>/.text-contrast-report.json.
  - key: composition_maps_path
    type: path
    description: Composition-maps directory for producer attribution; when absent the script searches the conventional .spec workspaces path.
outputs:
  - key: repairs
    type: path
    description: "Repairs envelope at dirname(outputs.log_path)/repairs.json. Emit procedure and findings schema: the test-verify SKILL.md Step 4 Repairs epilogue (every route)."
---

# Text Contrast Measurement

Render-layer slice: measured WCAG text contrast on the published build.

Read:
- `phase_handoff_path`
- `dist_root` from inputs, else the producer handoff's `outputs.dist_root`
- `project_path` from inputs, else the producer handoff's `outputs.project_path` or `inputs.project_path`
- `composition_maps_path` from inputs when declared; the script otherwise searches the conventional `.spec/workspaces/*/deliverables/design/compositions/*/` directories

Cross-reference:
1. Run `bun .claude/skills/test-verify/scripts/measure-text-contrast.ts <project_path> --dist-root <dist_root>`, adding `--composition-maps-path <composition_maps_path>` when the input is declared.
2. The script serves `dist_root` over loopback and measures every rendered text element in headless Chromium at 360px and 1440px viewports, in light scheme plus dark scheme when the emitted CSS carries `prefers-color-scheme: dark`. Each element's background is resolved by compositing alpha layers up the ancestor chain; gradient/image backgrounds, opacity-below-1 layers, pseudo-element backgrounds, `out-of-flow overlay`, and `aria-hidden: decorative unless reviewed` resolve to `unresolved`, never a pass. Thresholds are WCAG AA text: 4.5:1, or 3:1 for text at 18pt+/14pt bold+ (links and buttons included).
3. Read the emitted report at `<project_path>/.text-contrast-report.json`: `{findings: [{route, viewport, scheme, selector, ratio, threshold, state, producer}], coverage_basis}`. `producer` is the page composition's component id when composition maps are discoverable, else `dev-build-astro`.
4. Script exit 0 is a clean report; exit 1 means at least one `fail` finding, or a named `DIST_ROOT_*` error on stderr before measurement.

PASS threshold:
- PASS only if the script exits 0 (no finding with state `fail`). Findings with state `unresolved` are cited in the log but never fail the gate and never count as passes.

FAIL threshold:
- FAIL with `TEXT_CONTRAST_FAIL:<route>:<viewport>:<scheme>` per report finding with state `fail`, citing the finding's selector, measured ratio, and threshold.
- FAIL with the script's named `DIST_ROOT_*` code when the script exits 1 before measurement.
- FAIL with `TEXT_CONTRAST_RUN_FAILED` when the script exits nonzero without a `DIST_ROOT_*` code and no report was written.

Unresolved handling (W3C G18 pixel-evidence path):
- For each `unresolved` finding the agent may obtain numeric pixel evidence: sample the rendered pixels immediately adjacent to the element's glyphs, derive the effective background color, compute the contrast ratio against the measured foreground, and classify the element pass/fail inline with the sampled values cited in the log. Alternatively repair the styling (remove the image/gradient, opacity, or pseudo-element background; or declare a solid backing layer) and rerun the script.
- A finding with reason `aria-hidden: decorative unless reviewed` is resolved when the reviewer records the text as decorative, or measures it with pixel evidence and records the result.
- An unresolved finding is never a measured pass.
- An unresolved finding left unexamined stays reported; it does not produce a repairs row.

coverage_basis: scope=census; surface=every built HTML route and every rendered text element; renditions=rendered DOM at 360px and 1440px viewports in light scheme plus dark scheme when emitted

Repairs mapping (route `development-render-verify`):

| finding | kind | items content |
|---|---|---|
| `TEXT_CONTRAST_FAIL:<route>:<viewport>:<scheme>` | `failing_checks` | the check code, the page, and each finding's selector, measured ratio, and threshold |
| `DIST_ROOT_*` or `TEXT_CONTRAST_RUN_FAILED` | `unmappable` | the code plus the stderr detail |

Resolve each flagged page to its page-assembly batch unit per the page-unit derivation in `verify/render-coverage.md` (slug from the finding's route). `DIST_ROOT_*` and `TEXT_CONTRAST_RUN_FAILED` name no page: record them with `kind: unmappable`; emit exits 1 with the finding named, the blocked verdict stands, and no repairs file is written. Any other FAIL finding that names no batch unit (for example the finalize-written 404 page) is recorded the same way.
