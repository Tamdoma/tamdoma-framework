# Build recording provenance

- Producer: deterministic local Astro build. No model or outside service call.
- Original capture: 2026-12-07T03:10:28.141Z, from the staging of `schema-spine.test.ts stage 11` before its build stage was cut.
- Verified input revision: `4092f256210ccf07cef98169582d8c7cb7acb800`. The build fixture, recorded upstream inputs and producer scripts are unchanged from the original capture.
- Capture command: `bun capture-status404.ts <scratch-checkout-root>`. The complete recovered command source is preserved as the `status404` procedure in leaf `cut-heavy-hooks-shared`, `implementation/build-capture-source.md`.
- Verification capture: 2026-12-07, `akrogon run-check --name repair-f4-recapture`, run `fd33899b-eaf4-402e-8479-a8b76f59d2fa`, exit 0. Its quoted build and comparison results are in that leaf's implementation report.
- Result: the regenerated output matches these committed bytes. Only generated `built_at`, scratch `built_root`, and the composition trace path differ between runs. Build identities and rendered content are compared unchanged.
- These original payload files were preserved. To change the input or output, recapture through the recorded procedure rather than editing recording bytes.
