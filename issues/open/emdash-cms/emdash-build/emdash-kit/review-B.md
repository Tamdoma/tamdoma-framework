# Review B: emdash-kit

Verdict: **fix**.

Base: `384c2599f50283875587ec62d9128e34dddadc17`
Reviewed head: `9d4b48231d82a3a57ed7f72c0baa8615187dc856`
Phase: initial `check.review`, slot B. Debate is off. No B positions or rebuttal exist. The peer's review was not read.

## Fix findings

### F1: same-site Worker redirects return 500, and destination queries are corrupted

Criterion: AC6 and brief criterion 6 require the file-like redirect to work and preserve the query. The design's Worker entry must redirect before the EmDash handler.

Locations: `kit/emdash/pattern-emdash-worker.ts:44` and `kit/emdash/worker-redirects.ts:35`, relative to `.claude/skills/dev-build-astro/`.

The fixture maps `/old.html` to `/`. The Worker passes that relative destination directly to `Response.redirect`. In the pinned workerd runtime, `/old.html?utm=x` returns HTTP 500 with `TypeError: Unable to parse URL: /?utm=x`, rather than a 301. A miss reaches the adapter normally.

Verification: bundled the unchanged fixture Worker and its real matcher/table, substituting only the external EmDash adapter dependency, then dispatched requests through Miniflare installed with Wrangler 4.143.1 at compatibility date `2026-09-01`:

```text
/old.html?utm=x -> 500, Location absent, Unable to parse URL: /?utm=x
/missing -> 200, adapter reached
```

Bun 1.4.2 accepts the relative `Response.redirect`, so a Bun-only response check misses the platform failure. The committed tests inspect only matcher return values, and the Astro-dev e2e does not request `/old.html` through the custom Worker.

The matcher also concatenates two query delimiters. Request `/old?utm=x` with destination `https://other.test/new?ref=kept` produces `https://other.test/new?ref=kept?utm=x`. Parsing it yields `ref=kept?utm=x` and no `utm` parameter. Resolve redirect URLs against the request, preserve query parameters using URL operations, and leave a test of the actual Worker response in the pinned runtime.

### F2: the sitemap includes non-canonical entries

Criterion: AC6, brief criterion 6, and design `seo-surfaces 1a` require exclusion of non-canonical URLs.

Location: `kit/emdash/pattern-emdash-sitemap-route.ts:73` and its SEO lookup at line 106.

The list loader does not carry SEO, and the added SQL lookup selects only noindex IDs. `resolveEntryPath` uses only the collection pattern and slug. It never compares an entry's canonical override with its rendered URL.

Verification on a fresh, isolated copy of the committed fixture using the real EmDash API:

1. Read the persisted ID of `locations/north-town`.
2. PUT `{ "seo": { "canonical": "https://canonical.example.com/north", "noIndex": false } }` to that entry. Response: 200.
3. GET `/locations/north-town`. Its canonical is `https://canonical.example.com/north`.
4. GET `/sitemap.xml`. It still includes the local `/locations/north-town` URL.

Read and apply canonical metadata while resolving sitemap entries. Cover the real route, rather than only a builder test whose supplied resolver returns null.

### F3: the fixture's static-route workaround defeats page and offer sitemap filtering

Criterion: AC7 and brief criterion 7 require a noindex page write to change the sitemap. Design `seo-surfaces 1a` requires every CMS page to be listed according to publication/indexability, and reserves static routes for code-owned pages.

Locations: `test/emdash-kit/site/seed-fill.json`, `site/src/emdash/static-routes.json`, and `test/emdash-kit/e2e.spec.ts:287`.

The fixture makes `pages` and `spring_sale` non-routable and unconditionally adds `/`, `/about`, and `/spring-sale` as static routes. These entries are never walked or filtered. The e2e noindex test was moved to `locations`, so it does not catch this failure.

Verification: PUT `{ "seo": { "noIndex": true } }` to the fixture homepage's persisted ID. Response: 200. The homepage renders `noindex, nofollow`, but `/sitemap.xml` still contains `/`.

The report and plan note R4 incorrectly call routable pages impossible. Installed EmDash 1.0.1 `src/seed/apply.ts:1018` generates a persisted ID when an entry has a slug, while retaining the seed-local ID only for slugless entries. The loader includes the persisted ID in `data.id` and queries by either slug or persisted ID. Recording the actual imported ID is the design's intended contract. A slug does not invalidate home-by-ID matching.

