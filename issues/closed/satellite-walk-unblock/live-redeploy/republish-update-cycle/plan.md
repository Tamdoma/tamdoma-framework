# Plan: republish-update-cycle

Serial-solo: the one wave below holds a single unit, so implement-issue's serial rule applies and A implements the plan itself, no workers.

## Decisions

- **D1 — republish writes a cycle entry, not `built`.** `republishSite` (`admin-satellite-republish/scripts/republish.ts`) keeps the site `live`. It reads the last update cycle inside one `updateNetworkLedger` mutate. If the site's entry in the last cycle is `open`, it returns unchanged with an `already-open` outcome and writes nothing (no cycle, no phase-log row, no ledger write). If that entry is `deployed` or `discarded` while the cycle still has open sites, it halts `REPUBLISH_CYCLE_BUSY` naming the cycle id and its open site ids. Otherwise it appends the site to the open cycle with `addOpenCycleSite`, or opens a new cycle with `openUpdateCycle`, and appends the `republish` phase-log entry in the same mutate. Entry-state is checked inside the lock, so a second republish racing the first halts `UPDATE_CYCLE_SITE_EXISTS` rather than duplicating.
- **D2 — cycle id.** A republish-opened cycle uses `republish-${crypto.randomUUID()}`; schema requires only non-empty `cycle_id`. Drip commits use `run_id`; the distinct prefix marks the opener.
- **D3 — baseline is the deployed snapshot, checked against the deploy record.** The entry is the `CycleSite` baseline variant: `baseline_revision = snapshot.meta.revision`, `baseline_dist_tree_hash = snapshot.meta.dist_tree_hash`, from `currentSnapshot` (`lib/deployed-snapshot.ts`), reused by import, not copied — resolves the design's open-for-plan. `snapshot === null` halts `REPUBLISH_BASELINE_MISSING` naming the site. The snapshot's `dist_tree_hash` must equal the last completed `09-deploy` `output_hash` in `phase_log`; otherwise `REPUBLISH_BASELINE_MISMATCH` naming site and both values (deploy hash absent counts as mismatch). Unlike drip `baselineFor` (`run-drip-cadence.ts:204-214`) the live `07-build/dist` hash is **not** compared — the operator may already have rebuilt.
- **D4 — republish suggestions digest.** `suggestions_sha256 = sha256(stableJsonForHash({ republish: site_id, baseline_revision }))` (sha256 + stableJsonForHash from `hooks/infrastructure/hash-canonical.ts`). It cannot equal `sha256(stableJsonForHash(proposalSite))` over `readRecordedDilutorFits`'s stored `ProposalSite` (`link-allocator.ts:199-204`), whose required proposal fields never coincide with the two-key republish object, so a drip `drip-proposal.json` listing the site refuses `PROPOSAL_BINDING_MISMATCH` while the entry is open. A redeploy never re-enters network-plan, so no reader consumes the digest on this path; it exists only to keep the binding refusal correct.
- **D5 — open-for-plan answer: no consumer requires ideas on an open entry.** `effectiveIdeas` returns `[]` for an idea-less entry; `resolveSiteIdeas` emits no decisions; `emittedIdeas`/`appendedPages`/`collectSwaps` (`site-draws.ts:293-340,853-870`, `network-plan.ts:560,950`) all produce empty results — safe. `affectedSites`/`openCycleSite`/`cycleBaseline` handle any entry shape; preflight live-acceptance (`preflight/index.ts:131-136`) and run-network's live branch (`run-network.ts:186-199`) key on entry presence, not ideas. `discard-update` treats the entry as discardable (baseline restore, artifact reset) — a working cancel path. `run-drip-cadence` refuses with `UPDATE_CYCLE_OPEN` while a republish cycle is open (in-lock `openUpdateCycle` shares the same halt) — standing behavior, recorded as a limitation: an open republish cycle blocks drip runs until the redeploy closes it.
- **D6 — deploy-dir rename only after upload began.** `deploy-core.ts:591` renames `09-deploy/` only when a mutating wrangler call was attempted: `run.wrangler.invocations.some(call => call.args[0] === 'deploy' || (call.args[0] === 'versions' && call.args[1] === 'upload'))`, replacing the `run.pending === null` guard. Before any upload, preflight/early halts leave `09-deploy/`, its `deploy_error.json`, and the ledger `deploy_log` path in place. In network mode `run.pending !== null` already protects post-pending halts; post-finish halts keep renaming as today. `LIVENESS_SKIPPED` stays exempt.
- **D7 — refusal wording.** `SATELLITE_REPUBLISH_REFUSED` for non-live drops the stale `[state -> built]` target: `HALT: SATELLITE_REPUBLISH_REFUSED: [${current_state}] network_id=... site_id=...`. Frozen 0.3.0 refusal order and code unchanged.
- **D8 — docs.** Update the four surfaces that say republish returns a site to `built`: `admin-satellite-republish/SKILL.md` (description + process step), `satellite-network/runbook.md` (`/satellite-republish` row, Resume sentence, plus a `REPUBLISH_CYCLE_BUSY`/`REPUBLISH_BASELINE_MISSING` note), `satellite-network/README.md` `republish` row, `admin-satellite-help/SKILL.md` `republish` row. `write-satellite-publish-cadence/kit/quickref.md:46` keeps `UPDATE_BASELINE_*` meaning but drops "republish" from its recovery advice — republish now requires a snapshot, so the recovery for a missing baseline is the `run-network` `republishMissingSnapshot` rerun.

