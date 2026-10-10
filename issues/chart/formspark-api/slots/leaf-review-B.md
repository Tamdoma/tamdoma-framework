# Leaf review, Slot B

Date: 2026-10-10. Disagreements only. Exact corrections below. Draft paths are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/a197a66e-a9b0-4348-8cd5-2477c95059c4/scratchpad/leaves/formspark-api/`. Repository evidence is relative to `/home/ivan/Work/infra/tamdoma/framework`.

## F1. Reruns reject the changed source that the operator chose to ignore

**Draft:** `formspark-integration/design.md:149` makes input recipients differing from the recorded list an action-needed problem. **Evidence:** `issues/chart/formspark-api/forks/form-settings.md:26` explicitly compares an existing form to creation settings, not the latest conversion.md. The draft itself copies that decision at `design.md:93`. A goals-document edit therefore blocks a rerun even if the provider has not drifted.

**Correction:** for recorded keys, verify provider settings against `applied` and retain the recorded recipients. Current input recipients drive missing allocations only. If differences are reported, make them informational and explicitly state that no re-apply occurs. Do not halt on source-only changes under the selected comparison target.

## F2. The exit/summary interface is not implementable as written through the existing runner

**Draft:** integration `design.md:154` promises a distinct action-needed status and another error status without literal values or result schema. Wiring `design.md:124` depends on distinguishing them. **Evidence:** `integrations/_runner.ts:203-214` prints the returned object, maps `ok: false` to exit 1 and maps thrown errors to exit 1. `integrations/_internal/types.ts:80-81` supplies no status convention. The integration's owned surfaces omit runner changes.

**Correction:** define the exact JSON discriminant and required summary fields for ready/action-needed, and the literal exit behavior compatible with the current runner. For example, returned `status: ready`/`action-needed`, `ok: true`/false, exits 0/1, with a structured failure distinguished from action-needed in the documented output. If distinct numeric error/action exits are required instead, explicitly give L1 ownership of the narrow runner/result-contract change. L2 must consume the selected contract, not guess from text. Also state how this integration provides its API base URL without `ctx.baseUrl`, which the runner populates only for `config.auth` (`_runner.ts:134-144`). No auth/session exchange is required.

## F3. Post-create verification can lose the ID and duplicate allocation on replay

**Draft:** integration `design.md:128,152` saves only after POST, GET and comparison, yet says an interrupted run never loses an ID. Brief criterion 5 permits reconciliation by exact name. **Evidence:** `issues/chart/formspark-api/proofs.md:11-12` records POST returning an ID and GET as separate operations. An intervening failure leaves the provider form but no receipt entry. The required business name is derived from mutable display parts, while logical identity is a persisted scoped key (`forks/form-identity.md`, Taken and form-name amendment). A matching name does not prove operation ownership.

**Correction:** save the returned allocation ID before the next provider operation, with an explicit unverified/pending setup state that cannot wire. Persist unresolved-create intent before POST so a timeout or save failure remains a blocking recovery task on rerun. Do not adopt an arbitrary name match or POST again for an unresolved intent. Define the sufficient reconciliation evidence, otherwise halt for explicit recovery. Update the receipt schema so incomplete verification is represented honestly and make its save atomic while preserving other entries. Do not claim all interruption windows are eliminated by a save after GET.

## F4. Proof naming contradicts both the criterion and the grant

**Draft:** integration brief criterion 2 requires a real created form named `<client> - <where> - <what>`. Its readiness `:41-43,51` limits fixtures to `akrogon-proof-<YYYYMMDD>-<n>` and forbids touching anything else. Both designs also copy the exception that proof fixtures keep akrogon-proof names. **Evidence:** `issues/chart/formspark-api/proofs.md:27` proves retained fixture names, not the new business naming path. The form-name amendment intentionally separates proof fixtures from production naming.

**Correction:** name a proof-safe input and resulting full name that exercises the actual naming function while preserving the authorized fixture marker. Amend the proposed grant naming rule to that exact pattern and obtain its approval at handoff. Alternatively, keep fixture-name exemption explicit and prove the naming function separately, removing the incompatible real-name criterion. Do not add an unmentioned override flag or create a business-named form outside the grant.

## F5. Retained-fixture cleanup is forbidden, prematurely scheduled and missing from L1's retention reference

**Draft:** wiring readiness `:48,50` permits PATCH/DELETE only for leaf-created forms and forbids deleting retained fixtures, but `retained.cleanup.route` at `:61` requires L2 to delete all four after its final proof. Integration readiness `:52` says retained is empty despite using those fixtures in brief criterion 3. **Evidence:** `issues/chart/formspark-api/forks/completion-evidence.md:25` retains them until both leaves land. Deleting at the end of implementation proof can precede landing and remove resources needed for a subsequent repair/reproof. Shapes require declared retention and authorized cleanup identity/route.

**Correction:** explicitly reference the four retained IDs and accepting owner in both consumers' readiness. Authorize their eventual cleanup in the cleanup owner's grant, as an exception limited to those exact IDs. Schedule that cleanup after both leaves land through an explicit owner/entry point, not immediately after L2's last proof. Preserve the abandonment and deadline route. Align the stop line and absence check with that ownership.

## F6. The grants claim larger bounds than their cited approval records establish

**Draft:** integration readiness `:43,50` claims five new forms and five submissions, wiring `:43,50` claims ten new forms and five submissions. Both cite “4a, 5a” plus the earlier charting grant as already approved. **Evidence:** `issues/chart/formspark-api/proofs.md:21` says the three-form charting allowance is exhausted; `:24-34` records four retained forms and labeled fixture submissions, not these additional per-leaf creation budgets. The completion amendment names new forms only for the pending path (`forks/completion-evidence.md:25`).

**Correction:** identify the approval that explicitly covers the proposed per-leaf counts, combined repeat bounds and cleanup. If these are proposals for attended handoff approval, label that provenance accurately and secure the concrete grant then. Reduce the budgets to the smallest needed pending-path proof rather than treating 5/10 as inherited authority. No additional external calls are authorized by this review.

## F7. The prep position and legacy removal leave the earlier input gate unspecified

**Draft:** wiring `design.md:114` puts provision before pre-page-gate and in an unspecified “offer route equivalent”; `:117-118` lists caller changes but does not say what replaces pre-provisioning receipt prerequisites. **Evidence:** advertising blueprint `:453-457,1118-1123` requires intake during info gathering, before build prep. Offer reservation runs on `offer-data-extraction-prep` before extraction (`.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md:44-57`), and SKILL.md `:389` declares form_intake_path required. Handoff regression at `.claude/hooks/tests/validate-handoff-schema.test.ts:5323-5347` requires it. The only declared assembly prep route is `page-assembly-prep` (`dev-build-astro/SKILL.md:301-309`); an “equivalent” is not a literal route contract.

**Correction:** remove the receipt/intake existence requirement from info gathering and early reservation, rather than simply rename it formspark.yaml. Reserve the known eventual receipt reference without requiring the generated file to exist. Name the exact shared assembly-prep route and offer binding through it, after form-bearing compositions/components are available, before its first receipt consumer. Include ownership of the affected handoff manifest/test expectations, especially the required form_intake_path contract. A first build and no-form build must reach prep without a preexisting receipt.

## F8. The declaration matching decision is missing from the owned implementation contract

**Draft:** wiring `design.md:116` specifies the second provenance link but does not explicitly replace the action-only first link. Brief criterion 6 likewise describes receipt mismatches only. **Evidence:** `.claude/skills/_shared/schemas/forms-config.md:68-69` and validation/form-integration `:70-72` demand exactly one entry per action, while finalize merges by `(action, source)` (`dev-build-astro/subroutines/finalize/forms-declaration.md:62-64`). Several variants/pages intentionally share one provider ID under form-identity Taken.

**Correction:** explicitly own and require route + action matching for rendered-to-declared validation, then exact selected-key/owner/workspace/ready matching for declared-to-receipt validation. Carry form_key through the collector/finalize unchanged. State that shared actions on different routes are valid. Adding a receipt key alone does not repair the current first-link rule.

## F9. Recipient confirmation reporting disappears on resume

**Draft:** integration `design.md:156` reports recipients added “in this run” only. A subsequent run after the dashboard paste has no new recipient and can omit the unfinished confirmation action. **Evidence:** `issues/chart/formspark-api/forks/completion-evidence.md:24` requires reporting unconfirmed recipients, and proofs `:28-29` show accepted submissions before confirmation produce no email. The draft admits no confirmation state is exposed by the API.

**Correction:** carry confirmation-unverified recipient reporting across pending/ready resumes, using the recorded list. Distinguish “confirmation unknown” from an observed unconfirmed state. Do not claim confirmed receipt or erase the action merely because creation happened in an earlier process. Setup ready may still return success with the chosen delivery warning; specify that behavior for L2.

## F10. PATCH omission contradicts the copied protection decision

**Draft:** integration `design.md:153` makes GET-only promotion to ready because the dashboard paste already enabled BOTPOISON. **Evidence:** `proofs.md:30` supports that observation, but spam-protection Taken at `forks/spam-protection.md:20` and form-settings Taken at `:22` still explicitly require PATCH then read-back. No copied amendment removes that operation.

**Correction:** either retain the no-op PATCH/read-back in the resumable command, or record an explicit operator-approved protection-contract amendment adopting GET-only promotion and copy it into both designs. The proof justifies proposing this simplification, not silently contradicting a binding operation sequence in the leaf.
