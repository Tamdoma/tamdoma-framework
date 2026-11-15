# Plan: deployed-dilutor-swap

`predeploy-dilutor-swap.ts <network_id> <failed_url>` repairs live sites: every live citing site gets the same grouped `dilutor_refresh` plan never-deployed sites get, on an open-cycle entry carrying the deployed baseline, through one placement function shared with `republishSite`. Every read-only refusal runs before the first ledger write.

## Decisions

- **D1 (scope of the citing scan).** The swap scans every configured site's sitemap pages/bodies for `failed_url` citations. Deployed citing sites = `liveCiting`. Deployed non-citing sites with no open entry get nothing; deployed sites holding an open entry get only the pending rules.
- **D2 (write order, Q3+C1).** `main` loads `loadSwapContext` once (read-only), scans citing pages on all sites, runs `PREDEPLOY_URL_NOT_BOUND` (the existing form `!alreadyWithdrawn && !ctx.boundUrls.has(url) && citingBySite.size === 0` moves here unchanged, still exempting already-withdrawn URLs so one drained from the bound set reaches reconciliation) and `PREDEPLOY_FIT_PAGE_MISSING` on citing slugs, computes `liveCiting` and runs each through the shared placement check, reading `currentSnapshot` only for sites that lack an open entry. Then the withdrawal write (`appendWithdrawal`, dedupe — the existing pre-context `appendWithdrawal` block moves here so the read pass runs before the first ledger write), then a second `loadSwapContext` (always, for one code path), then pending collection, grouping, the shared selector and exhaustion, then `recordSwapIdeas` — whose locked callback reruns the shared placement check per live citing site (locked recheck, C1).
- **D3 (shared function home, "Open for the plan").** Exported from `.claude/skills/admin-satellite-republish/scripts/republish.ts` as `deployedEntryPlacement(ledger, networkId, siteId, snapshot)`. `republishSite` calls it inside its existing structure and keeps its hash, entry assembly and `republish` phase-log event. `dilutor-opener.ts` already imports across skill folders; this joins republish code to its only contract. Signature returns `{kind:'append'}` | `{kind:'add'}` | `{kind:'open'}` | `{kind:'new', baseline:{revision,dist_tree_hash}}`; it throws the four codes itself.
- **D4 (check order preserved).** Inside the shared function: `SATELLITE_REPUBLISH_REFUSED` (0.3.0, then `current_state !== 'live'`) → `{kind:'append'}` when last-cycle entry is open → `REPUBLISH_BASELINE_MISSING` on null snapshot → `REPUBLISH_BASELINE_MISMATCH` (completed `09-deploy` `output_hash` vs `snapshot.meta.dist_tree_hash`) → `REPUBLISH_CYCLE_BUSY` (closed entry in an open cycle) → placement. Same order republishSite runs today; a snapshot-only site with a closed entry and no completed deploy still gets MISMATCH-before-BUSY.
- **D5 (pending-site sets).** `SwapContext` gains `openEntrySites: ReadonlySet<string>` (site_ids with a `state:'open'` entry in any cycle, from the already-loaded ledger). Caller computes `liveOpen = ctx.deployed ∩ ctx.openEntrySites` and `pendingSites = neverDeployed ∪ liveOpen`, passed to `collectPendingSwapIdeas`, `needsSwapWrite` and `recordSwapIdeas`. Collection iterates `pendingSites` in config order (never-deployed order preserved; live sites interleave deterministically).
- **D6 (live pending rules, C2).** In `collectPendingSwapIdeas`, sites in `pendingSites \ neverDeployed` are live: a `dilutor_refresh` carrying `slugs` is mutable iff `resolveDilutorEntry` finds no valid recorded choice (same as never-deployed); a `dilutor_refresh` without `slugs` is always `fixed` (its subtracted list keeps excluding and reserving; never re-shared).
- **D7 (drain scope, C2/C6).** `recordSwapIdeas`' drain loop (all open entries today) is gated by `pendingSites`: only open entries whose site is in the set drain — the swap's set includes live open entries, rebalance's does not. `needsSwapWrite`'s taint scan is gated the same way so rebalance cannot be pushed into a write by a live entry's tainted idea. Rebalance passes `pendingSites = new Set(ctx.neverDeployed)` — live entries byte-identical. `collectPendingSwapIdeas` (neverDeployed today) iterates `pendingSites`.
- **D8 (unreplanned + cadence mark).** `DrainedIdea` (update-cycle.ts) gains `slugs?: string[]` captured from the idea. `receipt.unreplanned` (neverDeployed-scoped today) = drained-to-empty pendings on `pendingSites` minus replanned pairs (same `replannedPairs` rule as today), each entry gaining `cadence: boolean` = `entry.slugs === undefined && ctx.deployed.has(site_id)`. The swap caller halts `PREDEPLOY_NO_CANDIDATES` only over non-cadence entries; cadence entries land in the receipt as "a cadence idea left without candidates" and exit 0 stands.
- **D9 (receipt shape, C2/C7).** `SwapIdeaReceipt` gains `affected_sites: string[]` (computed from the post-write ledger; `affectedSites(next, ctx.config)`). Swap prints `{...receipt, withdrawn_url: <url>, withdrawal_effect: 'permanent network-wide', affected_sites}`. `not_covered` = never-deployed sites lacking an open entry in the last cycle (existing push kept) — swap passes `notCovered: []`; rebalance keeps its over-cap deployed-carrier seed. The no-write early return prints the same shape off the reloaded ledger with `written:false`, empty `ideas`/`drained`/`reshared`/`unreplanned`.
- **D10 (verify remedy).** `verify-network.ts` deployed withdrawn rows name `run predeploy-dilutor-swap.ts <network_id> <url>` in the halt text and the `dilutor_withdrawn` log line; the ternary and 'publish cadence' text go.
- **D11 (snapshot reads).** Pre-write, `currentSnapshot` is read only for live citing sites where `openCycleSite(ctx0.ledger, siteId) === null`; the captured map `{meta, tree_root}|null` is passed into `recordSwapIdeas` for the locked recheck (sync callback cannot await).
- **D12 (docs).** Header comment of `predeploy-dilutor-swap.ts` rewritten (live coverage, permanent network-wide withdrawal, read-only refusals before the write). `runbook.md`: `predeploy_dilutor_swap` paragraph rewritten (live sites + resume order `/satellite-republish` every live upgrade target → swap → `--at content-review` → rerun upgrade); `verify-network` paragraph names the command for deployed rows. `check-dilutor-liveness.md` halt bullet names the command for live networks and the same order. `rebalance_dilutors` paragraph unchanged (rebalance stays never-deployed). README line on `withdrawn_dilutors` still accurate — no edit.
- **D13 (live mutable exhaustion path, note for review).** A live `slugs` pending drained toward empty is mutable and exhausts through the pre-write selector halt (`PREDEPLOY_NO_CANDIDATES` naming it, withdrawal persisted, drains not persisted) — the same end a never-deployed mutable reaches today. Design C1's "reported in `unreplanned` and halts" is read as naming the two halt endpoints; the post-write `unreplanned` halt is reachable for fixed pendings (valid choice on the post-subtraction list) whose drains do persist. Flagged for B.
- **D14 (fixtures).** Tests produce ledgers via the real `republishSite` and swap `main` in-process (runMain binding). `publishSnapshot` seeds snapshot pairs; deploy `phase_log` rows get matching `output_hash`. Pending ideas that no in-repo producer emits on live entries (extra pendings, `slugs`-less cadence ideas, fixed-choice setups) are seeded onto producer-created entries via `updateNetworkLedger`/`updateOpenSite` — entries themselves are never hand-built. Closed-state entries for the BUSY arm are seeded the same way.

