# Edges: blind notes B

Date: 2026-11-11. Supplied HEAD: d41fd0ce3f.
No implementation, network call, model call, deploy or git write.

## Q1. Where refusal sits

### Pick, reason and cost

**D1. Pick 1a, with a correction to its account of today's code.**
Keep open-cycle updates working in a network that has deployed sites.
Refuse the full first-build replan before it can touch any such network.
Do not introduce 1b's rejection of an existing harmless closed-cycle run.

The sentence “otherwise behaves as today (drift check against the snapshot)”
is false for a no-cycle ledger. That path never loads the snapshot today.
It can regenerate the deployed site's plan as well as its sibling's.
The leaf must not preserve that write path under the name of validation.

For an all-deployed, no-cycle invocation that 1a keeps allowed, reuse the
no-target result rather than publish freshly derived plan files.
That is an explicit correction to 1a, not a claim that this happens today.
If A wants a new snapshot-validation halt on that invocation instead,
that changes what blocks and must go to the operator.

The new disposition belongs in the shared read-only calculation, before
dropping early cycles, generating persona temp files or entering the
failure handler that appends a phase entry.
Both preview and execution use it. Execution reads its own current evidence.
A preview is not a durable exclusion of a later deploy.

Cost: one network disposition using the existing deployed-site helper and
pending-file evidence, plus routing live no-cycle work away from fresh writes.
No new live-state file, audit, bypass flag or alternate deployed-site rule.

What this adds and what already catches the failure:

- **A1. Whole-network refusal.** Existing PLAN_DRIFT is per affected site
  with a loaded snapshot. It cannot protect a never-deployed sibling,
  an unresolved deploy attempt or the current no-cycle path.
  This new refusal is already authorized by scope 2a.
  Valid variation accepted: an entirely never-deployed network with early
  cycles and no pending attempt receives the full replan.
- **A2. Preserve ordinary open-cycle routing in a live network.** No new
  check is added there. Existing update input refusals, preserved persona
  handling and PLAN_DRIFT continue to do their current jobs.
  Valid variation accepted: an open `baseline: 'none'` repair entry for a
  never-deployed sibling of a deployed site.
- **A3. Preserve harmless no-target completion.** An all-closed history
  already returns no affected sites and appends a completed plan entry.
  No blanket live halt is needed to protect files it does not write.

### Rejected options

**1b:** adds a rejection where the existing invocation writes no site files.
It breaks the concrete closed-cycle regression named below.
Its extra stop is beyond the reason for refusing a full predeploy replan.
The operator must decide that broader stop if A wants it.

**1c:** keeps the forbidden sibling replan available after another site
went live. It also retains the unprotected no-cycle write path.
It contradicts the taken whole-network scope.

### Evidence: current routes and tests

All source and test evidence below is **better-than-training**, inspected
2026-11-11. The scope and replan-contract Taken sections are **operator**
evidence dated 2026-11-11. Address Taken is A's autopilot decision.

**F1. Three current routes are different.**

Sources:
`.claude/workspaces/seo/satellite-network/lib/update-cycle.ts`
(`affectedSites`, `openCycleSite`, `effectiveIdeas`) and
`.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`
(`runPlan`, `planSites`), plus
`.claude/skills/_shared/scripts/site-draws.ts::previewSiteDraws`.

| Ledger today | Sites processed | Behaviour today |
|---|---|---|
| Last cycle has open entries | Only those open sites, in config order | Update run. Snapshot-covered affected sites keep recorded persona and titles and undergo PLAN_DRIFT. An affected site without a snapshot uses its working artifacts for update checks and preserves its saved dilutors. Other sites are peers. |
| Cycle history exists, last cycle all closed | None | Still an update run, because the test is history length greater than zero. Reads peer inputs and other common inputs. On success appends a completed plan entry with no site deliverables. No per-site drift check runs. |
| No cycle history | Every configured site | Fresh allocation and recorded-pair comparison. Whole-config hash must match. `previewSiteDraws` does not call `currentSnapshot` in this mode, returns null snapshots, and `planSites` does not call PLAN_DRIFT. Deployment evidence is not consulted. |

