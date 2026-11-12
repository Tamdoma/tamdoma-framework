# Scope fork: blind notes B

2026-11-11. HEAD d41fd0ce3f.
Read only Question and Carries in forks/scope.md.
No Findings, other slot notes or merged map read.

## Q1. What this chart delivers

D1. Pick 1a: one supported replan-before-first-deploy route using the
existing producers. Prove the missing cases before deciding the code.

Reason: current planning already reconstructs a cycle-free plan.
The remaining problem is applying it coherently to first-build state,
including repair cycles, changed domains and existing downstream work.
A converter would duplicate reconstruction without solving that coherence.

Cost: a free fixture proof and a bounded change to the demonstrated failures.
Some dependent content, fit, photo, design or review work may need repeating.
The scope must state which work and cost before claiming completion.
This pick does not authorize those paid sessions.

### Rejected options

O1b. Reject converter-per-old-shape plus plan version.
Most of these failures concern changed values with unchanged schema versions.
A new version marker cannot decide whether old bodies and choices remain valid.
Live records also remain old, so reader compatibility would still be needed.
Cost avoided: transform chains, version dispatch and a second planning path.

O1c. Reject closing with no work.
#592 supplies a concrete stale-derived-value case within the stated boundary.
The local probe reproduced its mechanism.
Closing now would leave a demonstrated first-build defect unresolved.
Do close unsupported subclaims rather than invent work to fill 1a.

### Expected failures and what the probe established

F1. Domain changed only in the ledger after planning.
Expected failure: build uses the new effective domain while the generated
schema retains config's old host. Re-running plan still uses config's host.
Measured in the scratch probe: replan completed, old schema host remained,
and the replacement host was absent.
This supports including #592. It does not require a format converter.

F2. Never-deployed site with predeploy cycle history.
Expected limitation: plan takes the update branch even without a deployment.
It preserves saved dilutors instead of the cycle-free allocation path.
Measured: after changing the title of a cited URL in copied citations,
a simulated open cycle with baseline none completed without refreshing the
saved dilutor title. Removing that cycle and refitting prospective pages
refreshed it through ordinary replan.

That probe used valid baseline-none rows with no ideas.
It isolated the history-based branch. It did not execute a real swap opener,
pending choice, applied repair or operator selection.
Those cases belong in the proposed proof before changing their behavior.
Keeping an intentional repair choice is valid. Do not call every retained
value a defect merely because it differs from today's draw.

F3. Content already written.
Expected failure of a replan-only completion claim: the plan changes but old
page prose/frontmatter remains. A build can then consume old written values.
Measured: the copied home page was byte-identical after every replan.
Its recorded frontmatter title is Home.
Current projectEmittedTitles gives home the site's business name.
That last mismatch follows from the source and fixture inputs, rather than
a printed before/after sitemap assertion in this probe.

The planner leaving pages alone is its existing contract, not itself a bug.
The supported route must repeat the required content steps, or explicitly
stop short of completion. The proof should cover changed same-slug subjects
and links too. Those were not exercised here.

F4. Cycle-free replan is a positive control.
The copied baseline completed after local preparation, and the changed
citation title refreshed when the simulated cycle was removed.
Do not add converter code to repair a case already handled by current plan.

### Can the proof run free without fresh init?

Yes, with a prepared copy. I ran that limited probe successfully.
No runInit, hosting assignment, API call, model call or deployment ran.

P1. Copied homepage-chain/seed/control, its two sites and 00-network into a
new system-temp consumer root. Bound CLAUDE_PROJECT_DIR and
TAMDOMA_TEST_SPEC_ROOT to that root, with read access to framework assets.
The original seed's config hash matched its ledger.

P2. The seed does not contain draw pools, and neither does the top-level
committed fixture's 00-network directory. Rebuilt them locally through
build-pools.ts::main using the recorded pool-observations.json.
Changed only the observation network id to match the copied seed.
Temporarily removed the completed-plan marker in the scratch ledger so the
pool builder used its fresh build path. Restored the recorded ledger after.
The observations already contain probe results. This call did not fetch URLs.

