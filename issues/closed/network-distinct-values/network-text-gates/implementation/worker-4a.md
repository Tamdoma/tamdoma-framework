---
unit: U4a
leaf: network-text-gates
commit: 3c29311e0e
status: mismatch
---

# Worker 4a report — U4a: collector-backed check-site-design.ts --network

Changed files and reasons:
- .claude/skills/_shared/scripts/check-site-design.ts: --network branch re-based on gateNetworkText (D10) — resolveNetworkId, ledger + config from the control root, input failures print `network-text-input <site> <file>: <reason>` and exit 1 with no writes, designReasonsForSite lines print per site and writeDesignRequests does the merge/write, exit 0 silent; local ReviewRequest/REVIEW_REQUEST_SCHEMA/mergeReviewRequest deleted (consumed from the gate via design-review-request.ts on HEAD); the renderer-upgrade.json read extracted into readRendererUpgrade shared by the pin path and the gate call (D3's "prep and --network pass 00-network/renderer-upgrade.json"); usage error unchanged.
- .claude/skills/_shared/libraries/site-design.ts: checkNetworkPackageSentences, packageSentences and PackageSentence deleted (signpost 4a; no other caller — grep-verified); now-unused imports removed (sentence-splitter, sentence-normalize).

Deviation from §4 sketch, evidence-backed: the sketch names readSatelliteConfig(networkId), but that reader is schema-strict (9933e6b33c) and the locked test stages network_id "net-a".."net-f", which fail the config schema's required time-token suffix. The check reads the config raw via readJsonFile(networkConfigPath(networkId)) — the same unvalidated posture readNetworkLedger has, and the same pattern proposal-context/assemble-page use. Errors (missing file, unparseable JSON) still propagate; no fallback.

Tests run:
- akrogon run-check --name u4a-network -- bun test --isolate ./.claude/skills/_shared/scripts/check-site-design-network.test.ts → 1 pass / 5 fail (check u4a-network: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-gates/implementation/check-u4a-network-1794415159832-1940475.log)
- akrogon run-check --name u4a-typecheck -- bun run skills:typecheck → exit 0 (check u4a-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-gates/implementation/check-u4a-typecheck-1794415382921-2303380.log)

## Mismatch — locked test vs committed gate required-set (D10)

§5's mismatch rule applies: the gate's required set cannot satisfy the locked staging without changing locked interfaces (network-text/index.ts, gate.ts). The test stages ledgers with update_cycles: [] → affectedSites = all config sites → every 'building'/'live' site is affected and its mode is writable/read-only.

- net-b ("clean exits 0"): both 'building' sites are writable ⇒ required (D10). required |= live ⇒ each owes sitemap/schema/persona/chrome → emitted input failures → exit 1, never 0. The suite stages only weave-manifest + package.
- net-e ("missing weave-manifest emits"): site-2 is writable ⇒ required ⇒ manifest failure emitted (this is the one test that passes); but required also makes it live — only consistent because the test accepts any site/file naming.
- net-d ("live peer compared, no request"): site-2 state 'live' ⇒ builtSiteIds ⇒ required ⇒ its generated sitemap/schema/persona/chrome failures are emitted → input-failure exit path fires before design reasons; the test needs no emitted failures on site-2 (suppression requires required=false) AND its package text collected (live=true). Only achievable if 'built' is excluded from --network's required — contradicting D10's writable ∪ built.
- net-a/net-c/net-f: same writable-required ⇒ live-surface failures pre-empt the expected design findings.

No caller-side value of workedSiteIds fixes this: required only grows with workedSiteIds. Passing needs either required = worked-only for --network (breaks plan D10's "required = writable ∪ builtSiteIds" and gate.ts is a locked path) or a decoupled live/required split in the collector (index.ts is frozen-adjacent U1-owned code; U2's "worked site missing home-display.json" case needs live|=worked). The plan's D10 text ("requiredSiteIds = writable ∪ builtSiteIds") and the locked test cannot both hold.

Known limitations:
- check-u4a-network stays red until the mismatch resolves (test or gate required-set changes outside my locked paths).
- With the raw config read, a schema-invalid config is tolerated; a malformed JSON still propagates.

Unverified criteria: all six --network acceptance cases unverified — blocked by the mismatch above.
