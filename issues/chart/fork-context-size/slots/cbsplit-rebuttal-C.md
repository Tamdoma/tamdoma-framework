# Component-build split rebuttal: slot C

2026-10-04, HEAD 89714d0ae. Disagreements only. Read cbsplit-merged.md, cbsplit-A.md, cbsplit-B.md.

## X1 Owners

I change position on Tailwind, font, Layouts and plugin setup. One rule decides all of them:

**A job that writes shared project files once (`package.json`, `astro.config.mjs`, `app.css`, `BaseLayout.astro`) goes in a single-writer phase. The parallel build phase writes only components.**

Why the rule:
- DAG (`whole-skill-default.md:130-155`): 5.0 config and 5.1a schema sit before the fork. 5.2.5 plugin setup sits after the join and is marked "single-writer". Only 5.2 component build is inside the fork.
- Parallel rule (`local-business-website.md:138-145`): build runs beside extraction. My cbsplit-C R1 said extraction workers write only data files. That was too strong. `dev-extract-batch/SKILL.md:9` allows Bash.
- Real run: D&R dispatched build twice (c1, c2). c2 re-ran environment-check and font-setup as no-ops (`...component-build-c2.md`, plan steps 1-2). A run-once job does not fit a phase that is dispatched per round.

| Job | Owner | Change | Evidence |
|-----|-------|--------|----------|
| Tailwind setup | prep, after Setup | was build. Now with A | DAG 5.0. D&R prep already installed Tailwind and wired `@tailwindcss/vite` (`...data-extraction-prep.md:55-57`) |
| font-setup | prep, after Tailwind | was build. Differs from A (build) and B (aprep) | Its own text: "Invoke from Phase 5 (Tailwind Setup) after `@theme {}` token configuration" (`font-setup.md:42`). It installs packages and writes `app.css`. |
| Content Collections | prep, before extraction | hold | DAG 5.1a precedes 5.1b extraction. B's aprep puts the schema after the data that must match it. |
| Islands | build, after component-build | hold | RCE built its two islands as library components in component build. B's aprep creates component files after `development-foundation-verify`, whose route includes `verify/component-coverage`, so they skip that check. |
| plugin-dependency-setup | aprep, first | was build end. Against the merged "agreed" row | DAG 5.2.5 is after the join. D&R ran the plugin check in aprep step 1 (`...page-assembly-prep.md`, "step 1 (Tailwind semantic binding + Phase 7C plugin check)") |
| Layouts | aprep, after plugin setup | was build last. Now with A and B | D&R wrote `BaseLayout.astro` in aprep (`...page-assembly-prep.md:108`). It needs Header and Footer from every build round. |

Resulting routes (estimates):
- prep: environment-check, setup, tailwind-setup, font-setup, content-collections, offer-reservation, shared-data-prepass, compute-content-batch-assignments. About 108,000.
- build: component-library-analysis, content-rendering-helpers, component-build, islands, gates/component-fidelity. About 95,000 plus gate libraries.
- aprep: plugin-dependency-setup, layouts, gates/pre-page, compute-batch-assignments. About 39,000 plus gate libraries.

A new unowned job, seen in the same log: D&R aprep ran `analytics/apply-config` because "Analytics.astro is mounted from BaseLayout" (`...page-assembly-prep.md:17-23`). The `analytics` route exists in the skill. I found no blueprint phase that uses it. It needs an owner next to Layouts.

## X2 Mount lines

A's alternative, not B's seventh subroutine. Move whole-default lines 762-763 (Tailwind steps 6 and 7) into the Layouts file.
- Both lines edit `BaseLayout.astro`. With Tailwind in prep and Layouts in aprep, they cannot stay in Tailwind.
- D&R did exactly this: the motion observer was copied and mounted in the layout step (`...page-assembly-prep.md:84`).
- B cites these lines as 763-764. They are 762-763.

## X3 Resume and offer wording

Disagree with B that all of it must be settled here, and with M7 as worded.
- Setup has a guard today. `environment-check.md:116-121` sends only "NO project" to setup. D&R obeyed it in both directions (`...data-extraction-prep.md:33-35` scaffolded, c1 "No scaffold command was run"). The guard works only if Setup sits directly after environment-check. B's position after offer-reservation weakens it.
- Tailwind re-running on resume is the existing design: "Config exists ... Start at `tailwind`" (same table).
- Offer runs are the one new exposure, and my move creates it. Prep contains `prep/offer-reservation`, so offer runs pass through prep, where Tailwind would now rewrite shared `app.css`. The rule already exists in `font-setup.md:61` ("shared `src/styles/app.css` stays read-only") and `:63` (not shared `BaseLayout.astro`). Tailwind and Layouts each need one skip sentence that restates it. That wording belongs here.
- All other resume and offer wording goes to skill-model-rewrite. The text is delivered in the whole default today with the same gaps, so the split does not make them worse.

## X4 Shared verification text

I hold: lines 333-end (17,730) go with the post-build gate.
- A's kit or always-library adds up to 17,730 to every dev-build-astro route and to both batch workers, which inherit the parent kit.
- B's shared library, mapped to all three gates, delivers it three times.
- Nothing is lost by my placement. No real run loaded verification-gates (M1), so builders never received the prohibitions. The enforcement script and the hook gates in that text run at afin (`local-business-website.md:1490-1531`).

## X5 Build and post-build gate

I withdraw the new-phase alternative. afin, last. No evidence supports a new phase, and forms-declaration and render-verify already follow afin.

One addition to M9: `dev-build-astro/SKILL.md:490-492` is in the skill body, so every narrow route is told to run verification-gates and build-verify, which are files it does not receive. That line must change in the same commit as the routes.