P3. A first attempt to rerun that copied seed hit ANCHOR_MIX_UNPLACEABLE:
the two-site draw had rank/footer placements but the mix required a home
partial-match anchor. That is an unrelated baseline constraint.
For the successful probe, set the scratch anchor mix to all branded and
bound its scratch config hash before any arm. This is labelled test setup,
not permission to rehash a customer's config.

P4. Used writeEligibilityOnly to generate synthetic all-eligible evidence
for the prospective fixture pages. That is an existing local test helper,
not a paid fit judgment and not evidence of topical quality.
Ran current runPlan for baseline, domain-change, simulated-cycle and
cycle-free control arms. The successful Bun process exited 0.

P5. All three temporary roots, their scripts and generated files were deleted.
The first attempt failed at missing copied pools before running the script.
The second reached the anchor-mix refusal. The third completed the arms above.
No helper or generated artifact was left in the repository.

For a durable leaf proof, either use an allocation-valid four-site fixture
or explicitly prepare this two-site case as above.
Do not call an unprepared seed rerun a supported free proof.
Preserve recorded config/seed bindings within each test arm.

### Evidence, tier, source and date

E1. operator, 2026-11-10: the binding carried into this fork.
First-build networks must receive fixes. Live recorded plans stay unchanged.
Signposts prioritize removing a failure class and require operator decisions
for changes to blocking behavior.

E2. better-than-training, source inspected 2026-11-11:
arch-plan-satellite-network/scripts/network-plan.ts::runPlan, planSites,
preservedDilutors and checkDrift.
Update mode uses cycle history. Cycle-free reruns re-derive the saved pair.
Schema siteBaseUrl comes from effectiveSite's config domain.

E3. better-than-training, source inspected 2026-11-11:
_shared/scripts/site-draws.ts::projectEmittedTitles,
write-satellite-content/scripts/prepare-briefs.ts::main,
dev-render-satellite/scripts/render-sites.ts::siteUrlFor,
and site-dist.ts::collectSources, fillSchemaPayload.
These establish the downstream values and the separate ledger/config paths.

E4. better-than-training, measured 2026-11-11 on this checkout:
the scratch probe above. Results were oldHostRetained true,
newHostPresent false, baseline-none title refreshed false,
cycle-free title refreshed true, written_home_unchanged true.
Source inputs: satellite-network/test/fixture-network/homepage-chain/seed,
recorded pool-observations.json and arch-discover-providers/test/fit-helpers.ts.
Limits: synthetic eligibility and cycle rows, no full writer/render review.

### Pitfalls and what removes each

R1. A probe can fail on setup before reaching the issue.
Remove this by requiring a successful baseline before each changed arm and
restoring every changed pool/input between arms.
The anchor-mix refusal above is setup evidence, not a replan result.

R2. Reconstructing a plan can discard intended repairs or operator choices.
Remove this by proving actual pending/applied baseline-none cycles and naming
which decisions are retained. Do not replace cycle history with a fresh ledger.

R3. Replan succeeds while dependent work stays stale.
Remove this by proving the normal downstream rework path, including same-slug
changes. Existing build hashes catch stale build inputs, but do not rewrite
unchanged-path prose or establish that its meaning matches the new plan.

R4. A new phase is bypassed by blueprint re-entry.
Remove this by putting the supported operation at an explicit entry the route
actually uses and testing the existing re-entry points. Do not add a hidden
normalization call to every reader.

### Questions the fork does not ask

Q1a. Which predeploy repair decisions must survive reconstruction?
Q1b. Is preserving old authored copy required, or may affected units be rewritten?
Q1c. What proves current requirements reached same-slug written pages?
Q1d. What serializes this operation with deployment and concurrent writers?
These determine the leaf contract. They do not block the free diagnostic work.

## Q2. Where live starts

D2. Pick 2a: whole network, before any deployment starts.

Reason: this matches the operator's network-level words and keeps one
eligibility boundary. Site draws, link capacity and fit evidence are shared.
Per-site reconstruction beside serving siblings would require stronger
isolation proofs for little reach in the normal successful walk.

