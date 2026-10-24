# Leaf draft review C

Disagreements only, as implementer. Main 042d4644d, 2026-10-21.

## review-case-recorder

- Brief criterion 1 requires a committed case with fourteen peers, but no What item or owned surface produces one. What item 4 converts only today's stub seed (one reviewed site, one peer, `run-unit-outcome-proof.ts` `seedRendered`). The fourteen-peer cases belong to `review-profile-teeth`, which is blocked by this leaf, so the criterion cannot be met inside this leaf as written.
  Change brief criterion 1 to: "`run-unit-outcome-proof.ts --kind rendered-review --case <dir> --dry-run` prints the handoff and launch argv for the committed stub case and for a synthetic fourteen-peer case the leaf's own tests build from the stub peer, and launches no claude session."

## phone-chrome-fit

- Design, Standing design interpretation: "proven through the existing Playwright-based `page-measure.mjs` capture path, headless Chromium, trace on." `page-measure.mjs` (file header) drives the browser through blepsis CDP sessions; Playwright only supplies the Chromium binary path. There is no Playwright API or trace to extend. An implementer following this line looks for the wrong surface.
  Change to: "proven through the existing `page-measure.mjs` capture path (blepsis CDP ops against headless Chromium)."

## design-profiles

- Brief criterion 4 requires exactly one font preload per built site, but Leaf architecture owned surfaces omit the code that emits page `<head>` links. The stylesheet and icon links are emitted in `render-page.ts` (head assembly using `ctx.assets`), and the assets record type lives in `templates/context.ts`. Neither file is owned, so the preload has no home.
  Add to owned surfaces: "`.claude/skills/dev-render-satellite/scripts/render-page.ts` head assembly and `templates/context.ts`: the assets record gains the profile's font files and the one preloaded face."
- Changed state and its consumers omits `scripts/check-colour-allowlist.ts`, which calls `tokensToStylesheet(parseTokensYaml(...))` twice and parses the generated CSS. If the plan passes the profile beside tokens, this consumer breaks unlisted; if the profile flows through tokens, say so against this consumer.
  Add under Changed state: "`tokensToStylesheet` callers outside the pipeline: `check-colour-allowlist.ts` and the geometry and viewport tests. Open for the plan with the tokens-versus-profile flow."
- Same Playwright line as phone-chrome-fit, in the Standing design interpretation ("existing Playwright measurement path"). Same replacement.

## header-mark

- Criterion 1 cannot be met within the owned surfaces for a fresh site. Prepare runs inside the frozen bundle: `render-bundle-entry.ts` accepts a prepare request carrying only site root and id and calls `prepareSiteDist`. No favicon assignment or PNG exists for a fresh site at that point: assignment and PNG production live in the outer layer (`render-sites.ts` favicon plan and commit during final render), and the PNG is drawn outside the bundle (`favicon-assign.ts`, verified and committed around the bundle run). The design instead assigns the file writes to `site-dist.ts` "from the existing favicon assignment", which does not exist yet in prepare, and forbids assigning or any fallback. No owned surface can create the file prepare must reference.
  Change Brief What item 2 to: "`/favicon.png` is written in every page-emitting mode. In prepare, the `photo-gate.ts` prepare caller produces it from the site's favicon assignment using the existing favicon plan and commit functions; for a fresh site that assignment is created there, by the existing allocator, before preview pages are read. The header reads the assignment and never assigns. No second allocator, no fallback to the old logo."
  Add to owned surfaces: "`.claude/skills/dev-render-satellite/scripts/photo-gate.ts` (the prepare caller) and the prepare use of `favicon-assign.ts` plan and commit; `render-bundle-entry.ts` prepare contract unchanged."
- The same criterion assumes `/favicon.png` resolves in prepare output. Prepare writes preview HTML under `06-images/preview/` with relative assets (`preview.css`, `../logo.svg` in the prepare assets record, `site-dist.ts` prepare branch). A root-absolute mark path resolves only if a server roots at that preview directory, which no owned surface establishes.
  Change criterion 1 to: "In final renders every page's header shows an image served from `/favicon.png` whose bytes equal the site's favicon file; in prepare the preview pages reference the favicon file written beside them by a relative path, bytes equal. In both, the business name follows once as text and no logo image appears in the header."

## review-profile-teeth

- Missing blocked-by: `phone-chrome-fit`. This leaf's cases are committed review inputs recorded under G2, and `phone-chrome-fit` changes two model-facing inputs of the same review (rubric Step 2, `menu-open` and `header` measured shape). Taken review-proof requires every leaf that changes a model-facing input to re-record the affected recordings under its own grant. If this leaf merges first, `phone-chrome-fit` must then re-record this leaf's two fifteen-site cases, which are outside G1's operations ("over the committed stub case") and its 5-session ceiling. Nothing currently prevents that merge order.
  Change state.yaml `blocked-by` to add `phone-chrome-fit`, and add to the brief, under the blocked-by paragraph: "Blocked by `phone-chrome-fit`: this leaf's cases are captured and recorded once, on the final measured shape and rubric Step 2 that leaf ships."
