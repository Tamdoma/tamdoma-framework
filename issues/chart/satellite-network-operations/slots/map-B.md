# Map B: satellite-network-operations

## 1. Per-report classification

| Report | Live-tree evidence | Status |
|---|---|---|
| artifact-provenance-unverified | No gate anywhere compares recorded source to published artifact — `dev-build-astro/verification-gates.json` lists 15 gates, all artifact-scanning. Preflight hash guard still fail-open: `preflight/index.ts:51-53` `if (recordedHash && !==)` skips on absent. `pattern-astro-config-template.mjs:42` `site: process.env.SITE \|\| ... \|\| 'https://[your-domain].com'` — env-only identity input with silent placeholder fallback. No `env` input type in `input-manifest.md:24` (string\|path\|boolean\|number\|integer\|array\|enum\|object). No enrichment-record surface exists | **Open** |
| audit-lighthouse-teardown | `audit-io.ts:93` `if (result.exitCode !== 0) throw AuditHalt(haltCode, stderr)` — any non-zero exit is fatal, no teardown/measurement split. `audit-core.ts:1036` launches `lighthouse file://... --chrome-flags=--headless` — no `--disable-crash-reporter`, no loopback server (the `dist-loopback-server.mjs` anchor file does not exist; transport is `file://` CLI spawn). `LIGHTHOUSE_VERSION_MISMATCH` is the halt code for any spawn failure (:295, :1036) | **Open** |
| build-artifact-authority | Hash impls still differ — verified live: same tree, `anonymizer treeHash` = `3061…`, `deploy treeHash` = `e180…` (different digest composition: per-file-digest-join vs streaming path+bytes). Deploy fixture self-writes the recorded hash with its own function (`site-fixture.ts:4,35,45`). `_headers` noindex gate live (`preflight/index.ts:59-72`), no producer. Audit reads `siteRoot/dist` (`audit-core.ts:474,557-559`) while build writes `siteRoot/07-build` (`orchestrator-wrapper.ts:95`) — third path confirmed. `artifact_root` schema pin `^seo/satellite-network/…` (`ledger.schema.json:193`) forbids the `.spec/workspaces` prefix | **Open** — the intake's "aligned in-tree" note is stale; hashes still diverge |
| deploy-repo-shape | `configuredBuildRoot` (`deploy-core.ts:316-317`) = `project_root + root_directory`; `project_root` pinned `path_class: workspace-artifact-root` (SKILL.md:24-26); `build_command` parser accepts only `bun run <script>`/`npm run <script>` (:364); no `repo_subdirectory` anywhere | **Open** |
| domain-handoff-contract | Route catalog: `phases/{per-site,per-network,dry-run-availability,rollback,account-status-report}` + connectors `cf-registrar-register/cf-zone-list/cf-zone-resolve` — no adoption route. `slug_type: "operator-supplied"` in `purchase-log.schema.json:26` and `domain.mode: "existing"` in `ledger.schema.json:389` both unreachable. Deploy preflight requires `current_state === "built"` (`preflight/index.ts:119`); domain post-purchase confirms `domain_ready` (`post-purchase.md:7`); runbook says `approved -> deploying` (`runbook.md:21`) — three beliefs, no authority | **Open** |
| ledger-deliverable-location | `artifact_root` pattern `^seo/satellite-network/[a-z0-9][a-z0-9-]*/site-[1-9][0-9]*$` (`ledger.schema.json:193`) — repo-root only. `gather-network-state.ts:154-158` raw `join(site.artifact_root, '08-audit', …)` — no resolver. Producers write `siteRoot/07-build` under the workspace-deliverables root (`orchestrator-wrapper.ts:95`) | **Open** |
| ledger-site-state-unadvanced | `satellite-ledger.ts` exports `writeNetworkState`, `writeHaltReason`, `writeHandoffState` — no per-site advance function; nothing writes `built`/`audited` per site. Deploy requires exactly `built` (`preflight/index.ts:119`); enum has `audited…domain_ready` between (`ledger.schema.json:143-160`) | **Open** |
| liveness-propagation-race | `liveness/index.ts:13` `const attempts = 5` hardcoded; timeout+backoff from config (:14-15); probe is `fetch(https://{domain}/)` requiring apex A record (:11,19); no settle step; `liveness_check_required` declared in schema (:581), examples (:122), contracts.ts:22 — read nowhere. Rollback: `recordDeployFailure` transitions `deploying -> built` (`post-deploy/index.ts:220-221`) + `renameTerminalDeployDir` (`deploy-core.ts:333-335,393`) | **Open** |
| live-state-terminal | Transition allowlist `built->deploying, deploying->live, deploying->built` inline in `ledger.ts:16` — no edge out of `live`. `force-reset.ts:77` refuses `live`/`handed_off` while its allowlist (:6-17) includes `per-site-build`/`per-site-deploy` — unreachable entries confirmed. `deploy_mode` enum `satellite\|pitch` only (contracts.ts:82,96). `event_type` enum lacks republish (`ledger.schema.json:473-481`). Decommission connector `deployer_entrypoint` is a prose input (`deploy-link-removed.md:13`), no runtime. Publish-cadence eligibility keys on `live` (`run-drip-cadence.ts:308-309`) | **Open** |
| network-config-migration | `_schema_version` const `"0.5.0"` (`satellite-network-config.schema.json:39`); `entity_intake` required for `partner_business` (:986-988). `admin-schema-sync` covers `.claude/schemas/` only, not workspace schemas. `admin-apply-framework-update/run-reconcile.ts` walks workspace `state.md` files, not network-config artifacts. Status-report preflight validates config against current schema (`preflight.ts:14`) — the late-HALT surface | **Open** |
| operator-ds-bootstrap | `state-types.ts:138` resolves `operator_ds_root` default to `.claude/shared/design-systems/_operator`; `.claude/shared/` contains only `background-patterns`, `logo-templates`, `section-catalogs` — no `design-systems/` dir. `OPERATOR_DS_MISSING` halt code live (`halt-codes.ts:7`). No producer | **Open** |
| phase-contract-coverage | Contract graph `satellite-network.md:129-153` — all `handoff-schema` rows pair adjacent phases; `satellite-anonymize-audit` (PCC-SAT-012) pairs anonymize→audit, no anonymize→deploy row exists despite deploy consuming anonymizer's hash + dist. Enforcement layer `validate-handoff-schema` checks envelope shape only. The three blockers (headers, hash, state allowlist) all verified live above | **Open** |

