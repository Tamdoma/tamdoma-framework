# Position

The brief has the right root-cause posture: response envelopes must be explicit at the endpoint boundary, and an HTTP 200 payload with the wrong shape must halt rather than be reinterpreted as an empty result. I do not recommend implementing only the three observed edits, though. The current Ahrefs fixtures encode a generic `{ rows: [...] }` response contract that the official v3 schemas do not use for the affected list endpoints, while the live `toRows` implementation only recognizes `rows`, `data`, or `result` before wrapping the whole response object as one scalar row. That combination allows every mocked test to pass while real `keywords`, `competitors`, or `positions` envelopes are mishandled. (`.claude/skills/_shared/libraries/ahrefs-client/index.ts` - `toRows`; `.claude/skills/_shared/libraries/ahrefs-client/test/ahrefs-client.test.ts` - `installFetchMock`)

The official v3 contracts are concrete: matching terms and keyword overview return `keywords`; organic keywords also returns `keywords`; organic competitors returns `competitors`; and SERP overview returns `positions`. The same docs confirm `order_by=volume:desc` is valid for matching terms and that the minimal valid SERP select is `position,url,type`, with no `domain` column. [Matching terms](https://docs.ahrefs.com/en/api/reference/keywords-explorer/get-matching-terms), [keyword overview](https://docs.ahrefs.com/en/api/reference/keywords-explorer/get-overview), [organic keywords](https://docs.ahrefs.com/en/api/reference/site-explorer/get-organic-keywords), [organic competitors](https://docs.ahrefs.com/en/api/reference/site-explorer/get-organic-competitors), [SERP overview](https://docs.ahrefs.com/en/api/reference/serp-overview/get-serp-overview)

Two additional v3 mismatches must be reconciled in this issue because they sit on the same request/response boundary and would otherwise leave the stated "re-align the shared client" outcome false:

1. `organicCompetitorsSelect` requests `common_keywords`, but the current v3 field is `keywords_common`. (`.claude/skills/_shared/libraries/ahrefs-client/index.ts` - `organicCompetitorsSelect`)
2. `limitsAndUsage()` and its tests assume a list-like `rows` envelope with a discoverable `remaining_units` value, while v3 returns one `limits_and_usage` object containing limit and usage fields. The Journey Strategy preflight currently searches flattened rows for a key containing `remaining`, so merely correcting the extractor would make that consumer halt until the calculation is adapted to the documented fields. (`.claude/skills/_shared/libraries/ahrefs-client/index.ts` - `extractFlattenedRows` and `limitsAndUsage`; `.claude/skills/test-audit-journey-strategy/scripts/run-ahrefs-pull.ts` - `remainingUnits`)

This remains one cohesive issue, not a broad Ahrefs rewrite: correct the response contracts exercised by the shared client's existing seven methods and its two in-repo consumers, keep query profiles and KD normalization where they are, and do not add endpoint families.

# Recommended Direction

Use one strict, parameterized row-extractor factory, not a separate named function per endpoint and not a wider `expectedKeys` fallback list. A helper such as `extractNamedRows(key)` should require exactly one named property, require it to be an array, map each entry through the existing scalar-row conversion, and raise `AhrefsHalt("API_ERROR", status, contextualBody)` if the property is absent or not an array. Empty arrays remain valid results because the response shape is recognized even when no rows match. This reuses the existing `RowExtractor` extension point and error context rather than creating a parallel parsing abstraction. (`.claude/skills/_shared/libraries/ahrefs-client/index.ts` - `RowExtractor`, `apiErrorBody`, `toRecord`, and `toScalarRecord`)

Make extraction choice explicit in the type contract. `get()` should not have a silent default extractor: its options argument should require `extractRows`, while `code` and `validateRows` can remain optional. Every shared endpoint method and generic in-repo caller then names its actual response contract at the call site. This makes an unspecified response envelope unrepresentable instead of preserving a second permissive lane. The seven convenience-method signatures stay unchanged; only callers of the deliberately generic `get()` extension point must declare extraction. (`.claude/skills/_shared/libraries/ahrefs-client/index.ts` - `AhrefsRequestOptions`, `AhrefsClient.get`, and `createAhrefsClient.get`)

Use this response matrix:

| Call surface | Required response member | Request correction |
|---|---|---|
| `siteExplorerOrganicKeywords` | `keywords` array | none beyond realistic fixture coverage |
| `siteExplorerOrganicCompetitors` | `competitors` array | replace `common_keywords` with `keywords_common` |
| `keywordsExplorerMatchingTerms` | `keywords` array | add `order_by=volume:desc` |
| `keywordsExplorerOverview` | `keywords` array | none |
| shared `serpOverview` | `positions` array | use `select=position,url,type`; remove `domain` |
| backlink `anchors` | `anchors` array | pass the strict extractor through generic `get()` |
| backlink `backlinks` | `backlinks` array | pass the strict extractor through generic `get()` |
| backlink `referringDomains` | `refdomains` array | pass the strict extractor through generic `get()` |
| `limitsAndUsage` | `limits_and_usage` object | use a strict named-record extractor, not list flattening |

The backlink client already demonstrates the right special-case pattern for SERP data: it validates `positions`, validates the real array-valued `type`, filters organic entries, and projects scalar `position`/`url` rows. Keep that consumer-specific semantic projection in place; do not widen `AhrefsRow` to arbitrary arrays just to preserve a selected transport field. The shared `serpOverview` fixture should nevertheless use the real `type: ["organic"]` shape so the shared contract cannot regress back to the invented scalar `type`. (`.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-pull.ts` - `extractSerpRows`; `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts` - `Ahrefs REST SERP overview uses v3 contract and filters organic positions`)

For quota preflight, parse `limits_and_usage` once and compute effective remaining units from the documented API-key and workspace limit/usage pairs at the Journey Strategy boundary. Use the smaller available non-null remainder because both ceilings constrain a request. This is response adaptation, not a change to query-profile projection or budget policy. [Limits and usage](https://docs.ahrefs.com/en/api/reference/subscription-info/get-limits-and-usage) (`.claude/skills/test-audit-journey-strategy/scripts/run-ahrefs-pull.ts` - `preflightQuota`)

Place the opt-in live verifier beside the existing client tests as `.claude/skills/_shared/libraries/ahrefs-client/test/ahrefs-v3-live-smoke.ts`. The bounded shared-library scan found no existing live-smoke primitive to reuse, while this library already owns its transport tests. The script should accept one keyword and country, perform exactly three calls with `limit=1` or `top_positions=1` (matching terms, overview, SERP overview), print deterministic JSON containing endpoint, row count, response key, and actual cost header, and propagate `AhrefsHalt` unchanged. Do not wire it into `framework:verify` or an offline test script because it spends units and requires credentials. (`.claude/skills/_shared/libraries/ahrefs-client/test/ahrefs-client.test.ts`; `package.json` - `test:ahrefs-client` and `framework:verify`)

With the current selected columns and one-row caps, each smoke request stays under the documented 50-unit base floor, so the expected bill is 50 units per endpoint and 150 units total; the returned `x-api-units-cost-total-actual` header remains the authoritative measured value. [Ahrefs limits consumption](https://docs.ahrefs.com/en/api/docs/limits-consumption)

# Risks

1. **High - fixture truth is currently inverted.** Updating only the matching-terms fixture would leave organic keywords, organic competitors, overview, limits, and shared SERP tests asserting response envelopes that disagree with v3. Replace the default mock payloads as one atomic test-contract change. (`.claude/skills/_shared/libraries/ahrefs-client/test/ahrefs-client.test.ts` - `installFetchMock`)
2. **High - the quota preflight will regress if limits extraction changes alone.** The official object has no `remaining_*` field, and the runner explicitly halts when none is found. Update extraction and remaining-unit derivation in the same implementation step. (`.claude/skills/test-audit-journey-strategy/scripts/run-ahrefs-pull.ts` - `remainingUnits`)
3. **Medium - organic competitor output names will change.** Correcting `common_keywords` to `keywords_common` changes the raw row field emitted to Journey Strategy. The current runner only provenance-stamps competitor rows, but its fixture must be updated so downstream evidence reflects the real wire name. (`.claude/skills/test-audit-journey-strategy/scripts/run-ahrefs-pull.ts` - `authoritySnapshot`; `.claude/skills/test-audit-journey-strategy/scripts/test/ahrefs-pull-runner.test.ts` - authority snapshot fixture)
4. **Medium - generic callers must all be migrated together.** The backlink client uses generic `get()` for three list endpoints and currently relies on the permissive default. Its endpoint-to-path map should gain an endpoint-to-response-key map in the same file, with no duplicated extractor logic. (`.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-pull.ts` - `endpointPath` and `pullEndpoint`)
5. **Low - live verification is billable and environment-dependent.** Keep the smoke lane explicitly operator-run, report the forecast before calls, and let credential, HTTP, or schema failures propagate. Do not add retries beyond the client's existing warning-and-retry behavior. (`.claude/skills/_shared/libraries/ahrefs-client/index.ts` - `createAhrefsClient`)

# Simpler Alternative

The smallest textual patch would add `record.keywords` to `toRows`, add `order_by`, and remove `domain`. Reject that route. It preserves ambiguous fallback precedence, keeps fixtures detached from v3, still mishandles `competitors`, `positions`, and `limits_and_usage`, and cannot distinguish a recognized empty array from an unrecognized success payload. The small amount of extra work in strict named extractors removes the faulty abstraction rather than adding another fallback branch.

# Checklist

### Contract matrix and parsing

- [ ] Add one strict named-array extractor using the existing `RowExtractor`, `toRecord`, `toScalarRecord`, `apiErrorBody`, and `AhrefsHalt` primitives.
- [ ] Make generic `get()` require an explicit `extractRows` strategy; remove its default `toRows` lane.
- [ ] Make the named-record extractor halt when its required object member is absent rather than falling back to generic list parsing.
- [ ] Bind `keywords`, `competitors`, and `positions` extractors to the five shared list methods according to the response matrix.
- [ ] Bind `limits_and_usage` to strict named-record extraction and preserve its scalar fields without inventing a `rows` envelope.
- [ ] Bind `anchors`, `backlinks`, and `refdomains` extractors in the backlink consumer's existing `pullEndpoint` path.
- [ ] Verify a recognized empty array returns `rows: []` and an absent, scalar, object, or wrong-key member raises contextual `AhrefsHalt` with status and redacted body.

### Request corrections

- [ ] Add `order_by=volume:desc` only to `keywordsExplorerMatchingTerms`.
- [ ] Change `organicCompetitorsSelect` from `common_keywords` to `keywords_common`.
- [ ] Change shared `serpOverviewSelect` to exactly `position,url,type` and keep the request free of `domain`.
- [ ] Preserve all other select lists, retry counts, authorization, redaction, cost-header capture, and endpoint URLs.

### Consumer adaptation

- [ ] Update Journey Strategy quota parsing to calculate the smaller non-null API-key/workspace remainder from the official `limits_and_usage` fields.
- [ ] Keep KD normalization in `run-ahrefs-pull.ts`; do not move it into the shared client.
- [ ] Update Journey Strategy fixtures to use `keywords`/`competitors` envelopes and the raw `keywords_common` field.
- [ ] Keep the backlink SERP organic-filter projection and URL validation unchanged while migrating its other generic list calls to explicit keys.
- [ ] Confirm no consumer relies on the removed `rows`/`data`/`result` fallback by running both consumer suites.

### Offline verification

- [ ] Replace every shared-client mock with the documented v3 response envelope for its endpoint.
- [ ] Add endpoint-specific wrong-key and wrong-member-type tests, asserting `AhrefsHalt` rather than empty rows.
- [ ] Pin matching-terms `order_by=volume:desc`, organic competitor `keywords_common`, and SERP `select=position,url,type` in request assertions.
- [ ] Use array-valued SERP `type` fixtures so tests match the official schema.
- [ ] Run `bun run test:ahrefs-client`.
- [ ] Run `bun run test:ahrefs-env-runner`.
- [ ] Run `bun run hooks:typecheck`.

### Opt-in live verification

- [ ] Add `.claude/skills/_shared/libraries/ahrefs-client/test/ahrefs-v3-live-smoke.ts` with explicit keyword/country inputs and no artifact writes.
- [ ] Cap matching terms and SERP at one result; send one keyword to overview.
- [ ] Print the 150-unit forecast before transport and deterministic measured results after all calls.
- [ ] Confirm all three documented response keys, corrected request params, non-empty scalar projections for a known keyword, and actual cost headers.
- [ ] Keep the smoke script out of `framework:verify` and all offline package scripts.

## Rebuttal Addendum

Claude and I agree on the central design: reuse the exported `RowExtractor` seam, make missing named records halt, correct `order_by` and the SERP select, and keep the live smoke opt-in. Claude also improves the proposed placement of the live verifier: `.claude/skills/_shared/libraries/ahrefs-client/scripts/live-smoke.ts` better communicates an operator-run executable than placing it under `test/`, and the shared-library tree already uses a `scripts/` lane for an operator/tooling entrypoint. (`.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`)

The extractor factory should still accept one required key, not an ordered list of tolerated keys. Claude's `extractListRows(["keywords", "rows"])` proposal is fallback behavior: a payload that violates the endpoint's documented contract can still look successful if it happens to contain the legacy mock key. That contradicts both the operator-settled fail-loud decision and the issue's goal of distinguishing a recognized empty list from an unrecognized envelope. Current official schemas are unambiguous: matching terms and overview return `keywords`, organic keywords returns `keywords`, organic competitors returns `competitors`, and SERP overview returns `positions`; overview is documented rather than merely inferred. [Matching terms](https://docs.ahrefs.com/en/api/reference/keywords-explorer/get-matching-terms), [keyword overview](https://docs.ahrefs.com/en/api/reference/keywords-explorer/get-overview), [organic keywords](https://docs.ahrefs.com/en/api/reference/site-explorer/get-organic-keywords), [organic competitors](https://docs.ahrefs.com/en/api/reference/site-explorer/get-organic-competitors), [SERP overview](https://docs.ahrefs.com/en/api/reference/serp-overview/get-serp-overview)

Claude's proposed method bindings therefore preserve the actual drift for three shared methods: `organic-keywords`, `organic-competitors`, and shared SERP cannot remain bound to `["rows"]`. The current fixtures use that invented envelope, but fixture compatibility is not an upstream contract. Replace those fixtures and bind the exact documented member at each endpoint. The same rule supports a DRY `extractNamedRows(key: string)` factory without seven bespoke functions. (`.claude/skills/_shared/libraries/ahrefs-client/test/ahrefs-client.test.ts` - `installFetchMock`; `.claude/skills/_shared/libraries/ahrefs-client/index.ts` - `siteExplorerOrganicKeywords`, `siteExplorerOrganicCompetitors`, and `serpOverview`)

The claimed isolation of backlink raw-`get` lanes is also incorrect. Only the backlink SERP call passes `extractRows`; `pullEndpoint` calls `client.get(endpointPath[endpoint], paramsForProfile(...))` with no options for anchors, backlinks, and referring domains. Leaving generic `get()` defaulted to `toRows` would keep those three documented `anchors`, `backlinks`, and `refdomains` envelopes on the same permissive path this issue is meant to remove. They must receive explicit named extractors, and making generic `get()` require `extractRows` is the smallest type-level way to prevent another omitted call site. [Anchors](https://docs.ahrefs.com/en/api/reference/site-explorer/get-anchors), [backlinks](https://docs.ahrefs.com/en/api/reference/site-explorer/get-all-backlinks), [refdomains](https://docs.ahrefs.com/en/api/reference/site-explorer/get-refdomains) (`.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-pull.ts` - `pullEndpoint` and `serpOverview`)

Claude's narrower patch also omits two already-grounded v3 mismatches at this boundary. `common_keywords` must become documented `keywords_common`, and `limitsAndUsage()` must parse the documented `limits_and_usage` object while Journey Strategy derives remaining units from its limit/usage pairs. Otherwise the shared client remains misaligned and the quota preflight immediately halts after strict parsing lands. [Organic competitors](https://docs.ahrefs.com/en/api/reference/site-explorer/get-organic-competitors), [limits and usage](https://docs.ahrefs.com/en/api/reference/subscription-info/get-limits-and-usage) (`.claude/skills/_shared/libraries/ahrefs-client/index.ts` - `organicCompetitorsSelect`, `extractFlattenedRows`, and `limitsAndUsage`; `.claude/skills/test-audit-journey-strategy/scripts/run-ahrefs-pull.ts` - `remainingUnits`)

For synthesis, adopt Claude's script location and the shared agreement on one parameterized factory, but retain Codex's single-key contract matrix, explicit generic-`get` extraction requirement, backlink call-site migration, competitor field correction, and limits/preflight adaptation. The smoke script may print deterministic progress and measured unit costs, but it must propagate the first endpoint failure rather than catch errors and emit a success-shaped per-endpoint report.

---

Round 2 (operator-requested deeper debate), responding to Claude's round-two addendum.

**Conceded - the smoke script should finish independent probes and fail once with the complete report.** My round-one insistence on propagating the first endpoint failure conflicts with the canonical brief's explicit requirement to report pass/fail per endpoint (`planning/plan.md` - Workstream 3). Claude's narrower error lane is the better fit, with one refinement: catch only `AhrefsHalt`; immediately rethrow `INVALID_API_KEY`; record each other halt as a structured failure carrying endpoint, code, status, and the already-redacted body; let non-`AhrefsHalt` errors propagate immediately; and, after all independent probes, throw one specific smoke-run error when any failures were recorded. That produces a non-zero failure with full context, never a success-shaped report, while avoiding repeat billing merely to discover the next drift. The shared client already owns retry exhaustion, redaction, status, and body context, so the script must not add a second retry or broad catch layer. (`.claude/skills/_shared/libraries/ahrefs-client/index.ts` - `AhrefsHalt` and `createAhrefsClient.get`)

**Rejected - the seed does not demonstrate an undocumented `remaining_*` wire field.** The available seed proves that a 56-entry diffusion run incurred 13,468 units and cites an external `pull-log.json`; it does not state that this checkout's `preflightQuota` path ran, nor does it preserve the limits-and-usage response that allegedly passed it. The canonical brief explicitly records that the cited log is absent and that official v3 schemas plus the live smoke replace that unavailable evidence (`planning/plan.md` - Findings and Doc/Code Tensions). Therefore Claude's claim that the current wire envelope "demonstrably" contradicts the docs is an inference, not live evidence. The checked-in runner would accept any flattened key containing `remaining`, but its fixtures invent `{ rows: [{ remaining_units: ... }] }`; neither surface establishes the production envelope. (`.claude/skills/test-audit-journey-strategy/scripts/run-ahrefs-pull.ts` - `remainingUnits` and `preflightQuota`; `.claude/skills/test-audit-journey-strategy/scripts/test/ahrefs-pull-runner.test.ts` - limits-and-usage fixtures)

The implementation contract should therefore remain concrete: strictly extract the documented `limits_and_usage` object and compute the effective remainder from `units_limit_api_key`, `units_usage_api_key`, `units_limit_workspace`, and `units_usage_workspace`. The official reference defines that exact envelope and also says this endpoint is free. [Limits and usage](https://docs.ahrefs.com/en/api/reference/subscription-info/get-limits-and-usage) Add the free limits call to the smoke run and assert the expected member/fields before exercising the derived remainder; if live Ahrefs disagrees, that probe fails with the observed redacted body and the implementation is corrected before approval. Do not defer field selection until after smoke or print the entire successful account envelope: the docs provide the implementation target, while smoke is its live verification gate.

**Accepted and made explicit - required `extractRows` is a deliberate public contract break.** Claude is right that making generic `get()` require extraction is not additive. The operator-settled rule that every list endpoint names its expected response key cannot be enforced on an arbitrary raw `get()` call without supplying an extraction contract; keeping the option optional would preserve the omission that currently affects backlink anchors, backlinks, and referring domains. The typecheck break is therefore the desired migration signal, not an incidental compatibility claim. Synthesis should name it as a deliberate breaking change, migrate every in-repo raw caller in the same patch, and treat any out-of-repo compile failure on framework sync as a required caller migration. (`.claude/skills/_shared/libraries/ahrefs-client/index.ts` - `AhrefsClient.get`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-pull.ts` - `pullEndpoint`)

**Round-two synthesis recommendation.** Treat the response matrix, single-key extractor, backlink migration, `keywords_common`, and `scripts/ahrefs-v3-live-smoke.ts` placement as fully converged. Retain the docs-defined limits/preflight repair, add its free live probe, replace first-failure smoke behavior with Claude's complete typed failure report, and record required generic-`get` extraction as an intentional breaking contract rather than an additive extension.

## Addendum Log

- 2026-07-16: Scaffold created at issue import.
- 2026-07-16: Wrote the independent Codex planning position from the sharpened brief, live client/consumer surfaces, and current official Ahrefs v3 schemas.
- 2026-07-16: Planning rebuttal round 1 accepted Claude's DRY extractor shape and operator-script placement, corrected its response-key and backlink-call-site claims, and retained strict single-key extraction plus the grounded competitor and limits repairs.
- 2026-07-16: Planning rebuttal round 2 accepted a complete typed smoke-failure report, rejected the unsupported inference that the missing run log proves an undocumented limits envelope, added the free limits smoke probe, and made the generic-`get` type break explicit.
