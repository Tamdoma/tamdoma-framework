# Render Coverage

Render-layer slice: body + meta-presence-only

Read:
- `phase_handoff_path`
- `previous_phase_handoff_path` when needed for expected content strings
- the built output directory and source specification artifacts named in the handoff

Cross-reference:
1. Run the project build command declared by the phase contract.
2. Sample one rendered page per template type plus any custom-layout pages.
3. Grep the sampled built HTML files for expected content strings taken from the specification.

PASS threshold:
- PASS only if the build succeeds and each sampled page contains its expected content strings.

FAIL threshold:
- FAIL if the build fails or any sampled page is missing required content.

coverage_basis: scope=sample; surface=one rendered page per template type plus custom-layout pages; renditions=built HTML