## Read-first paths

- `.claude/skills/admin-satellite-republish/scripts/republish.ts` — owned writer
- `.claude/skills/admin-satellite-republish/SKILL.md` — owned doc
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `affectedSites`, `openCycleSite`, `openUpdateCycle`, `addOpenCycleSite`, `cycleBaseline`, `CycleSite`/`UpdateCycle` shapes, `UPDATE_CYCLE_OPEN`/`UPDATE_CYCLE_SITE_EXISTS` semantics
- `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts` — `currentSnapshot`, `SnapshotMeta`
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `updateNetworkLedger` (locks, schema-validates), `PhaseLogEntry`
- `.claude/hooks/infrastructure/hash-canonical.ts` — `sha256`, `stableJsonForHash`
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` — rename at `:358-366`, guard at `:591`, versions pipeline `:273-292`, `writeDeployPending` `:400-404`
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts:127-136` — live-with-open-cycle acceptance
- `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts:59-61,199-215` — live branch, `lastCompletedDeployHash`
- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts:196-215` — drip `baselineFor` (the *not*-copied shape) and `openCycleId`
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts:190-208` — `readRecordedDilutorFits` binding the digest
- `.claude/hooks/tests/republish.test.ts` — existing republish boundary tests (fixture under `TAMDOMA_TEST_SPEC_ROOT`)
- `.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` + `_helpers/network-fixture.ts` — offline wrangler seam (`installOfflineCloudflare`, `runNetworkDeploy`)
- `.claude/workspaces/seo/satellite-network/{runbook.md,README.md}`, `.claude/skills/admin-satellite-help/SKILL.md`, `.claude/skills/write-satellite-publish-cadence/kit/quickref.md` — doc surfaces
- `learnings/LESSONS.md` — no reusable lesson applies

## Interfaces

- `republishSite(networkId, siteId, nowIso?): Promise<{ outcome: 'republished'; cycle_id: string } | { outcome: 'already_open'; cycle_id: string }>` — was `Promise<void>`; CLI prints `republished <id> -> update cycle <cycle>` or `republish <id>: already open in update cycle <cycle>` and still exits 0 in both cases.
- `currentSnapshot(networkId, siteId)` — imported from `lib/deployed-snapshot.ts`.
- `openUpdateCycle`, `addOpenCycleSite` — imported from `lib/update-cycle.ts`; entry-state checks run in the same `updateNetworkLedger` mutate.
- New halt codes: `REPUBLISH_CYCLE_BUSY`, `REPUBLISH_BASELINE_MISSING`, `REPUBLISH_BASELINE_MISMATCH`. All are `HALT: <code>: <detail>` errors.