Restore the fixture's CMS collections to the intended routing model, record actual persisted home/offer IDs after setup, and prove noindex filtering on a `pages` entry. Keep CMS URLs out of the unconditional code-route list.

### F4: the entry route drops fixed hero fields

Criterion: design `content-model 1a` keeps hero text editable in fixed page fields. AC1 requires the supplied route and renderer patterns to implement that design.

Location: `kit/emdash/pattern-emdash-entry-route.astro:72`.

Unlike home and offer routes, this route never calls `heroFromEntry` or passes a hero to `Sections`. The committed `/about` entry has `eyebrow`, `heading`, and `subheadline`, but none render. Its live HTML contains no H1, despite the stored heading `About the fixture`.

Render the fixed hero from entry data on the entry route and test its visible content. The current SEO-head checks pass without checking the page heading.

### F5: flattened block schemas and adapters do not preserve the existing section shapes

Criterion: design `adapters.ts` requires rebuilding composition-data-v1 section props. The unchanged shared section-shape contract is the live source of those props. AC3/AC6 require the map and adapters to implement that contract.

Locations: `scripts/generate-emdash-block-map.ts:75`, `kit/emdash/adapters.ts:169`, and the fixture block components.

The generator removes repeater paths and deduplicates their leaf names. For example, FAQ `items[].question` and `items[].answer` become scalar `question` and `answer`. `blockToSectionProps` returns those same scalars, while the shared FAQ contract requires `items`. The same loss affects `stats`, `steps`, gallery `images`, and nested prose `blocks`. A two-question FAQ or two-image gallery cannot round-trip through the shipped schema and adapter as one section.

Concrete check:

```text
generated FAQ fields: heading, question, answer
blockToSectionProps({_type:'faq', question:'First?', answer:'First answer'})
  -> {question:'First?', answer:'First answer'}
shared FAQ component_props: heading, items, blocks
```

The fixture rewrites FAQ/gallery components to take the flattened scalars, which hides the disagreement instead of proving the promised bridge to existing components. Preserve repeated content through the chosen Markdown storage and rebuild the contract's arrays in the adapter. Verify at least a two-item repeater and a multi-image gallery through schema, stored values, and the existing section prop contract.

### F6: the block map changes the published `pageFields` type

Criterion: AC3 and the design's owned `block-map.json` interface declare `pageFields: string[] | null`.

Location: `scripts/generate-emdash-block-map.ts:48` and line 113.

The implementation emits `BlockMapField[]` for hero pageFields, with `fields: []`. The generated value begins `{name:'eyebrow', type:'text', required:true}` rather than the field name string. A consumer of the documented string-array interface cannot use those values as field names or check `pageFields.includes('heading')` successfully. No implementation note revises this interface.

Restore the published interface and retain the field definitions in their agreed location. Test the consumer-facing name array, rather than a golden copy of the changed type.

### F7: the query checker accepts an ID-array filter stored in a variable

Criterion: AC5/brief criterion 5 require `ID_ARRAY_FILTER` for a where filter on an ID array. Design's many-locations rule prohibits ID arrays because the loader emits an unchunked SQL IN list.

Location: `scripts/verify-emdash-queries.ts:192`.

The checker only searches for an array literal inside the where initializer. This normal, statically identifiable prohibited query exits 0 with `emdash-queries: ok`:

```ts
const ids = ['a', 'b'];
const result = await getEmDashCollection('locations', {
  limit: 200,
  where: { id: ids },
});
Astro.cache.set(result.cacheHint);
```

N2's literal-only definition narrows the binding rule and does not prevent the recorded failure. Cover identifier-backed ID arrays and leave a failing fixture for this case.

### F8: the runtime guide incorrectly says noindex pages emit no canonical tags

Criterion: AC1/D11 require correct usage documentation. The review contract treats a wrong documented behavior claim as a Fix.

Location: `libraries/emdash-runtime-guide.md:32`, also the corresponding layout comment.

The guide says "noindex routes emit none" for canonical/og:url/twitter:url tags. That is true of the special 404 SEO object, but false for a CMS entry marked noindex. Routes still resolve canonical metadata, and the layout emits these tags when canonical is present. The committed noindex e2e explicitly expects a canonical link after its noindex write.

