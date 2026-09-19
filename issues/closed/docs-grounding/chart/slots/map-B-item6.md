# Item 6: independent territory map B

Read 2026-09-18 at HEAD `16184d20a3270e274885073d013a48637d844a19`. Operator note, no seed. Read-only inspection and public documentation requests only. No consumer upgrades, dependency installs, or MCP configuration changes performed.

Tiers: **O** operator evidence; **R** inspected repo code/docs; **D** primary external docs/source or measured public endpoint; **P** named practitioner evidence; **M** design judgment/inference. R/D are better-than-training. Consumer versions 5.x and 6.4.7 are O, not a surveyed inventory. npm's `astro/latest` returned **7.3.3**, Node `>=22.12.0`, npm `>=9.6.5`, pnpm `>=7.1.0` [D1]. “No breaking changes” must mean preserving agreed consumer behavior after migration, not that these major releases contain no breaking changes.

## Inspected migration territory

Paths below are relative to `.claude/skills/dev-build-astro/` unless stated otherwise. Guide-derived changes are separated from locally observed usage. None of these observations establishes that an entire existing consumer upgrades successfully.

| Ref | Guide change and local evidence | Consequence |
|---|---|---|
| F1 | v6 removes `ViewTransitions` [D2]. `kit/pattern-layout-template.astro:19,45,108` imports/enables it. `scripts/lib/architecture/motion-check.js:21–39` enforces the old lifecycle. | Confirmed incompatibility. If MPA is selected, remove router dependence and preserve initialization. Blindly replacing it with ClientRouter preserves the unwanted SPA default. |
| F2 | v6 raises Node requirements and updates Vite/Zod [D2]. `libraries/testing-setup.md:309,319` still uses Node 20. Config imports Svelte, Sitemap and Tailwind's Vite plugin at `kit/pattern-astro-config-template.mjs:19–24`. | Upgrade the integration/toolchain set together and validate local plus deployment builds, not just the Astro dependency. |
| F3 | v6 deprecates `z` from `astro:content` [D2]. `kit/pattern-content.config.template.ts:15,23–26` uses it but already uses a `glob` loader. | Modernize the Zod import and validate schema behavior. Do not falsely classify this template as removed legacy collections merely because comments mention v5. |
| F4 | v6 stabilizes CSP and changes script/style order and image behavior [D2]. `libraries/csp-security-guide.md:16,45` still teaches experimental CSP. `kit/pattern-astro-config-template.mjs:115–122` has a commented example. `kit/pattern-optimized-image-template.astro:59–72` permits independent dimension overrides. | Fix active guidance. The commented example alone is not a current build failure. Test script ordering, crop/aspect ratio and image output on representative content. |
| F5 | v6 removes CommonJS **Astro config files**, not all CommonJS helpers [D2]. The kit config is `.mjs`; it imports `.cjs` helpers at `:25–26` and uses `astro:build:done({dir})` at `:56–57`. | Do not rewrite helpers or remove this hook based on unrelated removals of config extensions or the hook's old `routes` field. |
| F6 | v7 changes compiler/Markdown defaults and uses Vite 8 [D3]. Templates contain Astro markup; content config accepts Markdown/MDX at `:25`; config uses Shiki at `:131–136` and a Vite plugin at `:64–68`. | Build materialized templates and content. Check valid nesting, rendered content/anchors, syntax highlighting and plugin compatibility. No actual malformed kit markup was proven in this read. |
| F7 | v7 changes the whitespace default but supports retaining `compressHTML:true` [D3]. The kit already sets it at config `:104`. | Preserve that explicit setting for parity. Do not introduce JSX whitespace behavior accidentally in the name of modernizing defaults. |
| F8 | v7 reserves `src/fetch.ts`, removes transition internals and changes renderer import guidance [D3]. Searches of kit/libraries found no corresponding imports/file usage. | Consumer inventory checks, not speculative kit rewrites. Literal `astro:page-load` event names are not the removed exported constants. |

Additional R: `kit/pattern-astro-config-template.mjs:2,71–81` labels itself v5 and still mentions hybrid output. `subroutines/phases/environment-check.md:84–111` migrates only sitemap/site-URL patterns, then can skip setup. `whole-skill-default.md:229–252` materializes templates manually. The inspected kit has no package manifest template establishing one supported dependency set. Updating a config header cannot update already-existing projects, including resume paths.

