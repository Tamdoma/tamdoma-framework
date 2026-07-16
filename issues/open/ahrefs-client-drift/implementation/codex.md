# Position

Implement the approved planning decision as one atomic contract cut across the shared client, both in-repo consumers, and their fixtures. The unsafe intermediate state is a strict client with unmigrated raw callers, or corrected production extraction with legacy `{ rows: [...] }` fixtures; either state gives misleading verification. The current client still defaults generic `get()` to `toRows`, its convenience list methods omit endpoint-specific extraction, `extractNamedRecord` falls back to `toRows`, and `limitsAndUsage()` uses permissive flattening. (`.claude/skills/_shared/libraries/ahrefs-client/index.ts`)

The implementation should preserve the existing transport loop, credential resolution, response redaction, retry policy, cost-header parsing, authority-snapshot merge, and consumer-local SERP projection. Those behaviors already have focused tests and are not the source of this drift. (`.claude/skills/_shared/libraries/ahrefs-client/index.ts`; `.claude/skills/_shared/libraries/ahrefs-client/test/ahrefs-client.test.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-pull.ts`)

One implementation-specific verification gap must be corrected: `hooks:typecheck` includes only `.claude/hooks/**/*.ts` and `.claude/workflow/**/*.ts`, so it cannot prove that generic `get()` now requires `extractRows` or that the Ahrefs consumers still compile. (`tsconfig.hooks.json`) The implementation needs a targeted strict TypeScript compile over the changed Ahrefs files in addition to the existing Bun suites registered in `package.json`. (`package.json`)

# Recommended Direction

1. **Make the shared boundary strict before changing consumers.** Export one `extractNamedRows(key)` factory next to `extractNamedRecord`. It should require the named member to be an array, accept a recognized empty array, map entries through `toScalarRecord`, and throw `AhrefsHalt("API_ERROR", status, apiErrorBody(...))` for a missing or non-array member. Include the expected key and deterministically sorted actual top-level keys in the error detail; the response body reaching the extractor is already redacted by `get()`. (`.claude/skills/_shared/libraries/ahrefs-client/index.ts`)

2. **Remove permissive extraction as a callable default.** Make `AhrefsRequestOptions.extractRows` required, make the third `get()` argument required, remove the empty options default, and pass an explicit extractor from every shared convenience method. Delete `toRows`, `extractFlattenedRows`, `toFlattenedScalarRecord`, and `isScalar` after the bounded caller search is clean. The only raw in-repo production calls are the backlink portfolio `pullEndpoint` and its existing SERP call; the SERP call is already explicit. (`.claude/skills/_shared/libraries/ahrefs-client/index.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-pull.ts`)