Limit the documentation claim to the 404 route and describe canonical rendering according to `SeoMeta`. Do not change valid page behavior to match the incorrect prose.

### F9: mandatory `framework:verify` remains failed

Criterion: AC8 expressly requires `framework:verify` to pass. All configured blocking checks remain blocking under the check-issue skill.

The implementation report records this command as red on selftest/lint/secret-env-index and other base failures, then claims all AC1–AC8 hold. Pre-existing failures explain attribution but do not supply passing evidence or an exemption for this mandatory criterion. This is a verification blocker, not a request for unrelated cleanup in this leaf.

Supply passing mandatory verification on the final reviewed base/head, or resolve the check policy through the lifecycle owner before claiming AC8. I did not repeat an already acknowledged failed full verification chain.

## Verification evidence

- Read the plan with implementation notes, design, brief, implementation report, runtime guide, both kit indexes, repository reference index, unchanged section-shape documentation, and relevant installed dependency source. No peer review or env file was opened.
- Reviewed the complete changed-path inventory at the base/head above. No `AREA.md` is in the diff, so its path-existence check does not apply.
- AC1 static-kit scope passes: the only modified pre-existing kit files are `README.md`, `quickref.md`, and `astro-baseline.mjs`. All other kit changes are under new `kit/emdash/`.
- `git diff --check <base> HEAD`: exit 0.
- `bun run test:emdash-kit`: 91 pass, 0 fail, 388 assertions across 12 files. The e2e spec deliberately registers no tests under Bun.
- `generate-emdash-block-map.ts --check`: exit 0. The map agrees with its generator, but F5/F6 concern the resulting contract.
- Seed checker on the committed setup seed with its registry: exit 0. Existing tests cover both seed modes and all five negative codes.
- Query checker on the isolated committed fixture: exit 0. Its identifier-backed ID-array reproduction also incorrectly exits 0, as recorded in F7.
- `bun run hooks:parity`: 17 pass. `bun run contracts:verify`: exit 0, with pre-existing malformed-output warnings in test-audit-backlink-portfolio.
- Fresh archived fixture dependencies installed with `bun install --frozen-lockfile`: exit 0, 590 packages, no peer warnings. The exact lockfile and baseline tests passed.
- Real local EmDash setup and REST mutations reproduced F2/F3. The running fixture also reproduced F4. Tokens stayed in memory and were not printed or saved.
- The report records 11 passing Playwright tests and traces under `test/emdash-kit/.e2e-evidence/`. The omitted behavior checks are described in F1–F5. I used targeted runtime reproductions instead of repeating the unchanged full e2e suite.
- Documented behavior was added by this diff. F8 identifies an incorrect claim, and F5 identifies the documented adapter/section-contract disagreement. Documentation/index edits remain with A.
- Recorded one reusable runtime-parity lesson under the registered checkout's `learnings/`, left uncommitted for the operator. Existing lesson edits were preserved.
- Temporary review probes used `.temp/emdash-review-b/` in the worktree, with a separate fixture and TMPDIR because system `/tmp` is inode-exhausted. The probe server was stopped. These temporary files were removed before phase submission. The reviewed worktree remained clean.

## Disposition

Request `check.fix` with verdict `fix`. Repair F1–F8 with tests of the actual contracts, and resolve F9's blocking verification evidence. This review adds no acceptance criteria from a debate position.

## Repair recheck 1 (2026-09-30)

Verdict: **fix**.

Prior reviewed head: `9d4b48231d82a3a57ed7f72c0baa8615187dc856`
Repair head: `cb52861740f3da93e9778365ec84107678137de9`
Scope: only this repair diff, the earlier B findings, and the report's repair evidence. No peer review or env file was opened.

### Earlier findings

