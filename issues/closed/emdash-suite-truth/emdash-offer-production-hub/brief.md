# Brief: emdash-offer-production-hub

## What

The EmDash offer test hubs (`.claude/skills/dev-build-emdash/test/helpers/offer-hub.ts`, `offer-hub-publish.ts`, `offer-hub-end.ts`) (A,B,C) serve the production build through the existing `startProductionEmDash` (`.claude/skills/dev-build-astro/kit/emdash/local-dev.ts`) instead of `astro dev`. The add-offer, end-offer, publish and sitemap flows then compare production-built output with production-built output, and both compares (`comparePages` in `scripts/add-offer.ts`, `compareSites` in `dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`) keep their current rules. The hubs' dev-only workarounds go with the dev server: the cold-Vite warmup pass, `recaptureBefore`'s `/@vite/client` workaround, `hubLog`'s `astro dev logs` call, and `waitForRestart`'s wait for a dev self-restart, which becomes an explicit stop, rebuild and restart of the production twin (B,C).

## Why

Ten offer-flow reds on main (`FIRST_OFFER_CHANGED ... /src/styles/app.css`, `PREVIEW_MISMATCH navigation, scripts`) and an intermittent sitemap red come from capturing a dev server: Vite's dev `<script type="module">` wrapper for `app.css` changes hash between captures, and dev modules never match built module fingerprints. A real add-offer authenticates with `EMDASH_TOKEN` against a deployed production build and never captures a dev server. These reds block putting the EmDash test directory in merge verify (leaf `emdash-directory-lane`).

## Done-criteria

1. With the hub serving the production build, adding a second offer leaves the first offer's served pages equal under the existing `unchanged-output` compare, ending an offer and publishing pass their existing compares, and the add-offer preview compare passes against the approved build. Proof: the repo's offer-flow tests pass three runs in a row on the leaf head, one of them with the four offer-flow files run side by side with `--parallel` (B,C) (own-test form; a bug fix, so the same tests are shown red on the base first).