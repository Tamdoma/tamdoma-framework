# Edges: the live-network refusal and an interrupted replan

## Question

Background: the scope answer says that once any site of a network was deployed, or a deploy attempt is unresolved, the replan route replans no site of that network and leaves every byte unchanged. The replan-contract answer says a never-deployed network is rebuilt in full and its early repair records are dropped. Today the plan run has no such rule. With no cycle in the ledger it writes a fresh plan for every configured site, deployed or not, and checks no deploy evidence. The plan run does not read the pending deploy file at all.

Q1. Where does the whole-network refusal sit, and which runs does it stop?

- 1a One test, "is this network live" (any deployed site, or any pending deploy record), computed once in the shared calculation the preview and the run use. Not live: the full fresh plan. Live with cycle history: today's update path, unchanged. Live with no cycle history: refused before any write.
- 1b A plan run without an open cycle always halts on a live network, also when every site is deployed and nothing would change.
- 1c No halt. The new behaviour (full rebuild, early records dropped) is simply off for a live network, and today's per-site behaviour stays, including the replan of a never-deployed sibling.

Q2. What does a replan leave when it is interrupted halfway, and how is it recovered?

- 2a Recovery is running it again. A second run ends with the same plan, judged by meaning with time stamps masked. Nothing is added. A build made before the plan changed is already refused at approval and deploy by the existing build-freshness check.
- 2b All or nothing: every site's files are staged, then switched together, with a record that lets an interrupted switch be rolled back or finished.
- 2c A "plan run in progress" marker that other steps (deploy, build) check and refuse on.

Reshaped 2026-11-11 after the exchange: the background and 1a first said a no-cycle run drift-checks a deployed site. B measured that it does not: the no-cycle path reads no snapshot and rewrites every site. 2a first promised the same bytes after a rerun. B's kill probe showed one boundary where a time stamp differs, so the promise is the same plan by meaning. Both slots accept both corrections.

### Carries

- Scope fork, taken 2026-11-11 (forks/scope.md): 2a whole network. Binding: "was this network deployed" reuses `deployedSiteIds` plus the pending deploy file, invalid evidence is an error and never "not deployed", and the route refuses the whole network with every site's bytes unchanged.
- Replan contract fork, taken 2026-11-11 (forks/replan-contract.md): preview first, shared calculation of the proposed state, 3b early records of a never-deployed network are dropped and withdrawn links stay out.
- Address fork, A's pick 2026-11-11 (forks/address.md): one shared address lookup, renderer binds site-owned structured-data URLs at build.
- Signposts (forks/signposts.md `## Taken`): remove a whole class of repeat failures first, then run time, then tokens. A fragile part may be replaced by a simpler one when its existing proofs still pass. A guard goes with the part it guarded. This repo only. A rule a chart touches must first earn its place: a blocking check names the outcome it prevents and one valid variation it accepts, and the operator decides every change to what blocks.
- Mode: autopilot since 2026-11-11. A answers this fork. The operator already decided that the route refuses a live network (scope 2a and its binding). A block beyond that decision is the operator's to approve and makes the chart wait.
- Earlier locks: a live network's recorded plan is never rewritten (operator, 2026-11-10). Configs stay unchanged and config changes respect the `config_hash` refusal (satellite-config-evolution, satellite-current drip-inputs). Predeploy repair opens `baseline: 'none'` cycles on never-deployed sites (satellite-frozen-content-repair).
- Related fork paths: forks/scope.md, forks/replan-contract.md, forks/address.md. Merged map: slots/map-merged.md.
- Operator corrections: none for this fork.

## Findings

Full exchange: slots/edges-A.md, slots/edges-B.md, slots/edges-merged.md, slots/edges-rebuttal-B.md. A and B picked 1a and 2a independently. B's rebuttal: no disagreement.

