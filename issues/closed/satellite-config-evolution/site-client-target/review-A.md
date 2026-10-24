# Review A: site-client-target

Base: `a8c067be52198be91447528d6144e4a15580ed98`. Reviewed head: `fd6b2c339e9faa65158835be4b920a4e3b191c25` (7 commits: tests → schema/reader, plan, audit → test corrections → docs).

## Verdict: nits

## Evidence reviewed

- Diff read in full against `plan.md` D1–D8, `design.md` binding decisions 3–4, brief criteria 1–6.
- `assertClientTargetOrigins` runs post-validation in both shared readers and names `site_id` — criterion 3 met.
- `planSites` resolves `effectiveTarget = configSite.client_target_url ?? clientUrl` per call site; `schemaClient` keeps `primary_site` — criteria 1–2 met; consumer survey (D4) confirmed live: `prepare-briefs.ts:245`, `assemble-page.ts:367`, `verify-network.ts:546` all read the per-site plan, never `config.client.primary_site` for routing.
- `checkLinkPayload` compares normalized `URL.href` of rendered anchor vs `plannedLink?.url ?? plan.client_url` — criterion 4 met; host/count/placement/text checks unchanged.
- Proof runs verified from logs: `client-target-readers` 7/7, `client-target-plan` 3/3 plus full file (37 pass), `client-target-audit` 26/26 client-link cases, `client-target-providers` 1/1, `client-target-e2e` pass including negative leg (`link_target_mismatch` naming planned+rendered URLs), `akrogon verify` green on head.
- `Test-Change` trailers present on every test-touching commit; A's two test corrections cite real output (`phase_log` length assertion, fixture-city pairing).
- Docs: `runbook.md` config line and `SKILL.md` check-row updated per D8; no other doc names the client link target.

## Nits

- N1 — `normalizeOrigin` reduces to `new URL(v).origin`, which is the string `'null'` for non-http(s) absolute URIs; the schema's `format: uri` accepts e.g. `urn:`. Two different non-web URIs would compare "equal" and pass the origin guard. No realistic consequence today: an operator-authored `primary_site` that is not a web URL already breaks earlier (link allocator's `hostnameOf`, audit `clientHost`), and config input is operator-trusted. Deferred; promotion evidence: a real config or consumer exercising non-http primary_site + client_target_url where the pair passes the guard.
- N2 — `(configSite as { client_target_url?: string }).client_target_url` in `network-plan.ts` duplicates the type U1 added to `SatelliteNetworkConfig.sites[]`; the cast is redundant now that the field is typed. Cosmetic only; the field is optional so the cast is not wrong, just unneeded. Deferred as a one-token cleanup with no behavioral or correctness consequence.
- N3 — `assertClientTargetOrigins` parameter type is a loose shape (`{ client: { primary_site?: unknown }; sites?: unknown }`) and call sites cast, because `SatelliteNetworkConfig.client` only types `industry`. Functionally correct post-validation; a narrower `Pick<>` type would tidy it. No consequence today.

## Checks rerun

None — the leaf's proof logs and verify receipt are current on the reviewed head; diff inspection found no concern requiring a rerun.

## Fixes

None.
