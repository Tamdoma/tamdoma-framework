# Slot B: blind fit notes

Inspected framework `7190ac4b6`, 2026-10-16. These recommendations use the supplied reports and repository code. No conversion, deployment, outside write or live probe was run. The brief's `scripts/block-mapping.ts` is actually `scripts/lib/block-mapping.ts`.

## Q1 — Fit scope

### Pick, reason and cost

Build one shared, read-only conversion analysis, used by launch-preflight before its deploy-config write and by conversion before its first project write. It collects independent incompatibilities and names each file, unsupported construct and required repair. It produces the route/block decisions that the writers consume, rather than maintaining a second set of permissive checks. Recheck inputs at conversion, since an earlier successful preflight does not establish that the files are unchanged.

V1 converts the supported kit contract and refuses unsupported custom behavior. Define that contract by artifacts and supported constructs, not the build date. An older site which satisfies it can pass. A newer customized site can fail. No automatic legacy migration and no general-purpose merger of arbitrary Astro config or layouts in this chart. Cost: the reported Shopify site will need separate preparation before conversion. This is an explicit refusal, not a claim that this chart makes that site convertible.

Include these incompatibilities in v1:

- Required title/language, site-chrome and brand inputs missing, malformed or outside supported extraction. A computed title is reported as unsupported, not evaluated as arbitrary project code.
- Unsupported config, layout, chrome, middleware and Worker behavior that would be replaced, including custom integration options, sitemap additions and mounted islands. Classify the actual proposed transformation. Do not reject Svelte merely for being present: the generated config already includes it, but a custom CartDrawer mount can still disappear with the layout.
- Data imports through relative paths and configured aliases, including the reported `@data/` imports. Resolve them to their target within the supported source syntax. An unresolved/dynamic construct is an incompatibility, not an assumption that it is safe. Inspect the proposed output as well as retained files.
- Route ownership conflicts from Q2, unmapped or ambiguous blocks from Q3, and missing renderer/data inputs. Move checks of existing seed inputs ahead of profile writes. Validate generated seeds after creating them, before their consumer runs.
- Contact/quote forms whose behavior conversion cannot retain and recorded `worker.uploads`, plus upload declarations available in the site's form inputs. Report refusal, preserving the separate #269 ownership of form implementation.

“Every incompatibility” means every independently inspectable violation of this declared contract. If an unreadable file prevents deeper checks, report that dependency explicitly while continuing unrelated checks. It cannot mean proving arbitrary application behavior by static inspection.

### Rejected options

- Automatic migration: merges a historical-site migration product into conversion and invites guesses about computed values, old data shapes and custom runtime behavior.
- Preserve arbitrary config and layout: valid as a larger integration product, but retaining files is not enough when content access, layouts, routing, middleware and caching change together.
- Warn about dropped behavior and proceed: contradicts the destination's successful-conversion-or-refusal contract.
- Check only in launch-preflight: direct conversion remains an unsafe entry point. Check only in write-profile: preflight has already changed runtime and review mode.

### Evidence

- **operator**, `INTAKE.md`, source #186 and operator corrections, read 2026-10-16: the report records the actual computed-title halt and identifies potential losses by code inspection. It asks for a complete fit refusal or preservation, not silent replacement. The simplest bounded refusal addresses that without inventing a migration.
- **better-than-training**, `scripts/launch-core.ts:215`–`:220` under dev-build-emdash, read 2026-10-16: preflight persists `runtime: emdash` and review off. Fit must precede this mutation.
- **better-than-training**, `scripts/write-profile.ts:339`, `:442`, `:471`, `:496`, `:585`, `:614`: title extraction is literal, site-chrome is required, config/layout are replaced, the import check excludes non-relative imports, and writes then begin. `subroutines/convert.md:57` runs profile writing before seed building. These require a shared pre-write analysis, not another late guard.
- **better-than-training**, `kit/emdash/pattern-emdash-astro-config.mjs:59` under dev-build-astro: Svelte is already included. The incompatibility is loss of site-specific wiring, not the technology name.
- **operator**, form-uploads `forks/emdash-scope.md`, Taken Q3, and shared-contracts `forks/systemic-structure.md`, Taken 4a, read 2026-10-16: upload refusal belongs up front here and existing external inputs must be checked before changes.

### Pitfalls and removal

