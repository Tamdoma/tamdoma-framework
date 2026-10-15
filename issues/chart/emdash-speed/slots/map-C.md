# Territory Map — Slot C (`#260`–`#268` at `main` `28d1f011c`)

---

## 1. Per-Report Verification (`#260`–`#268`)

### `#260` — `advertising-landing-page`: `copy-verify` always ends with residue because `check-writing-pages.ts` needs a `write-content` `manifest.yaml` that landing copy never writes
- **Still present on `main`:** `yes`
- **Evidence (`path:line`):**
  - `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:26-47, 499-575, 1357` runs `write-draft-landing-copy` at `copy-prep` (`route: prep`) and `copy-execution` (`route: execution`), explicitly replacing `write-content` / `write-batch` (`:1357`).
  - `.claude/skills/write-draft-landing-copy/SKILL.md:296-304` and `.claude/skills/write-draft-landing-copy/kit/landing-page-copy.template.md:1-113` write `prep/{voc-synthesis,awareness-and-offer-mode,trust-signal-plan,section-sequence}.md` and `{landing-page,landing-page-variants,disclaimer,privacy-policy,field-mapping}.md` using standard markdown headings (`## Hero Section`, etc.) — no `manifest.yaml`, no unit specs, and no `<!-- section: id -->` or `<!-- METADATA -->` HTML comment blocks.
  - `advertising-landing-page.md:43-47` (`copy-verify`) dispatches `test-verify` with `route: writing`. `.claude/skills/test-verify/SKILL.md:124-126` maps `route: writing` to `subroutines/verify/content-writing-coverage.md` and `subroutines/verify/proper-noun-consistency.md`.
  - `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md:44, 49-53, 63` unconditionally runs `bun .claude/skills/test-verify/scripts/check-writing-pages.ts "$ARGUMENTS"`, which at `.claude/skills/test-verify/scripts/check-writing-pages.ts:35-46, 65-81, 161-165` requires `inputs.manifest_path` (`join(contentRoot, 'manifest.yaml')`) and checks `write-batch` HTML comment section markers, exiting `2` (`inputs.manifest_path: path not found: .../deliverables/writing/landing-copy/manifest.yaml`) on every landing-page run.
- **Simplest fix:** In `.claude/skills/test-verify/scripts/check-writing-pages.ts` and `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md`, detect the landing-copy shape (`prep/section-sequence.md` present under `content_root` and `manifest.yaml` absent) and verify `landing-page.md`, `landing-page-variants.md`, `disclaimer.md`, `privacy-policy.md`, and `field-mapping.md` against the sections declared in `prep/section-sequence.md` and the `write-draft-landing-copy` contract, while preserving the existing `manifest.yaml` + `<!-- section: ... -->` check for `write-content` batch outputs.
- **Size:** `small`

---

### `#261` — `advance-phase.ts` refuses to close a phase forever once an earlier attempt on that handoff hit a hard break, even after a successful rerun
- **Still present on `main`:** `yes`
- **Evidence (`path:line`):**
  - `.claude/workflow/scripts/advance-phase.ts:749-764`: For non-parallelizable, non-`repairs_with` phases (such as `copy-verify`), lines `759-763` require `recordExcusedByAcceptance(state, entry.record, entry.key, { phaseEnteredAt: enteredAt })` for every dispatch record with `failure_evidence !== undefined`, else fail with `failed record ${entry.key} for phase ${args.from} is neither superseded nor accepted` (`:761`).
  - Three compounding defects cause an earlier PreToolUse `contract-input` hard break on the handoff to poison phase close forever:
    1. `recordExcusedByAcceptance` (`advance-phase.ts:216-226`) checks `attributed.every(...)` across all `state.triage_problems` where `problem.dispatch === key`. Because `residueDisposition` (`.claude/hooks/infrastructure/residue-triage.ts:433-440`) always returns `{ status: 'hard-break', current: true }` for `problem.kind === 'hard-break'` and does not consult `isStaleHardBreak`, any historical `hard-break` entry on that handoff key causes `recordExcusedByAcceptance` to return `false` even when all current residue on the rerun was accepted.
    2. `isStaleHardBreak` (`advance-phase.ts:520-528`) only considers a hard break stale when `window.failure_evidence === undefined`. When a same-handoff rerun passes PreToolUse and finishes with *accepted residue*, `window.failure_evidence` is the residue string (`'residue coverage in log: ...'`), so `isStaleHardBreak` returns `false` — treating the resolved PreToolUse `contract-input` refusal as still live!
    3. Unlike `checkManifestRule` (`advance-phase.ts:396-403`), the non-parallelizable loop at `advance-phase.ts:759-763` has no superseding check when a *new* handoff file is dispatched for the same phase and completes cleanly (or with accepted residue). Moreover, `.claude/hooks/scripts/record-residue-acceptance.ts:90-92` (`--print-report`) calls `readTriageProblems()` (`residue-triage.ts:176-178`) without filtering out stale/superseded hard breaks, blocking `admin-triage-residue` on ghosts.