Research, all tier better-than-training (inspected code at d41fd0ce3f and B's free local probes on temp copies of `test/fixture-network/homepage-chain/seed`, 2026-11-11, no paid, network or deploy call, temp deleted):

- Q1. A plan run takes one of three routes today (B read, A read `network-plan.ts:712` and `lib/update-cycle.ts:135-139`). Last cycle has open sites: an update run over those sites, and snapshot-covered sites are drift-checked. Cycle history all closed: no site is processed and a completed phase entry is appended. No cycle history: every configured site gets a fresh plan and no deploy evidence is read. B's probe: a published snapshot with a corrupted pointer did not stop a no-cycle run. The `PLAN_DRIFT` tests A named open a cycle first, so no inspected test protects a deployed network on a no-cycle run. `deployedSiteIds` counts a completed `09-deploy` ledger entry or a current snapshot (`lib/deployed-set.ts`, A read). The pending record `09-deploy/deploy_pending.json` is written and removed by the deploy skill, can outlive a finished deploy, and is reconciled by the next network deploy run (`runNetworkDeploy`, tests in `dev-cf-pages-deploy/test/redeploy-reconcile.test.ts`, B read). `currentSnapshot` throws `SNAPSHOT_INVALID` on bad data, and `readDeployPending` casts without validation (B read). The pinned test "a drifted ledger whose last cycle is closed writes only its phase entry" would break under 1b (B read). What it changed: 1a was reworded. The gap is wider than the fork said. Today a no-cycle run rewrites a live network's plan with no check.
- Q2. B's kill probe (SIGKILL at each write boundary, same clock value): a rerun equals an uninterrupted run at every boundary except three. A kill between a site's link-plan rename and its dilutors rename leaves the old time stamp in the dilutors file, because the pair is compared with stamps masked and kept when equal (`network-plan.ts:1090-1097`): same meaning, different bytes. A kill after the completed phase entry adds a second entry on rerun. A kill inside a ledger write leaves the lock directory `ledger.json.lock`, and the next run fails `LEDGER_LOCK_TIMEOUT`. The lock has no recovery from a killed writer, for every ledger writer. Build freshness (`build-record.ts::staleBuildInputs`, `resolve-gate.ts::assertReviewedBuilds`, deploy preflight `assertRendererBuildFresh`) refuses a build made before the plan changed. It does not stop a new build made from half-written plan files. What it changed: 2a's promise went from equal bytes to equal meaning, the early-record drop moved before any code that re-reads ideas, and the lock exception went into the recovery text.

Avoidance mechanisms of the recommended options, binding once taken:

- "Live" is one test in the shared calculation the preview and the run use: any deployed site by `deployedSiteIds`, or any present pending deploy record.
- The fresh full plan runs only for a network that is not live. A live network with cycle history takes today's update path unchanged. A live network with no cycle history is refused.
- The same test gates the dropping of early records, so a live network's update history is never erased.
- The refusal sits before any mutation: before early records are dropped, before persona temp files, before the failure handler that appends a phase entry. The proof compares the whole network tree and the ledger bytes before and after.
- Evidence reads propagate errors. A completed deploy entry establishes live without reading the snapshot. A present pending record is enough to refuse. No new schema validation of snapshots or pending records.
- The refusal names the existing step that resolves a leftover pending record: the next network deploy run's reconciliation. Replan never deletes the record.
- An open repair cycle on a never-deployed sibling inside a live network stays an update run. The leaf proves it with a mixed-network test arm.
- The pinned closed-cycle test keeps passing.
- Recovery from an interrupted replan is running it again. The proof kills the run at each write boundary and compares the rerun with an uninterrupted run by meaning, with time stamps masked the way the existing pair comparison masks them. Exact bytes are not promised.
- The full proposed result is calculated read-only first. The early-record drop is committed before any code re-reads ideas from the ledger.
- The recovery text states: recover the interrupted plan first, then continue the walk. It names one exception: a lock left by a killed writer is removed by the operator after confirming no writer is active.
- No new file, marker, journal, lock or blocking check beyond the refusal the operator decided in scope 2a.

Stated limits, recorded only and not picked, because each would change what blocks and is the operator's:

- No lock stops a deploy that starts while a plan run is in progress. The supported walk runs one phase at a time and deploy comes after the human gate.
- Nothing stops a new build started from half-written plan files after an interrupted replan.
- The ledger lock has no recovery from a killed writer. It is a general ledger weakness found here, not this chart's work.

Charting proofs, 2026-11-11 (slot B ran them for the door, full output in slots/proof-records-B.md). All free and local: user `ivan`, no credential, HEAD `cd21483bd5`, Bun 1.4.4, on temp copies of `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed` (network `homepage-chain-2026-q4`). No model, network, deploy or git-write call. Every temp root was deleted and its absence checked.

- P1 real early repair records. Command: `bun .claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts homepage-chain-2026-q4 https://webstore.ansi.org/standards/nsf/nsfansi612010`, run twice, with `bun .claude/skills/arch-discover-providers/scripts/dilutor-fit.ts --freeze --network-config <copy>/satellite-network-config.json --output-dir <copy>/00-network --pages recorded --judgments <seed>/00-network/dilutor-eligibility.json --now 2026-11-11T14:00:00.000Z` between the two. Inputs: `CLAUDE_PROJECT_DIR` and `TAMDOMA_TEST_SPEC_ROOT` pointed at the copy. Result: the first run halted `PLAN_FIT_STALE` and still recorded the withdrawal at `withdrawn_dilutors[0]` (`url`, `withdrawn_at`, `cycle_id: null`). The second run opened `update_cycles[0]` with site-1 and site-2 both `state: open`, `baseline: none`. Site-1 holds one pending `dilutor_refresh` idea (`idea.replace_url`, 215 `candidate_urls`, `outcome.status: pending`). Site-2 holds `ideas: []`. No choice file exists. Limits: record mechanics only, not a fresh model judgment. The applied state was not reached, because the choice needs a model judgment.
- P2 the withdrawn link's identity. Command: a read of `control/ledger.json` after each state. Result: `withdrawn_dilutors[0].url` holds it in every reached state, also after the cycle is opened and after a refused plan run. Its `cycle_id` stays null, so a fresh plan can read the top-level list after dropping `update_cycles`. Limits: shows the input exists, not that today's allocator excludes it. Not measured after an applied choice.
- P3 today's plan run on the real open cycle. Command: `bun .claude/skills/arch-plan-satellite-network/scripts/network-plan.ts --config <copy>/satellite-network-config.json --control-root <copy control root> --artifact-root <copy artifact root> --now 2026-11-11T14:01:00.000Z`. Result: exit 1, `HALT: PLAN_UPDATE_INPUT_REFUSED: site-2: persona: recorded 90485e8472d853c8 != f53e1a146f9c44df`. `affectedSites` was `[site-2, site-1]`. Only the ledger changed: one `failed` `network-plan` phase entry. No site file changed. Limits: a measured failure, not a passing update run. The uncalibrated seed does not pass today's update path, so it is not a passing baseline as committed.
- P4 not-live evidence. Command: a temp reader calling `deployedSiteIds(id, config, ledger)` and `affectedSites(ledger, config)` from the repo's lib, plus `existsSync` on each `<site>/09-deploy/deploy_pending.json`. Result: `{"deployed":[],"affected":["site-2","site-1"],"pending":[false,false]}`. Limits: local records only, no remote state queried.
- P5 live evidence. Command: `bun test <temp>/opposite.test.ts --timeout 30000`, which called `setupNetwork` from `.claude/skills/dev-cf-pages-deploy/test/_helpers/network-fixture.ts` with site-1 `state: live` and site-2 `domain_ready`, then `deployedSiteIds`. Result: pass, `[site-1]`, from a completed `09-deploy` phase entry. Limits: a helper-made local record, not a real deploy. The pending-record branch was read in source only (`readDeployPending` in `dev-cf-pages-deploy/scripts/deploy-core.ts`), not exercised.

## Taken

A's pick under autopilot, 2026-11-11 (not operator words). Mode entry: CHART.md `## Mode record`, 2026-11-11T13:32:45Z.

- Q1: 1a. One "is this network live" test in the shared calculation. Not live: the full fresh plan. Live with cycle history: today's update path, unchanged. Live with no cycle history: refused before any write. Reason: the operator already decided that the route refuses a live network whole and leaves every byte unchanged (scope 2a and its binding), and today's no-cycle path rewrites a live plan with no check. One test closes that path and also guards the early-record drop (signpost: remove a whole class of repeat failures first). The refusal adds no block beyond the operator's decision (signpost: the operator decides every change to what blocks). Outcome prevented: a live network's plan is regenerated. Valid variation accepted: a never-deployed network, and every run on a live network that has cycle history. Rejected: 1b (blanket halt, breaks a pinned test and blocks more than the operator decided), 1c (no halt, keeps the unprotected rewrite).
- Q2: 2a. Recovery is running the replan again, judged by meaning. Reason: the rerun already repairs every interrupted state B could produce, so nothing new is built (signposts: a fragile part may be replaced by a simpler one, and removing over adding). Rejected: 2b (all or nothing, a journal and switch states for a state a rerun repairs, and it does not fix the leftover lock), 2c (a run marker, new state with its own leftover case and a new block that is the operator's to approve).

Standing consultant dissent: none. B's corrections are accepted and bound above.

Binding from the chosen options: the avoidance mechanisms listed under Findings.

Drawing of the chosen options, as shown:

```text
1a
plan run
   |
is the network live?
(a deployed site, or an unfinished deploy)
   |
   +-- no ----------------> full fresh plan
   +-- yes, has updates --> today's update path
   +-- yes, no updates ---> refused, nothing written

2a
replan killed halfway
   |
run it again --> same plan (a time stamp may differ)
   |
one exception: a leftover ledger lock
is removed by hand first
```