Cost: after any successful site deployment, or an unresolved deployment
attempt, remaining siblings cannot use this new replan route.
They must finish through existing supported paths or a separately decided
partial-network repair. Do not imply this chart fixes that remainder.

### How often is a network partly deployed?

F5. The normal blueprint has one final network-deploy phase.
It is not a scheduled one-site-per-day rollout.
satellite-network-v2 routes it to dev-cf-pages-deploy, per-network,
with deploy_mode satellite-network.
The preceding phase is per-site-domain-purchase.

F6. Inside that phase, runNetworkDeploy deploys sites sequentially.
It reconciles pending holders first, then loops over affectedSites and awaits
runSingleSiteDeploy for each domain-ready site.
For every successful first deployment with more than one site, there is a
temporary partly deployed interval after the first site and before the last.

F7. Failure or unready sites can leave that state after the run.
The loop keeps other sites' successes and ends NETWORK_INCOMPLETE for the
failed/not_ready members. Retry can find already_deployed sites.
The source supports persistent partial deployment after interruptions.
It does not tell us how frequently operators hit it or how many days it lasts.
No production logs or measured incident rate were available in this repo.

Thus 2a gives up repair reach mainly after an interrupted/partial deploy
or an intentional partial rollout. It does not normally deny a multi-day
sequence of planned individual first deployments, because the blueprint
does not define that sequence.

### Rejected options

O2b. Reject per-site for this chart.
It keeps useful recovery reach after partial deployment, but expands this
operation into a partly live network. It needs fixed-peer allocation, fit and
domain rules and a new interpretation of the operator's binding.
Existing live maintenance can remain untouched without granting that reach.

O2c. Reject approval as the cutoff.
Approval is not serving. The operator can still need a fix before deployment.
Existing re-entry clears the checkpoint so changed work can be reviewed and
approved again. Treat approval as something to renew after rework, not as a
permanent plan-freeze event.

### Evidence, tier, source and date

E5. operator, 2026-11-10: live network recorded plan is never rewritten,
as carried by this fork. It does not say approval means live.

E6. better-than-training, source inspected 2026-11-11:
workspaces/seo/blueprints/satellite-network-v2.md::phases and Workflow,
dev-cf-pages-deploy/scripts/run-network.ts::runNetworkDeploy,
DEPLOYABLE_STATES and domainReadyForDeploy.
These establish one phase, sequential deployment and partial failure behavior.

E7. better-than-training, source inspected 2026-11-11:
satellite-network/lib/deployed-set.ts::deployedSiteIds,
dev-cf-pages-deploy/scripts/deploy-core.ts::readDeployPending,
runSingleSiteDeploy, finishActivatedDeploy and reconcilePendingSite.
Historical deployment or a snapshot survives ordinary current-state changes.
Pending activation can exist before local completion records are finished.

### Pitfalls and what removes each

R5. current_state is not deployment history. Live can become built or halted.
Reuse deployedSiteIds, not just an enum comparison or cycle count.
Also refuse live/handed-off or deploying states and pending activation.
Invalid evidence must remain an error, not evidence of never deployed.

R6. Checking history and then releasing the lock leaves an activation race.
Serialize commit with deployment, or make the lane unable to start deployment
until the replan/rework boundary finishes. A separate replan-only lock would
not solve this unless deploy honors it.
I did not verify an existing shared whole-operation lock.

R7. “Deploy has started” is ambiguous.
Define it from a recorded event before an activating call, including pending
attempts, rather than network-deploy phase entry alone.
An entry that performs no deployment should not necessarily freeze the network
forever. Any change to that refusal is an operator decision under Carries.

R8. A partly deployed fixture could slip through because its remaining site
has never deployed. Test whole-network refusal with unchanged bytes for every
site, including never-deployed siblings, pending attempts and handed-off rows.
The valid variation is rendered/reviewed but never-started deployment.

### Questions the fork does not ask

Q2a. Does a recorded failed attempt permanently exclude the route after
reconciliation proves nothing was activated, or only while it is unresolved?
I prefer unresolved/possibly activated attempts to refuse, with any release
using the existing reconciliation evidence. Do not guess from failed status.

