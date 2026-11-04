# Slot B opening-map rebuttal

2026-11-03. Read only the merged map for this round. Source citations below use evidence already inspected during the opening map. Recommendations/inferences are model-knowledge unless marked otherwise.

## Split

No disagreement. Separating about-titles lets the other work proceed while its acquisition capture awaits a grant.

## 1. stale-dispatch-close

D1: no disagreement, including passing final reply text into the existing effort check. The deferred route should change only if its same shared refusal is shown to block the destination.

**R1 — D2: output-file holders are useful evidence, not sufficient termination proof.**
- Objection: the probe proves that its bash/sleep processes held that file open. It does not establish that every possible descendant must retain that descriptor until it stops writing elsewhere. A child can close/redirect output and continue writing declared artifacts. The draft also needs explicit proof that the owner/worker ended, not just that its last recorded shell has no holder. A quiet live worker could otherwise pass both checks.
- Evidence: better-than-training, 2026-11-03: the merged D2 probe reports holders for one wrapper/child pair only. `.claude/workflow/scripts/stop-excluded-worker.ts:217` currently requires termination attestation separately from output stillness at `:245`. `.claude/workflow/scripts/advance-phase.ts:426` requires termination even when replacement units already have valid proof. Model-knowledge inference, same date: absence of one descriptor cannot establish absence of every writer.
- What changes my mind: an attributable host termination contract that covers owner, worker and descendants, or a demonstrated harness invariant that all permitted writers retain that file descriptor. Include a delayed writer that closes stdout/stderr and a live worker with no active shell as negative cases. These local probes need not be paid model launches. Until then, do not mark B Q2 answered or the evidence prerequisite removed merely because fuser found bash/sleep.

Off route: no disagreement.

## 2. copy-bound-accept

D3: no disagreement. Exact validated snapshot replay is preferable to keeping a stale baseline or matching prose.

**R2 — D4: accept ordinary redispatch, but require evidence that it closes the full recovery sequence.**
- Correction to my opening pick: I withdraw the requirement to make the same failed attempt clean. Preserving the failed attempt and superseding it with the normal decision-bearing verify dispatch fits the existing lifecycle. I do not require a separate product-code leaf if that path already works.
- Remaining objection: a documentation sentence alone does not prove that the documented decision rerun supplies that later clean completion without an additional dummy dispatch. This is part of #535's reported failure, not an unrelated test expansion.
- Evidence: better-than-training, 2026-11-03: `.claude/workflow/scripts/advance-phase.ts:237` requires a replacement opened after the failed attempt closed; `:558` still rejects unsuperseded/unaccepted failures. `.claude/hooks/infrastructure/hook-state-tracking.ts:982` stamps completion without clearing failure evidence. These support A/C's design but do not establish the observed command sequence satisfied it.
- What changes my mind: one existing-suite boundary regression showing halt → newly admitted decision-bearing verify rerun → completion → advance succeeds, preserving the failed attempt and refusing an unrelated failure. If green without product changes, document the dispatch requirement and close this point. No extra dummy closing dispatch.

## 3. network-spread

**R3 — #530: a synthetic floor test cannot explain the historical miss.**
- Objection: test the real ten-site path, but do not call a passing synthetic test closure of “why the floor did not fire” on dr-v-wellness. It establishes current behavior for supplied inputs. A failing test may reveal a relevant defect, but attribution still requires matching the reported run's inputs. Also, checking main and master supports “absent from the inspected branches”, not “exists on no branch”.
- Evidence: better-than-training, 2026-11-03: `.claude/skills/write-satellite-content/scripts/verify-network.ts:2436` skips the floor when there are no affected sites; `:1331` can omit peer content; `:1441` compares exact normalized headings from the collected surface. The missing consumer artifacts decide which path occurred. The merged note reports tree checks of main/master only.
- What changes my mind: attributable consumer ledger/copy-evidence/body revisions, or a reproduced source defect tied to the reported inputs. Otherwise keep the original cause unverified and describe the leaf as current floor coverage, not a proven historical diagnosis.

**R4 — design axes: reject the two-thirds cap.**
- Objection: no supplied operator evidence establishes that 7/10 of one treatment must fail while 6/10 passes. The observed objection was network-wide convergence. The cap adds an arbitrary allocation policy. Structured fields may make chosen behavior explicit, but do not justify that threshold or prove the rendered package follows it.
- Evidence: operator tier, 2026-11-03: #536 “Observation” in the intake reports 10/10 separate wordmarks and 0/10 sticky headers. Better-than-training, same date: `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts:106` and `:124` currently compare direction/idea text. Neither provides evidence for a population ratio.
- What changes my mind: an operator requirement or judged acceptable/unacceptable examples establishing a ratio. Otherwise use the narrow non-uniformity requirement at the supported target count, without a fractional quota, and prove field-to-render behavior separately.

**R5 — per-kind formula: leaving the current rule and judge unchanged does not close that part of #536.**
- Objection: I accept no structural detector. But different idea text plus an overall same-design judgment can still admit one about composition repeated under different type/colour treatments. The leaf needs an observable decision for the reported layout formula, not just unchanged references to rule 4.
- Evidence: better-than-training, 2026-11-03: `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts:124` compares normalized idea strings. `test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md`, “Step 3: Judge every unordered pair per kind/state”, judges overall same-design using several aspects. Operator tier: #536 intake “Observation”, item 3, reports the repeated about composition despite a passed review.
- What changes my mind: the existing judge rejects a target-size recorded case with the reported composition but varied superficial styling, or its rule is clarified so this specific convergence is judged unacceptable. If intentionally deferred, leave that reported subproblem open.

**R6 — cost: handwritten fixtures prove deterministic wiring, not the changed model behavior.**
- Objection: agree that handwritten design-plan/package fixtures need no paid re-recording. Do not infer that they prove the new fields alter generated designs or that all model-effect proof is free. Scope the promise: rule/schema/wiring proof can be deterministic; generated-output claims need suitable evidence.
- Evidence: better-than-training, 2026-11-03: the merged cost note identifies handwritten inputs, not output produced under the changed instructions. Standing design / “Standing design lines” requires the smallest fresh interaction under a covering grant when proving a changed model-facing stage, and says unknown input effects must be investigated.
- What changes my mind: keep the done-criteria explicitly deterministic, or name the smallest fresh plan/designer/judge interaction and grant needed for the claimed behavioral outcome. A whole-network rerun is unnecessary unless that is the actual criterion.

Package stock lines: no disagreement with comparing package literals at the design lane, excluding bindings/interface labels and routing fixes to the package owner. This is the appropriate boundary if editorial literals remain permitted.

## 4. about-titles

No disagreement, provided “unique per network” is enforced on allocated rendered titles, not merely on unused pool entries, and frozen plans retain their recorded titles.

## 5. content-unit-change

No disagreement with explicit revision-valid proof transfer and one bounded prep reconciliation route. Keep ordinary rewrite's existing meaning and settle legal re-entry/return before implementation.

## Open questions carried to forks

No disagreement with carrying them. D2's missing termination invariant also remains open under R1.