| Finding | Recheck result |
| --- | --- |
| F1 | Resolved. URL resolution produces absolute redirect destinations and preserves destination/request query parameters. The actual fixture Worker returns 301 in pinned workerd, and a miss reaches the adapter. |
| F2 | Partially repaired. Foreign-origin and different-path canonicals now drop, with real API/browser coverage. Canonicals differing by query still incorrectly retain the local URL, as reproduced below. |
| F3 | Resolved. Pages and offers are routable, setup records persisted IDs, and static routes contain only the code-owned variant. Real noindex writes on about and home remove their URLs. |
| F4 | Resolved. The entry pattern passes `heroFromEntry` to Sections. The browser tests prove the stored entry headings render. |
| F5 | Resolved. Generated repeater schemas retain item arrays, adapters preserve rows and fold image alt fields per row, and the seed/browser tests prove two FAQ items, two gallery images, and prose sub-blocks. |
| F6 | Resolved. Hero `pageFields` contains field-name strings, with definitions retained in `fields`. |
| F7 | The original simple identifier-array reproduction now fails correctly. The new resolver still violates the same rule when names occur in other scopes, recorded separately as repair-introduced F10. |
| F8 | Resolved. The guide/layout comments limit missing canonical tags to 404, and retain canonical metadata on other noindex pages. |
| F9 | Unresolved. Mandatory full verification is still reported red. The cited history is not a lifecycle exemption. |

### F2 remains: canonical comparison ignores query strings

Criterion: AC6, brief criterion 6, and design `seo-surfaces 1a` require excluding non-canonical URLs. Repair note R6 permits trailing-slash normalization but does not authorize ignoring query parameters.

Location: `.claude/skills/dev-build-astro/kit/emdash/sitemap-builder.ts:99–101`, plus the identical fixture copy. The repaired sitemap route calls this helper before retaining an entry.

Direct execution of the repaired helper:

```ts
isCanonicalLocal(
  'https://site.example/about?view=print',
  'https://site.example',
  '/about',
); // true
```

The sitemap therefore retains `https://site.example/about` despite its canonical naming `https://site.example/about?view=print`. EmDash's input schema accepts this HTTP URL, and installed `src/seo/media-url.ts:51–54` returns absolute canonical values unchanged, so the rendered canonical retains the query. This is a disagreement between the page's canonical and the sitemap's URL, rather than a malformed-input case.

Compare the complete resolved URL, retaining the approved trailing-slash normalization, and cover a query-different canonical alongside the passing self-canonical case. The original foreign-origin reproduction is fixed. The repair is incomplete for the same canonical-exclusion contract.

### F9 remains: the cited red-baseline lesson does not waive this check

The repair report and plan assert that the 2026-09-13 history establishes a standing no-new-errors interpretation. Read the cited history directly: `learnings/history/2026-09-13-criterion-names-red-baseline-check.md` describes one prior review and advises scoping a criterion or choosing a green baseline check before writing it. It contains no operator authorization or general waiver for this leaf's mandatory command.

AC8/brief criterion 8 still requires `bun run framework:verify` to pass. The check-issue skill expressly says all `checks` commands block. Identical failures on the base explain attribution but do not satisfy that gate. The report still acknowledges a failed command, so F9 remains a verification blocker. Supply passing verification or an explicit lifecycle-owner change to the mandatory check policy. This finding does not request unrelated code repairs.

### F10: the new array resolver assigns bindings to the wrong scope

Criterion: AC5/brief criterion 5 require rejection of ID-array filters. The repair's revised N2 explicitly promises scope-correct resolution of in-file const/let array literals.

Locations: `.claude/skills/dev-build-astro/scripts/verify-emdash-queries.ts:145–147` and `:170–173`. These binding-resolution paths were introduced by this repair.

The function case records its parameters in `enclosingScope(node)`, which starts at the function's parent. An unrelated function parameter therefore overwrites the outer array's binding. Block-scoped declarations are also collapsed into the nearest function/file scope, so a scalar in an unrelated block overwrites the outer binding.

Both of these additions make the repaired checker incorrectly accept the prohibited outer query:

```ts
const ids = ['a', 'b'];
function unrelated(ids: string): string { return ids; }
const result = await getEmDashCollection('locations', {
  limit: 200,
  where: { id: ids },
});
Astro.cache.set(result.cacheHint);
```

Replace the unrelated function with `{ const ids = 'scalar'; }` and the same failure occurs. Each case was run as Astro route frontmatter through the actual CLI:

```text
outer array only:             exit 1, ID_ARRAY_FILTER
plus unrelated ids parameter: exit 0, emdash-queries: ok
plus unrelated block scalar:  exit 0, emdash-queries: ok
```

Store parameters in their own function scope and respect lexical block scope for const/let bindings, or use the installed TypeScript symbol resolver. Leave checks proving unrelated declarations cannot change the outer query's verdict and legitimate inner scalar shadows remain accepted.

### Recheck verification

