# Judgment bound: blind notes B

Read against HEAD `be6bb957cf`, 2026-10-30. These are independent positions on Q1 and Q2. No peer answer was read. No experiments, model calls or verification suites were run.

## Q1. What ends the copy-judgment repair loop?

### Pick, reason and cost

D1. Pick fresh whole-network judgment with a mechanically counted, network-cycle budget: one initial judgment and at most two repair/recheck rounds. A finding on the last allowed judgment ends automatic copy repair and presents the current residual findings for an explicit operator decision. An unchanged failure may stop earlier under the shared HALT rule. A new finding, changed evidence hash, new gate handoff or orchestrator re-dispatch does not replenish the budget.

This preserves the current copy rule while making the destination achievable without assuming model judgments converge. It avoids persistent finding identities and a second definition of which defects count. Cost: at most three judged snapshots per attempt, persistent cycle/round evidence, and a working operator-disposition path. This bounds judged rounds, not tokens within one judgment or unrelated mechanical repairs.

The operator can accept named residual copy findings for the current evidence or request another explicitly bounded repair attempt. Exhaustion itself grants no acceptance. Deterministic floor findings and unrelated failures remain blocking. If edits stale the last judged snapshot after exhaustion, stop for a decision on the current changed state rather than launching a fourth judgment or reusing stale acceptance. Re-running a command on the same valid verdict is not another judged round.

### Rejected options

O1. Freeze the first blocking finding set. Reject because a rewritten heading or opening can violate the same rule in a new way. Distinguishing a new defect from an old finding's continuation adds model judgment and persistent matching. It can conceal repair regressions while claiming a whole-network pass.

O2. Make judgment advisory and block only exact repeats. Reject for this pick because it abandons the existing framing-quality requirement immediately. It is the cheapest valid policy if the operator chooses that quality tradeoff, but the destination permits retaining that requirement with a bounded decision point.

O3. Keep fresh judgments with only the existing prose bound, or count per page. Reject because new pages and new shapes keep supplying fresh budgets. The shared check is network-wide, and a session restart cannot be allowed to erase its rounds.

### Evidence

F1. `operator` tier, read 2026-10-30: INTAKE.md, “Source: Tamdoma/tamdoma-framework#505” and “Observation”. The consumer reports repair counts 39, 96 and 101 after judged runs. This supports bounding the work, but those counts and token costs were not reproduced here.

F2. `better-than-training` tier, inspected 2026-10-30: `write-satellite-content/scripts/verify-network.ts`, `collectCopyEvidence`, `loadCopyVerdict`, `routeCopyVerdict` and `main`'s copy-verdict gate. Every collected page body contributes to the evidence hash. A stale verdict stops routing. Findings carry no round history. This establishes the reset mechanism independently of the reported counts.

F3. `better-than-training` tier, inspected 2026-10-30: `write-satellite-content/subroutines/phases/verify.md`, “Judge”, “Verdict” and “Rerun”; `_shared/common-boilerplate.md`, “HALT Protocol”; orchestrator `halt.md`, “Producer-Defect HALT”. Judgment is session work, and the two-round budget is shared across skill work and re-dispatches in prose. Count that existing budget rather than introduce another competing limit.

F4. `better-than-training` tier, inspected 2026-10-30: `_shared/scripts/gate-repairs.ts`, `mapFindings`; `_shared/scripts/repairs-envelope.ts`, `parseRepairsEnvelope`; orchestrator `parallel.md`, “Repair Lane”; `advance-phase.ts`, `checkGateRule`; `residue-triage.md`, “The operator decides per problem” and “Hard breaks are reported, never offered”. The envelope already carries operator dispositions, but mapping currently creates them only for operator-owned rendered review. Phase close independently rejects a nonempty repairs list. Merely printing a decision or accepting generic residue does not prove content-verify can close.

### Pitfalls and what removes them

R1. A fake exit that still blocks phase close. Remove it by carrying unresolved copy findings as operator decisions through the real gate path and proving both refusal before an answer and legal close after acceptance. Do not turn a content complaint into an execution hard break that acceptance refuses.

R2. Counter resets or double counting. Bind persisted round history to the logical network content cycle, retain judged evidence and findings, and distinguish an actual new judgment from collect/rerun of its existing verdict. Cover re-dispatch, changed page membership and restart in the boundary proof.

