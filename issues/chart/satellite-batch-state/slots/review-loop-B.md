# Fork notes B: review-loop, Q1 to Q3

Paths are under `.claude/` unless they start with `issues/`. Blind notes. Read: INTAKE, the fork's Question and Carries, the locks (signposts, page-status, review-binding R1 to R8), my own earlier returns, and code. Facts marked (agent) came from my lookup agent and I did not re-read them. Nothing was run.

## Q1. Where a repaired page gets its due review

### Pick

Inside `content-verify`. After each repair round and before the gate rerun, the orchestrator dispatches one scoped `write-review-copy` under phase `content-verify`, with `unit_ids` from the due list (review-binding R4, R6). The gate is the refusal: `verify-network.ts` calls the reader for its affected sites before it collects copy evidence, and halts when any page is due.

Parts:

- K1 Admission. A phase gets one new optional key that names a review skill, for example `reviews_with: write-review-copy`. `hooks/infrastructure/phase-actor.ts` `phaseAdmitsSkill` admits it. All six admission callers go through that function (agent), so one function changes, plus the type and `normalizePhase`.
- K2 Route and inputs. A second skill reads no route from the gate phase (`phaseRouteForSkill`, agent). The handoff carries `route: satellite`, which the schema already allows as an override naming a key in the skill's routes map (`hooks/validation/validate-handoff-schema.ts` `validateRouteContracts`). Without it the same rule refuses with `phase-route-required`. The handoff also carries `writer_brief_path` and `writer_brief_section`, which the blueprint declares on `content-review` only.
- K3 Order. `workflow/scripts/advance-phase.ts` `checkGateRule` requires the gate handoff to be the latest-opened record of the phase (agent). A review opened after the last gate run blocks the close. So the gate always reads the text last, with no new code.
- K4 A blocked re-review stops the close through checks that exist, because its record now sits under `content-verify`:
  - Effort mismatch or unverified effort: `pendingRefusals` (`failure.phase !== from` no longer skips it).
  - A failed result: the `failure_evidence` scan in `checkGateRule`, cleared only by a later clean record of the same skill and phase (`recordSuperseded`) or an accepted disposition.
  - A review that never sealed: its pages stay due and the gate halts.
  - This meets the open requirement in review-binding R2.
- K5 One change in the close. `repairAcceptedByGateRerun` accepts a failed repair record only when every non-repair record opened after it matches the gate's skill, scope and route (`postClose.every`). A review record between the repair and the gate rerun fails that test. The filter must skip records of the phase's review skill.
- K6 The gate halt. It runs before copy collection and before the judgment step, so no judge reads text the review may still change. It writes no `repairs.json` and does not touch `copy-judgment-state.json`. The halted gate record is superseded by the next clean gate record, the pattern `subroutines/phases/verify.md` Decisions already uses.
- K7 The completion hook does not advance on the review's pass. `hooks/posttool/posttool-core.ts` returns `repairs` for any completion under a `repairs_with` phase (agent).
- K8 Repair notes reach the review through the brief. `verify-network.ts` already holds each page's finding items when it writes the repair brief (`brief.remedies = remediesFor(bucket.items)`). It also writes the items themselves into the brief. An item of code `cross_site_copy_review` already carries the judge's `direction` text in its detail (agent). The review lane reads them from the brief the page was assembled with (review-binding R7). Lane text: do not restore what an item removed, and flag a conflict with the writer brief without editing.

Reason:

- The walk stays in one phase entry, so the copy cycle's rounds and accepts survive (Q2).
- The record of the re-review sits under the phase whose close consumes its seal.
- The notes travel with the page. A later whole-lane review on another walk reads them too, with no orchestrator step.

Cost: one new blueprint key, one field in `page-brief.schema.json` (it is `additionalProperties: false`), one orchestrator step per repair round, and the finding items copied into the brief beside the handoff's `repair.items`.

### Rejected

- O2 A return dispatch naming phase `content-review`. It is admitted today (agent: `hooks/validation/validate-phase-sequence.ts`). Its record sits under another phase. `handoffRecords` and `pendingRefusals` filter by the closing phase, so a blocked re-review does not stop the `content-verify` close while its seal lets the gate pass.
- O3 Re-enter the blueprint at `content-review` after each repair round. `content-verify` gets a new `phase_entered_at`, and the copy cycle restarts at round 0 with no accepts (`sameCopyEntry`, agent). Nothing bounds the walks.
- O4 Make `repairs_with` a list. Three readers treat "defined" as "this is a gate phase" (posttool, `advance-phase.ts` `needsGate`, `handoff-route.ts`). A non-string value is dropped with no error (agent: `optionalString`), which would turn the gate off.
- O5 Pass the frozen repairs envelope as a new review input. It keeps one home for the items, but the orchestrator must pass the right file, and a review on a later walk has nothing to pass.
- O6 Let only the build refuse. The operator learns of 118 due pages one phase late and pays O3's cost.
- 6b and 6c stay rejected by the signposts lock.

### Evidence