## Read-first paths

- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` — main ordering.
- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` — loadSwapContext, collectPendingSwapIdeas, needsSwapWrite, recordSwapIdeas, SwapIdeaReceipt.
- `.claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts` — second caller.
- `.claude/skills/admin-satellite-republish/scripts/republish.ts` — republishSite; shared function home.
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — CycleSite variants, drainPendingIdeaUrls, openCycleSite, affectedSites, appendCycleIdeas, openUpdateCycle, addOpenCycleSite, setIdeaCandidates.
- `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts` — currentSnapshot, publishSnapshot, SnapshotMeta.
- `.claude/workspaces/seo/satellite-network/lib/deployed-set.ts` — deployedSiteIds.
- `.claude/skills/write-satellite-content/scripts/update-units.ts` — resolveDilutorEntry/isValidChoiceFile.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (lines ~2747-2880) — withdrawn remedy text.
- `.claude/workspaces/seo/satellite-network/runbook.md` lines 47-51 — paragraphs to rewrite.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md` — Halt Conditions.
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` lines 136-141 — live redeploy acceptance inputs.
- Tests: `test/predeploy-dilutor-swap.test.ts`, `test/rebalance-dilutors.test.ts`, `test/prepare-briefs.test.ts` (fixtures writeSite/writePools/writePage/writeWeaveManifest), `test/verify-network.test.ts` (withdrawn link halt describe), `.claude/hooks/tests/republish.test.ts`.

