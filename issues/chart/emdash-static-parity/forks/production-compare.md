# crawl-compare reads the production build, so missing CSS and doubled scripts show (#887 #888 #893 #910)

## Question

crawl-compare serves the converted site with `astro dev` (`crawl-compare.ts:246`, kit `local-dev.ts:150`) and compares HTML only. Dev-only normalize rules (`normalize.ts:85-106`) hide script differences, and nothing reads CSS, so a site whose Tailwind never compiled (#910) and a site whose layout scripts run twice (#887) both passed. This round settles what the compare serves, what it checks in CSS and scripts, and the kit config fixes it then proves.

### 1 · What does crawl-compare serve?

Research: observed locally, probes P1 and P11 (scratchpad ab441a7c86b6ed40a/RESULTS.md, 2026-11-28) · `astro build` then `wrangler dev --local --persist-to <site>/.wrangler/state` serves the filled content from the same D1 file fill-local wrote; the built config alone lacks the D1 binding (500 `BINDING_NOT_FOUND`) · decided the serve uses the local config startLocalEmDash already writes (`local-dev.ts:42-60`).

- **1a (recommended)** Replace `astro dev` with the production build served by `wrangler dev --local` over the filled local state, built with the same local wrangler config `startLocalEmDash` writes. One mode. The dev-only normalize rules and their tests (`normalize.test.ts:56-105`) are deleted, and the one adapter banner the build adds to module scripts (`globalThis.process??={},globalThis.process.env??={};`, P2) is stripped by exact match.
- **1b** Keep `astro dev` and add the production mode beside it. Two modes and two rule sets, and dev keeps passing what production breaks.

### 2 · What does the compare check in CSS?

P2: with Tailwind not compiled, every public page serves no utility rules and the HTML compare still passes.

- **2a (recommended)** Per route, every class used in the static HTML that the static CSS defines must also be defined in the CSS the EmDash page serves (linked files and inline styles). Finds #910 and any lost rule. No stylesheet count (question 5).
- **2b** Compare stylesheet counts only. Misses #910: a page can link one file with no utilities.

Pitfalls avoided: classes the static CSS never defined (script hooks like `[data-animate]` targets) are skipped, so the check judges only rules that existed.

### 3 · Which layout scripts does convert copy (#887)?

`write-profile.ts:166-212` copies every script common to all static pages, including the hoisted module script Astro emits again in the EmDash build. P2: the GTM and consent scripts are untyped inline or `src`; Astro's hoisted script is the one `type="module"` inline script.

- **3a (recommended)** The layout capture skips `type="module"` scripts, the form Astro emits (observed P2). The script compare, now over the production build, reports any other doubled or missing script.
- **3b** Skip by matching Astro's script bodies. Brittle across Astro versions.

### 4 · Tailwind in the EmDash config (#910)

Research: observed P4 · the plugin with no `@import "tailwindcss"` changes nothing; with the import every page links one CSS file with the utilities; the import without the plugin ships raw `@theme` source.

- **4a (recommended)** The kit EmDash astro config always includes `tailwindcss()` like the static template (`pattern-astro-config-template.mjs:24,89`), its packages join the EmDash package baseline, and a kit test fails when the EmDash config's Vite plugins differ from the static template's. A site with no Tailwind import is unchanged (P4).
- **4b** Emit the plugin only when the project depends on `@tailwindcss/vite`. A second code path for a case P4 shows is harmless.

### 5 · One stylesheet per page (#893)?

Research: observed P3 · `build.rollupOptions.output.manualChunks` merges the site CSS into one file in Vite 8.4, but `/_emdash/admin` then also links it, Tailwind preflight included.

- **5a (recommended)** Not charted. Split CSS changes the request count, not what renders, and the only observed option puts the site's base styles on the EmDash admin. The class check (2a) catches any missing rule. #893 stays open on GitHub.
- **5b** Add manualChunks and accept the admin side effect, or find an option that spares the admin. More config for a performance difference.

Reply `1a 2a 3a 4a 5a`.

Challenge check
C holds 4b (only when the project depends on the plugin). B held a stylesheet count beside the class check; it falls with 5a.

## Findings

Maps and rebuttals as in seed-fits-emdash.md. Tags: 1 (A,B,C); 2a (B,C, with count); 3 (B,C); 4a (B), 4b (C); 5 (A,B,C: chart only if a simple option works; P3 found one with a side effect). Banner strip (A,B,C).

## Charting proofs

Local only, no paid call. Versions astro 7.3.3, @astrojs/cloudflare 14.3.3, emdash 1.0.1, vite 8.4.0 (rolldown 1.3.4), wrangler 4.143.1, tailwind 4.3.3. Record: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/fba5657d-014e-40f0-b686-21f978ccab50/scratchpad/ab441a7c86b6ed40a/RESULTS.md (P1-P4, P11).

- P1: build exit 0; built config has Astro's `entry.mjs`, ASSETS, IMAGES, SESSION without id, no DB; raw serve 500 `D1 binding "DB" not found`; merged local bindings serve `/`, `/about`, `/locations/north-town` 200 with filled text from fill-local's D1 file.
- P11: `EMDASH_LOCAL_WRANGLER_CONFIG=<.emdash/wrangler.local.jsonc> SITE=http://127.0.0.1:8799 astro build` exits 0 in about 5 s; `dist/server/wrangler.json` carries DB, SESSION, MEDIA, IMAGES, EMAIL, ASSETS, `nodejs_compat` and the local site URL, and the kit worker is in the bundle (`matchWorkerRedirect` in `entry.mjs`); `wrangler dev -c dist/server/wrangler.json --local --persist-to <site>/.wrangler/state` serves `/`, `/about`, `/locations/north-town` 200 with filled text 1.6 s after spawn, with the worker's CSP and `X-Robots-Tag` headers; `wrangler.jsonc` unchanged. Limits: the build is a local artifact (local names baked in); its `assets` has no `not_found_handling`; fill-local's stop deletes `.emdash/wrangler.local.jsonc`, so the compare writes it again.
- P2: 5 scripts per page, none doubled on the fixture; the module script carries the banner once.
- P3, P4: as quoted above.

## Taken

A's picks under full autopilot, not operator words: 1a 2a 3a 4a 5a.

- 1a: one mode that matches production removes the dev-only rules (signpost 1, operator words "reducing the lines of code"). Rejected 1b.
- 2a: the only check that finds #910. Rejected 2b.
- 3a: rule from an observed build; the compare proves the rest. Rejected 3b.
- 4a: one path, proven harmless without the import. Rejected 4b. Standing dissent: C.
- 5a: no simple option without a side effect (the condition all three slots set). Rejected 5b.

Correction 2026-11-28, final-shape check (slots/check-B.md, check-C.md), A's under autopilot: 3a also skips Astro's island runtime, a classic inline script (`astro/dist/runtime/server/scripts.js:34-36`), with the rule written from a built fixture with an island (B,C); 1a picks the port before the build because `SITE` and the local site URL are baked in (B); the normalize tests live at `dev-build-emdash/test/unit/normalize.test.ts` (B,C).