## File/criterion checklist — wave 1 (one unit; serial-solo)

Owns: `.claude/skills/admin-satellite-republish/{scripts/republish.ts,SKILL.md}`, `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` (rename guard only), `.claude/hooks/tests/republish.test.ts`, `.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` (append cases), doc surfaces in D8. Shared test resource: none (tmp fixtures only). Depends on: nothing.

| # | Done-criterion | Proof: real boundary, before→after, failure caught | Command | Size | Rerun trigger |
|---|---|---|---|---|---|
| C1 | Republish on a no-cycle ledger keeps site `live`, adds one open cycle holding the site's deployed baseline (revision + dist hash), `affectedSites` → exactly that site | republish.ts over seeded spec-root ledger; live+no-cycles → live+open entry; a `built` write or missing/wrong baseline fails | `bun test --isolate --timeout=30000 ./.claude/hooks/tests/republish.test.ts` | seconds | republish.ts, update-cycle.ts, fixture |
| C2 | Second live site joins the same cycle; site whose entry is already open → no-op + "already open" print | republish.ts + CLI; cycle with open site-1 → site-2 appended, site-1 unchanged; a new cycle or duplicated entry fails | same as C1 | seconds | republish.ts |
| C3 | Open last cycle holding deployed/discarded entry for the site → `REPUBLISH_CYCLE_BUSY` naming cycle + open sites, nothing written | republish.ts; ledger byte-identical after halt | same as C1 | seconds | republish.ts, update-cycle.ts |
| C4 | Rebuilt-dist republish still records the deployed snapshot baseline; live with no snapshot → `REPUBLISH_BASELINE_MISSING` naming site | republish.ts + seeded deployed snapshot; snapshot≠dist accepted, absent snapshot refused; a dist-equality check or unchecked baseline fails | same as C1 | seconds | republish.ts, deployed-snapshot.ts |
| C5 | Closed last cycle → republish opens a new cycle; `affectedSites` → the site | republish.ts; closed-cycle ledger → second cycle appended | same as C1 | seconds | republish.ts |
| C6 | `run-network.ts` on a republished site with changed dist passes preflight (no `LEDGER_STATE_CONTRACT_VIOLATION`), takes the live open-cycle deploy branch, entry → `deployed` | real `run-network.ts` child over `setupNetwork` + real `republishSite` + offline wrangler; live+open entry → upload→deploy→close; the versions-upload/activate invocation pair proves the live branch; preflight refusal or missing close fails | `bun test --isolate --timeout=60000 ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` | minutes | run-network.ts, preflight, deploy-core, republish.ts |
| C7 | Deploy halting in preflight before any upload leaves `09-deploy/` and the ledger `deploy_log` path in place | deploy-core.ts catch path via real `run-network.ts`, preflight `STALE_BUILD_DETECTED`; dir renamed today → test red | same as C6 | minutes | deploy-core.ts |
| C8 | Republish still refuses non-live and 0.3.0 | existing tests, unchanged | same as C1 | seconds | republish.ts |

Doc checklist (one line each): `admin-satellite-republish/SKILL.md` — description and step 3; `satellite-network/runbook.md` — republish row + Resume sentence + new codes; `satellite-network/README.md` — republish row; `admin-satellite-help/SKILL.md` — republish row; `write-satellite-publish-cadence/kit/quickref.md` — `UPDATE_BASELINE_*` recovery advice. No other agent or human doc names republish's old write.

## Condition checks per decision (pre-test review)