Q2b. Must manual/out-of-band deployments be covered?
Local absence cannot prove that no one deployed outside the recorded lane.
State the supported evidence boundary rather than promise impossible detection.

## Q3. The open reports

D3. Pick 3a: bring #592 into this chart, keep #583 separate.

Reason: #592 is a demonstrated stale value in a first-build recorded plan.
Its domain authority and schema refresh are necessary to make 1a useful.
#583 is a topic-selection problem in the planner, including new plans.
A replan route lets an eligible older plan adopt that future producer fix,
but does not supply the topic-selection behavior itself.

Cost: 1a must decide the effective domain authority and prove schema/output
coherence. #583 remains open for its own producer design and topic proof.
Record the adoption relationship without inventing an implementation order
between leaves whose contracts are not yet settled.

### Rejected options

O3b. Reject importing both.
It turns this chart into a topic-affinity feature and a rework route together.
The seed describes random off-theme selection because theme inputs do not
participate. That needs its own choices about selection and topic sufficiency.
An upgrade mechanism alone cannot choose better topics.

O3c. Reject importing neither.
It excludes the concrete domain case that 1a explicitly promises to prove.
That creates overlapping work and leaves the route incomplete for #592.
Do not close #592 until both its source-of-domain problem and downstream
served output are proved, rather than just creating a callable replan command.

### Evidence, tier, source and date

E8. operator, named report read 2026-11-11:
issues/seeds/592-changing-a-planned-site-domain-through.md,
Observation and Suspected cause. It reports three changed planned sites with
old JSON-LD hosts after write-site-domain and rebuild.
The report's customer observations remain unverified here.
The local synthetic reproduction independently supports its mechanism.

E9. better-than-training, source inspected 2026-11-11:
satellite-ledger.ts::writeSiteDomain changes ledger domain without changing
the bound config. network-plan.ts::effectiveSite uses config domain for schema.
render-sites.ts::siteUrlFor prefers the ledger domain.
site-dist.ts::fillSchemaPayload does not rebase all existing schema URLs.

E10. operator, named report read 2026-11-11:
issues/seeds/583-satellite-network-plan-draws-each-site-s.md,
Observation and Suspected cause. It reports off-theme planned pages.
It does not by itself establish that current replan refuses a better draw.

E11. better-than-training, source inspected during the map on 2026-11-11:
generate-sitemap.ts::seedDigest, jointSelection and previewSiteDraws inputs.
They support treating topic affinity as a producer concern.
No topical model judgment or customer reproduction ran in this scope review.

### Pitfalls and what removes each

R9. Replan from unchanged config repeats #592's old host.
Choose one effective domain authority for the predeploy route and use it
consistently. Do not solve it by rehashing config and reseeding all draws.
The carried config/seed lock remains in place.

R10. A broad text substitution can change citations or client identities.
Use semantic site URL ownership in schema generation/binding and prove
external/provider/client URLs remain correct. This is a design choice for
#592, not permission for an unbounded URL rewrite.

R11. A plan-file-only assertion misses the reported rendered JSON-LD.
Include a free local render on the intended renderer contract, then inspect
all owned URLs. Renderer pins remain a separate adopted contract.
Do not auto-repin as part of a plan refresh.

R12. Saying #583 “depends on this route” can imply it cannot be fixed alone.
State the narrower relationship: new plans can use a topic-selection fix
directly. Adopting it into an already planned eligible first-build network
uses the supported replan/rework route.

### Questions the fork does not ask

Q3a. Does #592 include refreshing only never-deployed site-owned URLs while
preserving all client/provider identities and the original draw seed?
That is my proposed contract.

Q3b. What does “better topic draw” mean for #583?
The topic-selection chart must define that outcome before this route can
claim to adopt it successfully. Current arbitrary redraw is not that proof.

## Proposed answers

1a | 2a | 3a.

These are B's recommendations, not new operator decisions.
The evidence supports a bounded predeployment replan/rework contract.
It does not support a general converter system or rewriting live plans.
