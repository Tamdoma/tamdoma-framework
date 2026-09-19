# Territory map A, item 6: Astro currency + docs connector (operator note, no seed)

Inspected 2026-09-18 at HEAD 16184d20a. Tiers as in map-B.

## Facts [R/D]
- npm `astro` latest: 7.3.3. Framework kit and libraries are written to Astro 5.x (`kit/pattern-astro-config-template.mjs:115` "Experimental features (Astro 5.x)", `libraries/*` "Astro 5.x" headings, `csp-security-guide.md:7` "5.9+").
- Consumer spread: tamdoma website and flexadur on ^6.4.7, every other consumer on ^5.x (5.0.0 to 5.17.3).
- Kit references `ViewTransitions` 5 times and `ClientRouter` once. Astro 6 removed `<ViewTransitions />` [D v6 guide]. The kit layout therefore cannot build on Astro 6 or 7 as shipped. This is the same surface as #21, and the #21 fix (remove the router) removes the incompatibility.
- v6 breaks touching the kit: Node >= 22.12; Zod 4 (`z.string().email()` style in content config); Shiki 4 (`markdown.shikiConfig`); `csp` and `fonts` stable (kit comments them under `experimental`); `astro:build:done` `routes` param removed (kit uses only `dir`, unaffected); image cropping/no-upscale defaults.
- v7 breaks touching the kit: Rust compiler, unclosed tags are errors; `compressHTML` default `'jsx'`; markdown processor replaced (remark/rehype plugins need `@astrojs/markdown-remark`); `src/fetch.ts` reserved; `astro:transitions` internal constants removed (kit uses event names only).
- Docs lookup today is three disconnected mechanisms:
  1. `_shared/subroutines/connectors/context7.md` (curl, v2 API). Endpoints verified live today: search returns `/withastro/docs`, context returns text, no key needed. Invoked by exactly one caller: `arch-create-analytics-config/subroutines/api/fetch-docs.md`, and there it fetches "SPA tracking with Astro view transitions" docs, i.e. it feeds the #21 SPA default.
  2. `.mcp.json` `astro-docs` HTTP server. Declared only in `dev-build-astro/SKILL.md:310 mcp_tools`, used only as advice "when uncertain, query the astro-docs MCP tool" (`whole-skill-default.md:225`). No subroutine step names a lookup point.
  3. `.mcp.json` `svelte-docs` runs `cmd /c npx`, Windows-only, fails to connect on this Linux host.
- `connectors/_principles.md` says "curl over MCP". The Astro skill does the opposite. Neither rule names when a lookup is required.
- No `.spec/connectors/cache/context7` exists; the optional cache has never been used.

## Class read [M grounded R]
The fragile part is not the connector. It is that library knowledge lives as static prose in `libraries/*.md` and kit templates pinned to one major version, with no step that checks the target project's installed version against what the skill assumes. Any major bump reopens the same class. The class-removing shape: one lookup step at each version-sensitive point (project setup, config template, content collections, transitions/router, image service, markdown), keyed by the project's installed `astro` version, with the connector as the source and the static library as a fallback only for version-neutral patterns. Operator's constraint: only strategic places, not every step.

## Forks
- F6a. Astro 7 currency: update kit/libraries/checks to build clean on 7.x. Depends on #21 (router removal) for the layout. Question: which consumers get upgraded, and is Node 22.12 available in every deploy target (Cloudflare Workers build, local)?
- F6b. Docs lookup points: one connector contract for the whole framework; decide curl-context7 vs MCP per skill or one for all; define the trigger ("installed version newer than the skill's documented version" or "topic in a named list"); fix or drop the broken svelte-docs entry.

## Questions for the operator
- Q10. Astro 7 for new builds only, or also migrate existing consumers on 5.x and 6.x? Migration is a separate per-consumer job with Rust-compiler HTML strictness as the main risk.
- Q11. One connector for the whole framework: keep curl context7 (works headless, no MCP server needed, matches `_principles.md`) and retire the MCP entries, or keep both with a rule? Recommend curl context7 only, since subagents and hooks cannot rely on MCP tools and the svelte entry is already broken.
- Q12. Trigger rule for lookups: version-drift only, named topic list, or both? Recommend both: a version gate at environment-check plus a short topic list per skill.
- Q13. Chart vs fork: this item touches every skill with an external library (Astro, Svelte, Tailwind, GTM, Cloudflare Workers, Playwright). Recommend its own chart with two forks, with F6a blocked-by #21's leaf.

## Pitfalls
- context7 has no version pinning in the search response (`versions: []`); a topic fetch can describe a newer API than the project runs. The lookup step must pass the installed version in the query text.
- Context cost: a full context fetch is ~4 KB per topic; fine inline, but callers must not fetch at every phase.
- Rust compiler strictness will surface in mockup-derived HTML with unclosed `<p>`/`<li>`, so verification gates need an `astro check`/build gate on 7.x before the skill claims a pass.