- **D1** can break: *site stays live* — a retained `writeSiteState('built')` would fail C1's state assertion; *already-open changes nothing* — writing the phase log or re-checking `openUpdateCycle` before the entry check would fail C2's ledger-unchanged assertion; *busy changes nothing* — ordering the write before the busy check fails C3. Cases: `already-open` asserts byte-identical ledger; `busy` asserts byte-identical ledger. Shown red by absence: today's republish has no cycle path at all.
- **D2** has no criterion condition it can reach (id is opaque to every check); uniqueness is structural (`randomUUID`).
- **D3** can break: *baseline must be the deployed snapshot* — hashing live dist instead fails C1's baseline assertions and C4's rebuilt-dist case; *must equal last completed 09-deploy output_hash* — reading `input_hash` or skipping the comparison fails the mismatch case; *snapshot missing must halt* — an `?? null` baseline variant fails C4's MISSING case; *live dist not required* — copying drip `baselineFor` wholesale fails C4's rebuilt-dist case. Cases: mismatched snapshot-vs-deploy-hash fixture asserts `REPUBLISH_BASELINE_MISMATCH`; no-snapshot fixture asserts `REPUBLISH_BASELINE_MISSING`.
- **D4** can break: *digest must not match a drip proposal entry* — hashing a `ProposalSite`-shaped object would collide with `readRecordedDilutorFits`. Case: C1 asserts `suggestions_sha256 === sha256(stableJsonForHash({ republish: site_id, baseline_revision }))` and `!== sha256(stableJsonForHash(minimalProposalSite))`.
- **D5** has no writable decision; the consumer trace above is its evidence (no assumption found).
- **D6** can break: *pre-upload halt leaves dir in place* — a guard on `run.pending === null` (today) or on `error.phase` strings that miss wrangler phases fails C7; *post-upload behavior must keep renaming for per-site* — dropping the rename entirely is untested surface, so the marker keys on the invocation list that both modes populate. Case: C7's STALE_BUILD fixture asserts `09-deploy/` + `deploy_log` path survive; traced: post-upload network halts never reach the rename (`pending !== null`), per-site post-deploy halts keep `deploy`-invocation truth.
- **D7** can break: *non-live still refused* — reordering the state check after cycle writes fails C8's unchanged-ledger assertion; refusal order (0.3.0 before state) is preserved by keeping the existing checks first. Existing C8 tests stand.
- **D8** has no runtime condition; the checklist enumerates the stale claims.

## Red runs at planning

`check republish-tests: 1 implementation/check-republish-tests-1793516251654-885181.log` — 8 fail / 5 pass:

- `republishSite keeps a live site live and opens a cycle entry at the deployed baseline` — `expect(result.outcome).toBe('republished')` on a `void` return; today's write sets `built`, never a cycle. (C1)
- `republishSite joins the open cycle and reports already-open for a held entry` — same missing cycle write. (C2)
- `republishSite halts REPUBLISH_CYCLE_BUSY ...` — `expect(message.includes('REPUBLISH_CYCLE_BUSY'))` got the state-refusal only. (C3)
- `republishSite records the deployed snapshot baseline ...` — no `REPUBLISH_BASELINE_MISSING`/`_MISMATCH` path exists. (C4)
- `republishSite opens a new cycle when the last cycle is fully closed` — no cycle write. (C5)
- `republish CLI opens the update cycle` / `prints already-open` — CLI exits non-zero (`SATELLITE_REPUBLISH_REFUSED: [built -> built]` on the second run) and never prints either line. (C1, C2)
- `republished site deploys back to live through the live cycle branch` — `LEDGER_ILLEGAL_TRANSITION: built -> deploying` after today's `built` write. (deploy-chain companion)
- Refusals (non-live, 0.3.0, unknown site, MISSING_CONFIRM) stay green unchanged. (C8)

`check redeploy-reconcile-tests: 1 implementation/check-redeploy-reconcile-tests-1793516342284-919174.log` — 2 fail / 22 pass:

- `republished live site with changed dist deploys through the live cycle branch` — `republished.outcome` is `undefined`; `republishSite` returns `void` and never writes a cycle. (C6)
- `preflight failure keeps 09-deploy and the recorded deploy log path in place` — `existsSync(09-deploy)` is `false`: `renameTerminalDeployDir` fires on `run.pending === null` after the `STALE_BUILD_DETECTED` preflight halt, before any upload. (C7)

## Limitation

An open republish cycle blocks drip `--apply` runs with `UPDATE_CYCLE_OPEN` until the redeploy closes the entry, and blocks a second cycle from opening — intended serialization, same as drip's own open cycle.