- **Simplest fix:**
  1. When `openSkillDispatch` (`.claude/hooks/infrastructure/hook-state-tracking.ts:398-445`) opens a dispatch window on `handoffKey` after PreToolUse passes, prune or mark superseded any prior `triage_problems` entry on `handoffKey` with `kind === 'hard-break'` and `category === 'contract-input'`.
  2. In `isStaleHardBreak` (`advance-phase.ts:520-528`), also treat a hard break as stale when `window.completed === true && window.opened_at > problem.recorded_at` (or when `recordExcusedByAcceptance` excuses the current run's residue), and filter `isStaleHardBreak` out of `recordExcusedByAcceptance` (`advance-phase.ts:216-226`) and `record-residue-acceptance.ts:90-92`.
  3. Add the superseding-attempt check (matching `advance-phase.ts:396-403`: a later record for the same `(phase, skill)` in the current phase epoch that is clean or accepted) to `advance-phase.ts:759-763`.
- **Size:** `small`

---

### `#262` — `design-create-design-system` `token-contrast` gate always fails `GATE_INPUT_UNBOUND` on `design_system_path` for create runs
- **Still present on `main`:** `yes`
- **Evidence (`path:line`):**
  - `.claude/skills/design-create-design-system/verification-gates.json:15-24` declares a single `token-contrast` gate (`phases: ["*"]`, no `routes` filter) with `args: ["--verify", "${deliverable_dir}/tokens.yaml", "${output_path}/05-design-system/tokens.yaml", "${design_system_path}"]`.
  - `.claude/skills/design-create-design-system/SKILL.md:58-108, 179-186` and `subroutines/targeted/apply-change.md:7-11` show three mutually exclusive input contracts by route:
    - `default` (create): binds `output_path` (`deliverables/design/design-system`), never `design_system_path`.
    - `satellite` (create inside mockups): binds `output_path` (`deliverables/design/mockups`), writes `${output_path}/05-design-system/tokens.yaml`, never binds `design_system_path`.
    - `targeted` (surgical change): binds `design_system_path` (`.../tokens.yaml`), never binds `output_path`.
  - `.claude/hooks/posttool/skill-completion.ts:1029-1054, 1433-1449` (`resolveGateArg`) requires every `${key}` placeholder in `gate.args` to resolve to a non-empty string, failing closed with `GATE_INPUT_UNBOUND` (`gate token-contrast: placeholder ${design_system_path} is not bound in handoff or runtime context`) on every create run (`default` or `satellite`), and failing on `${output_path}` on every `targeted` run.
  - Note also `.claude/skills/design-create-design-system/verification-gates.json:5-14`: `satellite-tokens-schema` uses `phases: ["*"]` with `--tokens-path ${deliverable_dir}/tokens.yaml`, even though `satellite` route writes `${output_path}/05-design-system/tokens.yaml`.
- **Simplest fix:** Split `token-contrast` into route-scoped gate entries in `.claude/skills/design-create-design-system/verification-gates.json:15-24` using the existing `routes` field supported by `gateAppliesToContext` (`skill-completion.ts:1103-1122`):
  - `routes: ["default"]` → `["--verify", "${output_path}/tokens.yaml"]`
  - `routes: ["satellite"]` → `["--verify", "${output_path}/05-design-system/tokens.yaml"]` (and scope `satellite-tokens-schema` at `:5-14` to `routes: ["satellite"]` with `--tokens-path ${output_path}/05-design-system/tokens.yaml`)
  - `routes: ["targeted"]` → `["--verify", "${design_system_path}"]`
- **Size:** `small`

---

### `#263` — EmDash sites cache pages at the edge for only 5 minutes (`maxAge: 300`), so low-traffic sites render most visits from D1 and feel slow
- **Still present on `main`:** `yes`
- **Evidence (`path:line`):**
  - `{ maxAge: 300, swr: 86400 }` is hardcoded in four places:
    1. `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs:43-52` (`cacheCloudflare({ maxAge: 300, swr: 86400 })`)
    2. `.claude/skills/dev-build-emdash/scripts/write-profile.ts:523, 533, 544-545` (writes `maxAge: 300, swr: 86400` into converted `astro.config.mjs` and checks `/maxAge:\s*300/`)
    3. `.claude/skills/dev-build-emdash/scripts/lib/offer-routes.ts:71-72` (`Astro.cache.set({ maxAge: 300, swr: 86400, tags: [...] })`)
    4. `.claude/skills/dev-build-emdash/scripts/add-offer.ts:632` (offer variant template `maxAge: 300, swr: 86400`)
  - Every EmDash route already sets cache tags for instant purge on admin save (`pattern-emdash-home-route.astro:41-45`, `pattern-emdash-entry-route.astro:48-52`, `pattern-emdash-offer-route.astro:46-50`, `pattern-emdash-offer-variant-route.astro:56-60`, `pattern-emdash-sitemap-route.ts:192`).
  - Per Cloudflare Cache-Control documentation (<https://developers.cloudflare.com/cache/about/cache-control/>, read 2026-10-15), `s-maxage` (`maxAge` on `cacheCloudflare`) governs freshness per Cloudflare edge data center (colo) and enforces `proxy-revalidate` semantics once stale, so on a low-traffic local-business site a 5-minute `maxAge` expires between real visitors in almost every edge colo, forcing cold Worker + D1 renders (~1.0–2.6s TTFB).
- **Simplest fix:** Raise `maxAge` from `300` to `86400` (24 hours; or `604800` / 7 days, since EmDash tag purging invalidates edited pages immediately on save) across all 4 files (`.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs:50`, `.claude/skills/dev-build-emdash/scripts/write-profile.ts:523, 533, 544`, `.claude/skills/dev-build-emdash/scripts/lib/offer-routes.ts:71`, `.claude/skills/dev-build-emdash/scripts/add-offer.ts:632`) and update the corresponding assertions in `verify-emdash-fixtures.ts` / `verify-add-offer.ts`.
- **Size:** `small`

---

### `#264` — EmDash kit serves CMS uploads as original files: no resize, compression or WebP for client-uploaded images
- **Still present on `main`:** `yes`
- **Evidence (`path:line`):**
  - `.claude/skills/dev-build-astro/kit/emdash/adapters.ts:180-197` (`withAlt`) rewrites every CMS media object with a `storageKey` to `src = "/_emdash/api/media/file/" + encodeURIComponent(storageKey)`.
  - `.claude/skills/dev-build-emdash/scripts/write-profile.ts:483-486` copies `adapters.ts`, `middleware.ts`, `worker.ts`, and `live-types.ts` into the converted site (`pattern-emdash-image.astro` is never copied), and converted `src/components/comp-*.astro` render `<img src={image.src} alt={image.alt} />`, serving raw multi-MB uploads straight from R2 via `/_emdash/api/media/file/...`.
  - `.claude/skills/dev-build-emdash/scripts/lib/compare.ts:102-123, 281-283` (`crawl-compare`) enforces raw byte-for-byte SHA-1 equality (`ea.sha1 !== ab.sha1`) between the static build's `<img>` response and the EmDash build's `<img>` response — which is *why* the leaf author routed `withAlt` to `/_emdash/api/media/file/` instead of `/_image`, directly violating the handed-off lock in `issues/chart/emdash-cms/forks/media.md:19, 23-26` (`2a` + `Q1 pay`: "EmDash `Image` with the `IMAGES` binding... resizing covers every content image in EmDash, including imported ones, from launch").
  - Primary Cloudflare Images binding documentation (<https://developers.cloudflare.com/images/optimization/binding/index.md>, updated 2026-09-02, read 2026-10-15): transformations via the `IMAGES` binding are billed once per unique `(original image, parameters)` combination per calendar month and cached at the edge when `Cache-Control` is set (`.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-middleware.ts:22-42` already sets `Cache-Control: public, max-age=3600` on both `/_image` and `/_emdash/api/media/file/`).
- **Simplest fix:**
  1. In `.claude/skills/dev-build-astro/kit/emdash/adapters.ts:180-197` (`withAlt`), route raster `storageKey` media URLs (non-`.svg`) through Astro/EmDash's `/_image` endpoint backed by the `IMAGES` binding: `/_image?href=${encodeURIComponent('/_emdash/api/media/file/' + encodeURIComponent(storageKey))}&w=${cappedWidth}&f=webp` (using the media object's `width` capped at `1920`, or `1920` when omitted, and leaving `.svg` on `/_emdash/api/media/file/...`).
  2. In `.claude/skills/dev-build-emdash/scripts/lib/compare.ts:102-123, 281-283`, update `crawl-compare` image verification so that when the EmDash image URL is served via `/_image` (`Content-Type: image/webp` or `image/avif`), it verifies `200 OK`, non-empty valid image response, and matching `alt` / DOM slot rather than requiring the transformed WebP bytes to have the same SHA-1 as the pre-conversion source file.
  3. Raise `/_image` and `/_emdash/api/media/file/` `Cache-Control` in `pattern-emdash-middleware.ts:34, 41` from `max-age=3600` to `public, max-age=31536000, immutable` (or `max-age=86400`) since `storageKey` includes a unique upload key.
- **Size:** `small` (or `medium` if also emitting `srcset` in `withAlt`)

---

### `#265` — `check-font-delivery` reads `font-family: var(--x)` as a font name and halts mockup finalize with `FONT_NOTE_STALE`
- **Still present on `main`:** `yes`
- **Evidence (`path:line`):**
  - `.claude/skills/_shared/scripts/check-font-delivery.ts:36-43, 87-103, 151-155`: `FONT_FAMILY_RE = /font-family\s*:\s*([^;}]+)/gi` (`:43`) and `cssFamilies` (`:87-96`) split every `font-family` declaration on `,` and push any token not in `GENERIC_FAMILIES` (`:36-41`) into the family list.
  - When a mockup uses CSS custom properties (e.g., `--font-display: 'Cormorant Garamond', Georgia, serif; font-family: var(--font-display);`), `cssFamilies` records the literal string `"var(--font-display)"` as an undeclared font family and emits `FONT_NOTE_STALE` (`:151-155`). It also fails to strip `!important` or ignore CSS-wide keywords (`inherit`, `initial`, `unset`, `revert`, `revert-layer`).
- **Simplest fix:** In `.claude/skills/_shared/scripts/check-font-delivery.ts:87-103`, first collect custom property declarations (`--[\w-]+\s*:\s*([^;}]+)`) from `<style>` blocks and inline `style="..."` attributes in the HTML document, expand `var(--name[, fallback])` references (recursively up to depth 4) before splitting `font-family` values on `,`, strip trailing `!important`, and ignore CSS-wide keywords (`inherit`, `initial`, `unset`, `revert`, `revert-layer`) as well as any unresolvable `var(...)` wrapper. Add a self-test case in `check-font-delivery.ts:175-260`.
- **Size:** `small`

---

### `#266` — `dev-cf-workers-deploy`: MP4 assets return `200` instead of `206` for `Range` requests, so iOS Safari will not play video
- **Still present on `main`:** `yes`
- **Evidence (`path:line`):**
  - In review mode, `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:651-661` (`writeMergedReviewWranglerConfig`) sets `main = config.review.wrapper_path` (`lens-review-worker.mjs`) and `assets = { directory, binding: 'ASSETS', run_worker_first: true }`, and `assertReviewConfig` (`:663-690`) requires `run_worker_first === true`.
  - `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs:29-33` intercepts every request, calls `const response = await env.ASSETS.fetch(request)`, and returns `response` directly for non-HTML (`!contentType.toLowerCase().includes('text/html')`). Similarly, `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts:43-50` proxies static asset paths through `env.ASSETS.fetch(request)`.
  - Per Cloudflare Workers Static Assets documentation (<https://developers.cloudflare.com/workers/static-assets/binding/index.md>, updated 2026-10-12, read 2026-10-15), requests served through `env.ASSETS.fetch(request)` return `200 OK` with the full asset body and no `Content-Range` or `Accept-Ranges` header even when the client sends `Range: bytes=0-1`. Apple WebKit / iOS Safari strictly requires `206 Partial Content` with `Content-Range` and `Accept-Ranges: bytes` on byte-range probes to play `<video>` MP4 files.
- **Simplest fix:** Add a small shared HTTP `Range` helper to `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs:29-34` and `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts:43-50` (and verify with a 1-minute live `curl -H 'Range: bytes=0-1'` probe whether assets-only static `go_live` without `run_worker_first` also needs a tiny Worker or returns `206` natively): when a `GET` request has a `Range: bytes=start-end` header and `env.ASSETS.fetch(request)` returns `200`, slice the response buffer/stream to `[start, end]` and return `206 Partial Content` with `Content-Range: bytes start-end/total`, `Content-Length: (end - start + 1)`, and `Accept-Ranges: bytes` (or `416 Range Not Satisfiable` when `start >= total`), and advertise `Accept-Ranges: bytes` on `200` video/audio responses.
- **Size:** `small`

---

### `#267` — `redirect-continuity` inventory script fails on a real static-site crawl: BOM, asset query duplicates, menu-only pages
- **Still present on `main`:** `yes` (all 3 reported failure modes verified on `main`)
- **Evidence (`path:line`):**
  1. **UTF-8 BOM:** `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts:80-100, 188-198, 201` passes `fs.readFileSync(internalPath, "utf8")` straight into `parseCsv` without stripping `\uFEFF` (whereas `integrations/seo-spider/shared.ts:289` strips `.replace(/^\uFEFF/, "")`). Screaming Frog writes a leading UTF-8 BOM on `internal_all.csv`, turning `"Address"` into `"\uFEFFAddress"` so `resolveColumns` (`:195-197`) throws `Crawl export lacks Address or Status Code columns`.
  2. **Asset query duplicates & non-page content types:** `projectInventoryEntries` (`build-redirect-inventory.ts:200-221`) filters only `Number(row[columns.status]) === 200` (`:204`), ignoring the `Content Type` column in `internal_all.csv`. `normalizedSource` (`:121-129`) strips query strings (`url.pathname`), so `/stylesheet/style.css?v=5.21` and `/stylesheet/style.css?v=5.21.25a` both normalize to `/stylesheet/style.css` and throw `Crawl export contains duplicate normalized 200 sources` at `:219`.
  3. **Text-only crawl & URL fragments:** `runSeoSpiderCrawl` (`build-redirect-inventory.ts:243-245`) spawns `["bun", "run", "integration", "seo-spider", "pull", "--url", targetUrl]` without `--config technical-audit-v1`, running Screaming Frog in default text-only mode instead of the JS-rendering profile (`integrations/seo-spider/config.yaml:23-24`, `shared.ts:946-965`), missing JS-injected navigation pages (`/about`, `/faqs`, `/services`, `/contact`). And when JS rendering discovers fragment/hashbang links (`https://modernmedicalfl.com/store#!/~/cart`), `normalizedSource` (`:124-126`) throws `Crawl address contains credentials or a fragment` instead of stripping `url.hash`.
- **Simplest fix:** In `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts`:
  1. Strip leading `\uFEFF` in `parseCsv` (`:80`).
  2. When `Content Type` column is present in `internal_all.csv`, filter to page/document content types (`text/html` and `application/pdf`, allowing rows without `Content Type` only in minimal synthetic test CSVs).
  3. Strip `url.hash` in `normalizedSource` (`:121-129`) and `canonicalUrl` (`:131-139`), and deduplicate rows that normalize to the same `source` pathname (`:218-220`, keeping the canonical queryless URL or first occurrence rather than throwing).
  4. Pass `--config technical-audit-v1` by default in `runSeoSpiderCrawl` (`:243-245`).
- **Size:** `small`

---

### `#268` — Generated scratch and fixture installs pile up inside the checkout with no cleanup (`.temp` 1.3 GB and `dev-build-astro` fixture `node_modules` 1.2 GB)
- **Still present on `main`:** `partly` (95% fixed and delivered on `main` by `worktree-isolation` and `scratch-lifetime`; only minor legacy build crumbs in `dev-build-astro/test/` are omitted from `clean:scratch`)
- **Evidence (`path:line`):**
  - `.claude/skills/_shared/libraries/fixture-install/index.mjs:28-72` (`createFixtureRoot`) already stages fixture copies in `os.tmpdir()` (`astro-fixture-`), runs `bun install --backend=copyfile`, and `rmSync`s the temp dir on `dispose()` and `process.once('exit')`. Both `.claude/skills/dev-build-astro/test/mpa-navigation/run.js:13-24` and `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts:12, 64` use `createFixtureRoot`.
  - Delivered `issues/closed/worktree-isolation/ISSUE.md` (`check-scratch` `7100f918c`..`f9c3599ff` and `recording-consumers`) migrated all 44 test scratch writers and `.temp/proof-34b` lanes out of the checkout (or into auto-cleaned flock lanes), and `.claude/hooks/scripts/run-with-checkout-guard.ts` (`package.json:8`) fails `hooks:selftest` if any test leaves new ignored files in the checkout.
  - `package.json:176` (`clean:scratch`) already removes `.temp`, `.claude/skills/dev-build-astro/test/emdash-kit/site/node_modules`, and `.claude/skills/dev-build-astro/test/mpa-navigation/node_modules`.
  - **Only remaining gap:** `package.json:176` (`clean:scratch`) does not include the legacy ignored build-output directories `.claude/skills/dev-build-astro/test/mpa-navigation/{.astro,dist,dist-mpa,.build-published.json,.render-coverage-report.json,.script-execution-report.json}` and `.claude/skills/dev-build-astro/test/emdash-kit/{.e2e-evidence,site/.astro,site/.emdash}`.
- **Simplest fix:** Close `#268` as delivered by `worktree-isolation` (`issues/closed/worktree-isolation/ISSUE.md`), or optionally append those remaining `dev-build-astro/test/{mpa-navigation,emdash-kit}` build-crumb paths to `clean:scratch` in `package.json:176`.
- **Size:** `one-line`

---

## 2. Grouping

### A. Reports That Fold into Existing Open Charts (6 of 9)
1. **Fold `#260` into open `blueprint-walk` (`issues/chart/blueprint-walk/`, currently `#258`, `#259`):**
   - `blueprint-walk` already owns the `advertising-landing-page` copy-prep → copy-execution → copy-verify contract around `prep/section-sequence.md`. Adding `#260` completes the landing-page copy pipeline so `copy-verify` (`test-verify` `route: writing`) verifies landing-copy deliverables against `prep/section-sequence.md` instead of crashing on `manifest.yaml`.
2. **Fold `#261` and `#262` into open `walk-resume` (`issues/chart/walk-resume/`, currently `#240`, `#241`):**
   - `walk-resume` already owns `advance-phase.ts`, `record-residue-acceptance.ts`, `residue-triage.ts`, `skill-completion.ts`, and `GATE_INPUT_UNBOUND` (`#240.2`, `#240.3`, `#240.4`).
   - `#261` is the exact phase-close half of `#240.2`/`#240.4` (`advance-phase.ts:216-226, 520-528, 759-763` refusing to close after an earlier PreToolUse `contract-input` hard break when the rerun succeeds or has accepted residue).
   - `#262` is a concrete `GATE_INPUT_UNBOUND` gate-definition bug (`design-create-design-system/verification-gates.json:5-24`) directly parallel to `#240.3`.
3. **Fold `#265` (and optionally `#267`) into open `check-accuracy` (`issues/chart/check-accuracy/`, currently `#242`, `#243`, `#252`, `#253`):**
   - `check-accuracy` owns false-positive checker and parser defects across verification scripts. `#265` (`check-font-delivery.ts` treating `var(--x)` as a literal font family) fits `check-accuracy` cleanly with zero file overlap.
   - `#267` (`build-redirect-inventory.ts` failing on UTF-8 BOM, query-string asset duplicates, fragment URLs, and missing `--config technical-audit-v1`) can either fold into `check-accuracy` (or `seo-crawl-exports` if still open for `#257`) or stand as a tiny single-leaf chart if those charts are already locked.
4. **Fold `#266` into open `workers-deploy-run` (`issues/chart/workers-deploy-run/`, currently `#251`, `#254`):**
   - `workers-deploy-run` already owns `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` and `review_deploy`. `#266` touches `kit/lens-review-worker.mjs` and `deploy-core.ts` (`assertReviewWrapperMatchesKit`), so folding `#266` into `workers-deploy-run` prevents merge conflicts on `deploy-core.ts`.

### B. Duplicate of Locked / Delivered Work (1 of 9)
5. **`#268` → Duplicate of delivered `worktree-isolation` (`issues/closed/worktree-isolation/ISSUE.md`) and `scratch-lifetime`:**
   - Both root causes reported in `#268` (`.temp` test scratch accumulation and in-place `node_modules` inside `dev-build-astro/test/*`) were already fixed on `main` via `createFixtureRoot` (`os.tmpdir()` with auto-dispose), `check-scratch`, `run-with-checkout-guard.ts`, and `bun run clean:scratch` (`package.json:176`).

### C. New Chart to Write (1 chart covering `#263` + `#264`, or fold into `emdash-convert-fit`)
6. **New chart `emdash-edge-delivery` (`#263`, `#264`)** — *or fold into open `emdash-convert-fit` if `emdash-convert-fit` has not yet been handed off, since both edit `.claude/skills/dev-build-emdash/scripts/write-profile.ts` and `.claude/skills/dev-build-astro/kit/emdash/adapters.ts`:*
   - **Observable outcome:** Live EmDash pages and CMS media are fast at the Cloudflare edge — HTML pages stay fresh in edge cache for 24h+ (`maxAge: 86400` with instant tag purge on admin save) instead of expiring every 5 minutes, and CMS media uploads (`withAlt`) serve resized WebP images through `/_image` (`IMAGES` binding) as locked in `emdash-cms/forks/media.md` (`2a` + `Q1 pay`) while passing `crawl-compare`.

---

## 3. Material Forks

### Fork 1 (`#264` — EmDash CMS media resizing vs `crawl-compare` byte identity)
- **Context:** Handed-off `issues/chart/emdash-cms/forks/media.md:19, 23-26` already locked **`2a` + `Q1 pay`** ("EmDash `Image` with the `IMAGES` binding, dimensions, `sizes`, hero priority and lazy loading; Cloudflare Images Paid is turned on for every account that hosts EmDash sites; resizing covers every content image in EmDash, including imported ones, from launch"). However, the leaf implementation on `main` bypassed `/_image` in `adapters.ts:180-197` (`withAlt` emits `/_emdash/api/media/file/<storageKey>`) because `.claude/skills/dev-build-emdash/scripts/lib/compare.ts:102-123, 281-283` requires raw SHA-1 byte equality between the static site's `<img>` and the EmDash site's `<img>`.
- **Options:**
  - **Option A (Recommended — Enforce locked `2a` via `/_image` URLs in `withAlt` and semantic image comparison in `compare.ts`):** `withAlt` (`adapters.ts:180-197`) emits `/_image?href=${encodeURIComponent('/_emdash/api/media/file/' + encodeURIComponent(storageKey))}&w=${widthCap}&f=webp` for raster images (preserving raw `/_emdash/api/media/file/...` for `.svg` and exposing `rawSrc` if needed). `compare.ts:102-123, 281-283` verifies that EmDash `/_image` responses return `200 OK` with `image/webp` (or `image/avif`), non-zero bytes, and matching DOM slot/`alt`, instead of requiring raw SHA-1 equality against the pre-conversion file.
  - **Option B (Keep raw files for seeded images, resize only new uploads):** Impossible to distinguish at `withAlt` time because both seeded and newly uploaded CMS images are stored as EmDash media records with a `storageKey`, and this violates `media.md` `Q1 pay` ("including imported ones, from launch").
- **Pick & Reason:** **Option A.** It honors the operator's existing lock in `emdash-cms/forks/media.md` (`2a` + `Q1 pay`), fixes multi-MB unoptimized client uploads immediately across all converted components (`comp-*.astro`) without rewriting component `<img src={image.src}>` tags, and removes the contradictory SHA-1 gate in `compare.ts`.
- **What each option could break or invite later:**
  - *Option A:* Local `wrangler dev` during `crawl-compare` must support `/_image` via the `IMAGES` binding (which Wrangler's local dev simulator supports, or falls back to original bytes in local dev if `IMAGES` is unbound). `compare.ts` should accept either transformed `image/webp` bytes or exact SHA-1 match (when local dev passes through untransformed bytes).
  - *Option B:* Leaves seeded images unoptimized or leaves client uploads unoptimized, breaking `media.md` `2a`.

### Fork 2 (`#266` — Serving `206 Partial Content` for video `Range` requests on Cloudflare Workers)
- **Context:** iOS Safari requires `206 Partial Content` on `Range: bytes=...` requests to play `<video>` MP4s. In review mode (`run_worker_first: true`), `lens-review-worker.mjs` intercepts every request and calls `env.ASSETS.fetch(request)`, which returns `200 OK` with the full asset body. We also need to account for static production (`go_live` removes `main` and `run_worker_first`) and EmDash production (`pattern-emdash-worker.ts` proxies asset paths via `env.ASSETS.fetch(request)`).
- **Options:**
  - **Option A (Recommended — Handle `Range` requests in `lens-review-worker.mjs` and `pattern-emdash-worker.ts`, and verify native static `go_live` with a live probe):** Add a compact `serveWithRange(request, env.ASSETS)` helper in `lens-review-worker.mjs` and `pattern-emdash-worker.ts` that intercepts `GET` requests with a `Range: bytes=...` header (or video/audio media extensions) and returns `206 Partial Content` (`Content-Range`, `Accept-Ranges: bytes`, `Content-Length`) when `env.ASSETS.fetch` returns `200`. Before locking, run a 1-minute live `curl -i -H "Range: bytes=0-1"` probe against an assets-only (`go_live`) Worker: if native Workers Static Assets without `run_worker_first` already returns `206`, static `go_live` needs no change; if it also returns `200`, keep a minimal range-capable asset worker on static `go_live` (or negative `run_worker_first` routing if applicable).
  - **Option B (Use negative `run_worker_first` array patterns in review mode, e.g. `["/*", "!/assets/*", "!**/*.mp4"]`):** Bypasses the review Worker for `.mp4` files so Cloudflare's edge asset server handles them directly.
- **Pick & Reason:** **Option A.** Option B only works if (1) Cloudflare's native static-asset edge returns `206` (which the seed author observed still failing on iPhone after `go_live`!) and (2) `deploy-core.ts:663-690` (`assertReviewConfig`) is changed from requiring `run_worker_first === true`. Option A guarantees `206 Partial Content` in both `lens-review-worker.mjs` and `pattern-emdash-worker.ts` regardless of how `env.ASSETS.fetch` behaves, and the 1-minute live probe settles whether static `go_live` also needs the wrapper.
- **What each option could break or invite later:**
  - *Option A:* Slicing an `arrayBuffer()` in Worker memory works cleanly for typical web hero/loop videos (<25 MB), which easily fit inside the 128 MB Worker memory limit; for very large videos (>50 MB), the helper should stream or cap each single `206` chunk (e.g. 2–4 MB max per `206` response when the client requests `bytes=0-`, which standard browsers and iOS Safari natively follow with subsequent range requests).
  - *Option B:* If Workers Static Assets itself returns `200` on `Range` requests, bypassing the Worker will not fix iOS Safari video playback at all.

### Fork 3 (`#260` — How `copy-verify` verifies `advertising-landing-page` copy deliverables)
- **Context:** `advertising-landing-page` runs `write-draft-landing-copy` (which produces `prep/section-sequence.md` + `landing-page.md`, `landing-page-variants.md`, `disclaimer.md`, `privacy-policy.md`, `field-mapping.md`) and then dispatches `test-verify` (`route: writing`) at `copy-verify`.
- **Options:**
  - **Option A (Recommended — Teach `check-writing-pages.ts` / `content-writing-coverage.md` to verify the landing-copy contract when `prep/section-sequence.md` is present):** When `manifest.yaml` is absent and `prep/section-sequence.md` exists under `content_root`, `check-writing-pages.ts` verifies that all 5 required deliverable files exist and are non-empty, that `landing-page.md` contains the section headings planned in `prep/section-sequence.md`, that placeholder tokens (`TBD`, `[INSERT`, `lorem ipsum`) are absent, and that `landing-page-variants.md` and `field-mapping.md` are populated.
  - **Option B (Make `write-draft-landing-copy` emit a synthetic `manifest.yaml` and `<!-- section: ... -->` HTML comments):** Forces landing-page copy to mimic `write-content`/`write-batch` wire format.
- **Pick & Reason:** **Option A.** `advertising-landing-page.md:1357` explicitly separated `write-draft-landing-copy` from `write-content`, and `blueprint-walk` (`#259`) is already aligning `write-draft-landing-copy` around `prep/section-sequence.md`. Making the verifier understand the landing-copy shape avoids polluting landing-page markdown templates with synthetic `write-batch` HTML comment wrappers.
- **What each option could break or invite later:**
  - *Option A:* Must still fail closed (`exit 2`) when *neither* `manifest.yaml` *nor* `prep/section-sequence.md` exists, so a broken `write-content` run missing `manifest.yaml` cannot masquerade as landing copy.
  - *Option B:* Breaks every existing `write-draft-landing-copy` template (`kit/landing-page-copy.template.md`) and conflicts with `blueprint-walk` (`#259`).

---

## 4. Pitfalls Over the Work's Lifetime

1. **Fixing `advance-phase.ts` (`#261`) by allowing live hard breaks to be accepted:**
   - *Pitfall:* Handed-off `issues/chart/phase-outcomes/forks/accepted-residue.md:33` locks that *live* hard breaks (`hard-break` on the current unrecovered attempt) are never acceptable via `admin-triage-residue`.
   - *What removes it:* Only mark a hard break stale/superseded when a subsequent dispatch attempt on that handoff (or a newer handoff for the same `(phase, skill)` in the current phase epoch) has passed PreToolUse (`openSkillDispatch` opened a newer window) and completed cleanly or with accepted residue.
2. **Fixing `token-contrast` (`#262`) without checking `satellite-tokens-schema` in the same file:**
   - *Pitfall:* `.claude/skills/design-create-design-system/verification-gates.json:5-14` (`satellite-tokens-schema`) currently has `phases: ["*"]`, no `routes` filter, and `--tokens-path ${deliverable_dir}/tokens.yaml`. On `satellite` runs, `deliverable_dir` is `deliverables/design/mockups` while the tokens file is at `${output_path}/05-design-system/tokens.yaml`; on `targeted` runs, `deliverable_dir` is unbound (`GATE_INPUT_UNBOUND`).
   - *What removes it:* Scope `satellite-tokens-schema` to `routes: ["satellite"]` with `--tokens-path ${output_path}/05-design-system/tokens.yaml` at the same time as splitting `token-contrast` by `routes: ["default"]`, `["satellite"]`, and `["targeted"]`.
3. **Fixing `check-font-delivery.ts` (`#265`) by blindly ignoring `var(...)`:**
   - *Pitfall:* If `check-font-delivery.ts` simply skips any `font-family` value containing `var(--...)`, a mockup that declares `--font-heading: 'UnloadedFont', serif` without loading `UnloadedFont` or documenting it in `font-delivery-notes.md` will silently pass `check-font-delivery`, violating handed-off `mockup-delivery/forks/bundle.md`.
   - *What removes it:* Parse `--custom-prop: value` declarations from `<style>` and inline `style` attributes in the HTML file and expand `var(--custom-prop[, fallback])` before extracting family names.
4. **Updating `maxAge` (`#263`) in `pattern-emdash-astro-config.mjs` without updating `write-profile.ts` and `offer-routes.ts`:**
   - *Pitfall:* `write-profile.ts:533` checks `/maxAge:\s*300/` when patching `astro.config.mjs`, and `offer-routes.ts:71` / `add-offer.ts:632` set route-level `Astro.cache.set({ maxAge: 300 })` which overrides the global `cacheCloudflare` default on offer pages.
   - *What removes it:* Update all 4 locations (`pattern-emdash-astro-config.mjs:50`, `write-profile.ts:523, 533, 544`, `offer-routes.ts:71`, `add-offer.ts:632`) and their tests together.
5. **Buffering unbounded video files in Worker memory for `206 Partial Content` (`#266`):**
   - *Pitfall:* When iOS Safari probes `Range: bytes=0-` (open-ended range), returning the entire multi-tens-of-MB MP4 in a single `206` response via `await response.arrayBuffer()` risks hitting Worker memory limits on large videos.
   - *What removes it:* Cap open-ended `Range: bytes=start-` responses to a safe chunk window (e.g., `end = Math.min(total - 1, start + 2 * 1024 * 1024 - 1)`) while returning `Range: bytes=0-1` probes immediately with the exact 2 bytes requested.

---

## 5. Recommended Execution Order

1. **Wave 1 — Unblock active blueprint walks and phase progression (Fold into open charts):**
   - **`walk-resume` (`#261` + `#262`, alongside `#240`, `#241`):** Highest leverage. `#261` permanently deadlocks `advance-phase.ts` whenever any skill handoff hits a PreToolUse `contract-input` error and is then fixed and rerun; `#262` blocks `design-create-design-system` completion on every create/satellite/targeted run with `GATE_INPUT_UNBOUND`.
   - **`blueprint-walk` (`#260`, alongside `#258`, `#259`):** Unblocks `advertising-landing-page` `copy-verify` so landing-page walks complete without mandatory residue triage.
2. **Wave 2 — Unblock live site audits and mockup finalize gates (Fold into open charts):**
   - **`check-accuracy` (`#265` + `#267`, alongside `#242`, `#243`, `#252`, `#253`):** `#267` unblocks `test-audit-technical-seo` `redirect-continuity` on real static-site crawls (Screaming Frog BOM, asset query duplicates, JS-rendered nav links, fragment URLs); `#265` unblocks `design-Build-Mockups` finalize when mockups use CSS variables for `font-family`.
3. **Wave 3 — Fix deployed site playback and EmDash edge performance:**
   - **`workers-deploy-run` (`#266`, alongside `#251`, `#254`):** Fixes iOS Safari MP4 video playback (`206 Partial Content` on `Range` requests).
   - **`emdash-edge-delivery` (`#263` + `#264`, or fold into `emdash-convert-fit`):** Raises EmDash edge cache TTL (`maxAge: 86400`) and routes CMS uploads through `/_image` (`IMAGES` binding) as locked in `emdash-cms/forks/media.md`. Sequence with or fold into `emdash-convert-fit` because both touch `.claude/skills/dev-build-emdash/scripts/write-profile.ts` and `.claude/skills/dev-build-astro/kit/emdash/adapters.ts`.
4. **Wave 4 — Housekeeping closeout:**
   - **Close `#268`** as already delivered by `worktree-isolation` (`issues/closed/worktree-isolation/ISSUE.md`), optionally appending the legacy `dev-build-astro/test/` build-crumb paths to `clean:scratch` in `package.json:176`.

---

## 6. Surprises, Contradictions, Out-of-Scope & Low-Confidence Items

1. **Direct contradiction between `main` code and locked `emdash-cms/forks/media.md` (`#264`):**
   - Handed-off `issues/chart/emdash-cms/forks/media.md:19, 23-26` explicitly locked `2a` + `Q1 pay` (every EmDash content image — including imported ones from launch — must be resized and encoded via the Cloudflare `IMAGES` binding). Yet `.claude/skills/dev-build-astro/kit/emdash/adapters.ts:180-197` (`withAlt`) was written to emit `/_emdash/api/media/file/<storageKey>` (raw R2 bytes) solely so `.claude/skills/dev-build-emdash/scripts/lib/compare.ts:102-123, 281-283` could pass a naive SHA-1 byte-identity check against the pre-conversion static site.
2. **Hidden companion bug in `design-create-design-system/verification-gates.json` (`#262`):**
   - While verifying `#262` (`token-contrast`), `.claude/skills/design-create-design-system/verification-gates.json:5-14` (`satellite-tokens-schema`) was found to have the same missing `routes` scoping: it runs on `phases: ["*"]` with `--tokens-path ${deliverable_dir}/tokens.yaml`, which points to the wrong path on `satellite` runs (`${output_path}/05-design-system/tokens.yaml`) and fails `GATE_INPUT_UNBOUND` on `targeted` runs (`deliverable_dir` unbound).
3. **`isStaleHardBreak` flaw when a rerun ends with accepted residue (`#261`):**
   - `.claude/workflow/scripts/advance-phase.ts:520-528` (`isStaleHardBreak`) checks `window.failure_evidence === undefined`. That works when the rerun is 100% clean, but when the rerun passes PreToolUse and finishes with *accepted residue* (`window.failure_evidence = "residue coverage in log: ..."`), `isStaleHardBreak` falsely reports the earlier PreToolUse `contract-input` hard break as still live!
4. **`#268` was filed against pre-`worktree-isolation` state on disk:**
   - The 1.3 GB `.temp` and 1.2 GB `dev-build-astro/test/*/node_modules` reported in `#268` were left on the operator's disk by runs prior to the `worktree-isolation` (`7100f918c`..`f9c3599ff`) and `createFixtureRoot` (`fixture-install/index.mjs`) commits; current `main` already isolates fixture installs in `os.tmpdir()` and guards the checkout in `hooks:selftest`.
5. **Low-confidence item requiring a 1-minute live probe (`#266`):**
   - Cloudflare's docs (<https://developers.cloudflare.com/workers/static-assets/binding/index.md>, updated 2026-10-12, read 2026-10-15) confirm that `env.ASSETS.fetch(request)` inside a Worker (`run_worker_first: true`) returns `200 OK` without `206` range handling. However, seed `#266` notes that the video *still* failed on iPhone after `go_live` (which removes `main` and `run_worker_first` on static sites). A 1-minute `curl -i -H "Range: bytes=0-1"` against the live `go_live` Worker URL will confirm whether native Workers Static Assets (`!run_worker_first`) also returns `200` on `Range` requests — if so, static `go_live` should retain a tiny range-handling Worker wrapper for `/assets/*.mp4`.
