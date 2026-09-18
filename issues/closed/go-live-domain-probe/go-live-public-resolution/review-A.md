# Review A: go-live-public-resolution

Base: `0bde7fe637326d74c36e718787f5623dc61b7549`
Reviewed head: `1bc8e9605` — "go-live readiness: public DoH resolution with per-address TLS verification"
Debate: off (`debate: "no"`); no positions/rebuttal artifacts expected or present.

## Verification evidence

- `AKROGON_BASE=0bde7fe637326d74c36e718787f5623dc61b7549 bun run hooks:parity` — 14 pass, 0 fail (rerun by A).
- `bun run contracts:verify` — `contracts: ok`; pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio`, unrelated (rerun by A).
- `bun run test:cf-workers-deploy` — 154 pass, 0 fail, 802 expect calls (rerun by A).
- Greps: zero `rejectUnauthorized`, zero `599`, zero old verdict/halt-code names, zero `createResolverCollector`/`defaultSni`/`defaultRoute`/`resolveCname`/`sanCoversHost` references in the skill or repo (excluding issues/ and .temp/).
- No AREA.md files in the diff; the area-existence check does not apply.
- Grounding index `docs/reference-index.md` has no domain-readiness pointer; nothing stale.

## Findings

### Nits

- **N1 — `as unknown` casts on test fixtures weaken the contract boundary.** `test/deploy-core.test.ts` casts `readinessDependencies` output (`as unknown as CustomDomainReadinessDependencies`) and ~10 `classifyReadiness` inputs (`as unknown as Parameters<typeof classifyReadiness>[0]`). If `CustomDomainReadiness` gains or renames a required field, these fixtures keep compiling while no longer matching the real shape, and schema validation is the only net left. A typed helper or `satisfies` would keep the fixtures honest at typecheck time.
- **N2 — Dead `authorizationError` branch in `createTlsProbe`'s connect callback.** With default verification (no `rejectUnauthorized: false`), a certificate failure emits `error` and the secureConnect callback never runs, so `authorizationError` is always null/undefined inside it and the else branch is unreachable. Harmless defensive code, but it implies a verification path that cannot exist.

### Checked and clear

- D1: `probeTls` connects to `address` with `servername`, default verification, cert-error codes classified `reachable:true`, peer cert captured on rejection. Verified against the real-TLS fixture tests (expired and untrusted certs → `CUSTOM_DOMAIN_CERTIFICATE_FAILED`).
- D2/D3: four resolver entries (3 DoH + `local` system), A/AAAA per resolver, DoH Status 0/3 = empty, other Status/non-2xx/fetch failure = `error` (never recorded as empty answer). Quorum ≥2 working non-local resolvers; `working` recomputed from probe reachability, so a resolver error cannot be working.
- D4: `verified_address` = first verified probe in dedup order; routes fetched via `https.request` to that address with `servername`/`Host` kept; transport failure records `status: 0`; 599 gone.
- D5: cross-host redirects re-resolve through `resolveVerifiedAddress` (no quorum on redirect host, per plan), 5-hop bound, same-host redirects followed directly; covered by the redirect test asserting `resolvePublicAddresses` was called for `other.example.test` over the real TLS fixture.
- D6/D7: verdict chain `authoritative_dns_mismatch → dns → connect → cert_pack_scope_unavailable/certificate → http → ready`; halt map and `HALT_CODES`/schema enums/quickref all swapped consistently.
- D8: contract and both schemas carry `probes`, `verified_address`, new `resolverReadiness`, `tlsProbeReadiness`; emitted success and failure artifacts validate (asserted in tests).
- D9: dependency seam matches the plan's refined note (`resolveVerifiedAddress` as `probeRoutes` input field, `createRouteProbe` binds only `{ca?, port?}`).
- D10: openssl fixture uses `realSpawn` captured at module load, so wrangler `Bun.spawn` stubs cannot intercept cert generation.
- D11: `customDomainLivenessFromReadiness` guards `routes[0] === undefined` before dereference.
- Criterion 3: probe candidates come only from public/system DNS answers; `isPlaceholderRecordContent` filtered out of `dedupIpv4Candidates`; record content never feeds probes.
- `connect` verdict is unreachable when `working` is probe-derived (quorum implies a reachable address); kept as a distinct recorded outcome per locked design, acknowledged in the report. Not a defect.
- Criterion 6 (live read-only invocation) is operator-owned per plan/design; open limitation, not a defect.

## Verdict

`nits` — implementation matches the plan's decisions, done-criteria 1–5 verified green; two non-blocking nits.

## Merge evidence

- Rebase: `HEAD` rebased onto `origin/main` `9e2f5f0c3` cleanly, no conflicts. Prior reviewed head `1bc8e9605`, rebased head `30197c0a8`. `AKROGON_BASE` refreshed to `9e2f5f0c33d3b70b939b378e82b355447c90b7ef`.
- Post-rebase checks (all green):
  - `bun run hooks:parity` — 14 pass, 0 fail.
  - `bun run contracts:verify` — `contracts: ok` (pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio`, unrelated).
  - `test_changed` (`AKROGON_BASE=9e2f5f0c3…` parity + contracts) — pass.
  - `bun run hooks:selftest` — 1463 pass, 0 fail, 8400 expect calls.
- Lesson recorded: `learnings/LESSONS.md` + `learnings/history/2026-09-18-as-unknown-cast-test-fixtures.md` (N1), left for operator commit.
