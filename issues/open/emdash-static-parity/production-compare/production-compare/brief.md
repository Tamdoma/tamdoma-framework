# Brief: production-compare

## What

- crawl-compare (`.claude/skills/dev-build-emdash/scripts/crawl-compare.ts`) serves the converted site as a production build: it picks the port, writes the local wrangler config `startLocalEmDash` writes (`kit/emdash/local-dev.ts` `renderLocalWranglerConfig`) for that origin, runs `astro build` with `SITE` and `EMDASH_LOCAL_WRANGLER_CONFIG` set, then serves `dist/server/wrangler.json` with `wrangler dev --local --persist-to <site>/.wrangler/state` on that port. `astro dev` is no longer used by the compare. fill-local keeps its own dev server.
- `lib/normalize.ts` deletes the rules that strip astro dev output (vite client scripts, `?astro&type=` scripts, `/node_modules/` scripts, CSS injected through `<script>`) and their tests.
- `lib/compare.ts` strips the adapter banner `globalThis.process??={},globalThis.process.env??={};` from the start of inline module script bodies by exact match, and adds one CSS check per route: every class used in the static HTML that the static page's CSS defines must be defined in the CSS the EmDash page serves (linked files and inline styles). crawl-compare's approved-site server serves `.css` as `text/css`.
- write-profile's layout capture (`write-profile.ts` `extractLayoutMarkup`) skips the scripts Astro emits itself: `type="module"` scripts and Astro's inline island runtime scripts. The island rule is written from one static build of a fixture with an island, made in this leaf.
- The kit EmDash astro config (`kit/emdash/pattern-emdash-astro-config.mjs`) includes `tailwindcss()` like the static template; `tailwindcss` and `@tailwindcss/vite` join `EMDASH_BASELINE` (`kit/astro-baseline.mjs`) and `kit/emdash/pattern-package.emdash.json`; write-profile's package merge keeps a project's own Tailwind version and writes the baseline version only when the dependency is absent; a kit test fails when the two configs' Vite plugins differ.

## Why

The compare passed sites whose production build was broken because it read `astro dev` (#888). Convert copies Astro's own scripts into the layout, so they run twice in production (#887). The EmDash config has no Tailwind plugin, so converted sites ship no utility CSS, and the HTML-only compare cannot see it (#910).

## Done-criteria

1. crawl-compare over the converted fixtures builds and serves the production build and passes; no `astro dev` process starts during the compare. The three convert fixtures' `dist/` trees are rebuilt from their sources, so their static pages carry the layout's module script the EmDash page also serves. Proof: the crawl-compare integration test in `dev-build-emdash/test`.
2. A converted fixture whose EmDash CSS lacks a utility class its static HTML uses and its static CSS defines fails the compare naming the route and the class; the same fixture with the rule present passes. Proof: `dev-build-emdash/test` compare unit test (fails on main: no CSS check exists).
3. A static fixture whose pages carry a `type="module"` hoisted script and one island on every page converts to a layout without Astro's scripts, and the production page carries the module script and the island runtime once each. Proof: write-profile test plus the crawl-compare run in criterion 1.
4. The kit EmDash config's Vite plugins equal the static template's, and a convert fixture whose `app.css` starts with `@import "tailwindcss"` serves the utility rules its HTML uses. Proof: a kit config test in `dev-build-astro/test/emdash-kit`, `baseline.test.ts`, and the compare in criterion 2.