**No report is fixed on main and none is owned by an open leaf.** Open leaves (`skill-lane-rebuild`, `hook-ergonomics`, `website-build-contracts`, `portal-integration-bridge`, `workspace-state-parks`) touch none of these surfaces — `hook-ergonomics/runner-paths` owns the shared `resolveRepoPathField`/`workspace-artifact-root` resolver dedup, which is adjacent to the artifact-location question but does not settle satellite location authority.

## 2. Material forks

- **MF1 — Artifact-location authority.** Portable `artifact_root` + one shared expansion rule vs workspace-deliverables path stored verbatim vs repo-root materialization. Recommend the portable string + shared resolver: the ledger stays movable, the schema pattern stays meaningful, and `gather-network-state`'s raw `join` gets fixed by the same rule that fixes the deploy read. Root cause of reports 3+6.
- **MF2 — Site-state machine authority.** Derive the transition allowlist from `ledger.schema.json $defs.site_state` vs declare the machine in the blueprint runbook vs a shared TS module. Recommend deriving from the schema enum — it already declares the full lifecycle; the deploy phase's private 3-edge subset is the bug, not a second opinion. Root cause of reports 5+7+9+12.
- **MF3 — Republish route shape.** New `deploy_mode: "update"` vs operator-gated `live -> built` edge. Recommend the update mode: it carries its own preflight (freshness, domain readiness) instead of reusing a state that means something else, and it gives the phase-log `event_type` a natural home. Report 9.
- **MF4 — `_headers` noindex gate.** Remove for the satellite lane vs name a producer. Recommend removal from satellite preflight (scope it to pitch if pitch needs it): these satellites exist to be indexed; a gate whose required content defeats the artifact's purpose is not a gate, it's a trap. Reports 3+12.
- **MF5 — Liveness fix shape.** Settle step (wait for apex resolution before first probe) vs extend propagation record vs bigger retry ceiling. Recommend the settle step: the apex record genuinely does not exist at gate time, so the gate should not attest it; the settle step also removes the self-poisoning probe. Report 8.
- **MF6 — Provenance baseline authority.** Record the freshness baseline in the ledger vs derive from committed history vs explicit re-baseline transition. Recommend the ledger: it is already the state authority, it is writable by the phase that produces the artifact, and a re-baseline becomes a phase-log entry — durable and distinguishable. Report 1.
- **MF7 — Operator DS ownership.** Ship a framework default vs required operator-supplied input vs bootstrap step. Recommend required input verified at dispatch: the DS is operator-specific, auto-generating it fabricates identity, and input-resolution failure beats a preflight HALT. Report 11.
- **MF8 — Config-schema pivot handling.** Auto-migrate vs boundary gate. Recommend the boundary gate: `entity_intake` is operator-supplied identity data the framework must not fabricate, so migration halts anyway; a load-time `version == const ⇒ validates` assertion catches every other case earlier. Report 10.
- **MF9 — Contract graph.** Derived from actual artifact reads/writes vs authored with a coverage check. Recommend derived: the authored graph already failed once, and a derived graph diffed against declared rows turns the adjacency assumption into a mechanical check. Report 12.
- **MF10 — Env-supplied build inputs.** New `type: env` input class vs convention (document `SITE` as required string input). Recommend the input class: a convention is unverifiable; the handoff schema is exactly where "required but supplied by environment" belongs. Report 1.