## Material forks

### Q1. Does “latest” mean a tested release baseline or resolving the moving npm tag during every build?

Research: D1, npm metadata read today; R, environment-check `:102–111` and whole-skill-default `:229–252` lack a version migration decision.

- **A, recommended:** resolve latest stable at the upgrade transaction, record the exact target and compatible integrations, commit the consumer lockfile, then reproduce that result. Recheck latest when explicitly updating the baseline. Today the target is 7.3.3.
- **B:** resolve `latest` on every generation/build and accept that an upstream release can change the output without a framework change.

Reason: A satisfies current-latest adoption while making “no regression” evidence repeatable. It must not become permission to ignore later releases indefinitely. Choose when the baseline is refreshed and who owns that check. Do not pin 7.3.3 forever or assume an arbitrary semver range proves tested compatibility. [M]

### Q2. Which existing consumers must migrate, and what behavior must remain unchanged?

Research: O, reported 5.x/6.4.7 consumers; R, environment-check `:67–75,84–111` preserves existing scripts/config and has named migrations, not a general upgrade; D2/D3 describe sequential migration boundaries.

- **A, recommended:** framework output targets current Astro; named existing consumers migrate through an explicit compatibility transaction with preserved custom config, scripts, routes, rendering, forms and analytics. Test both a representative 5.x origin and 6.4.7 origin against the final target. Do not ship ongoing three-major kit branches unless demanded.
- **B:** retain fully supported 5/6/7 generation branches, selecting per existing lockfile. This expands maintenance and does not fulfill universal latest adoption without a separate migration plan.

Pitfalls: “all consumers, no breakage” is untestable without an inventory and behavior baseline. A new-project fixture does not establish migration safety. Do not regenerate an unknown authored config or silently upgrade dependencies during an unrelated page edit. Clarify whether this chart includes executing consumer migrations or only delivering the safe framework route. The MPA decision is an intentional navigation change and must be identified as such, not hidden in an “unchanged behavior” promise. [M]

### Q3. Should documentation lookup be a shared inline capability or a new global prefetch stage?

Research: R, `_shared/subroutines/connectors/_principles.md:16–33` already specifies inline, on-demand subroutines. `context7.md:18–20,30–31` accepts only library/topic and chooses result zero. Its optional cache at `:130–141` keys by library/topic, omitting version. Analytics `subroutines/api/fetch-docs.md:39–43,119–126` fetches after configuration and treats failure as supplementary.

- **A, recommended:** strengthen the existing inline connector once. Call it at library-sensitive decision boundaries with package/version, specific question and required evidence. Carry the compact sourced answer into the consuming subroutine or batch context. No extra worker, daemon, orchestration phase or whole-framework documentation dump.
- **B:** prefetch broad library documentation into every skill. This wastes context, increases network coupling and still cannot predict the actual question.

Reason: strategically placed evidence must precede API/config decisions, not merely decorate the final implementation guide. Avoid “when the model feels uncertain” as the only trigger. Require lookup when selecting/upgrading a dependency, using a version-sensitive API, or resolving an unsupported/erroring pattern. Routine reuse of an already validated pattern need not refetch per component. [M]

### Q4. Is Context7 the only documentation provider, or does one policy select the appropriate authoritative source?

Research: R, `.mcp.json:3–9` declares official Astro HTTP MCP and Windows-command Svelte MCP. `dev-build-astro/SKILL.md:310` and `whole-skill-default.md:222–227` are the instructional Astro MCP references. `.claude/mcp-tools.json:4–15` also records it, so “only two references” is not literally true for configuration/registry. D4 supports version-qualified Context7 IDs; D5 documents Svelte's remote endpoint.

- **A, recommended:** one documentation policy, Context7 as the reusable library lookup, direct versioned primary guides for migrations, and existing official specialist tools where they add value. Identify source/version in the returned evidence. Replace Svelte's `cmd /c` launch with its official HTTP endpoint if retaining the MCP. Keep Astro's existing HTTP endpoint. Do not introduce a provider framework to unify two configuration entries.
- **B:** Context7 only, removing Astro/Svelte MCP and replacing every consumer instruction. Fewer transports, but loses specialist tools and makes coverage depend on one index.

