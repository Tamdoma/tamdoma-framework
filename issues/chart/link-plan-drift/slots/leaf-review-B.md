# Draft leaf review B

Disagreements only. Evidence date: 2026-11-08. No draft or product files changed. Each replacement below is proposed text, not a measured result.

## replan-fit-selection

F1. The acceptance criteria omit the two other caller-choice consumers that make this fix work: plan-aware build-pools preflight and prospective topic-facts. A fit-only implementation can satisfy the listed CLI results while research still exits early on recorded evidence or facts retain the old binding.

In `brief.md`, append to criterion 1:

> The plan-selection research preflight reports recorded-only fit or facts as stale when prospective pages differ, and plan-selection topic-facts binds the same final page projection used by the fit producer and network-plan.

Replace criterion 3 with:

> On a recorded network whose prospective pages equal its recorded sitemaps, plan and maintenance selections produce the same fit input and binding. Current plan-selection preflight, fit and facts checks report OK without rewriting evidence.

In `design.md` Owned surfaces, add:

> The finalize/build-pools-file, finalize/dilutor-fit and finalize/topic-facts subroutines carry the caller's page-source choice consistently in their existing command examples and invocation instructions.

Evidence: tier `better-than-training`, inspected `build-pools.ts` parityGate/factsVerdict, `topic-facts.ts` boundFactsInput, arch-discover-providers SKILL.md Process and the three finalize subroutines. The current preflight can complete research before fit runs; the subroutine commands currently carry no explicit page source. This is also the locked replan-fit-pages decision, not additional scope.

F2. The design reopens a settled policy through its proposed legacy alternate-hash acceptance.

Replace the State changed paragraph's sentence beginning “Open for the plan: whether the dual-form acceptance...” with:

> Prospective plan checks use the single canonical emitted-title projection. Legacy evidence that disagrees reports STALE and uses the existing producer remedy. Recorded maintenance keeps its recorded-page contract; no alternate hash is accepted as a substitute for the requested projection.

Add a done-criterion:

> If prospective evidence was frozen but replanning fails or is abandoned, the existing maintenance fit and topic-facts steps can regenerate recorded evidence accepted by recorded consumers without editing the saved sitemap or accepting the prospective hash as recorded evidence.

Evidence: tier `better-than-training`, the locked replan-fit-pages Taken requires one home-title form and explicitly names abandoned-replan recovery. The draft copies those decisions, then permits a different hash policy in Leaf architecture. Its existing five criteria do not establish the recovery contract.

F3. Readiness does not cover the pre-existing recorded-maintenance consumers on which criterion 2 rests. Add an observed readiness proof for the existing recorded-fit-pages maintenance path, build-pools verdict path and topic-facts producer. A suitable existing command is:

```bash
NO_COLOR=1 bun test ./.claude/skills/write-satellite-content/test/recorded-fit-pages.test.ts ./.claude/skills/arch-discover-providers/test/build-pools.test.ts ./.claude/skills/arch-discover-providers/test/topic-facts.test.ts
```

Record its actual result and limits after running it. Do not fill in unobserved counts. The current readiness lists only dilutor-fit and network-plan suites.

Evidence: tier `better-than-training`, draft readiness.yaml and inspected recorded-fit-pages brief/design. Maintenance with undersized current pools is a required existing capability, not behavior delivered by this leaf.

F4. The two #574 designs invoke the recorded-output rule without identifying any recording, source/date/capture command or replay input in readiness. Judgment quality is not the behavior being changed, so there is a smaller proof than introducing an unnamed model recording or needing a fresh grant.

In this leaf's criterion 1, replace “freeze over recorded judgments for those pages” with:

> freeze over supplied fixture judgments for those pages

In both #574 designs' standing-design interpretations, replace their recorded-judgment proof description with:

> Use hand-written judgments as deterministic boundary inputs for the page-selection and allocation cases. Run the real producer and consumer commands. This does not replay a model stage or claim to prove judgment quality, and requires no model call or new proof machinery.

If real recordings are preferred instead, readiness must identify and validate them under the installed standing-design rule before calling them available.

Evidence: tier `better-than-training`, installed standing-design permits hand-written negative/edge inputs, while model-stage replay requires an identified real recording. Both draft readiness files have inputs/retained empty and name no such recording.

## recorded-pair-rederive

F5. Criterion 3 cannot run as written under the unchanged cycle-free config binding. Changing client_target_url changes the config hash, and runPlan halts CONFIG_HASH_MISMATCH before allocation. Neither leaf owns removal of that guard.

Replace criterion 3 with:

> On a cycle-free recorded network whose config remains bound, a recorded pair containing an outdated client target is rebuilt to the current effective client_target_url, with page slugs unchanged.

This tests the non-slug semantic comparison using stale recorded input without expanding config-edit policy.

Evidence: tier `better-than-training`, inspected network-plan.ts runPlan computes the live config hash and refuses a mismatch when update_cycles is empty. The draft explicitly excludes update-path changes and owns only recorded-pair derivation.

F6. Criterion 2 promises unrelated sites remain byte-identical merely because only one sitemap changed. The global cap and config-order tally can make a changed earlier allocation alter later sites' independent draws.