## Interfaces

```ts
// republish.ts (new export)
export function deployedEntryPlacement(
  ledger: NetworkLedger, networkId: string, siteId: string,
  snapshot: { meta: SnapshotMeta; tree_root: string } | null
): { kind: 'append' } | { kind: 'add' } | { kind: 'open' } |
    { kind: 'new'; baseline: { revision: string; dist_tree_hash: string } };

// dilutor-opener.ts
interface SwapContext { ...; openEntrySites: ReadonlySet<string> }
collectPendingSwapIdeas(ctx, citingPagesFor, pendingSites: ReadonlySet<string>): PendingSwapPlan
needsSwapWrite(ctx, ideas, selected, pendingSites: ReadonlySet<string>): boolean
recordSwapIdeas(ctx, opts: {
  cycleName: string; suggestionsHash: string; notCovered: string[];
  pendingSites: ReadonlySet<string>;
  liveSnapshots?: ReadonlyMap<string, { meta: SnapshotMeta; tree_root: string } | null>; // liveCiting
  rewrites?: ReshareRewrite[];
  ideasFor: (siteId: string, current: NetworkLedger) => UpdateIdea[];
}): Promise<SwapIdeaReceipt>
interface SwapIdeaReceipt { ...; affected_sites: string[]; unreplanned: {.., cadence: boolean}[] }
// update-cycle.ts
interface DrainedIdea { idea_id; replace_url; lost; remaining; slugs?: string[] }
```

Inside `recordSwapIdeas`' mutate callback, before rewrites/appends: for each `liveCiting` site, `deployedEntryPlacement(current, networkId, siteId, liveSnapshots.get(siteId) ?? null)` — throws to veto (C1 locked recheck). Placement: `append` → appendCycleIdeas only; `add` → addOpenCycleSite with a deployed-baseline row (ideas `[]`, caller's `suggestionsHash`); `open`/`new` → new-cycle row (create mode only).

## Units and waves

- **W1** (parallel, disjoint paths):
  - **U1**: `republish.ts` — extract `deployedEntryPlacement`; republishSite delegates. Runs: `bun test ./.claude/hooks/tests/republish.test.ts`.
  - **U3**: `verify-network.ts` — remedy text (2 emit sites + comments). Runs: `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "deployed"`.
- **W2** (depends on U1):
  - **U2**: `dilutor-opener.ts`, `update-cycle.ts` (DrainedIdea.slugs), `predeploy-dilutor-swap.ts` (order + header), `rebalance-dilutors.ts` (new args, empty live sets), `runbook.md`, `check-dilutor-liveness.md`. Runs: `bun test ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts`, `bun test ./.claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts`, `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t "deployed"`.

Docs affected: `runbook.md`, `check-dilutor-liveness.md`, the `predeploy-dilutor-swap.ts` header comment, `verify-network.ts` remedy text. No SKILL.md or agent doc names this command (checked: grep across `.claude/skills/*/SKILL.md`, `.claude/agents/`, `.claude/workflow/`); `satellite-network/README.md`'s withdrawn_dilutors line stays accurate.

## Criterion observations

Existing coverage kept: never-deployed planning/regressions (whole swap + rebalance suites); republish's own contract (republish.test.ts). Every new case is red at planning: live repair does not exist, and receipts/docs/conditions assert new fields, texts and ordering. Red outputs recorded below per criterion.

### C1 — live citing sites get grouped ideas on deployed-baseline entries; withdrawal once; never-deployed ledger unchanged

