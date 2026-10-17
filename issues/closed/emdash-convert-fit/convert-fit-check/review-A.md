# check-issue convert-fit-check review-A

Reviewed `1f2201dea..81c93055e` in `/home/ivan/.akrogon/worktrees/framework/convert-fit-check`. Head `81c93055ed9f50a6917c78107295c2f7f278cb29`. Verify: `verify leaf 81c93055e: green` (implement-phase verify; no code commits since).

## Checks this phase

- `check review-spine: 1 implementation/check-review-spine-1792140655656-3010774.log`
- `check review-spine-retry: 1 implementation/check-review-spine-retry-1792140829371-3042115.log`

Both spine runs fail identically at `run-gates` `script-execution`: `SCRIPT_EXECUTION_ADAPTER_FAILED: open_tab: legacy-runtime-unmigrated` — the adapter refuses the legacy runtime at `~/.tamdoma/browser-core/runtime` because stale blocking entries sit in it. Host state, no cause in the diff: the diff only adds one argv element to the spine write-profile step, and the earlier `write-profile`/`build-seed`/`fill-local` stages plus the conversion-step test pass. `test:emdash-conversion` sits in no `framework:verify` lane, so the merge gate never runs this file. Residual risk, not a blocker: the same flake hits merge's `akrogon verify` only if spine enters a lane later.

## Findings

### F1 [Fix] `predictedWritePaths` over-predicts a surviving `about.astro`

`convert-shared.ts:177-180` adds `src/pages/about.astro` whenever `hasPagesData || dropAbout`, but the writer only removes `about.astro` when `dropAbout` (`write-profile.ts:511`). With `src/data/pages/*.json` present and an `about.astro` that survives (no relative data import), the file is kept untouched yet skipped by both import scans, so an alias import (`@data/...` into `src/data`) survives the conversion unflagged — violating the criterion "no file may import `src/data`." Repair: add `about.astro` to the set only under `dropAbout`; keep `[slug].astro` under `hasPagesData || dropAbout`.

### F2 [Fix] `predictedWritePaths` over-predicts the offer subtree

`convert-shared.ts:193-196` marks every existing file under `src/pages/<offerSlug>/` as replaced. The writer (`offer-routes.ts:50-67`, called at `write-profile.ts:449`) writes only `<slug>.astro` and `<slug>/v/[variant].astro`; `offer.deletes` is returned but write-profile never applies it. An existing `src/pages/<slug>/index.astro` or sibling file with `src/data` imports is skipped by the scans, survives next to the new flat route (a route conflict on top of the stale imports), and converts unflagged. Repair: predict exactly the paths the writer emits for the offer, or apply `offer.deletes` in write-profile and predict accordingly.

### F3 [Fix] `importedNames` binds only default imports

`convert-fit.ts:202-211` captures `import X from` but not `import { X } from` or `import * as X from`. A project using `import { VitePWA } from "vite-plugin-pwa"` + `vite.plugins: [VitePWA()]`, or a named-import integration, passes silently and the plugin is dropped by the kit config. The kit config itself uses named imports (`{ cacheCloudflare }`, `{ d1, r2 }`, `{ defineConfig }`, `{ github }`), which masks this in the fixture. Repair: bind named and namespace specifiers too; consider flagging bare identifiers inside `integrations` (a default-imported integration referenced without a call also escapes today).

### F4 [Fix] Missing `logo.src` is not a finding — regression in refusal cleanliness

`convert-fit.ts:128` guards the logo check with `typeof logo.src === "string"`, so `site-chrome.json` with no `logo` key produces no finding. write-profile then computes `logoSrc = ""` and crashes mid-run on `readFileSync(<project>/public/)` (`write-profile.ts:370`, `jsStringLiteral(readFileSync(...logo file))`) as `WRITE_PROFILE_FAILED` — where the removed `BRAND_FILE_MISSING` guard refused cleanly before any write. Repair: emit `BRAND_FILE_MISSING` when `logo.src` is not a non-empty string.

### F5 [Fix] `kit/quickref.md` failure-codes line is stale

`kit/quickref.md:57` still documents write-profile as throwing `BRAND_FILE_MISSING`, `DATA_IMPORT_REMAINS`, and `MIDDLEWARE_EXISTS` directly. After this diff those are findings inside `CONVERT_UNFIT`. Repair: update the line to name `ENV_MISSING`/`USAGE`/`CONVERT_UNFIT` and point at convert.md's finding table.

## By-design notes (no defect)

- Preflight's own env/brand/pin halts still run before the collector, so `BRAND_FILE_MISSING` is unreachable via preflight — preflight refuses first either way, consistent with "preflight refuses when any check fails."
- `GENERATED_FILE_CHANGED` only covers conversions that ran after this revision; the documented limitation stands (older conversions have no ledger, check passes).
- Double findings on one line (e.g., `DATA_IMPORT_REMAINS` + `CHROME_DATA_OUTSIDE_REWRITE`) are intended; the code named in the criterion is the import-path code.

## Verdict

Changes required — Fixes merge back into implement (no advance). AC1–AC8 proofs are green on head; the gaps above are coverage holes the tests don't reach, not failing proofs.