Pitfalls: Context7 does not necessarily index the exact installed version. Today's unauthenticated Astro search returned `/withastro/docs` and two other candidates, each with `versions: []`; the primary result tracked `main`, last updated 2026-09-14. Do not fabricate `/v7.3.3` support or equate fresh crawl time with target-version coverage. Search rank alone does not establish official provenance. [D measured/M]

### Q5. When missing documentation blocks correctness, do we stop or proceed from memory?

Research: R, `context7.md:35–49,69–75` specifies HALTs, while analytics `fetch-docs.md:180–197` explicitly continues. D4 says API-key authentication is required, but its rate-limit section also describes unauthenticated access; an unauthenticated search returned HTTP 200 in this pass. Neither the repository's “no authentication required” at `context7.md:146` nor “every anonymous request fails” is a dependable blanket claim.

- **A, recommended:** classify evidence by use. Required migration/API correctness evidence must be available from the selected version-appropriate primary source before dependent edits. Supplementary guide excerpts can remain non-blocking. Declare `CONTEXT7_API_KEY` support and HTTP status/error handling in the shared connector, with bounded warned retries for transient errors. No silent substitution of training knowledge for a required source.
- **B:** make every documentation lookup non-blocking. This preserves today's analytics behavior but fails the operator's purpose exactly when the model lacks the necessary knowledge.

Pitfalls: the connector returns a text block (`context7.md:54–64`), while its consumer expects `result.success`, `result.content`, `result.source` (`fetch-docs.md:95–101`). Agree one minimal return contract containing evidence or an explicit unavailable outcome. Encode URL parameters, reject HTML/error bodies as docs, and distinguish authentication, rate limit, ambiguity and absent-version coverage. Missing credentials must name the dashboard/variable, never log a key. Cached documentation needs source ID/version/topic identity and declared ownership if persisted. The present optional `/.spec/connectors/cache/...` is not automatically authorized by a fork's handoff write window. In-memory reuse is the smallest default. [R/M]

## Strategic placements across the framework

These are proposed owners and triggers, not a claim that every skill needs network access. Shared rule text should have one home, with concise calls where work actually executes. [M grounded R]

- **S1 Astro environment/setup:** `dev-build-astro/subroutines/phases/environment-check.md:77–111` and `whole-skill-default.md:229–252`. Establish installed/target version and applicable migration evidence before choosing to skip setup or generating config. This also covers resumed runs.
- **S2 Astro content/components:** `kit/pattern-content.config.template.ts:15–26`, `subroutines/phases/component-build.md:43,57–66`. Resolve Astro content/schema and Svelte API questions before generating version-sensitive code. Batch callers need the shared instruction/evidence too, not only the whole-skill entry point.
- **S3 Tailwind/plugin installation:** `subroutines/phases/plugin-dependency-setup.md:60–91` already owns package-manager detection and dependency addition. Consult the selected plugin/version contract here when required, without replacing the existing class catalogue or duplicating installs in workers.
- **S4 Analytics:** `arch-create-analytics-config/SKILL.md:174,178` and `subroutines/api/fetch-docs.md:39–43`. Move required GTM/API evidence ahead of desired-state/API choices. Keep optional guide material distinct. This coordinates with #18+#20, but a lookup cannot itself validate exported GTM JSON.
- **S5 Deployment:** `dev-cf-workers-deploy/SKILL.md:168–169,256` owns config generation/preflight and a pinned Wrangler version. Fetch docs for that version when changing config/API assumptions, rather than upgrading Wrangler implicitly or invoking lookup on every deterministic deployment.
- **S6 External integrations:** `dev-lens-connector/SKILL.md:183` requires all Lens bytes through its existing integration command. Framework-wide lookup policy must preserve such owned boundaries and use their checked contracts. Do not convert “use Context7 strategically” into direct third-party API access from every skill.

R: `dev-build-astro/SKILL.md:335–336`, analytics `SKILL.md:19–20`, and `dev-assemble-batch/SKILL.md:4,9` are forked and expose Bash. Inline HTTP lookup fits that surface. MCP availability inside background workers must be measured, not inferred from top-level `.mcp.json`. No need to change the accepted batch-dispatch primitives for documentation research.

## Practitioner questions and acceptance pitfalls