Observation: on the 3-live-site fixture (snapshot matching each site's last `09-deploy` output, citing site's dist rebuilt after snapshot), swap run exits 0; `withdrawn_dilutors` has exactly one entry for the URL; the citing site's open entry carries `baseline_revision`/`baseline_dist_tree_hash` from its snapshot and `suggestions_sha256 === sha256('predeploy-dilutor-swap:'+url)`; one `dilutor_refresh` per citing-page group with `slugs`, candidates from the shared selector (cap 3); non-citing live sites have no entry; a rerun is byte-identical.
- Test T1 (`predeploy-dilutor-swap.test.ts`, `describe('live-site swap repair')`).
- Command: `bun test ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts -t 'live citing site'`. Size: seconds. Rerun trigger: any change to main order, context sets, recordSwapIdeas or the shared function.
- Checked conditions: withdrawal-once (decision D2: single appendWithdrawal call, dedupe — case: rerun assert in T1); non-citing-live-no-entry (D1/D5 — case: T1 asserts sites 2-3 absent, temp-violation "add entries for all live sites" would be caught by the assertion); same-ledger-for-never-deployed (D5/D7 preserve set+order — existing suite covers, noted, no new case).
- Red: recorded below.

### C2 — placement (append / add / open / busy), byte-identical on busy

