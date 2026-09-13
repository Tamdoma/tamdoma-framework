# Map A: satellite-network-operations

Base: main. Verification pass over all twelve reports against the live tree plus live spot checks.

## 1. Classification
FIXED: R6 ledger-deliverable-location (commit 65d43c03b: `workspaces/seo/satellite-network/lib/network-paths.ts` is the single path declaration, `networkArtifactRoot` is repo-root `seo/satellite-network/<id>`, wrapper writes `07-build` under it, schema pattern matches). Residual: `gather-network-state.ts:154-158` and `run-drip-cadence.ts:610` join `artifact_root` raw instead of `siteArtifactRoot()`; `framework-overview.md:329-338` still says deliverables live under `.spec/`. R11 operator-ds-bootstrap (skill `admin-bootstrap-operator-ds` exists and runbook.md:14,116 names it as owner; absent `design-systems/` is the pre-bootstrap state). Residual: `cast-satellite-status-report/SKILL.md:73` does not name the owner.
OWNED: none. No open leaf touches deploy, ledger, audit, domain, status-report or lighthouse surfaces.
OPEN: R1, R2, R3 (hash, headers, audit dist path), R4, R5, R7, R8, R9, R10, R12.

Key live facts:
- Preflight hash guard fail-open: `dev-cf-pages-deploy/.../preflight/index.ts:51-52`. Two tree-hash implementations (`dist-tree-hash.ts` vs `dev-anonymize-dom/libraries/tree-hash.ts`) differ in digest composition and exclusion semantics; deploy fixture `site-fixture.ts:35-45` stamps the recorded hash with the consumer's own function. Ledger phase_log already has an unused `output_hash` (ledger.ts:70).
- `_headers` noindex gate `preflight/index.ts:59-72` has no pipeline producer; pitch lane keeps its own check at deploy-core.ts:188-190.
- Audit reads `siteRoot/dist` (`audit-core.ts:474,557-559`) while build writes `siteRoot/07-build/dist`; audit fixtures write `siteRoot/dist` (run-fixtures.ts:293-312).
- State: `ledger.ts:16` private allow-set `built->deploying, deploying->live, deploying->built`; `preflight/index.ts:119` requires `built`; `post-purchase.md:7` writes `domain_ready`; `runbook.md:20-21` says `approved->deploying`; `satellite-ledger.ts:82-107` writes network state, halted, handed_off only, never a per-site state; `force-reset.ts:6-18` allowlist includes build and deploy phases while `:77` refuses live/handed_off; `event_type` enum `ledger.schema.json:473-481` has no republish and `appendPhaseLog` (ledger.ts:44-75) drops the field; teardown deployer is env var `TAMDOMA_TEARDOWN_DEPLOYER_ENTRYPOINT` "until the peer leaf lands" (teardown-core.ts:341).
- Liveness: `liveness/index.ts:13` `attempts = 5` literal; pitch lane duplicates the loop at deploy-core.ts:247-268; `liveness_check_required` declared in contracts.ts:22, config schema:581, both examples, site-fixture.ts:75, read nowhere; preflight gates on `propagation_check.all_resolved` (delegation) only.
- Domain: `domain-purchase-core.ts:374,493` `lookupExisting` checks registrar registrations, does not adopt a zone; `slug_type: operator-supplied` and `domain.mode: existing` unreachable.
- Lighthouse: `audit-core.ts:1036` spawns `lighthouse file://... --chrome-flags=--headless`; `audit-io.ts:92` maps any non-zero exit to `LIGHTHOUSE_VERSION_MISMATCH`. The report's anchors `lighthouse-render.mjs` and `dist-loopback-server.mjs` never existed.
- Workers: `dev-cf-workers-deploy/scripts/deploy-core.ts:316-317` `project_root + root_directory`; `:364` bare `bun run` only; no `repo_subdirectory`. National-brand lane only, no satellite overlap.
- Config: `readSatelliteConfig` (satellite-ledger.ts:72-74) is a bare JSON read; only status-report preflight.ts:14 validates; admin-schema-sync covers `.claude/schemas/` only.
- Contracts: `satellite-network.md:139-145` rows pair adjacent phases only; no anonymize->deploy row.

