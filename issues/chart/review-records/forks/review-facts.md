# Review facts: envelope home, halt scope, account source, test wiring

## Question

Q1. Envelope home: with the writer always writing `<network_root>/08-review/repairs.json` through one exported function, how does `advance-phase.ts` (which scans `gate-repairs.ts` `gateReceiptDirs(handoff)` and binds by `gate_handoff_id`) find it when the gate handoff has no `report_dir` or `run_dir`, and what happens to the other copies of the path (`gather-network-state.ts`, the design acceptance literal, `discard-update.ts`, `satellite-trial-ledger.ts` `gateRunDirOf`)?

Q2. Halt scope on STATUS: `network-plan.ts` logs a `site_id: null` completion on every run, including a targeted rerun of a subset of sites, and per-site failures; `render-sites.ts` logs pre-pass failures that do not halt a site and expects STATUS to show them; the ledger sets `halt_reason` only when a site moves to `halted`. What decides whether STATUS shows a site as halted, and with which next action?

Q3. Account source on STATUS: which entry point of `dev-cf-domain-purchase/libraries/purchase-approval.ts` does STATUS call (`assignedHostingAccounts` over which sites and order, or `purchaseApprovalFor`), what does the page show for a site that needs no purchase, for a deployed site (the deploy log writes `cf_hosting_label` and `_deployment_id`, STATUS reads `cf_account_label` and `deployment_id`), and when the pool is empty (the resolver throws)?

Q4. Test wiring: `satellite-review-records.test.ts` runs in no `package.json` script, which is why #611 went unseen for three weeks. Does the records-tests leaf add it to an existing run list (a change to what blocks at merge, signpost 4a, needs row N4), add a kind-parity test, or neither?

### Carries