## 3. Practitioner questions and pitfalls

- **Q1** The audit reads `siteRoot/dist` while build writes `siteRoot/07-build/dist` — is the anonymizer's in-place mutation the reason the audit's path works today (anonymizer writes back to `07-build/dist`, and the audit's `siteRoot/dist` is a fixture-only path)? Confirm which path the audit sees in a real run before scoping the location fix.
- **Q2** `dev-cf-pages-deploy` is the satellite deploy skill; `dev-cf-workers-deploy` is the git-connected lane in report 4. Are both lanes live for satellite, or is workers-deploy national-brand only? The repo-shape fix and the satellite preflight fixes may land in different skills.
- **Q3** The intake says the hash was "aligned in-tree" but the two implementations still diverge on identical input (verified). Was the alignment reverted, or applied to a different pair? Check git log on `dist-tree-hash.ts` before assuming the mismatch is the only defect.
- **Q4** `liveness_check_required` is declared but unread — wire it or remove it? Wiring it gives operators a documented escape; removing it keeps the gate mandatory. Operator decision.
- **P1** Reports 3, 5, 6, 7, 9, 12 share one root: the satellite ledger is not the single source of truth for location or state. Splitting them into six independent fixes reproduces the defect — the next skipped-phase dependency fails the same way. Group by contract, not by symptom.
- **P2** `hook-ergonomics/runner-paths` owns `resolveRepoPathField`/`workspace-artifact-root` dedup — the satellite location fix must consume that shared resolver, not build a third one. Sequence after it.
- **P3** Every fixture that encodes the consumer's belief (deploy fixture self-writes the hash, audit fixture writes `siteRoot/dist`) must be rebuilt from the producer side or the fixes ship untested.
- **P4** `preflight/index.ts:76-77` `wrangler whoami --json` — the intake notes a vendor-CLI flag defect as excluded; verify the flag exists on the pinned Wrangler version before the preflight leaf closes.
- **P5** The `file://` Lighthouse transport (report 2's sibling `audit-render-transport`) is a separate seeded issue; co-plan but do not merge — the teardown fix and the transport fix touch the same `commandOutput` call site.
- **P6** `admin-schema-sync` covers `.claude/schemas/` only; workspace schemas (`satellite-network-config.schema.json`) are outside its range — the migration gate must name its own surface.

## 4. Proposed destination and split

**Issue 1 — satellite ledger contract** (workspace schema + ledger helper + all consumers)
- L1: location authority — `artifact_root` schema pattern, ledger writer, `gather-network-state` raw join, deploy `07-build/dist` read, audit `siteRoot/dist` read; one shared expansion rule (MF1).
- L2: state authority — per-site advance functions in `satellite-ledger.ts`, producer phases write `built`/`audited`/`domain_ready`, deploy preflight accepts the lifecycle range, transition allowlist derived from schema enum (MF2).
- L3: republish lane — `deploy_mode: "update"`, `live -> publishing` edge, `event_type: "republish"`, force-reset allowlist reconciliation, decommission connector wiring (MF3).

**Issue 2 — deploy preflight gates** (`dev-cf-pages-deploy`)
- L1: hash contract — one shared `treeHash` library, producer-side fixtures, fail-closed on missing recorded hash (MF6 baseline in ledger).
- L2: headers gate — remove or re-scope `MISSING_HEADERS_NOINDEX_RULE` (MF4).
- L3: liveness — settle step, configurable attempts, `liveness_check_required` wired or removed, distinguishable verification-vs-publish failure artifacts (MF5).

**Issue 3 — domain acquisition topology** (`dev-cf-domain-purchase`)
- L1: adoption route — verify zone presence/active/account/delegation, emit `operator-supplied` + `existing` artifacts, no spend gate.
- L2: state diagnostic — `LEDGER_STATE_NOT_BUILT` renamed to a phase-contract disagreement code.

**Issue 4 — artifact provenance** (`dev-build-astro` + `dev-anonymize-dom` + `dev-cf-pages-deploy`)
- L1: reproducibility gate — rebuild-and-compare in scratch, structured divergence report, reachable before deploy.
- L2: env-input class — `type: env` in handoff schema, `SITE` declared required, placeholder fallback becomes a halt (MF10).
- L3: enrichment record — sanctioned surface for post-build artifact mutation.

**Issue 5 — workers-deploy repo shape** (`dev-cf-workers-deploy`)
- L1: `repo_subdirectory` input, build-root math split from Cloudflare root-directory descriptor, `deploy.yaml` carries it, bring-up wires subfolder triggers.

**Issue 6 — audit transport** (`test-audit-satellite-network`)
- L1: `--disable-crash-reporter` canonical flag + teardown-vs-measurement exit-code split (co-plan with `audit-render-transport`).

**Issue 7 — config-schema migration** (`admin-schema-sync`/`admin-apply-framework-update` + workspace schema)
- L1: boundary gate — `_schema_version == const ⇒ validates` at config load; migration step or per-config halt instruction on version bump (MF8).

**Issue 8 — operator DS provisioning** (`cast-satellite-status-report`)
- L1: `operator_ds_root` as required verified input or shipped default (MF7).

**Issue 9 — contract-graph coverage** (blueprint format + `meta-create-blueprint`)
- L1: derived dependency graph diffed against declared `## Phase Contracts` rows; non-adjacent producer/consumer pairs reported as undeclared (MF9).

**Sequencing:** Issue 1 is the root — land it first; Issues 2, 3, 4 consume its contracts. Issue 2 L1 depends on `hook-ergonomics/runner-paths` for the shared resolver. Issue 9 is the meta-fix that prevents the next skipped-phase dependency; it can run in parallel but should gate the others' acceptance.
