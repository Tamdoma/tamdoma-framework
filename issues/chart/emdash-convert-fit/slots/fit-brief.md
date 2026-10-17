# Fork notes brief: emdash-convert-fit forks (2026-10-16)

Task: write your own blind fork notes for each question below, as defined in "Blind peer exchange" of /home/ivan/.claude/skills/chart-issues/assets/questions.md (five parts per question). Research it yourself; inspect code at the framework root /home/ivan/Work/infra/tamdoma/framework (main 7190ac4b6). Read-only: change no code, run no conversion, deploy or outside write.

Return path: slot B writes /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-convert-fit/slots/fit-B.md, slot C writes /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-convert-fit/slots/fit-C.md. Edit no other file.

## Intake
- Chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-convert-fit/CHART.md (Destination only) and INTAKE.md (sources #186 and #233, verbatim reports, and the operator lines). Skip the "Agent findings" section of INTAKE.md.
- Live surface: `.claude/skills/dev-build-emdash/` (convert route, `scripts/write-profile.ts`, `scripts/build-seed.ts`, `scripts/block-mapping.ts`), `.claude/skills/dev-build-astro/kit/emdash/` (`block-map.json`, `adapters.ts`, `pattern-emdash-middleware.ts`), and the launch-preflight route that runs before convert.

## Questions
Q1 (fit scope): When a site does not match what conversion expects (built before the 2026-09-13 dev-build-astro contracts, a computed `siteTitle`, no `site-chrome.json`, `@data/` alias imports, its own integrations and layout components such as Tailwind, Svelte islands or a Shopify sitemap, contact forms, recorded uploads), what does conversion do: a fit check that lists every incompatibility before the first write and refuses, with a stated minimum contract; a migration that brings older sites up to the current contracts; keeping the site's own integrations and layout through conversion; or a mix? Which incompatibilities belong in the first version?

Q2 (route families): Which `src/pages/<family>/[slug].astro` families become EmDash collection routes, and how are SSR routes (`prerender = false`) and other families the site owns protected from being overwritten?

Q3 (project block map): How does a project add section block types beyond the 13 kit roles in `block-map.json` without editing framework-owned files, and when two components share one role, does conversion support both or refuse up front?

Q4 (headers on EmDash pages): EmDash pages are rendered by the Worker, so `_headers` never reaches them. Is security-header and preview-noindex parity on EmDash pages a fit-check refusal, a conversion deliverable in this chart, or separate work?

## Carries
- Systemic structure Taken 4a (/home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/systemic-structure.md): check everything that exists outside the route before any real change, then each step's output before the next step consumes it.
- Form-uploads upload scope Taken 2026-10-15 (/home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/forks/emdash-scope.md): a site with a recorded `worker.uploads` is refused until EmDash has forms and attachments; deploy halts it with `UPLOAD_SCOPE_UNSUPPORTED` as the backstop; the fit check should list it up front.
- EmDash sites have no contact or quote form today; that gap is filed separately as Tamdoma/tamdoma-framework#269 and is not built in this chart.
- Workers-deploy-run headers owner Taken Q2 2a (/home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy-run/forks/headers-owner.md): EmDash header parity was handed to this chart; static sites get CSP, baseline security headers and workers.dev noindex from the build's single `_headers` writer.
- Related charts, not this chart's scope: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-live-adoption/CHART.md (live cutover), /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-launch/CHART.md (first launch), /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-speed/CHART.md (cache and images).
- Any new outside call an option needs gets one real probe before handoff; name it in your pitfalls if your pick needs one.

## Operator corrections, verbatim
- 2026-10-10: "My comments, you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works."
- 2026-10-15: "Find the simplest, easiest solution to implement that don't harm the system, that make it more efficient and faster."