- Locks: forks/map-locks.md Taken (all four).
- Signposts (forks/signposts.md Taken): 1a, 3a, 4a, 6a, 7a. Needs row N4 is pending; the operator decides every change to what blocks.
- Split: #616 moved to issues/chart/photo-verdict; this chart has leaves records-tests (#611), envelope-one-path (#589, #610), status-facts (#614, #615).
- Operator instruction, 2026-11-12, whole session: "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."
- Related: issues/chart/domain-lane (open, handed later this session) may change `purchase-approval.ts`; issues/chart/dispatch-contract (open) fills handoff outputs from the registry (#594).

## Findings

Merged notes: slots/review-facts-merged.md (A,B,C,D), from slots/review-facts-A/B/C/D.md. Rebuttals and two final-shape checks: slots/ (rebuttal and final-check briefs and returns). Final shape: slots/review-facts-final-shape.md (corr, corr2, corr3 applied; the last check found no remaining mechanism defect).

- F1 (Q1) Today's `gateReceiptDirs` on a blueprint-shaped handoff with no report_dir or run_dir returns `<network>/_variant-review`, `<network>`, `<log-dir>/<id>`, never `<network>/08-review` (B). #589's network found its file only because its `deliverable_dir` happened to be `08-review` (A,B,C,D).
- F2 (Q1) `resolve-gate.ts` reads the fixed path with no id binding, so a stale envelope after a halted rerun could be approved unless the writer removes it at run start (D).
- F3 (Q1) The `gate-repairs.ts run-dir` CLI and the orchestrator repair loop call `gateRunDir` (D). `satellite-trial-ledger.ts` `gateRunDirOf` copies the chain a third time (B,D).
- F4 (Q2) `network-plan.ts` and `render-sites.ts` write one `site_id: null` completion per run whatever the subset, and per-site failures (A,B,C,D). STATUS never reads `halt_reason`, and operator rejection writes no phase_log failure (C,D).
- F5 (Q3) `assignedHostingAccounts` is order- and set-dependent (round robin counts earlier picks), so only the same site list in the same order gives approval's pairs (A,B,C,D). `purchaseApprovalFor` needs a gate handoff id and stamps a time, so STATUS calling it would fake an approval (B,C,D).
- F6 (Q4) 11 of 16 `*.test.ts` files under `skills/_shared/libraries/` run in no script (D).

### Proof P-nid: the gate handoff carries `inputs.network_id`

- Command: `bun <scratchpad>/probe-nid.ts`, calling `handoff-resolver.ts` `draft({skillName: 'test-audit-satellite-network', mode: 'blueprint', blueprint: 'seo/satellite-network-v2', phase: 'network-review-verify', workspace: 'seo', blueprintPhases: parseBlueprintPhases('seo/satellite-network-v2'), blueprintBindings: {network_id: 'probe-net'}})`.
- Identity: local repo read, no credentials. Version: framework HEAD 25b9ba5ad3, bun 1.4.4. Date: 2026-11-12.
- Observed: route `rendered-review-verify`, receiving manifest from `phases/rendered-review-verify.md`, `inputs.network_id = "probe-net"` with source `blueprint_binding`. A run with no binding left the key out and the report `MISSING` (status MISSING, so dispatch is refused before the gate runs).
- Cleanup: none needed (pure function, scratch script deleted at handoff).
- Limits: proves the resolver path only. It does not prove every gate handoff is built through the resolver: the replay and fixture scripts hand-build theirs, which is why the shape adds `inputs.network_id` to them. A consumer batch handoff (new-beauty `rendered-review-r7-b2.json`) lacks the key because the batch route does not declare it, which does not affect the gate route.

### Charting proofs for the leaves (A, 2026-11-12, framework 25b9ba5ad3, bun 1.4.4, local repo, no identity, no cleanup needed beyond harness temp roots)

- R1: `bun test ./.claude/skills/_shared/libraries/satellite-review-records.test.ts` gives 19 pass, 23 fail, exit 1 (schema additional-property errors from the base fixture's `p2`, unknown kind `assignment`). Limits: does not say which deleted case guards a live behavior.
- B1: `bun run test:audit-satellite-network` passes (fixtures, then 123 tests across 12 files, 0 fail); `bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts` 30 pass; `bun test ./.claude/hooks/tests/resolve-gate.test.ts` 22 pass; `bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts` 125 pass. Limits: today's fixtures set `report_dir`; none covers a halted rerun after an accepted round.
- B2: `bun run test:cast-satellite-status-report` all PASS; `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` 106 pass; `bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` 20 pass; `bun run test:cf-domain-purchase:unit` 32 pass. Limits: the plan and render tests pin one null completion and change with the producers.
- B3: `dev-cf-pages-deploy/data/deploy-log.schema.json` requires `cf_hosting_label`, `cf_account_id`, `_deployment_id`, `live_url`; `contracts.ts` `DeployLog` types them (`_deployment_id` nullable). Limits: no real consumer deploy log read.
- B4: `assertValidSatelliteConfig` (satellite-ledger.ts) on `cast-satellite-status-report/test/fixtures/frozen-0-5-0.network-config.json` halts `SATELLITE_CONFIG_INVALID` ((root) must NOT have additional properties), so STATUS must not adopt the strict reader. Limits: fixture, not a consumer file.
- B5: `bun run test:satellite-update-discard` 50 pass; `bun test ./.claude/hooks/tests/satellite-trial-ledger.test.ts` 15 pass; `bun test ./.claude/hooks/tests/satellite-review-spine.test.ts` 3 pass. Limits: no rendered-review envelope case in the trial ledger tests.
- D, read-only `gh api`, 2026-11-12: `new-beauty-st-johns-fl-2026-11/site-1/09-deploy/deploy_log.json` (schema 1.1.0) holds every key the deploy schema requires and no extra key. Limits: older live networks unread.
- Leaf review (slots/leaf-review-B/C/D.md, briefs leaf-review-brief-*.md): corrections folded into the drafts with slot tags; held: per-leaf `sources` (C,D) kept issue-wide per shapes.md.
- Unrelated red seen: `bun run test:satellite-network-plan` fails one case, `artifact-contracts.test.ts` "the write-network-link-plan copy is gone and no file references its path", because tracked files under `issues/history/leaf-migration/` name the path. Outside this chart; recorded only.

## Taken

A's pick under autopilot, round printed in A's terminal 2026-11-12: 1a 2a 3a 4a. Binding shape: slots/review-facts-final-shape.md, carried whole into the leaves.

- Q1 (1a): `reviewEnvelopePath(networkRoot)` lives in `network-paths.ts`; the writer removes and writes it there and reads the network id from `inputs.network_id` only; `gateReceiptDirs` puts its directory first for `network-review-verify` when `inputs.network_id` is a non-empty string, else adds nothing; readers derive from it. Reason: one derivation per fact (signpost 7a) with no new field, and P-nid shows the binding reaches the gate handoff. Rejected: B's sole-candidate variant (breaks other candidates for no gain once id binding stays), C's `deliverable_dir` declaration (nothing enforces it), D's stamp-named path (adds a field and a reader).
- Q2 (2a): halted when the ledger row is halted or aborted, or the latest covering entry for some phase failed; producers write per-site completions over the sites they covered; a null completion still covers every site for built ledgers. Reason: fix the producer (4a) and fix built networks forward (6a). Rejected: ledger-only halt (C; drops render-sites pre-pass failures logged for STATUS on purpose), null covers every site with no producer fix (D; a subset rerun clears an excluded site's failure), legacy path inference (B; parses machine-local paths). Accepted cost: in a legacy ledger an excluded site's old failure is hidden.
- Q3 (3a): one extracted function in `purchase-approval.ts` that approval, staleness and STATUS call; deploy fields read through the deploy schema and type; named halts caught by code list around the one call. Reason: STATUS shows exactly the pairs approval records. Rejected: calling `purchaseApprovalFor` (fakes an approval), `assignedHostingAccounts` over another site list (can disagree), moving the resolver to `_shared` (no new behavior).
- Q4 (4a): records-tests runs the file as its own leaf proof; wiring is N4's late item, pending, holding no chart. Reason: signpost 4a puts every change to what blocks with the operator.
- Standing dissents: B, C, D wanted the test wiring inside the leaf (Q4). C wants the halt from the ledger row only (Q2). B wanted five leaves (split).