Thus the fork background's no-cycle drift-check description needs correction.
The free probe below confirms that a corrupt deployed pointer does not stop
this route today.

Existing tests that pin the distinctions:

- **T1.** `network-plan.test.ts`: `an open cycle affects only its sites and
  appends new_article pages`. Pins affected-site routing and peer retention.
- **T2.** Same file: `changed pools after a published snapshot halt PLAN_DRIFT
  before renames`, and `a PLAN_DRIFT on the second affected site leaves every
  final path untouched (bytes + mtimes)`. Both explicitly open a cycle.
  They do not prove no-cycle snapshot protection.
- **T3.** Same file: `a drifted ledger whose last cycle is closed writes only
  its phase entry`. Publishes all sites, closes the cycle, changes a permitted
  config field, then expects successful completion, unchanged artifact bytes
  and one new phase entry. **This is a concrete test 1b would break.**
- **T4.** Same file: `a rerun with the same --now produces byte-identical
  artifacts`, and recorded-pair criterion 1, `a cycle-free rerun on an
  unchanged recorded network leaves every pair byte-identical under a
  different --now`. These cover completed no-cycle reruns, not a deployed
  no-cycle network or a torn pair.
- **T5.** `satellite-network/test/update-cycle.test.ts`:
  `affectedSites returns every config site in config order when no cycle
  exists`, `affectedSites returns the last cycle open sites in config order`,
  and `affectedSites returns [] after the last open site closes`.

There is no direct no-cycle deployed-network protection test among the
planner tests inspected. Do not describe T2 as that test.

**F2. A mixed-network predeploy repair remains an update run.**

`baseline: 'none'` does not select fresh planning. History length selects
update mode, and the last cycle's open entries select its affected sites.
If a deployed site is a peer and the never-deployed sibling is open, the
planner processes that sibling through the update path without dropping
cycles. This follows directly from the functions in F1.
`update-cycle.test.ts` also pins no-baseline entries and affected-site gating.
The leaf needs a mixed-network integration arm so its new disposition cannot
accidentally clear this live network's repair history.

**F3. Pending records can outlive successful activation and local completion.**

Source: `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts`
(`writeDeployPending`, `runSingleSiteDeploy`, `finishActivatedDeploy`,
`resetPendingAttempt`, `reconcilePendingSite`) and `scripts/run-network.ts`
(`runNetworkDeploy`).

The network deploy route writes `09-deploy/deploy_pending.json` before the
transition to deploying and before the activating call. It updates the
uploaded version id when known. A single-site call without network mode
does not write this receipt.

Finishing order is: liveness and URL smoke/log, live transition and completed
deploy entry, snapshot publication, cycle closure, deploy index, then pending
file removal. A kill before that last removal leaves a pending record even
after the preceding steps completed.

Recovery already exists. A real network-deploy rerun reconciles every pending
holder in config order, including holders outside `affectedSites`.
An activated matching attempt finishes the missing local steps and removes
the receipt. An attempt that never activated resets to its prior state and
removes the receipt. Foreign/ambiguous active versions or changed attempted
dist/build records halt with their existing reconciliation errors.
Do not delete a receipt based on its age or on a current `live` state.

Tests in `dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` include:
`post-step crashes rerun the remaining finishing steps with no second deploy`,
`pending with no deployment resets and publishes normally`,
`kill after versions deploy reconciles the receipt with no second upload or
deploy`, and `a reconcile-halted pending holder outside the affected set
forces NETWORK_INCOMPLETE`.

The post-step test explicitly covers activation, live transition, snapshot
and cycle-close interruptions and expects removal of the pending file.
The plan refusal must point to this existing recovery, not create a new
receipt-removal route. This chart must not call remote reconciliation itself.

**F4. “Invalid evidence is an error” means propagating reads, not pretending
these helpers fully validate every record.**