R3. Acceptance hides other failures or stale content. Scope the answer to the residual copy findings and current evidence. Re-run deterministic checks and enforce their findings. No hash exemption and no fabricated clean model verdict.

R4. Tests prove routing but imply model convergence. Use a red-first invocation of the existing real gate/repair/close consumers for the counted-stop defect. For model-facing changes, prove one known-acceptable and one known-unacceptable network at the real target count with the shared rule and real pool. Replay genuine recorded outputs through current consumers under standing design. State that bounded work is proven, while reliable quality improvement and token savings remain unmeasured. If required replay machinery is absent, it is a prerequisite rather than machinery built by this leaf.

### Question missing from the fork

Q3. Which existing identity denotes one logical content-verify cycle across gate re-dispatches, and exactly what operator action starts a new bounded attempt? Settle that before choosing the counter's storage. A gate handoff ID or evidence hash alone is insufficient.

## Q2. Who rewrites one cross-site finding?

### Pick, reason and cost

D2. Give one network-level author ownership of the replacement wording for all current cross-site findings. Reuse the verify session's network view to prepare coordinated, exact passage replacements in the existing per-page repair briefs before dispatch. Keep per-site batch workers responsible for applying those replacements, updating evidence and running assembly. They must not independently invent new wording for those planned passages.

One author sees every collision and each affected site's facts and voice. It also resolves overlapping findings on the same page once. Cost: a serial authoring step and an explicit replacement contract in the existing briefs, followed by the current bounded application lane. This reduces the identified coordination failure. It does not guarantee the next model judgment passes, so D1 remains necessary.

### Rejected options

O4. Independent per-site rewriting as today. Reject because each writer sees peer originals but none sees the replacements being invented concurrently. More instructions to “be different” leave that mechanism intact.

O5. One independent writing worker per finding. Reject because findings can overlap on a page, giving several owners the same file and evidence. Grouping by finding also does not keep it in one batch: count and context limits can split any group. A finding graph and new scheduling system add more moving parts than one coordinating author needs.

O6. Put all network page writes in one oversized batch or bypass the batch lane. Reject because existing batch caps, context fit and unique output ownership still apply. Coordinate wording before dispatch, then apply it within those limits.

### Evidence

F5. `better-than-training` tier, inspected 2026-10-30: `verify-network.ts`, `routeCopyVerdict` and repair-findings construction. A finding is expanded into page repairs, its peers appear as old passage text, and every emitted repair has `group: bucket.site_id`.

F6. `better-than-training` tier, inspected 2026-10-30: `_shared/scripts/batch-lane.ts`, `validatePartition` and `repair`. Units must have unique membership and noncolliding output paths. Repair chunks each group by count and context fit. Changing a group key alone cannot provide one writing owner for a collision.

F7. `better-than-training` tier, inspected 2026-10-30: `write-satellite-batch/SKILL.md`, “Work”; `subroutines/targeted/repair-paragraphs.md`, “Item resolutions” and “Evidence, judgments, assembly”. Workers read only named unit paths, independently rewrite collisions, then regenerate evidence and assemble pages. The existing brief is an available carrier for coordinated replacements. Adoption requires changing the consumer contract, not only adding prose to the finding.

### Pitfalls and what removes them

R5. Two findings prescribe incompatible edits on one page. The single author produces one combined page plan before dispatch. Each page retains one application owner.

R6. Planned wording becomes stale or conflicts with another required repair. Bind replacements to the source passage/body used to plan them. A conflict returns to the owner within the remaining budget or reaches the operator. The worker does not improvise a substitute that recreates independent authoring.

R7. Coordination alters read-only peers or ignores site voice. Read-only peers remain comparison inputs, never edit targets. The author reads affected repair briefs and the shared `cross-site-copy-rule.md` definition, including exemptions. Application retains the existing evidence and assembly checks.

R8. Planning cannot fit the actual collision set. Use existing context-fit limits and stop explicitly when coordinated authorship cannot fit. Do not silently split coupled decisions into independent writers. Prove the replacement contract through the existing worker consumer with overlapping findings and a read-only peer. No new scheduler or stress measurement is needed.

### Question missing from the fork

Q4. Must the single owner choose exact replacements or only different directions for sites? Pick exact replacements. Directions still leave several writers making the coupled wording decision independently.