- **P1 [M]:** Who supplies the consumer inventory, current lockfiles, deployed Node/build settings and integrations? Which static and SSR/adapted sites are actually supported? The kit's adapter examples are commented (`pattern-astro-config-template.mjs:28–31,78–81`), so their presence does not prove deployed SSR coverage.
- **P2 [M]:** Which route URLs, redirects, canonical/sitemap output, forms, consent/pageview behavior and visual/content baselines define “no regression”? Rendered behavior is the criterion, not identical bundled JS/CSS text. Keep protected form tests from sending unauthorized live submissions.
- **P3 [M]:** Does the migration fixture exercise the materialized kit, or only regexes against template text? Require clean install/build/check under the declared Node version, content-loader/schema behavior, Svelte hydration, images, sitemap/site URL and representative navigation. Include unsupported Node, incompatible integration, missing docs, wrong version/source, rate limit and resumed existing-project cases.
- **P4 [M]:** Can every relevant fork obtain evidence without writing outside its declared output? If caching is chosen, name its writer and invalidation key. Do not silently add globally shared mutable state to parallel batches.
- **P5 [R/M]:** Do not remove all `.cjs` helpers, replace working loaders, or rewrite all Markdown pipelines indiscriminately. The v7 guide offers an explicit old-pipeline route for projects that actually need it. The kit's current `compressHTML:true` already preserves the relevant setting. Upgrade by inspected usage, not by mechanically applying every guide heading.

No independent named practitioner case study was established. Primary release/migration guides and repo mechanisms are stronger than invented migration anecdotes. Practitioner questions above are M grounded in R/D. Searches covered Astro v6/v7 guides, npm metadata, Context7 API/version/authentication docs and source, Astro AI tooling docs, Svelte remote setup, plus repository-wide connector references and kit API/config usage.

## Destination and dependency recommendation

**D1 [M]: own Astro compatibility chart, not a fork hidden under astro-mpa-default.** The dependency baseline, Node/integration compatibility and existing-consumer migration remain necessary even if routing stays unchanged. Keep the MPA chart owner responsible for router removal and initialization/analytics semantics. Astro compatibility consumes that chosen routing outcome and proves it on 7.3.3. If MPA is selected, avoid an intermediate ClientRouter migration that MPA immediately deletes. Template overlap alone is not a reason to combine all work, but the shared final layout must have one writer and joint acceptance.

**D2 [M]: separate framework documentation-grounding chart.** Shared connector contract, strategic calls, provider choice and MCP portability extend beyond Astro. Possible leaves are shared lookup contract/provider configuration and adoption at the named decision boundaries. Adoption depends on the settled connector return/error/version contract. Astro migration research can use primary guides now and need not wait for this framework feature to exist.

**D3 [R/M]: overlap with existing work is coordination, not coverage.** Seven open leaves concern invocation/completion, forms declaration and browser runtime, not dependency upgrades or documentation grounding. Preserve their boundaries. MPA owns navigation, #17 submission ownership, and #18+#20 GTM representation. Documentation access may supply evidence for those implementations but must not become a substitute for their behavior tests. Consumer migration execution, if selected, requires its own named repositories and acceptance, not implicit edits across unknown consumers.

## Primary sources

- **D1:** [npm Astro latest metadata](https://registry.npmjs.org/astro/latest), fetched 2026-09-18: 7.3.3 and engine constraints.
- **D2:** [Astro v6 migration guide](https://docs.astro.build/en/guides/upgrade-to/v6/), read 2026-09-18. Applied only to inspected usage as mapped above.
- **D3:** [Astro v7 migration guide](https://docs.astro.build/en/guides/upgrade-to/v7/), read 2026-09-18. Compiler, Vite, Markdown, whitespace and removed-API review.
- **D4:** [Context7 API guide](https://context7.com/docs/api-guide), [maintainer repository](https://github.com/upstash/context7), and read-only `GET /api/v2/libs/search?libraryName=astro&query=Astro%207%20content%20collections`, inspected 2026-09-18. Version syntax, provenance, error handling and measured indexing/auth limitations are distinct evidence.
- **D5:** [Svelte official remote MCP setup](https://svelte.dev/docs/ai/remote-setup), read 2026-09-18: `https://mcp.svelte.dev/mcp` avoids the Windows shell launcher.
- **D6:** [Astro AI tooling documentation](https://docs.astro.build/en/guides/build-with-ai/), read 2026-09-18. Existing specialist documentation access is a supported route, not a reason to duplicate broad retrieval at every call site.