`lib/deployed-set.ts::deployedSiteIds` counts a configured site when a
completed `09-deploy` entry exists or `currentSnapshot` returns non-null.
The ledger-positive arm short-circuits the snapshot read. A broken redundant
snapshot therefore need not be inspected to establish a positive refusal.
Current site state alone is not this historical test.

`lib/deployed-snapshot.ts::currentSnapshot` returns null only when
`current.json` is absent. Unreadable/invalid JSON in pointer or metadata
throws SNAPSHOT_INVALID. A tree-hash mismatch throws SNAPSHOT_INVALID.
Other invalid shapes can throw ordinary runtime errors. Pointer and metadata
are cast, not schema-validated, and an absent tree hashes as an empty tree.
It is not an exhaustive structural validator.

`readDeployPending` likewise returns null for an absent file and otherwise
reads JSON with a type cast. It does not validate the DeployPending shape.
Any present receipt is enough to refuse replan. A parse/read failure must
propagate before writes, rather than become absence.

Reuse these boundaries. Do not add a general snapshot/pending schema project
to this chart. A positive known deployment already establishes refusal.

### Pitfalls and what removes them

- **R1. Refusal writes a failed phase entry or leaves persona temp files.**
  Put the disposition before `runPlan`'s logging catch and every mutation.
  Prove complete tree and ledger byte equality on refusal, not final plan
  files alone. Existing PLAN_DRIFT tests allow a failed ledger entry and
  exclude temp files, so they are insufficient for this promise.
- **R2. A leftover pending receipt makes the route appear permanently closed.**
  Name the existing deploy reconciliation route in the refusal and recovery
  instructions. Never offer “remove the receipt and replan” as reconciliation.
- **R3. Deploy starts after the evidence read.**
  The individual ledger lock does not serialize the whole planner and deploy
  operations. Preview is especially not a lock. The leaf must identify the
  existing execution serialization it relies on. No such whole-run lock is
  present in the inspected planner/deploy functions. A new mutual-exclusion
  stop would need an explicit decision if existing orchestration does not
  supply that guarantee.

### Question the fork does not ask

**Q1. Does an allowed all-deployed, no-cycle invocation mean a no-target
completion or a new read-only snapshot-validation operation?**
I recommend no-target completion. Today's presumed validation operation does
not exist. Do not accidentally retain its live writes or invent a new halt.

## Q2. Interrupted replan

### Pick, reason and cost

**D2. Recommend 2a's recovery-by-rerun approach, with its false guarantees
removed. Literal 2a is not true today.**

No network transaction journal or plan-in-progress marker is justified by
the taken requirement alone. The existing plan can regenerate outputs.
Recovery instructions must nevertheless include the existing ledger lock
failure, and must not promise exact byte identity or universal freshness
protection. The probes below demonstrate both limits.

The required operating order is: recover the interrupted plan first, then
continue the existing content/design/build/review route.
This is an instruction about recovery, not a claim that another command is
mechanically prevented from running sooner.

Cost: free interruption proofs and an explicit recovery instruction.
No new file, blocking check or recovery state machine is selected.
No production fix to stamps is justified merely to make incidental metadata
identical. If exact bytes are required, D2 must be revisited before the leaf
claims them. The existing pair no-op tests must continue to pass.

### Rejected options

**2b:** adds a journal, staging generations, commit/recovery states and a
decision about replay versus rollback of the early-record deletion.
Renaming many existing paths is not one atomic filesystem operation.
A journal alone also does not stop another reader during that switch.
This is more machinery than a documented rerun needs, and it does not repair
the existing stale ledger lock by itself.

**2c:** adds a file, readers and new build/deploy refusals, plus its own
stale-marker recovery. Existing build-input hashes already catch changes
after an old build. The additional failure it could catch is a new build
started from an incomplete plan, which those hashes do not catch.
That is a real distinction, but the extra block is beyond the operator's
live-network refusal. It requires the operator if selected.

### Evidence: writes, retry inputs and existing checks