A timestamp gate misses newer customizations. Artifact-level checks remove that error. A duplicated preflight drifts from conversion. Share the analysis and have writers consume its decisions. Blind template equality would reject harmless edits and still fail to describe behavior. Check supported structure and explicit transformation inputs, and report unrecognized executable constructs as unsupported. A marker comment alone must not authorize overwriting a subsequently customized generated file on rerun.

Done-criteria should include multiple simultaneous incompatibilities in one report, unchanged project/deploy bytes on refusal, direct-convert enforcement, an accepted current-kit site, and preserved conversion behavior after the refactor. No new outside operation is needed by this choice.

### Missing question

Does the operator accept that v1 safely refuses the reported legacy Shopify site, or must this chart actually convert it? The latter materially changes scope and needs explicit integration/migration requirements. A warning that behavior will be lost cannot substitute for that decision.

## Q2 — Route families

### Pick, reason and cost

Use explicit project-owned conversion selection, checked against composition/data inputs, rather than converting every directory with `[slug].astro`. One resolved route plan feeds profile generation, collection seeding and route/cache rules. Preserve unselected source routes. Refuse a selected route that is SSR (`prerender = false`), has an unsupported render-mode expression, or lacks the supported static-data contract.

The protection also covers root `[slug].astro`, `index.astro`, `about.astro`, sitemap endpoints and offer routes, since conversion writes or removes these outside the family loop. Preserve nonselected routes byte-for-byte. If they depend on config/layout behavior Q1 cannot preserve, refuse the whole conversion rather than claiming that unchanged route bytes preserve runtime behavior.

Cost: one explicit selection input and coordination across profile, seed, static-route inventory and cache rules. Products/categories can remain the documented default exclusions, but they must not be the only protected names. Existing supported family conversions need their selection supplied by the caller.

### Rejected options

- Every family except products/categories: repeats the reported Shopify overwrite.
- Merely add `shop` to the exclusions: another site can name its SSR family differently.
- An SSR check alone: a static custom family can still be replaced without corresponding seed content.
- Infer ownership only from matching composition filenames: useful validation, but matching names do not authorize overwriting an application route.

### Evidence

- **operator**, `INTAKE.md`, #186 item 4, read 2026-10-16: the reported shop route has `prerender = false` and would be overwritten.
- **better-than-training**, dev-build-emdash `scripts/write-profile.ts:510`–`:538`, read 2026-10-16: root and family routes are selected separately, with no SSR protection in the family loop. `:558` also rewrites product/category routes, so today's exclusions do not promise byte preservation.
- **better-than-training**, `scripts/build-seed.ts:294` and `:597`: seed family selection and retained static-route inventory use separate products/categories rules. Changing only write-profile would leave inconsistent consumers.

### Pitfalls and removal

A route list used by only one stage produces routes without entries or entries without routes. Share the resolved plan across stages. Collision checks must include generated paths and URL patterns, including offers and root catchalls, not only source filenames. Done-criteria: an unselected SSR shop stays byte-identical, selecting it produces a pre-write refusal, selected supported families get matching routes/seeds, and custom root/sitemap conflicts are reported. These are local checks, with no new external probe.

### Missing question

Must v1 preserve an existing root catchall and custom sitemap while converting other families? My pick refuses when generated outputs collide. Supporting those combinations needs a separate explicit routing contract.

## Q3 — Project block map

### Pick, reason and cost

Accept one project-owned, schema-validated block-map additions file, at a fixed documented project path such as `emdash/block-map.json`. Merge with kit rows by role only after validating both sources. V1 adds roles. It does not silently override kit roles. Reject duplicate roles, incompatible block-type definitions and collisions after slug normalization, naming both sources.

Keep renderer identity explicit through existing composition `component` values and the generated/validated registry. Refuse up front when the same effective block type selects different components, including conflicting hero components. Repeated sections using the same component remain valid. Distinct custom roles and block types can represent distinct designs without editing kit files. Cost: projects with multiple designs under one role must distinguish their types or wait for explicit variant support. Do not silently pick the first component.

### Rejected options

- Derive field schemas from example section data: examples cannot establish optionality, Markdown treatment, empty repeater item shape or image semantics.
- Edit framework-owned block-map.json: reproduces the update conflict in #233.
- Last row/first component wins: silently changes or loses design.
- Full same-role variant support in v1: requires stable identity through schema generation, content `_type`, registry and future content additions. Refusal is smaller and already permitted by the destination.