3. **Apply the approved endpoint matrix literally.** Bind organic keywords, matching terms, and keyword overview to `keywords`; organic competitors to `competitors`; shared SERP overview to `positions`; and limits to `limits_and_usage`. Change only the three approved request details: `keywords_common`, `order_by=volume:desc` on matching terms, and `position,url,type` for shared SERP. The current official schemas still expose those response members and fields. ([Ahrefs matching terms](https://docs.ahrefs.com/en/api/reference/keywords-explorer/get-matching-terms), [organic competitors](https://docs.ahrefs.com/en/api/reference/site-explorer/get-organic-competitors), [SERP overview](https://docs.ahrefs.com/en/api/reference/serp-overview/get-serp-overview), [limits and usage](https://docs.ahrefs.com/en/api/reference/subscription-info/get-limits-and-usage))

4. **Give limits a narrow validated type at the API boundary.** Add a `LimitsAndUsageRow` intersection type for the four `units_*` fields and have `limitsAndUsage()` return `AhrefsResult<LimitsAndUsageRow>`. Its explicit extractor/validator should reject missing or wrongly typed documented fields once, inside the shared client, so Journey Strategy does not repeat boundary guards. The official contract permits null limits and a nullable workspace usage, so represent quota as a discriminated `bounded` or `unlimited` result: subtract each applicable numeric usage from its numeric limit, take the smaller remainder, treat all-null limits as unlimited, and halt if a numeric limit lacks a numeric usage. Do not clamp a negative remainder; the existing preflight comparison should halt it. ([Ahrefs limits and usage](https://docs.ahrefs.com/en/api/reference/subscription-info/get-limits-and-usage); `.claude/skills/test-audit-journey-strategy/scripts/run-ahrefs-pull.ts`)

5. **Migrate the backlink consumer through one endpoint map.** Add a `Record<PullEndpoint, "anchors" | "backlinks" | "refdomains">` beside `endpointPath`, then pass `extractNamedRows(responseKey[endpoint])` to every `pullEndpoint` call. Preserve `extractSerpRows`, `requireUrlField`, profile iteration, backlink dedupe, bound-hit accounting, and cost aggregation unchanged. The official envelopes remain `anchors`, `backlinks`, and `refdomains`. ([Ahrefs anchors](https://docs.ahrefs.com/en/api/reference/site-explorer/get-anchors), [backlinks](https://docs.ahrefs.com/en/api/reference/site-explorer/get-all-backlinks), [refdomains](https://docs.ahrefs.com/en/api/reference/site-explorer/get-refdomains); `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-pull.ts`)

6. **Replace fixtures atomically, then add negative contract cases.** Change default and route-specific mocks from `rows` to the endpoint-real member, including the backlink mock helper and bound-hit/cost-warning overrides. Add table-driven shared-client tests covering recognized empty arrays plus absent, scalar, object-valued, and legacy `rows` members. Preserve the existing retry, redaction, malformed-JSON, authorization, cost-warning, authority-merge, KD-normalization, SERP projection, dedupe, and bound-hit assertions. (`.claude/skills/_shared/libraries/ahrefs-client/test/ahrefs-client.test.ts`; `.claude/skills/test-audit-journey-strategy/scripts/test/ahrefs-pull-runner.test.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/test/_helpers/ahrefs-rest-mock.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`)

7. **Keep the live smoke script opt-in and structurally honest.** Require explicit `--keyword`, `--country`, `--target`, and `--date` inputs. Print one structured forecast before creating requests, run limits first, then matching terms, keyword overview, SERP, and organic competitors. For the one-row SERP probe, call generic `get()` with `top_positions=1` and `extractNamedRows("positions")`; this avoids silently changing the unchanged shared `serpOverview()` method signature or global result breadth. Catch only `AhrefsHalt` per probe, immediately rethrow `INVALID_API_KEY`, accumulate other typed failures, and throw a dedicated `AhrefsSmokeHalt` after the final independent probe. Do not add a package script or verification hook for the billable lane. (`.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env.ts`; `package.json`)

8. **Verify in narrowing order.** First run the shared client and Journey suite, then the backlink suite, then a direct strict TypeScript compile over all changed Ahrefs TypeScript surfaces, then the existing `hooks:typecheck`. Only after offline verification is clean should the operator run the live smoke once and inspect both the free limits result and the four billable endpoint records. (`package.json`; `tsconfig.hooks.json`)

# Risks

1. **High — false type-safety sign-off.** Running only `hooks:typecheck` would report clean while never compiling the changed skill library or consumers. The smallest fix is a targeted strict `tsc --noEmit` invocation that includes the shared client, smoke script, both consumers, and relevant tests. (`tsconfig.hooks.json`; `package.json`)

2. **High — quota semantics become permissive by accident.** Converting null limits to zero, picking only the first remainder, or treating a bounded limit with missing usage as unlimited can either block valid work or authorize overspend. Use the explicit bounded/unlimited result and cross-field validation described above. (`.claude/skills/test-audit-journey-strategy/scripts/run-ahrefs-pull.ts`)

3. **High — partial fixture migration hides a remaining fallback dependency.** The backlink helper and several route-specific tests construct legacy `rows` envelopes independently; updating only the shared-client fixtures would leave consumer tests validating the wrong contract. (`.claude/skills/test-audit-backlink-portfolio/scripts/test/_helpers/ahrefs-rest-mock.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`)

4. **Medium — shared SERP behavior is widened or narrowed unintentionally.** Adding `top_positions=1` inside the convenience method would alter all callers even though the planning decision preserves its signature and does not approve a breadth change. Keep the one-row constraint local to the smoke script's explicit generic request. (`.claude/skills/_shared/libraries/ahrefs-client/index.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-pull.ts`)

5. **Medium — array-valued SERP `type` is silently mistaken for a scalar output field.** `AhrefsRow` is intentionally scalar-valued and `toScalarRecord` drops arrays; tests should use the official array-shaped wire fixture but assert only the scalar fields returned by the shared convenience method. The backlink consumer's existing semantic extractor remains the owner of `type` inspection. ([Ahrefs SERP overview](https://docs.ahrefs.com/en/api/reference/serp-overview/get-serp-overview); `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-pull.ts`)

6. **Low — the smoke report leaks or becomes success-shaped.** Use the already-redacted `AhrefsHalt.body`, structured JSON records, and a final typed throw whenever any probe failed; never print the API key or raw unredacted transport body. (`.claude/skills/_shared/libraries/ahrefs-client/index.ts`)

# Simpler Alternative

There is no safe smaller production patch than the approved strict matrix plus atomic caller migration. Adding `keywords` to `toRows`, removing only `domain`, or changing only matching-terms ordering would preserve the same silent contract drift for competitors, SERP, backlink endpoints, and limits. (`.claude/skills/_shared/libraries/ahrefs-client/index.ts`)

The only legitimate scope reduction is to omit the discretionary organic-competitors live probe, saving about one request floor while leaving `keywords_common` verified only by official schema and offline request assertions. That is cheaper but weakens empirical coverage of one request correction; my recommendation is to keep the approved probe.

# Checklist

- [ ] Export strict `extractNamedRows(key)` with deterministic expected/actual-key error context.
- [ ] Make `extractNamedRecord(key)` halt on a missing member; add its missing-key fixture.
- [ ] Make generic `get()` options and `extractRows` required; remove the default extraction lane.
- [ ] Add explicit named extractors to all shared convenience methods.
- [ ] Remove permissive row/flatten helpers after a bounded caller search proves zero references.
- [ ] Apply only `keywords_common`, matching-terms `order_by=volume:desc`, and shared SERP `position,url,type` request changes.
- [ ] Add and boundary-validate `LimitsAndUsageRow`; implement bounded/unlimited quota derivation without fallback values.
- [ ] Add the backlink endpoint-to-response-key map and preserve the existing SERP extractor.
- [ ] Replace shared, Journey, backlink-helper, and route-specific response fixtures with documented envelopes.
- [ ] Add empty-array, missing-key, wrong-type, and legacy-envelope halt tests.
- [ ] Add a type-level assertion that `undefined` is not assignable to the third `AhrefsClient["get"]` parameter and compile it with targeted strict TypeScript.
- [ ] Add the opt-in smoke script with explicit inputs, structured forecast/results, limits-first ordering, typed failure aggregation, and no writes.
- [ ] Run `bun run test:ahrefs-client`.
- [ ] Run `bun run test:ahrefs-env-runner`.
- [ ] Run targeted strict `tsc --noEmit` over every changed Ahrefs TypeScript surface.
- [ ] Run `bun run hooks:typecheck` as regression coverage for the existing hooks/workflow domain.
- [ ] Run the live smoke once only after offline lanes pass; require non-zero failure on any recorded halt.
- [ ] Confirm the smoke script is absent from `framework:verify` and other offline scripts.

## Rebuttal Addendum

Round 1 — Claude's independent position is aligned on the atomic strict-envelope migration, deletion of the permissive extractors, explicit backlink response keys, fixture replacement, and preservation of the consumer-owned SERP projection. Its proposed shared SERP assertion that array-valued `type` is intentionally omitted by `toScalarRecord` is a useful contract pin and should be retained. (`.claude/skills/_shared/libraries/ahrefs-client/index.ts` - `toScalarRecord`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-pull.ts` - `extractSerpRows`)

Four corrections are required before synthesis:

1. **Critical — the proposed verification order does not compile the changed implementation.** Claude ends with `hooks:typecheck`, but `tsconfig.hooks.json` includes only `.claude/hooks/**/*.ts` and `.claude/workflow/**/*.ts`; it excludes the shared Ahrefs library, both consumers, the new smoke script, and all relevant tests. The implementation plan must retain a targeted strict `tsc --noEmit` lane over every changed Ahrefs TypeScript surface plus a type-level assertion that the third `get()` parameter is required, then run `hooks:typecheck` only as unrelated framework regression coverage. (`tsconfig.hooks.json` - `include`; `package.json` - `hooks:typecheck`)

2. **Critical — the public-method SERP smoke cannot satisfy the approved one-row probe.** The shared `serpOverview(keyword, country)` method exposes no `top_positions` argument and sends none, while Ahrefs documents that omitting `top_positions` returns all available positions; Claude's own risk section recognizes the call is uncapped, and its suggestion to cap via “existing parameters” has no live parameter to use. Keep the convenience signature unchanged and issue the smoke probe through generic `get()` with `top_positions=1`, `code: "SERP_API_ERROR"`, and `extractNamedRows("positions")`; the convenience method's exact corrected select remains covered offline. (`.claude/skills/_shared/libraries/ahrefs-client/index.ts` - `AhrefsClient.serpOverview`, `createAhrefsClient().serpOverview`; [Ahrefs SERP overview](https://docs.ahrefs.com/en/api/reference/serp-overview/get-serp-overview))

3. **High — “complete finite pairs or halt” is not the approved quota semantics.** Ahrefs documents `units_limit_api_key` as nullable with `null = unlimited`, `units_limit_workspace` as nullable, and `units_usage_workspace` as nullable. Skipping incomplete pairs and halting when none remain would reject a valid all-unlimited account, while coercing nulls would invent a zero limit. Parse the one `limits_and_usage` object once at the boundary into explicit fields, require numeric usage only for each bounded numeric limit, choose the minimum bounded remainder, and represent the all-null-limits case as unlimited so `preflightQuota` can proceed without a fabricated number. (`.claude/skills/test-audit-journey-strategy/scripts/run-ahrefs-pull.ts` - `remainingUnits`, `preflightQuota`; [Ahrefs limits and usage](https://docs.ahrefs.com/en/api/reference/subscription-info/get-limits-and-usage))

4. **Medium — the raw-`get` migration list and smoke inputs are incomplete.** Besides backlink `pullEndpoint` and the shared method's internal call, the shared-client test invokes `client.get(...)` without options and must migrate to an explicit extractor; a targeted compile should enumerate this third source call site. Also require `--country` rather than defaulting to `us`: the approved checklist calls for explicit keyword/country inputs, and a silent market default is avoidable fallback behavior in a billable operator script. (`.claude/skills/_shared/libraries/ahrefs-client/test/ahrefs-client.test.ts` - `get sends bearer auth and captures the cost header`; `.claude/skills/_shared/libraries/ahrefs-client/index.ts` - `AhrefsClient.get`)

With those corrections, Claude's deletion-first implementation shape is compatible with my position. The synthesis should adopt the shared core and fixture order, add Claude's explicit SERP dropped-field test, and retain Codex's typed quota state, capped raw SERP smoke probe, explicit smoke inputs, dedicated final smoke halt, and targeted TypeScript verification.

## Addendum Log

- 2026-07-16: Scaffold created at issue import.
- 2026-07-16: Initial Codex implementation position defined an atomic strict-extractor migration, a typed limits boundary, a consumer-fixture cutover, an opt-in structured smoke lane, and targeted TypeScript verification for skill code outside `hooks:typecheck`.
- 2026-07-16: Round 1 rebuttal accepted Claude's deletion-first core and SERP projection test while requiring targeted typechecking, a capped raw SERP smoke, explicit unlimited quota semantics, and complete raw-call/input migration.
