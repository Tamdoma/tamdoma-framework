# Final-shape check 2, slot B

## C1

- **F1: The deploy-prep attachment misses the client-review fix loop.** `dev-cf-workers-deploy/SKILL.md`, `routes`, maps `prep` to `prep/emit-deploy-config` and `review-deploy` only to `phases/review-deploy`. `scripts/deploy-core.ts`, `runReviewDeploy`, does not call `runPrep` or check local `dist`; it writes review config, commits the declared source paths, triggers Workers Builds, and probes the deployment. `local-business-website.md`, **Phase 6r: Site Client Review**, explicitly sends each fix through `dev-assemble-batch` and then `review-deploy`, without prep. Therefore 2.c does not test those repaired forms. The simpler attachment is the shared producer's `targeted/apply-site-annotations.md`, **Step 4: Verify Before Proof**, which this batch repair already consumes. Run the same closing check there before Step 5 appends proof. This covers the repair without adding an ineffective deploy-prep attachment.

- **F2: The unconditional freshness gate contradicts preserving hand-written headers.** 2.b compiles only when CSP inputs or a recorded `csp` block exist, while 2.a runs the unchanged freshness script on all five routes. `dev-build-astro/scripts/verify-csp-freshness.ts`, `run`, guards only the recorded fingerprint/header comparison with `hasCspRecord`. It always renders compiler-owned headers and compares the entire shipped `_headers` against them. A targeted edit to a site with hand-written headers therefore gains a blocking `HEADERS_STALE` even though its compiler was deliberately skipped. Proof command: a Python `TemporaryDirectory` fixture wrote `dist/_headers` containing `default-src 'self'; form-action https://submit-form.com`, supplied no contribution flags and no build-origin record, then ran `bun .claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts --project <fixture> --dist-root <fixture>/dist`. Result: exit **1**, `HEADERS_STALE reason=drift`. The fixture was deleted. Apply the compiler-ownership condition to the freshness gate too, leaving the browser check to test hand-written policy as shipped.

## C2

none

## C3

none

## C4

none