- operator, INTAKE #868, 2026-11-24: 118 of 249 bodies rewritten by verify repairs, verify passed, no review ran.
- better-than-training, repo code read by me, 2026-11-24: `advance-phase.ts` (`repairAcceptedByGateRerun`, `recordSuperseded`, `pendingRefusals`), `hooks/infrastructure/handoff-route.ts` (`resolveWalkRepairsPhaseMatch` matches only the gate phase's own skill and route), `validate-handoff-schema.ts` (`validateRouteContracts`), `verify-network.ts` (repair brief build and write), `skills/write-satellite-content/scripts/finding-records.ts` `remediesFor`, `data/page-brief.schema.json`.
- better-than-training, repo code via agent, 2026-11-24: `phase-actor.ts` (`phaseAdmitsSkill`, `repairs_with` is one optional string), `checkGateRule`, `posttool-core.ts`, `verify-network.ts` copy cycle, `skills/write-review-copy/SKILL.md` inputs, blueprint `satellite-network-v2.md`.
- practitioner, GitHub branch protection documentation, searched 2026-11-24: an approval dismissed by a new push must be given again before the merge check passes. The refusal sits at the consumer, as here.

### Pitfalls and what removes each

- P1 The re-review handoff lacks `route` or the writer brief inputs. The schema refuses it (`phase-route-required`, required inputs).
- P2 The review restores wording a repair removed. K8 removes most of it. What is left spends a repair round and ends at the round bound (Q2).
- P3 A repair brief overwritten by a later gate run before its repair applied shows notes for a repair that did not happen. Review-binding R7 already names this window.
- P4 `inject-context` for a second skill under a gate phase is not inspected. The file header of `handoff-route.ts` says no-route dispatches are refused. The deterministic render proof below covers it.
- P5 `test-satellite-network-blueprint.ts` pins `content-verify` to `repairs_with` (agent). It needs the new key pinned too.

### Questions the fork does not ask

- Does the satellite route's `outputs_written` cover `00-network/copy-review.json`? If not, residue triage may flag the seal's write. Not inspected. It belongs to the review-binding leaf.
- Should the orchestrator's step be prose in the blueprint, or a line the gate halt prints with the exact `unit_ids`? I would print it from the halt, so the step cannot go stale.

Cheapest proofs:

- Admission: one deterministic rule test. `content-verify` admits `write-review-copy` with `route: satellite`, refuses it with no route, and `content-writing` does not admit it.
- Render: one deterministic `inject-context --render` of that handoff resolves the satellite lane.
- Gate: one deterministic `verify-network.ts` test on a synthetic network. Seal all pages, reassemble one through real `assemble-page.ts`, and the run halts naming that page, writes no `repairs.json` and leaves `copy-judgment-state.json` byte-equal. After a seal for that page the run proceeds.
- Close: one deterministic `advance-phase.ts` test with four cases. Gate fail, repair, clean review, clean gate closes. A review with an effort failure refuses. A review opened after the gate refuses. A failed repair record followed by a review and a clean gate is accepted, red first on main.
- Notes: one deterministic test that a repair brief carries its items and passes the schema.
- Paid run: the next recording of `workflow/scripts/run-satellite-live-replay.ts`, launched through `akrogon run-check`. That harness plants a faulted sentence and runs one repair round under `content-verify`. After this change its gate rerun halts unless a real one-page re-review runs, so the recording must change anyway. No smaller test proves that a real session follows the scoped lane and does not restore the planted sentence. The harness already asserts the sentence is gone after the repair. The same assertion after the re-review is the proof.

## Q2. What bounds verify, repair and review

### Pick

No new bound. A re-review runs only for due pages. Inside `content-verify` a page becomes due only through a repair round, because the review seals its own edits. So reviews never outnumber repair rounds, and the existing bounds hold the loop:

- B1 `COPY_CYCLE_ROUNDS_BOUND = 2` per phase entry for copy findings. Round three halts `VERIFY_COPY_BOUND` for operator decisions.
- B2 The gate-repairs staging bound. The third consecutive run that stages the same unit and kind prints `HALT: INCOMPLETE` (agent: `skills/_shared/scripts/gate-repairs.ts`).
- B3 The shared rule "At most 2 repair rounds per check per artifact" covers re-dispatches of a blocked review (agent: `skills/_shared/common-boilerplate.md`).

How the copy cycle state survives:

- The cycle is keyed to `blueprint`, `phase`, `current_phase_index`, `phase_entered_at` and `network_id`. An in-phase dispatch changes none of them, so `rounds` and `consumed` stay.
- A body-only review edit leaves the judged entry equal, so accepts stay bound. The evidence hash changes, so the judge must write a new verdict (`VERIFY_COPY_VERDICT_STALE`). That is wanted.
- A review edit to a heading or opening paragraph changes the judged entry and voids an accept bound to that page. Scope limits this: a page that was accepted and not repaired is not due, so it is out of scope, and `check` reports a body change outside the scope (review-binding R6).
- The gate's review-due halt runs before the cycle code and never counts a round.

A finding caused by a review edit is counted like any other. It routes a repair, so it adds a round under B1 and a staging under B2.

Reason: the loop gains a step, not an edge. Lock 2a forbids raising a limit, and none is raised.

Cost: a review edit that causes a new copy finding spends one of the two rounds.

### Rejected

- A review-round counter. It would be a second bound on the same loop with its own state file.
- Raising `COPY_CYCLE_ROUNDS_BOUND` to leave room for review-caused findings. Lock 2a.
- Not counting review-caused findings. The gate cannot tell who caused a finding.

### Evidence

- better-than-training, repo code via agent, 2026-11-24: `verify-network.ts` (`COPY_CYCLE_ROUNDS_BOUND`, `sameCopyEntry`, `freshCopyCycle`, the accept filter by `copyBindingMatches`, the judged entry minus `body_sha256`), `gate-repairs.ts` (`consecutiveStagings`).
- operator, signposts lock 2a, 2026-11-24.

### Pitfalls and what removes each

- P6 Non-copy findings on a different unit or kind each run are bounded by neither B1 nor B2. This is true today. The review adds an editor to it and no new path. Not removed.
- P7 When B2 fires inside `verify-network.ts`, the script returns before saving the copy cycle (agent). A review between runs does not change that.
- P8 A scoped review of many pages may not finish in one dispatch. Split `unit_ids` across sequential dispatches. Never raise a window. Parallel reviews would give the record two writers.

### Question the fork does not ask

After `VERIFY_COPY_BOUND`, an operator `repair_again` sends a page back once. Does that page get a re-review? Under this pick yes, because it is due after the rewrite and the gate halts. I would state it in the leaf so it is not read as a gap.

Cheapest proof: the gate test in Q1 (state file byte-equal across the halt). No extra test.

## Q3. Build, approve and reject

### Pick

Yes, through the reader, at the two places the body binding is already asserted.

- `skills/dev-render-satellite/scripts/render-sites.ts`: beside `assertBodyBindings`, for the same targets, before version resolution and any ledger write. The body binding runs first.
- `skills/admin-satellite-approve/scripts/resolve-gate.ts` `assertReviewedBuilds`: after `assertBodyBindings`. Approve and reject both call this function.
- The halt names each due page and the route `content-review`, as the binding halt does with `rebind=content-review`. At that entry the review handoff takes the printed `unit_ids`, so the rework review is scoped.
- With no record the reader prints its line and nothing is refused (review-binding R4).

Reason: a walk can enter at `network-build`, so the build cannot rely on the gate. The call in `assertReviewedBuilds` follows the body-binding floor from `issues/chart/satellite-gate-rework/forks/rework-route.md` Q3.

Cost: reject is refused for a due page, as it is today for a stale binding.

Replays and fixtures:

- `run-satellite-update-replay.ts` requires `content-verify` to accept on the first pass, on both legs. No repair runs, so nothing becomes due after the seal that review-binding R3 adds.
- `run-satellite-cadence-capture.ts`: the same seal on its update leg.
- `run-satellite-live-replay.ts`: the one harness with a repair round. It needs the real re-review (Q1 paid run), and `check-satellite-live-replay.ts` needs an assertion for it beside its "content-review must be a real write-review-copy session" check.
- Fixture networks hold no record, so render and approve tests read "no record" and are untouched.

### Rejected

- Build only. A page reassembled after the build would reach approve. `SATELLITE_APPROVAL_BUILD_INPUTS_STALE` may already catch that. I did not inspect which files `buildFreshness` counts as inputs. If page files are inputs, the approve call is redundant and should be dropped before it is built.
- A separate check in reject that lets a due page through. Reject shares `assertReviewedBuilds` today, and a second path is a second contract.

### Evidence

- better-than-training, repo code via agent, 2026-11-24: `render-sites.ts` (the `assertBodyBindings` block, targets `siteIds ?? affectedSites`), both `resolve-gate.ts` files, `skills/dev-render-satellite/scripts/run-sites.ts` halt print.
- better-than-training, repo code read by me, 2026-11-24: `resolve-gate.ts` (the staleness checks after the binding call), `run-satellite-update-replay.ts` ("content-verify did not accept on the first pass"), `run-satellite-live-replay.ts` and `check-satellite-live-replay.ts` (grep).
- operator, lock 8a, 2026-11-24.

### Pitfalls and what removes each

- P9 Twelve test files run `prepare-briefs.ts` (grep). Under review-binding R3, prep creates an empty record. Any of them that then runs verify or render without a seal would see every page due. Not inspected which do. The review-binding leaf must check each.
- P10 The approve CLI has no catch around `approveSatelliteGate` (agent). A thrown halt's exit behaviour was not verified. The body-binding halt has the same exposure today.

### Question the fork does not ask

Is the approve-time call needed at all? See the first rejected option. One read of `buildFreshness` answers it.

Cheapest proofs:

- Build: one deterministic test in `skills/dev-render-satellite/test/run-render-sites.test.ts`, which already covers `SATELLITE_BODY_BINDING_STALE`. With a record and one due page it halts with the new code and writes no ledger change. With no record it renders.
- Approve and reject: one deterministic case each in `hooks/tests/resolve-gate.test.ts`, if the approve call survives the question above.
