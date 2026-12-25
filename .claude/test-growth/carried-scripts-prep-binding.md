# carried-scripts-prep-binding — test census reason

Areas touched: `.claude/hooks`.

The leaf extends kept test (i) in `.claude/hooks/tests/blueprint-phase-split.test.ts` by +7 lines net: `development-page-assembly-prep` must now bind `chosen_variant_path` exactly as `development-page-assembly` and `development-build-verify` do, so the layout step reads the approved page and places each carried script in the head or the body as that page does. No new kept case is added; the step was committed at planning with its `Test-Change:` trailer, and the remaining criteria are proven by the motion-mount self-test steps and the recorded Astro build.
