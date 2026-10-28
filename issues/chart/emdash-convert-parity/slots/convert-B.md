# Slot B: blind convert notes

Inspected 2026-10-27 against HEAD `ab3d72c2018bd13761f1ab8038ed583fd93544d3`. Relevant source files have no working-tree diff. Read only the supplied brief, intake and permitted earlier maps within chart records. No current fork files or other current slot returns read. These are recommendations, not implementation or live-client verification.

## Q1. Conversion contract

### Pick, reason and cost

**D1: preserve the project's layout, route rendering and components. Replace their content source with EmDash.** The site already expresses its two hero designs, schema builders, router, analytics and section props. Re-expressing those in a second renderer creates the loss mechanism.

The integration boundary must be concrete: project-owned typed loaders/adapters turn EmDash entries into the props the existing route and components consume. Use the existing `getEmDashEntry`, menu/settings APIs and cache hints. Preserve page-specific schema generation and the layout's ClientRouter, scripts, styles and preload imports. Move CMS-owned content into declared seed fields, including each hero's distinct fields and section props. Retain route URLs and 404 behavior while replacing static-only enumeration/data reads where needed for CMS updates. Static fixture data is the approved baseline, not the converted runtime content source.

Delete existing-project layout/home/collection replacement and the first-graph extraction from that conversion path. Remove fit restrictions whose only purpose is protecting files that conversion no longer replaces. Keep checks for actual infrastructure conflicts and unsupported data integrations. Add the explicit project data integration step and parity proof. Keep kit templates for their existing consumers, including new sites. Do not add a second conversion mode, arbitrary-source rewrite engine or a new binding language.

Cost: site-specific data wiring becomes required work. This does not promise an automatic conversion of arbitrary Astro source. An unsupported integration blocks before destructive writes, naming the unresolved content/route mapping. Leaving presentation untouched also does not prove that the content became editable.

**A1: prove parity on a committed synthetic pre-kit site.** Include home, about and service pages with different JSON-LD, both hero designs, ClientRouter plus an observable navigation page-view handler, preload imports and representative section props. Build its original static baseline, convert, seed and run the actual local EmDash runtime. Reuse `crawl-compare.ts` for every fixture route's structured data, text, section structure, images, links, forms and scripts. Add browser assertions for forward/back navigation and one expected analytics event per navigation, plus hero/section rendering at desktop and mobile sizes. Intercept third-party analytics/widget requests locally. Change a CMS hero field and nested section field and prove the existing components render the new values. Deliberately break each preservation claim and show its assertion fails. Unsupported integration must refuse before writes. No live client account, DNS or provider deployment is needed.

### Rejected options

- **O1: extend the universal kit to reproduce every project behavior.** Adds page-schema hooks, router/analytics support, hero variants, schema fields and prop plumbing to a second rendering contract. Deletes or sidelines working project rendering. The known list is finite, but future site behavior remains another kit extension. Reject as the primary conversion contract.
- **O2: retain replacement and improve loss-specific fit blockers only.** Adds actionable diagnostics and keeps the site safe when blocked, but still cannot convert this site without redesigning it. It also needs more than import scanning to find inline behavior and dropped props. This is useful refusal behavior for unsupported cases, not the completed conversion outcome.
- **O3: waive the fit findings or move schema builders under exempt data paths.** Deletes the evidence of incompatibility while retaining the loss. Reject.

### Evidence and research