### Evidence

- **operator**, `INTAKE.md`, #233, read 2026-10-16: a project with 43 section components cannot retain kit patches across framework updates. A project-owned file directly removes this failure.
- **better-than-training**, dev-build-emdash `scripts/build-seed.ts:263`, `:534`–`:560`, read 2026-10-16: only the kit map is read, and the first renderer for each effective block slug wins. Hero also selects the first component.
- **better-than-training**, `scripts/lib/block-mapping.ts:132` and `:161`: role-keyed rows and normalized block identities determine schema reuse. `scripts/lib/offer-content.ts:177` consumes the same identity for content. `scripts/add-offer.ts:250` independently reloads the kit map.
- **better-than-training**, dev-build-astro `kit/emdash/adapters.ts:221`: block-to-props conversion is generic. The 13-role restriction is in converter map selection, not this adapter.

### Pitfalls and removal

A conversion-only loader breaks later offers using project-defined roles. Route all readers of this map through the same project-aware loader, including add-offer, as a required consumer update. Validate actual field types and required values before writes. Validate existing registry mappings, not just key presence, so an old registry cannot hide a different renderer. Done-criteria: a custom role survives conversion without kit edits, two renderer mappings for one effective type fail together with other fit errors, and normalized slug collisions fail before writes. No new outside API operation is needed.

### Missing question

Are kit-role schema overrides required, or are additions enough? I recommend additions only. Overrides change the meaning of existing seeded content and need a compatibility policy separate from adding a custom type.

## Q4 — Headers on EmDash pages

### Pick, reason and cost

Deliver parity in this chart. Extend the existing final Worker response wrapper into the single owner of framework response headers: retain its compiled CSP, add the three baseline security headers with the agreed case-insensitive analytics overrides, and add `X-Robots-Tag: noindex` whenever the request hostname differs from the deployment's canonical host. Use the validated deploy-config canonical host, not request-derived or editor-controlled content.

Move the overlapping security-header merge out of generated middleware once the Worker owns it. Keep its media cache and 404 behavior. Use the same baseline definitions and override rules as the static header writer, through a shared renderer-neutral definition rather than copying values. Cost: this touches conversion output and the Worker template and must prove both public and EmDash-owned responses still work.

### Rejected options

- Fit refusal for every site needing headers: makes an ordinary platform behavior a permanent conversion blocker.
- Another separate chart: this work was explicitly handed here and otherwise leaves a known parity gap.
- Middleware-only application: Worker-handled redirects bypass it, and its current EmDash-owned path exclusion can miss preview-host responses.
- CSP from analytics headers or a guessed fallback: the Worker already has the build owner's compiled CSP. Do not replace that authority.

### Evidence

- **operator**, workers-deploy-run `forks/headers-owner.md`, Taken Q2 2a, read 2026-10-16: EmDash parity belongs here because static `_headers` does not cover Worker-rendered pages.
- **better-than-training**, dev-build-astro `kit/emdash/pattern-emdash-worker.ts:40`–`:69`, read 2026-10-16: every response, including kit redirects, already passes through `withCsp`, which rebuilds immutable responses and writes the compiled policy. The assumption that EmDash has no CSP is therefore incorrect at this revision.
- **better-than-training**, `kit/emdash/pattern-emdash-middleware.ts:25`–`:35`: the analytics header map is applied only outside `/_emdash`, only when a response lacks the header. dev-build-emdash `scripts/write-profile.ts:570` writes `{}` when no map exists, leaving baseline security headers absent.

### Pitfalls and removal

Do not delete a page's existing noindex on the canonical host. On noncanonical hosts, ensure the resulting robots directives contain noindex even if another response header existed. Keep CSP's existing ownership and treat any admin-policy conflict as an explicit compatibility finding, not an excuse to silently weaken it. Exercise the real generated response wrapper for public HTML, redirects, 404s, admin/API and media on canonical, workers.dev and version hostnames. Preserve status, body, cookies, cache controls and nonconflicting headers. A local Worker/runtime test should also check admin login rendering under the policy. No new outside API is introduced. If local evidence cannot establish a deployment-specific behavior, name that uncertainty and obtain the required real probe before handoff.

### Missing question

Does parity cover only public pages, or all Worker responses for preview noindex? I recommend all response paths for the host rule, including admin and redirects. Header-policy exceptions for admin should be explicit and should not weaken preview noindex.