Evidence tier for F5-F9: **better-than-training**, source and free local
measurements, 2026-11-11. Nothing here is a whole-route paid proof.

**F5. The proposed drop is not implemented yet; today's write order is known.**

Under the taken contract, calculate the full proposed result read-only first.
Do not delete cycles just to discover whether a preview can run.
Execution then commits the projected early-record deletion and writes files.
The drop must precede calling any code that re-reads ideas from the ledger.

Today `planSites` generates persona temp files during its first pass, and
can commit idea decisions to the ledger during an update run. With the
projected cycles removed, that update-idea mutation branch is not selected.
All affected sites' final bytes are assembled and checked before the final
rename loop. Final publication is then per site in config order, seven
individual write-temp/rename operations per site:

1. persona.json
2. persona-log.json
3. sitemap.json
4. schema.json
5. link-plan.json
6. dilutors.json
7. slot-plan.json

After all renames, `runPlan` appends optional name-draw entries followed by
the completed network-plan entry in one ledger update.
Ordinary caught failures append a failed plan entry. SIGKILL does not.
Staging in this implementation does not make publication atomic.

**F6. Retry consumes some previous outputs as inputs.**

`previewSiteDraws` reads recorded business names from affected persona files
in every mode. It also reads saved sitemaps for idea collision inventories.
On an update path, saved/snapshot sitemaps, contact pairs, personas and
dilutors have additional authority. The full first-build projection must
remove that update path consistently in both preview and execution.

For a recorded fresh plan, `planSites` reads the saved link-plan and dilutors
pair. When their semantics match the derived pair after masking timestamps,
it preserves their raw bytes. A half-published pair is therefore an input to
retry, not just an output that the retry unconditionally replaces.

**F7. Free kill probe: most boundaries recovered, but a torn pair was not
byte-identical.**

Prepared a new temp copy of
`satellite-network/test/fixture-network/homepage-chain/seed`, without init.
The unprepared copy first failed PLAN_FIT_STALE. After reseeding fit it
failed ANCHOR_MIX_UNPLACEABLE. These were preparation failures, not passing
controls or claimed production fixes.

For the prepared control only, set a placeable all-branded anchor mix,
rebound the sandbox ledger config hash, and used the existing test helper
`writeEligibilityOnly` to seed all-eligible fit evidence locally.
The prepared planner passed, and its next run had zero differences across
the fourteen final plan files. Config/seed changes were preparation in the
sandbox, not a proposed change to a customer config.

Then gave site-1's recorded pair an older generated_at and its link plan an
outdated top-level client_url, and added an empty no-baseline early cycle.
An execution wrapper used the real `updateNetworkLedger` to drop cycles
before the real `runPlan`. The future shared projection is not implemented
or claimed proven by this wrapper.

A Bun load hook injected SIGKILL only, leaving repo source unchanged.
Restored the identical temp paths and bytes before each arm.
Used the same explicit now for uninterrupted and retry runs.

| Kill boundary | Retry versus uninterrupted fourteen final plan files |
|---|---|
| Before drop, or after the completed drop operation | Equal |
| After each final rename, except the torn-pair boundary | Equal on this fixture |
| After site-1 link-plan rename, before its dilutors rename | Its dilutors.json differs |
| After the completed plan receipt | Plan files equal, ledger differs |

Config order puts site-1 second in this fixture, so the torn-pair boundary
was rename 12. The uninterrupted pair has both stamps at the new now.
Retry sees semantically equal mixed files and retains the old dilutors stamp.
That changes its byte hash and the completed output hash.
Retry after a completed receipt appends another receipt, so ledger byte
identity is not the existing contract either.

This measures one prepared fixture with an empty early cycle. It does not
prove replay for every kind of dropped idea or for the downstream route.
The already-bound whole-route arms remain required.

In a separate arm, published a sandbox snapshot for site-1, corrupted its
current.json, and ran the no-cycle planner. It still completed, confirming
F1's lack of a snapshot read on that path.

**F8. A kill inside the ledger write leaves a lock that rerun cannot clear.**