- `operator`, intake sections “Source: Tamdoma/tamdoma-framework#443” and “Source: operator 2026-10-27T19:03Z”, read 2026-10-27: conversion was never run, the live site is unchanged, and the operator prefers deleting unnecessary machinery. Changes the claim from “observed successful lossy conversion” to “blocked conversion with verified lossy replacement mechanisms.”
- `better-than-training`, `write-profile.ts:217,365-378`: `findJsonLdGraph` returns the first parsable JSON-LD encountered across dist/dist-static/src and places it into one replacement layout. It does not select a graph per route. Which client page wins was not replayed.
- `better-than-training`, kit `pattern-emdash-layout.astro:47,93`, `pattern-emdash-home-route.astro`, `pattern-emdash-entry-route.astro`, and `adapters.ts:232-268`: one `SITE_GRAPH`; the routes provide no per-page head-slot content; hero mapping uses six fixed text fields plus image/alt pairs. `Sections.astro` already forwards `blockToSectionProps(block)`. Therefore “all section props are dropped by the renderer” is too broad. Trace each missing field through schema, seed, adapter and consumer instead.
- `better-than-training`, `lib/block-mapping.ts:loadMergedBlockMap`, `lib/convert-fit.ts:860-897`: project rows cannot replace kit roles; replaced-file protection checks import basenames, exempts data imports, and cannot establish arbitrary behavior parity. The six remaining imports are meaningful blockers, not a reason to weaken the gate.
- `better-than-training`, `lib/route-families.ts:134`: existing kept-route adaptation rewrites the whole BaseLayout opening tag. It is not a general preservation solution because it can discard original layout props.
- `better-than-training`, `lib/compare.ts:367-460`, `crawl-compare.ts:213-260`, `test/helpers/content-fixture.ts:41`, `test/e2e.spec.ts`: local conversion, seeding, EmDash execution and HTTP comparison machinery already exist. HTTP comparisons cannot prove navigation event execution. [Astro's ClientRouter documentation](https://docs.astro.build/en/guides/view-transitions/#astropage-load), checked 2026-10-27, confirms the router emits the page-load lifecycle event on initial and subsequent navigation.

### Pitfalls and removal

- **R1:** presentation survives but CMS edits do not. Remove with seed-to-runtime edit assertions covering both heroes and nested section content.
- **R2:** retained HTML passes while navigation analytics fails. Remove with real browser navigation, back/forward and event-count assertions.
- **R3:** arbitrary business logic is inferred from imports or regexes. Remove automatic rewriting of that logic. Require explicit project data wiring and block unsupported mappings.
- **R4:** CMS changes leave per-page schema stale. Derive schema from the same current page data consumed by rendering and test a changed field in both outputs.

### Additional question

**Q6:** Is completion conversion with preserved behavior and working CMS edits, or merely an improved refusal? Recommend the former. A blocker-only leaf must not be described as delivering conversion parity.

## Q2. Zone discovery

### Pick, reason and cost

**D2: enumerate every page for the same account before returning `listZones`.** Keep the existing transport and its retry/error mapping. Request explicit `page` starting at 1 and a supported `per_page`, such as 50. Accumulate results through the response's final page. Expose the pagination metadata through the transport's envelope type and parse the pagination fields at the list boundary. No existing pagination helper was found in the shared transport or Workers skills.

The relied-on contract is Cloudflare v4 `GET /zones`: `account.id` filters the account, `page` starts at 1, `per_page` permits 5–50, and `result_info` exposes page/per-page/total-page metadata. Cloudflare marks metadata optional in the public schema. The implementation must not silently interpret missing pagination metadata as a complete first page. For a metadata-driven traversal, treat absence as an explicit provider-contract failure. Make dry-run fixtures supply the same paginated envelope contract. Cost: a small list traversal and pagination shape, not a new SDK or generic discovery subsystem.

### Rejected options

- **O4:** only increase `per_page`. Still truncates any account above that size.
- **O5:** stop when the requested hostname is found. Does not fulfill this doctor's complete discovery result.
- **O6:** return accumulated zones after a later-page failure. Turns incomplete discovery into success.

### Evidence and research

- `operator`, #443 intake: 172-zone account missed the relevant zone.
- `better-than-training`, `scripts/libraries/cf-setup.ts:35-46` and `_shared/libraries/cf-transport/index.ts:32-37,65-114`, inspected 2026-10-27: one account-filtered zones request; no traversal; pagination metadata is absent from the declared envelope, although the parsed object is returned intact.
- `better-than-training`, [Cloudflare List Zones API](https://developers.cloudflare.com/api/resources/zones/methods/list/), checked 2026-10-27: the endpoint-specific contract above. A Cloudflare practitioner search for API pagination returned no stronger endpoint-specific explanation, so use the primary API reference.
- `measured`, 2026-10-27, Bun 1.4.4: called the real `createCfSetupClient(..., false).listZones` with subprocess-local mocked fetch exposing 172 zones over nine pages. Observed one request, `/client/v4/zones?account.id=offline-account`, and 20 returned zones. No provider call or credentials used.

### Pitfalls and removal

- **R5:** a later page fails or lacks usable pagination metadata. Fail discovery with operation/status/body context rather than publishing a partial pass.
- **R6:** tests cover only a short first page. Require a target on the final page, an exact full-page boundary, empty results and later-page failure. Assert requested account/page parameters and complete returned IDs.
- **R7:** “every zone” overstates credential visibility. State that enumeration covers zones visible to the declared token/account and the endpoint's selected zone types. Pagination does not expand permission scope or provide a transactional snapshot during concurrent account changes.

### Additional question

None needed for the reported public-zone pagination defect. Do not expand this leaf into paginating other unrelated endpoints.

## Q3. GitHub installation probe failure

### Pick, reason and cost

**D3: report a non-passing readiness item through the existing GitHub failure path.** Both failed installation-list and failed selected-repository probes should use `githubFailureItem`: `status: action_required`, no successful derived value, and command plus provider failure text retained, including HTTP 403. Surface it in operator guidance. A numeric repo ID proves repository identity, not App access. Do not let it suppress the failed App probe.

This reuses the existing `operator_secret` classification and recovery path rather than adding a status system. The description must say the probe could not verify access. HTTP 403 alone does not prove that the App is absent or that a new secret is required. Preserve useful CLI response/error details rather than replacing them with a generic installation instruction. Cost: remove two success-shaped branches and replace the regression expectation that currently requires zero failure counts.

### Rejected options

- **O7:** `pass` with `probe-failed:` in `derived_value`. Consumers select pending work by status, so this hides failure.
- **O8:** interpret any failed probe as “App not installed.” Only a successful applicable response can establish absence.
- **O9:** add a retry loop for permanent 403 responses or a new warning status. Neither is needed to report the actual outcome.

### Evidence and research

- `operator`, #443 intake: observed HTTP 403 reported as pass.
- `better-than-training`, `setup-core.ts:119,283,361,397,540`: the CLI adapter already discriminates failed commands, `githubFailureItem` already represents failed GitHub probes, but both App branches explicitly return pass. Guidance filters on non-pass status.
- `measured`, 2026-10-27, Bun 1.4.4: existing test `doctor reports zero secret and blocked counts with repo_id and failing app probe` passes, 1 test/3 assertions. It supplies HTTP 401 and confirms the current bad expectation. The same `!ok` branches cover 403 by inspection, not by a live replay.
- `better-than-training`, [GitHub App installations API](https://docs.github.com/en/rest/apps/installations) and [gh api manual](https://cli.github.com/manual/gh_api), checked 2026-10-27: probes are authenticated API requests, and forbidden responses are errors rather than installation evidence. Exact behavior here is established by the inspected CLI adapter and mocked test, not a claim about the operator's current credentials.

### Pitfalls and removal

- **R8:** one of the two branches remains optimistic. Exercise HTTP 403 at both endpoints and assert a non-pass item, error/command details, updated summary and pending guidance.
- **R9:** failure handling breaks real successful/missing-installation cases. Keep separate cases for confirmed access, successful absence and selected-repository denial. Do not claim transport failure proves any of them.

### Additional question

None. The existing failure representation is enough for this scope.

## Q4. Repository-root handoff paths

### Pick, reason and cost

**D4: resolve declared repository paths at the setup boundary with `resolveRepoPathField`.** Resolve the top-level handoff argument before reading it, then explicitly normalize filesystem fields in the parsed setup handoff before I/O. Cover registry, log/readiness/template/guidance, nested project root/config/generated handoff paths, and the guarded-smoke deploy handoff. Pass the resolved path to the downstream runner too. Bind runner script location and subprocess working directory to the real repository, not whichever subdirectory launched setup.

Leave generic `readJsonFile` as filesystem I/O. Do not recursively rewrite every string: URL paths, `repo_subdirectory`, `output_dir`, hostnames and commands have different owners. Cost: explicit boundary mapping using the existing resolver, with no scratch-copy workaround or new path framework.

### Rejected options

- **O10:** `path.resolve(root, '/.spec/...')`. The leading slash retains filesystem-root meaning.
- **O11:** strip every leading slash. Corrupts legitimate absolute paths such as `/tmp/...`.
- **O12:** change the shared JSON reader globally or copy handoffs to scratch. Broadens behavior or duplicates the authoritative files instead of fixing the setup boundary.

### Evidence and research

- `operator`, #443 intake: scratch copies were required for `/.spec/...` paths.
- `better-than-training`, `setup-core.ts:84-85,590-641,670-699`, `run-setup.ts:4-7`, `libraries/setup-contracts.ts:51-98`, inspected 2026-10-27: raw paths flow into reads, writes and nested deploy execution. The guarded runner also uses a cwd-relative script path.
- `better-than-training`, `_shared/libraries/repo-paths/index.ts:146-193`: the existing resolver recognizes repository markers, `.spec` test-root binding and genuine filesystem absolute paths. [Node path.resolve documentation](https://nodejs.org/api/path.html#pathresolvepaths), checked 2026-10-27, documents why plain absolute-path resolution cannot supply repository-path semantics.
- `measured`, 2026-10-27: the real resolver maps `/.spec/workspaces/website/handoff.json` and `.spec/workspaces/website/handoff.json` to the same framework repository file, preserves `/tmp/emdash-convert-parity/handoff.json`, while raw `path.resolve(cwd, '/.spec/...')` remains `/.spec/...`. No files written by this check.

### Pitfalls and removal

- **R10:** only the first handoff resolves, then nested files fail or outputs target filesystem root. Test an unmodified rooted-path handoff through registry read, report writes, generated handoffs and guarded downstream dispatch.
- **R11:** success depends on launch directory. Run the actual setup entry point from a repository subdirectory with the same handoff. Assert selected repo and output locations. Keep genuine absolute-path coverage.
- **R12:** test output reaches shared `.spec` artifacts. Use the existing resolver's test spec-root binding and verify all temporary artifacts are removed.

### Additional question

None. Reuse the established repository path contract.

## Q5. Leaf split and dependencies

### Pick, reason and cost

**D5: four parallel leaves under this standalone issue:** conversion preservation (D1), zone enumeration (D2), truthful App probe readiness (D3), and setup path resolution (D4). Each has an independently checkable outcome. Shared setup files create merge coordination, not `blocked-by`.

No leaf is an implementation prerequisite of another. D1's contract must settle before planning its implementation, which is a chart decision rather than a prerequisite leaf. Local conversion parity uses the existing local runtime and does not require doctor repairs. A future live deployment may consume the setup fixes, but that is not a dependency of the synthetic conversion proof.

Cost: separate proofs and normal merge/rebase checks for the setup leaves. Keep the fixture and browser parity work inside the conversion leaf rather than creating a generic testing-platform dependency.

### Rejected options

- **O13:** serialize all setup leaves because they touch the same file. No produced artifact or runtime guarantee requires that order.
- **O14:** block local conversion on zone or GitHub access. Local EmDash fixtures already provide the needed runtime.
- **O15:** combine all fixes into one leaf merely because one report contains them. Makes unrelated outcomes harder to review and verify.

### Evidence and research

- `operator`, #443 intake: explicitly describes three separate setup components alongside conversion.
- `better-than-training`, current mechanisms cited under Q1–Q4, rechecked 2026-10-27: independent replacement/data integration, paginated list acquisition, readiness classification and path interpretation.
- `better-than-training`, permitted earlier map I15/I15a/I15b/I15c, S8, D6 and A5 plus merged opening map: their split and no-cross-chart-dependency claims still match current code. S8 remains qualified: section forwarding exists and the client conversion never ran.

### Pitfalls and removal

- **R13:** a leaf's done criteria introduce a live account requirement accidentally. Use the named synthetic/offline proofs and state separately what they cannot prove about the reported client site.
- **R14:** overlapping setup changes overwrite one another. Review the rebased combined result and run the affected setup tests after merge coordination. Do not invent a lifecycle dependency.

### Additional question

None. Four leaves, no implementation ordering edge.