Observation per arm: (a) open entry exists → ideas appended, baseline/hash/earlier ideas byte-kept; (b) open cycle, no entry → deployed row added; (c) last cycle closed → new cycle opened; (d) closed/discarded entry in open cycle → `REPUBLISH_CYCLE_BUSY` naming the cycle, ledger byte-identical including no withdrawal (pre-write check, D2).
- Tests T2 (append incl. republish hash kept + second-URL append), T3 (add to open cycle), T4 (closed cycle → new cycle), T5 (busy + byte-identical).
- Command: `bun test ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts -t 'placement'`. Size: seconds. Rerun trigger: shared function, recordSwapIdeas placement, main order.
- Checked conditions: "keeps its baseline, suggestions_sha256 and earlier ideas" (D3/D4 append arm — case T2; violation "rebuild row" caught by hash assert); "busy leaves ledger byte-identical" (D2 ordering — case T5; a post-write BUSY check would leave the withdrawal and fail the assertion — covered by temp-edit? No: T5 is red naturally today since busy doesn't exist and withdrawal lands; the ordering itself is proven because the check physically precedes the write in main).
- Red: recorded below.

### C3 — read-only refusals leave the ledger byte-identical; already-withdrawn-unbound reconciles; exhaustion leaves only the withdrawal

Observation: each refusal exits nonzero naming its code and the ledger file is byte-identical (no withdrawal): `PREDEPLOY_URL_NOT_BOUND`, `PLAN_FIT_STALE`, `PREDEPLOY_FIT_PAGE_MISSING`, `REPUBLISH_BASELINE_MISSING`, `REPUBLISH_BASELINE_MISMATCH`, `SATELLITE_REPUBLISH_REFUSED` (non-live deployed citer, named). An already-withdrawn URL no longer bound exits 0 and drains a seeded live pending of the URL. Selector exhaustion on a new group leaves exactly the withdrawal (existing coverage). A post-write drained-empty halt keeps withdrawal + persisted drained lists.
- Tests T6a–g (refusal table), T7 (already-withdrawn unbound → drain), T8 (exhaustion regression covered by existing 'criterion 2/4' tests), T9e/T9f (live slugs halt / cadence no-halt, both in the 'drained to empty' describe tests), T10 (post-write drained-empty halt on a live site keeps drains).
- Commands: `bun test ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts -t 'live repair'` (covers the refusal table + T7 inside the describe) and `-t 'drained to empty'`. Size: seconds. Rerun trigger: main order, read-only pass, recordSwapIdeas.
- Checked conditions: ordering (D2: all listed refusals physically precede the write — cases T6a–g; the bound-check exemption is a condition case that needs a temp violation: forcing the bound check to ignore `alreadyWithdrawn` breaks T7's "reaches reconciliation" — recorded below).
- Red: recorded below.

### C4 — pending rules on live open entries

Observation: (a) pending holding the withdrawn URL on a live open entry is drained (persisted, receipt `drained`); (b) `slugs` pending without valid choice re-enters the selector — final list differs from pure subtraction; (c) `slugs` pending with a valid recorded choice (on the post-subtraction list) stays fixed — persisted list equals subtraction and its URLs stay reserved (a competing new idea picks a different URL); (d) `slugs`-less live pending is fixed — subtraction persisted, no rewrite, reservation held, idea never in `reshared`; (e) `slugs` idea drained to no candidate halts `PREDEPLOY_NO_CANDIDATES` naming it; (f) `slugs`-less idea drained to none — receipt `unreplanned` entry carries `cadence:true`, exit 0.
- Tests T9a–f (pendings seeded onto republish-produced or swap-produced open entries via updateOpenSite; choice files written under `update-choices/`).
- Command: `bun test ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts -t 'live pendings'`. Size: seconds. Rerun trigger: collectPendingSwapIdeas, drain scope, unreplanned.
- Checked conditions: "pendings on every live open entry follow the withdrawal" (D5/D7 — T9a's drain assertion is green on today's unscoped drain, so the case needs a temp violation: scoping the drain to neverDeployed breaks it — recorded); "re-enters only without valid choice" (D6 — T9b shows the selector output exceeds subtraction; T9c shows the valid-choice list is untouched); "slugs-less never re-shared" (D6 — T9d asserts no `reshared` row and reservation kept); the two drained-empty endings (D8 — T9e/T9f).
- Red: recorded below.

### C5 — deploy acceptance inputs + dilutor_choice unit

Observation: (a) on the C1 fixture after real `republishSite` ×3 + swap, `affectedSites` = all three sites, each `current_state==='live'`, `ledgerBuildContract==='renderer'`, `openCycleSite` non-null — the exact inputs `runPreflight` checks for a live redeploy (preflight/index.ts:136-141); (b) in `prepare-briefs.test.ts`, `planRun` on a ledger produced the same way (republishSite + swap main inside the prep fixture) emits a `dilutor_choice` unit only for the citing site's group and no unit for the other open entries.
- Tests T11a (swap suite) and T11b (`prepare-briefs.test.ts`).
- Commands: `bun test ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts -t 'deploy acceptance'`; `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'live republish-and-swap'`. Size: seconds. Rerun triggers: entry write path (a); any change to the produced entry shape (b).
- Checked conditions: "the inputs preflight accepts" — T11a reads the produced ledger through the same three predicates preflight reads (no build record is produced in this leaf, so freshness stays out per proof P1). "unit only for the citing site's group" — T11b asserts unit_type and count.
- Red: recorded below.

### C6 — rebalance leaves live entries byte-identical

Observation: after the swap, a rebalance run leaves every live site's entry byte-identical (assert per-entry JSON equality); rebalance on existing fixtures unchanged (existing suite).
- Test T12 (`rebalance-dilutors.test.ts`): fixture = live entries (republish-produce a deployed entry; hand-seed a pending holding a withdrawn URL on it post-withdrawal so today's unscoped drain would change it) + over-cap carriers on never-deployed sites; assert live entries byte-identical after `rebalanceMain`.
- Command: `bun test ./.claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts -t 'network with live entries'`. Size: seconds. Rerun trigger: drain scope or pendingSites.
- Checked condition: "leaves every live site's entry byte-identical" (D7 — seeded tainted pending on the live entry is the case; today it drains → red).
- Red: recorded below.

### C7 — receipt + named docs

Observation: write-run receipt carries `withdrawn_url`, `withdrawal_effect` (permanent network-wide), `affected_sites`, planned `ideas`, `not_covered` without live sites; the no-write run prints the same fields with `written:false`. Doc reads: opener header names live; runbook swap paragraph names live + resume order; runbook verify paragraph names the command for deployed rows; `check-dilutor-liveness.md` names the command for live networks; `verify-network.ts` contains no 'publish cadence' for deployed rows.
- Tests T13a (write run receipt), T13b (no-write receipt), T13c (doc source reads — file presence checks, not a hand-copied list).
- Command: `bun test ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts -t 'receipt'` / `-t 'docs'` (both inside the live-repair describe; one combined `-t 'live repair'` run covers all). Size: seconds. Rerun trigger: receipt fields, the four named docs.
- Existing test updated: `verify-network.test.ts` 'a deployed site's uncovered withdrawn link halts with publish cadence' → expects the command text; comment updated.
- Red: recorded below.

## Red outputs at planning

All runs through `akrogon run-check`; logs under `implementation/check-<name>-*.log`.

- `plan-red-swap-live` (`bun test ...predeploy-dilutor-swap.test.ts -t 'live repair'`): 10 fail of 12. C1 test fails at `cycle.sites` — the withdrawal lands but no cycle/entry is written. Four placement tests red (no live entries; BUSY absent — today the run just writes). Refusal table red — the unbound arm's withdrawal persisted (appendWithdrawal runs before the bound check, violating D2's read-first order; the byte-identical assertion caught it). `receipt` red (no `written`/`withdrawn_url` fields). `docs` red (header/docs unchanged). Red covers C1, T2–T6a–g, T13a–c.
- `plan-red-swap-pendings` (`-t 'live pendings'`): fails at `pendM.candidate_urls.length > 1` — the live pending drains but never re-enters the selector (`collectPendingSwapIdeas` iterates neverDeployed only). Red covers T9a–f (one test proving drain + mutable re-share + fixed reservation + cadence-never-reshared).
- `plan-red-swap-empty` (`-t 'drained to empty'`): all three red. `unreplanned` came back `[]` (live drained-empties filtered out by the neverDeployed scope) and the two halt arms exited 0. Red covers T9e/T9f + T10.
- `plan-red-tempedit-bound` (temp edit: bound check ignores `alreadyWithdrawn`; discarded after run): T7 red — `PREDEPLOY_URL_NOT_BOUND` fires on the already-withdrawn unbound URL. Proves the exemption keeps T7 reaching reconciliation. The base run T7 passes today only because today's drain is unscoped; the temp edit shows the exemption is what the test discriminates.
- `plan-red-republish-placement` (`republish.test.ts -t 'deployedEntryPlacement'`): all 3 red — `deployedEntryPlacement is not a function`. Covers append/add/open/new/busy arms and the MISMATCH-before-BUSY order.
- `plan-red-rebalance-live` (`rebalance-dilutors.test.ts -t 'network with live entries'`): 1 red — the seeded live pending lost a `candidate_urls` element (today's drain is unscoped). Covers T12.
- `plan-red-verify-remedy` (`verify-network.test.ts -t 'withdrawn link halt'`): 1 red — stderr still says `publish cadence`; now expects the command text. Covers D10 + the updated existing test.
- `plan-red-planrun-choice` (`prepare-briefs.test.ts -t 'live republish-and-swap'`): 1 red — `planRun` emits 0 `dilutor_choice` units for a swap-produced live entry. Covers T11b.

No temp edit was needed for T10b/T10c to discriminate `pendingSites` in `needsSwapWrite`: today's unreplanned filter is neverDeployed-scoped, so the live drained-empty halt arm is already red. The remaining discrimination (needsSwapWrite's taint scan gated the same way) is unreachable in T10's run because the drain itself proves the write path ran; a needsSwapWrite regression would be caught by T12 (rebalance) rather than the swap run.

- `plan-red-deploy-accept` (`-t 'deploy acceptance'`): 1 red — the strengthened assertions show the live sites' open entries carry no `baseline_revision` (republish-opened entries do, but the swap writes none today for citing sites, and today's drain doesn't write baselines either). Covers T11a.

## Grant reuse and count lines

No grants; no paid or live operations. Local fixture tests only. Count lines: none required (no covered operations launched).

## Kept command output

Recorded via `akrogon run-check --name <label> -- <cmd>`; cite lines below.

## Notes for review

- D13: "reported in `unreplanned`" for live `slugs` ideas is only reachable for fixed pendings; mutables halt pre-write. Design read as naming both halt endpoints.
- Brief criterion 4's "drained to no candidate" for `slugs` maps to the selector-exhaustion halt (pre-write, withdrawal persisted); the persisted-drain ending belongs to the post-write `unreplanned` halt (T10). Consistent with never-deployed semantics.
- `SATELLITE_SITE_NOT_FOUND` stays reachable in the shared function for republish's operator-provided site id; swap sites are config-derived.
- `not_covered` semantics change from "deployed sites" to "never-deployed sites without an open entry" per C2-receipt (usually `[]`); receipt field kept for rebalance compatibility.