Replace criterion 2 with:

> A cycle-free rerun after one site's provider_review page changes, with fit current for the prospective pages, rebuilds every semantically changed pair to cover its drawn sitemap pages in order and preserves the bytes of every pair whose independently derived content is unchanged.

Evidence: tier `better-than-training`, allocateEligibleDilutors receives maySiteTakeUrl over the evolving dilutorTally, and planSites admits each site's final URLs before the next site. The locked recorded-pair-key decision requires derivation against that context rather than blanket preservation of sites with unchanged slugs.

F7. Criterion 5 and its proof rationale add a full writing/verification chain when the bootstrap failure is already at the deterministic fit-producer/plan-consumer boundary. Weaving new prose is outside this leaf's owned product, and no smaller-test argument explains why verify must be in this acceptance criterion.

Replace criterion 5 with:

> After a provider change, the existing plan-selection dilutor-fit freeze followed by network-plan succeeds without an intermediate sitemap write or a second fit, and the final pairs cover the emitted review-site sitemaps.

Replace the design's criterion-5 proof rationale with:

> Criterion 5 invokes the real fit producer and network-plan consumer to prove their dependency wiring; hand-written boundary judgments suffice. Page coverage is observed in emitted artifacts. No model-writing or full verify chain is required.

Evidence: tier `better-than-training`, fitPageSelection/boundFitInput and network-plan's fit gate create the deadlock before verification or writing runs. Standing-design requires the cheapest sufficient real boundary proof. prepare/verify remain correctly named consumers in architecture, without making their unchanged whole lanes this leaf's product.

F8. Criterion 6 names old cases as the result instead of specifying product behavior.

Replace it with:

> Update planning retains recorded dilutors on established pages, uses recorded append fits and applies recorded swaps as before. A forbidden change to a snapshot-covered page still halts PLAN_DRIFT before final paths change.

Evidence: tier `better-than-training`, inspected planSites update branch/checkDrift and the draft's explicit exclusions. This states the observable preservation requirement without prescribing tests.

## swap-candidate-reshare

F9. The standing-design interpretation proposes in-memory ledgers/tallies for the whole proof, but several criteria promise real opener persistence, unchanged file bytes and locked multi-entry rewrites. Pure selector checks cannot prove that the call sites actually use the new batch or record it correctly.

Replace that interpretation's first proof sentence with:

> Use small selector checks for matching and cap arithmetic, and existing real predeploy/rebalance invocations over temporary fixture roots for sequential appends, persisted rewrites, fixed-choice preservation and no-op writes. Reuse existing fixture and cleanup helpers; no new machinery or model call.

Replace criterion 1 with:

> For either opener, appending a second same-site refresh group when a joint assignment exists leaves every participating pending group with a nonempty candidate list, same-site lists disjoint and no new carrier admission taking a URL above the three-site cap. Existing saved carriers remain unchanged. This includes sequential predeploy withdrawals.

Add observed readiness proofs for the existing opener and choice-validation boundaries, for example:

```bash
NO_COLOR=1 bun test ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts ./.claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts ./.claude/skills/write-satellite-content/test/update-units.test.ts
```

Record actual results. Current readiness proves the old selector only, without the recorder or valid-choice prerequisite.

Evidence: tier `better-than-training`, inspected both mains precompute ideas before recordSwapIdeas and the locked callback rechecks coverage. update-units binds choices to exact arrays and current bodies. Those are separate existing components from the selector exercised by the listed nine-case base proof.

## withdrawn-link-halt

F10. Criterion 4 says no repair for the page, which would suppress unrelated actionable findings, and omits the important still-tainted-but-nonempty list case.

Replace criterion 4 with:

> An idea with an empty candidate list, any remaining withdrawn candidate, or a selected withdrawn replacement emits no non-actionable choice/swap finding. Unrelated actionable repairs remain available. A residual withdrawn body link reaches the named halt when those repairs have settled.

Extend criterion 1 with:

> The same assessment includes read-only peers without writing their artifacts. A peer's pending idea gives no exemption when this run emits no repair for it.

Replace the design's final “no writes” exclusion with:

> The withdrawal assessment makes no page, plan or peer-content writes. Existing resolution synchronization and verification/repair output writes retain their current owners.

Evidence: tier `better-than-training`, locked withdrawn-link-check Taken expressly suppresses tainted lists, requires per-page emitted coverage and keeps peers read-only. Existing verify-network still writes resolution metadata and findings/repair briefs. “No repair for that page” and unqualified “no writes” conflict with those functioning paths.

## repair-brief-projection

F11. Criterion 5 refers to existing cases passing instead of an observable output, and criterion 4 does not explicitly require refusing the invalid file before write.

Replace criterion 5 with:

> For the same plan input, prep retains its current projected body-link or no-link output and rejects a schema-invalid composed brief before writing it.

In criterion 4 replace its final clause with:

> the invalid payload is not written and no repair unit is dispatched for it.

Evidence: tier `better-than-training`, inspected prepare-briefs briefJson and the locked repair-projection Taken. Prep preservation is product behavior; the new producer boundary explicitly precedes both writing and dispatch. The current criterion could be met by writing the invalid file and merely declining dispatch.