- `bun run test:emdash-kit`: 106 pass, 0 fail, 531 assertions across 13 files, including the actual Worker-response test.
- `bun run test:e2e:emdash-kit`: 15 pass in 46.4 seconds. Traces remain under the configured `.e2e-evidence/` directory. The setup restored `entry-ids.json` and stopped its servers.
- Block-map `--check`, query checker on the fixture, and setup seed checker with the fixture registry: exit 0.
- `git diff --check <prior-head> HEAD`: exit 0. No `AREA.md` changed.
- Fixture/kit copies of adapters, sitemap builder, and Worker matcher are byte-identical. The two committed fill seeds are byte-identical.
- Retained the report's passing scan/typecheck/parity/contracts evidence. Did not repeat the already acknowledged failed full verification chain.
- Reproduced F2 and F10 using the repaired implementation, without mocks of those helpers or checkers.
- Recorded the scope-ownership lesson in the registered checkout's `learnings/`, preserving earlier/unrelated edits and leaving it uncommitted for the operator.
- Temporary recheck probes were removed before phase submission. The implementation worktree remained clean.

### Recheck disposition

Request `check.fix` with verdict `fix` for incomplete F2, unresolved F9, and repair-introduced F10. No additional acceptance criteria were introduced.

## Repair recheck 2 (2026-09-30)

Verdict: **fix**, solely for unresolved F9. The code repairs are verified.

Prior reviewed head: `cb52861740f3da93e9778365ec84107678137de9`
Repair head: `7ba3588b7e0a56dce296ba4e4fa615f90f6479bc`
Scope: the nine-file repair diff and the remaining B findings. No peer review or env file was opened.

### Remaining findings

| Finding | Recheck result |
| --- | --- |
| F2 | Resolved. Canonical comparison now includes the query and preserves trailing-slash normalization. Direct execution returns false for `/about?view=print` versus `/about`, and true for matching queries. The real API/browser test proves a same-origin query canonical remains in the page head while its plain-path URL drops from the sitemap. |
| F10 | Resolved. Parameters are recorded in their own function scope, const/let declarations use lexical scopes, and lookup walks the scope chain. Both earlier unrelated-name reproductions now fail with `ID_ARRAY_FILTER`. A supplemental real CLI probe with an outer array and legitimate inner scalar parameter/block shadows exits 0. |
| F9 | Unresolved. The report explicitly carries the failed mandatory verification and requests lifecycle adjudication. No passing full check or owner-approved policy change is supplied. AC8 and brief criterion 8 still require the command to pass. |

No new blocking defect was found in this repair diff. The checker and canonical-exclusion documentation agree with the repaired behavior. No further guide edit is required.

### Verification

- `bun run test:emdash-kit`: 111 pass, 0 fail, 545 assertions across 13 files.
- `bun run test:e2e:emdash-kit`: 15 pass in 46.7 seconds, including same-origin query-canonical exclusion and its rendered canonical head. Traces remain in the configured `.e2e-evidence/` directory.
- The scope regression tests invoke the actual CLI. The supplemental inner-shadow probe also invokes that CLI without mocks.
- `git diff --check <prior-head> HEAD`: exit 0. Kit/fixture sitemap helpers are byte-identical. No `AREA.md` changed.
- Retained the report's passing scan/parity/contracts evidence. Did not repeat the already acknowledged failed full verification chain, whose failing surfaces were unchanged by this repair.
- The e2e run restored committed fixture IDs and stopped its servers. Temporary review files were removed before phase submission. The implementation worktree remained clean.

### Operator blocker and disposition

The only remaining step is resolution of F9's mandatory-check policy. B cannot grant an exemption from AC8, and another leaf code repair cannot supply that permission. The check-issue skill's operator-required path applies: "When a step physically requires the operator (a permission the seat cannot grant, an env value it cannot obtain), the seat writes the blocker and the exact operator action into `review-<slot>.md`" and submits the `failed` phase.

Required operator action: the lifecycle owner must either explicitly revise this leaf's AC8/check policy to accept the documented baseline failures with no new errors, or arrange passing `bun run framework:verify` evidence on the final reviewed base/head. Preserve the code repair scope. Once F9 is resolved, re-dispatch B for `check.review` with that evidence.

Request `failed` for F9's required lifecycle-owner decision. No further implementation repair is requested by this review.