Source: `satellite-network/scripts/satellite-ledger.ts`
(`withLedgerLock`, `updateNetworkLedger`, `writeJsonAtomic`).
The lock is a `ledger.json.lock` directory. Normal completion or a thrown
exception removes it in finally. SIGKILL cannot run finally.
There is no stale-owner recovery in this helper.

A second free probe copied only the fixture ledger to a fresh temp folder.
Injected SIGKILL immediately after `writeJsonAtomic(ledgerPath, next)` inside
the real update helper, before lock release. The drop had committed, the
process exited -9, and the lock directory remained. The next identical update
failed LEDGER_LOCK_TIMEOUT. The same exposure exists around the phase entry.

Therefore “just run again” needs a stated exception: after establishing that
the prior writer is dead and no other writer is active, remove its leftover
lock directory, then rerun. Do not automatically delete a potentially active
lock or confuse it with the deploy-pending receipt.
Changing the lock mechanism is a separate implementation decision, not a
fix this note has made or proven.

Both temp probe roots, scripts, injected modules and copied files were
deleted. No production file was changed by a probe.

**F9. Existing freshness protects older builds, not plan completion.**

Source: `.claude/skills/_shared/libraries/build-record.ts`
(`currentBuildInputHashes`, `staleBuildInputs`). It hashes current persona,
sitemap, schema tree, link plan, dilutors, content, images and design inputs,
and compares site_url separately. This includes plan bytes changed after
the build. Persona-log and update-cycle history are not render-input slots.

Approval: `admin-satellite-approve/scripts/resolve-gate.ts::assertReviewedBuilds`
checks audited/current/recorded dist hashes and calls staleBuildInputs.
A post-build plan change halts SATELLITE_APPROVAL_BUILD_INPUTS_STALE.

Deploy: `dev-cf-pages-deploy/subroutines/validation/preflight/index.ts`
`assertRendererBuildFresh` compares current dist with the build record and
site-render receipt, then calls staleBuildInputs. A changed input halts
STALE_BUILD_DETECTED. This is a real after-build comparison, not a comparison
of two old hashes stored together.

Tests in `dev-cf-pages-deploy/test/renderer-deploy-contract.test.ts` include
`page schema changed after build is refused naming page_schema`,
`content page changed after build is refused naming content`, and
`ledger domain changed after build is refused naming site_url`.

Build itself cannot use an old build-freshness comparison to prohibit a new
render. `render-sites.ts::renderSites` checks body bindings first, resolves
versions and packages, then renders and records the inputs it just read.
`lib/body-binding.ts` checks bodies against existing evidence/manifest
bindings, not against completion of the latest plan run.

Consequences:

- **R4. Plan changes after a build.** Existing approval and deploy freshness
  refuse the old build. Add no second stale-plan checker for this case.
- **R5. Only cycles were dropped, or a kill occurred before changed files
  were published.** Current build inputs can still equal the old record.
  Freshness does not prove completion of the intended replan or removal of
  downstream authority from dropped ideas. Finish recovery and the already
  specified downstream route before approval.
- **R6. Someone starts a new build from partial plan files.** The new record
  can faithfully hash those partial inputs. Existing freshness is not a
  general incomplete-plan stop. D2 does not add that stop. If the required
  promise is safe arbitrary interleaving of plan, build and deploy, neither
  literal 2a nor an unconsulted journal supplies it. Bring that block to the
  operator rather than claim an existing check catches it.

### Questions the fork does not ask

**Q2. Is recovery judged by the recovered plan's meaning, or by exact file
and ledger bytes including stamps and repeated receipts?**
Recommend the first, preserving existing no-op guarantees on completed runs.
The measured metadata difference does not justify a network transaction.

**Q3. Is manual recovery of a known-dead writer's existing ledger lock an
accepted part of interrupted-run recovery?**
If not, the lock itself needs a narrowly scoped design and proof. A new
plan-in-progress marker would add another stale state without removing this
one. Do not claim literal rerun recovery while this remains unresolved.