## 2. Material forks
MF1 site-state authority: one transition table beside network-paths.ts, imported by ledger.ts, force-reset.ts and a new `writeSiteState` in satellite-ledger.ts; wrapper advances state after each per-site phase; deploy preflight accepts the state domain-purchase leaves (`domain_ready`); `LEDGER_STATE_NOT_BUILT` renamed to a state-contract code. Recommend.
MF2 republish route: operator-gated `live->built` edge plus `event_type: republish` written by appendPhaseLog, force-reset allowlist reconciled, teardown deployer pointed at deploy-core. Alternative: a third `deploy_mode: update` with its own preflight. Recommend the edge: first-deploy path keeps every guarantee, no duplicate preflight.
MF3 hash and baseline: delete `dist-tree-hash.ts`, import the anonymizer's `treeHash`, fail closed on a missing recorded hash, record the baseline in phase_log `output_hash`, rebuild deploy fixtures from a real anonymizer run. Recommend.
MF4 headers gate: delete `assertHeadersNoindex` for satellite mode. Recommend.
MF5 liveness: settle step waiting for apex resolution before the first probe, `liveness_check_attempts` config key with default window >= 1800s, one shared checkLiveness used by satellite and pitch, `liveness_check_required` removed (unread). Alternative: wire the boolean as an operator escape. Recommend remove.
MF6 R1 rebuild-and-compare gate and enrichment record: new subsystem with no code overlap. Recommend drop; fail-closed hash plus a required `site_url` build input covers the observed failure.
MF7 site identity input: `site_url` required string input on the satellite build handoff, template placeholder fallback becomes a halt. Alternative: new `type: env` input class. Recommend the plain input; no new manifest type.
MF8 config migration: validate against the schema inside `readSatelliteConfig` naming the version/body divergence. Alternative: a migration walk in admin-schema-sync. Recommend gate only; `entity_intake` cannot be fabricated so a walk would halt anyway.
MF9 contract coverage: one added row anonymize->deploy plus a producer-side contract test running the anonymizer's treeHash against a real fixture. Alternative: a derived dependency-graph tool. Recommend row plus test.
MF10 audit dist path: audit reads `07-build/dist`, fixtures rebuilt. Recommend.
MF11 lighthouse: `--disable-crash-reporter` in the flags, a dedicated halt code, accept valid JSON stdout on non-zero exit for that call only. Recommend.
MF12 workers repo shape: `repo_subdirectory` input, local build root stays `project_root`, Cloudflare root-directory derived from it. Recommend.

## 3. Pitfalls
P1 Fixtures that encode the consumer's belief (deploy hash, audit dist path) must be rebuilt from the producer side or the fixes ship untested.
P2 The pitch liveness loop duplicates the satellite one; fix once.
P3 `preflight/index.ts:76-77` runs `wrangler whoami --json`; verify the flag on the pinned Wrangler before the gate leaf closes.
P4 R2's `audit-render-transport` sibling has no file in issues/open; the teardown fix stands alone.

## 4. Proposed split
Issue satellite-ledger-contract: state-authority (MF1), republish-route (MF2, blocked-by state-authority), consumer-path-and-docs (R6 residual, R11 doc line, MF10 audit dist path).
Issue satellite-deploy-gates: hash-and-baseline (MF3, MF4, MF9), liveness-settle (MF5), site-identity-input (MF7).
Issue domain-adoption-route: single leaf (R5 adoption half).
Issue satellite-audit-transport: single leaf (MF11).
Issue workers-subfolder-deploy: single leaf (MF12).
Issue network-config-load-gate: single leaf (MF8).
Dropped: R1 rebuild-and-compare and enrichment record (MF6), R11 as fixed, R6 as fixed.
