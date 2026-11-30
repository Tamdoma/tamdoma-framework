# Design: production-compare

## Binding decisions, verbatim

### Production compare (/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-static-parity/forks/production-compare.md, `## Taken`)

A's picks under full autopilot, not operator words: 1a 2a 3a 4a 5a.

- 1a: one mode that matches production removes the dev-only rules (signpost 1, operator words "reducing the lines of code"). Rejected 1b.
- 2a: the only check that finds #910. Rejected 2b.
- 3a: rule from an observed build; the compare proves the rest. Rejected 3b.
- 4a: one path, proven harmless without the import. Rejected 4b. Standing dissent: C.
- 5a: no simple option without a side effect (the condition all three slots set). Rejected 5b.

Avoidance mechanisms chosen with these options (binding): one compare mode; the port is picked before the build, because `SITE` and the local config's site URL are baked into the build; the layout capture skips `type="module"` scripts and Astro's island runtime, the island rule written from an observed build; the banner is stripped by exact match only; classes the static CSS never defined are skipped by the CSS check; no stylesheet count (#893 not charted); Tailwind is always in the config because the plugin with no import changes nothing (P4).

### Signposts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-static-parity/forks/signposts.md, `## Taken`, items that apply)

- 1a: one home per fact; remove the cause and delete what it makes redundant, add only what removal cannot prevent; fix once at the layer that owns the invariant; a deterministic test at the real boundary over fixtures and recorded output; new walks and builds only, no migration of live state.
- 5a: done-criteria run over recorded responses or local wrangler/workerd; an outside contract a leaf relies on is observed once at charting by the smallest read-only call; no live change.
- 6a: every fork checks main first.

Operator instruction in force (door message 2026-11-28, whole handed list): "Come up with the easiest, most elegant solutions that will solve most of the problems. Always lean towards reducing complexity and reducing the lines of code instead of adding on top of them. Simplicity, clarity, and elegance."

/home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation: the CSS check and the script capture are bug fixes shown red on main first; the production serve is proven by the compare passing over a real build in local workerd. The CSS check is mechanical (a class is defined or not), so it is a function check, not a quality judgment.

Corrections at the final-shape and leaf check (slots/check-B.md, check-C.md): island runtime in the capture (B,C); port before build, fixture rebuilds and the Tailwind fixture (B); normalize test path, package merge and `pattern-package.emdash.json` (B,C); banner strip in `compare.ts` and `.css` content type (C). C's page-map `--runtime emdash` stays open for the plan below: no fixture has `public/_redirects`.

Charting proofs relied on: production-compare.md `## Charting proofs` P1-P4 and P11.

## Held disagreements

- not a decision, the decision stands: against 4a, C emits the Tailwind plugin only when the project depends on `@tailwindcss/vite`. Consequence of 4a: every converted site installs the Tailwind packages. Raised by C (slots/map-rebuttal-C.md), unanswered.

## Leaf architecture

- Owned: `dev-build-emdash/scripts/crawl-compare.ts` (serve), `dev-build-astro/kit/emdash/local-dev.ts` (a production start beside `startLocalEmDash`, sharing its config writer), `dev-build-emdash/scripts/lib/normalize.ts` and `test/unit/normalize.test.ts`, `scripts/lib/compare.ts` (CSS check, banner), `scripts/write-profile.ts` (`extractLayoutMarkup` and the package merge), `dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs`, `kit/astro-baseline.mjs` (`EMDASH_BASELINE`), `kit/emdash/pattern-package.emdash.json`, `dev-build-astro/test/emdash-kit/baseline.test.ts`, the three convert fixtures' `dist/` trees (rebuilt), one convert fixture whose `app.css` starts with `@import "tailwindcss"` and one with an island on every page, the kit e2e site's package and config, and the tests named in the criteria.
- Consumers: fill-local keeps `startLocalEmDash` (dev bypass needs it); verify-page-map and other gates read `dist-emdash/` written by the compare, unchanged in shape.
- P11 shape: pick the port, build with `SITE` at that origin and `EMDASH_LOCAL_WRANGLER_CONFIG` pointing at the config the existing writer renders (it puts the kit worker and local bindings in `dist/server/wrangler.json`), then `wrangler dev -c dist/server/wrangler.json --local --persist-to <site>/.wrangler/state`; the built config is a local artifact and must never reach deploy (the deploy step rebuilds from `wrangler.jsonc`).
- Open for the plan: whether redirected routes need a page-map change under the production serve (C proposes `verify-page-map.js --runtime emdash` exempting `/404` and `public/_redirects` sources); whether the local build's missing `assets.not_found_handling` changes any compared answer; whether `data-dev-only` markers and the `dev-only` comment rule in `stripDevNodes` serve static pages too (keep them if so); how the CSS check reads `@layer`-wrapped and escaped selectors (`.max-w-\[1200px\]`).
- Order: static-head-and-urls is blocked by this leaf (its 404 and slash proofs run over the production crawl).
- Exclusions: robots token compare, slash policy, crawl-compare's `.build-origin.json` record and file layout belong to static-head-and-urls; #893 CSS chunking is not charted.
