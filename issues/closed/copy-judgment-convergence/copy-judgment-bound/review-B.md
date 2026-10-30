# Slot B review — 2026-10-30

Verdict: **fix**.

Base: `ce988010ebd3bf2fb3b7d7dd042a4f06d08026bc`.
Reviewed head: `a80aee2f024078cc73502d63417e50ee531d8aa4`.
Initial review of the whole diff, performed blind. No peer review was read or discussed. No product or repository test file was changed, and no commit was made.

## Evidence

The verifier below is `.claude/skills/write-satellite-content/scripts/verify-network.ts`; test locations refer to `.claude/skills/write-satellite-content/test/verify-network.test.ts`.

- **E1** `check review-b-boundary-proofs-current: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-review-b-boundary-proofs-current-1793325117699-3938357.log`. Read back with `akrogon log`. Ten boundary cases fail on this head, covering F1–F9 plus F3's omitted-direction variant. These are leaf-caused failures against the locked outcomes, not base reds. No retry or known-red exemption applies.
- **E2** Reproduce from this worktree: `akrogon run-check --name review-b-reproduce -- python /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/review-b-reproduction.py`. The saved proof copies the existing test file into the run's TMPDIR, resolves imports to the real worktree, adds cases inside the existing fixture scope and invokes `bun test <temporary-file> -t REVIEWB`. It does not mock the verifier. Its temporary copy and fixture roots are removed. Setup ran first under the configured install lock.
- **E3** `check review-b-lines: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-review-b-lines-1793325073574-3937581.log` and `check review-b-final-scope: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-review-b-final-scope-1793325117887-3938443.log` retain numbered source, test expectations, commit times and the unchanged worktree.
- **E4** Existing implementer evidence was read with `akrogon log`: `check final-satellite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-final-satellite-1793324809288-3914916.log` (529 pass), `check final-v2close: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-final-v2close-1793324812754-3916363.log` (4 pass), `check final-adapter: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-final-adapter-1793324820002-3917267.log` (30 pass), and `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-cheap-1793324857077-3921764.log` (configured verification).
- **E5** `check review-b-docs-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-review-b-docs-tests-1793324902317-3933742.log` retains the test/doc diff; `check review-b-inventory: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-review-b-inventory-1793324888476-3933218.log` retains all commit trailers.

The planned direct suite commands were used. These runs follow the latest changes to their tests and helpers: HEAD's last fixture change was committed at 02:46:35 +01:00, before final-satellite at 02:46:49. No planned test or runner was skipped, filtered or disabled in the implementation diff. Existing green checks were reused because the reviewed code has not changed. The report incorrectly describes cheap as including the satellite-content suite; `package.json:179` does not include it. Its separate green direct run supplies that required evidence, so that wording alone is not a blocking verification gap.

The existing green tests miss the sequences below, and several assert the opposite of the contract. They do not establish that all criteria hold.

## Fixes

### F1 — New findings bypass the two-round bound

Verifier:2404–2415 filters bound candidates to `o.kept`. A normal repair can create a new framing collision on an edited page, which is exactly the new-finding source this leaf must handle. After two charged waves, a valid new finding routes a third wave and persists `rounds: 3`; E1/F1 observes exit 0 and no bound halt. Continuing to introduce new findings can keep routing indefinitely. This breaks brief criterion 3, plan D6 and verify.md's stated two-round bound. Check all live findings at the bound and record every residual requiring a decision. Only the explicitly sent-back residual's one further attempt is exempt.

### F2 — Rechecks compare against the first judgment forever

Verifier:2371 retains `cycle.baseline` instead of advancing it alongside `verdict_snapshot`. After a writer edits a page and a later judged pass accepts that evidence, a subsequent new finding on the now-unchanged page is still treated as changed. E1/F2 performs first judgment → judged edit → pass → new finding without any further page edit; the verifier routes it with exit 0. This reopens already-judged copy and breaks criterion 2 and the design's explicit latest-judgment baseline. Update the baseline on each judged pass.

The planned criterion-2 test at test:2650–2684 currently judges the edited page in a kept pass, then expects a new finding on that same unchanged entry to route again. That expectation contradicts the locked result and must be corrected by A.

### F3 — Kept findings require identical passages and directions

Verifier:1932–1934 treats a reference as kept only if page identity, passage and direction all match. The contract defines kept membership by the referenced finding and its page subset. Rechecks legitimately report current passages and rewrite repair directions. E1/F3 changes only directions on the same referenced pages and gets `VERIFY_COPY_VERDICT_INVALID: new finding names no changed page` instead of routing the kept finding. A changed passage can also incorrectly remove unchanged affected members from routing. This breaks criterion 2 and the documented recheck contract.

E1/F3b also shows that omitting directions for a bound-stopped finding prevents the required bound stop. Preserve kept identity by page membership and require directions only after determining which repairs actually route, as the binding design requires.

### F4 — A consumed acceptance never expires after a later judged edit

Verifier:1871–1880 validates bound entries only when first consuming an accept. It then removes the awaiting record containing those bound entries. Verifier:1939–1941 skips later kept findings based solely on the consumed accept. A floor or other repair on an accepted page can change its opening while this phase entry remains active. E1/F4 accepts a bound residual, changes that page's opening, rebinds a kept verdict and receives exit 0 with `repairs: []`. The old operator approval incorrectly allows close on changed judged evidence. This breaks criterion 5. Retain the acceptance binding and revalidate it on later runs, including runs without decision arguments.

### F5 — An identical repair_again replay is rejected

Verifier:1854 rejects every previously consumed `repair_again`, even when its reference, choice and reason match exactly. The documented collect/rerun flow carries the same decisions file twice. E1/F5 observes `VERIFY_COPY_DECISION_INVALID: conflicting decision for consumed f0` on the second invocation. This breaks criterion 5 and the design's idempotent replay rule. A replay must not authorize a second attempt, but must remain a no-op.

The test at test:2917–2943 submits an identical decision twice and expects the second submission to fail. The implementation report explicitly chooses that behavior over the locked replay rule. A must correct this expectation. It is distinct from refusing a genuinely new second repair authorization.

### F6 — One repair_again grants unlimited later repair waves

Verifier:1937–1938 considers any historical consumed `repair_again` for the reference an active sent-back authorization. No consumed-wave check removes that privilege. After the permitted extra repair attempt, an ordinary recheck without decision arguments still reroutes the residual and remains exempt from both the bound and round charging. E1/F6 observes another two-page repair wave with exit 0 and `rounds: 2`. This breaks criterion 5's exactly-one-further-attempt outcome and plan D8. Consume the routing privilege once while retaining replay history separately.

### F7 — Nested invalid state is accepted, making discard recovery unavailable

Verifier:1652–1676 validates array containers but not the stored findings, baseline members, awaiting entries or consumed entries. Criterion 1 and the locked state contract require shape failure to halt with its discard recovery. E1/F7 replaces a stored awaiting entry with an empty object and submits a valid pass verdict. Loading accepts the file, then reporting crashes with `undefined is not an object (evaluating 'entry.pages.map')`, without `VERIFY_COPY_STATE_INVALID` or the recovery instruction. The same incomplete validator also treats the file as valid when deciding whether to refuse `discard_state`. Validate the persisted shape at the load boundary before trusting its nested data. This is the explicitly required invalid-state scenario, not an unsupported production-input claim.

### F8 — Decisions leak between different findings that reuse a snapshot position

Verifier:1937–1940 consults consumed decisions by `f<position>` alone, ignoring their generation and finding identity. Snapshot positions are reused when a judge closes old findings and introduces new ones. E1/F8 accepts a peer-only f0 residual, introduces a different collision on an edited affected page at position 0, routes its second charged wave, and then keeps that new finding by reference. The old peer acceptance suppresses the new finding: exit 0, `repairs: []`, instead of the required bound halt. This is unapproved acceptance of a different collision and breaks criteria 3–5 and the design's generation-scoped decisions. Scope consumed decisions to the correct stored finding across snapshot changes.

### F9 — Acceptance binds pages removed from the residual

Verifier:2387–2389 expands a kept residual's binding to the prior snapshot finding's entire page set. The design binds acceptance to the finding's own named affected and peer pages, including a kept subset. E1/F9 first reduces an affected-plus-peer finding to a peer-only residual, edits only the removed affected page, and accepts the unchanged peer residual. It halts as voided, although no page the residual names changed. This blocks the accept path in criteria 4–5. Bind the residual's actual pages.

The planned criterion-5 test at test:2826–2881 edits site-1 after `seedResidual` has reduced the finding to peer-9 only and expects that edit to void acceptance. A must correct that expectation or seed a residual that actually names site-1.

### F10 — The judge instructions prohibit valid new-finding context

`subroutines/phases/verify.md:88` says a new finding “may name only changed affected pages.” Its real consumer is the judging session's verdict writer. A new collision between an edited page and an unchanged peer must name both passages; a new collision on a changed peer alone must become a no-routing residual. Following this instruction removes that context or prevents the residual from being reported. The locked design and criterion 2 instead require at least one changed named page, and restrict only *repair routing* to changed affected pages. Correct this instruction to distinguish finding membership from routing.

## Test-Change trailers

The changed-file rule in installed akrogon `src/test-files.ts` matches all four changed existing test files. E5 contains every trailer in base..HEAD:

| Commit | Path and cited source | Judgment |
|---|---|---|
| `639ea109dd` | `verify-network.test.ts`: five criteria, phase-entry fixture, removal of inert peer-only finding | Additions and fixture seed are authorized. Removing the old peer-only pass input is justified by criterion 3's residual halt. Some new expectations are wrong under F2, F5 and F9. |
| `639ea109dd` | `v2-close-order.test.ts`: halted/accepted/floor close cases | Valid additions proving the existing close machinery. No old assertion is removed. |
| `974e5a7528` | `verify-network.test.ts`: sibling directions contract at `ce988010eb` | Valid fixture update for that base contract. |
| `3e252b22ad` | `verify-network.test.ts`: route row gains `cross_site_copy_review`, cites plan D8 | The exact plan item is D9, but the brief and D9 substantiate the change. No blocking source gap. |
| `a80aee2f02` | `content-batch-negative.test.ts`: required phase-entry fixture | Valid, existing outcomes retained. |
| `a80aee2f02` | `readable-outbound-links-e2e.test.ts`: required phase-entry fixture | Valid, existing outcomes retained. |

No other existing test expectation changes or test-disable changes were found. The close fixtures exercise the real unchanged advance-phase close rule. The new verifier tests exercise the real verifier through the existing in-process boundary. No live judge call is required or claimed. Planned red-before evidence and final green evidence exist, but the wrong expectations and missing later-state cases above prevent acceptance.

## Docs, scope and disposition

Opened `docs/reference-index.md`, the skills AREA entry, the changed verify procedure and the unchanged phase/close consumers. No AREA.md is changed or deleted in this diff. F10 is the documented-behavior defect; the procedure's bound/baseline/replay claims also expose F1, F2 and F5. No lesson-file change is present.

The gate-repairs disposition route is consistent with the existing envelope/close machinery. Direction generation, floor logic, residue triage and advance-phase remain outside this leaf's implementation scope.

Nits: none. Operator actions: none. No unrelated cleanup or lesson changes are proposed.

B should repair doable product/doc Fixes, then hand the existing expectation corrections for F2, F5 and F9 to A under the skill's repair split. The implementation report must drop its claimed contract exceptions after repair.

## check.repair — 2026-10-30

Reviewed starting head: `a80aee2f024078cc73502d63417e50ee531d8aa4`.
Repaired head: `691340b49794526458e85b4f4a099f8acb1cd5e3`.
Base unchanged: `ce988010ebd3bf2fb3b7d7dd042a4f06d08026bc`. No branch refresh was needed.

Product and documentation changes for B F1–F10 and A F1 are committed. **The leaf still requires check.fix:** three pre-existing test expectations contradict the locked outcomes and remain untouched for A.

### Commits by finding

| Finding | Reproduction commit(s) | Product/doc commit(s) |
|---|---|---|
| F1 | dfa339e29c | 9ec7b4f423, 9082b1633a |
| F2 | f6b2847371 | 70307211fa |
| F3 | 5e745703cc | 25d5bf884e |
| F4 | 9689321abc | cd59356154 |
| F5 | 252c456991 | 8895a04fa5 |
| F6 | 8689b9f639, 434622f108, d96bf85595 | dfd37b5d6c, 691340b497 |
| F7 | 88f15dd876 | cc4ca90d0f |
| F8 | 13a80a9085, d34ae334a7 | 18a123db43, a7cd380f30 |
| F9 | a83dbce277 | 2c4fc74f59 |
| F10 | documentation evidence | 62b4b996d6 |

Each behavior finding has one new reproduction test in the existing verifier suite, committed after its red run and before its product repair. The F6 and F8 cases were extended within those same reproduction tests after additional checks exposed incomplete handling. Every B test commit has its exact-path `Test-Change:` source trailer. No original test assertion, fixture or expected output was corrected.

- **F1:** all ordinary routed findings count toward the bound, including new findings. Halts also delete the current handoff's stale findings/repairs files. F3's same-handoff bound case exposed that the old temporary halt document could not be resolved by gate-repairs and that the emitter deliberately leaves existing files untouched. Removing the unnecessary temporary emission path fixes this within the verifier.
- **F2:** each judged verdict advances its judged-entry baseline; missing verdicts retain the previous baseline.
- **F3:** kept membership uses the recorded page subset. Direction validation and repair emission occur after residual/bound decisions, so bound-stopped findings need no directions.
- **F4:** consumed accepts retain their page bindings and expire when those judged entries change, including runs without decision arguments.
- **F5:** identical consumed repair decisions replay without adding consumption records or changing the state/envelope on the same wave.
- **F6:** a newly consumed repair decision authorizes one wave. Replays reproduce only that wave's verdict and original handoff, without charging another round. A new handoff or a later recheck cannot reuse the exemption. The follow-up search covered both historical-consumption routing predicates and wave charging. The initial repair lacked the handoff identity, and its extended reproduction showed that exact decision replay under another gate could otherwise route again. The fixture itself uses one path for both handoff IDs; its final step now restores gate-1 before checking gate-1's receipt.
- **F7:** the existing Ajv dependency validates the complete persisted state, including nested findings, judged entries, awaiting records, consumption records and non-negative counters. The invalid-file backup and reasoned discard path remain intact. Incomplete old consumption records fail explicitly through that recovery path instead of being silently trusted.
- **F8:** consumption records track their position through kept-finding ancestry; closed findings become inactive. Awaiting generations retain their own repair history instead of borrowing another finding's positional history. The search covered routing, replay lookup, awaiting-record creation/merge, persistence and disposition lookup. An intermediate content-equality shortcut was removed after the extended reproduction showed it could turn an identical unreferenced finding into a kept one. Explicit references remain required.
- **F9:** residual acceptance binds only the residual's named pages.
- **F10:** the judge instruction now permits unchanged pages and peers as collision context while limiting repair routing to changed affected pages. Before: “may name only changed affected pages.” After: at least one named page must have changed, with routing restricted separately.

These are first-round repairs. The supplementary F6/F8 red/green runs above address incomplete handling discovered within this pass, rather than deferring it to another review.

### Red-before and current evidence

All cited logs were read back with `akrogon log`. The retained red runs below each name the reproducing case and fail on the reported product behavior. The log named `repair-b-f3-green` was an intermediate **red** run that exposed the stale receipt, not passing proof.

- `check repair-b-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-repair-b-f1-red-1793325388974-3943307.log`
- `check repair-b-f2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-repair-b-f2-red-1793325404812-3943973.log`
- `check repair-b-f3-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-repair-b-f3-red-1793325426959-3944696.log`
- `check repair-b-f3-green: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-repair-b-f3-green-1793325427612-3944919.log`
- `check repair-b-f4-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-repair-b-f4-red-1793325491686-3946408.log`
- `check repair-b-f5-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-repair-b-f5-red-1793325561606-3948315.log`
- `check repair-b-f6-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-repair-b-f6-red-1793325587534-3949099.log`
- `check repair-b-f6-handoff-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-repair-b-f6-handoff-red-1793325970290-4003871.log`
- `check repair-b-f7-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-repair-b-f7-red-1793325818938-3997893.log`
- `check repair-b-f8-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-repair-b-f8-red-1793325669309-3991586.log`
- `check repair-b-f8-unreferenced-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-repair-b-f8-unreferenced-red-1793325952565-4002973.log`
- `check repair-b-f9-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-repair-b-f9-red-1793325535925-3947540.log`
- `check repair-b-f10-doc: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-repair-b-f10-doc-1793325874955-3999147.log`

Current proof on the final committed head:

- `check repair-b-current-proofs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-repair-b-current-proofs-1793326030019-4006449.log` — 24 pass, including all nine B reproductions and 15 existing criterion/floor cases. This includes planned proofs B did not write for phase identity/recovery, reference routing, unchanged/new pages, bound/residual halts, accept/floor separation, unknown references, replay and stop.
- `check repair-b-v2close-current: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-repair-b-v2close-current-1793326029413-4005801.log` — the exact planned isolated close-suite command, 4 pass.
- `check repair-b-satellite-current: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-repair-b-satellite-current-1793326039385-4005635.log` — the exact planned `bun run test:satellite-content`, 535 pass / 3 fail. The only failures are the three expectations handed to A below. There was no skipped or disabled case, base-red claim or retry exemption.
- `akrogon verify` — `verify leaf 691340b49794526458e85b4f4a099f8acb1cd5e3: green`; configured cheap evidence: `/home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-cheap-1793326062706-4007776.log`, read back without errors. This verifies the configured checks, including typechecks, and does not replace the still-red required satellite suite.
- `check repair-b-final-inventory: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-repair-b-final-inventory-1793326115584-4018900.log` — committed head, clean worktree and whitespace check.

The source, test and helper changes all precede the current proof runs. No dependency or runner configuration changed. No live/paid action, grant or operator credential was required. Temporary proof fixtures were cleaned by the existing test cleanup. Only the verifier, its existing test file and the one procedure paragraph changed in the worktree.

### Handed to A

- **F2:** correction of an existing test expectation, reserved for A. In `criterion 2: a new finding routes only to its changed affected pages; body-only edits do not count`, the test performs a kept judgment before introducing the new finding, so that page is now unchanged against the latest baseline. Correct the case setup to introduce the new finding on a genuinely new judged edit while retaining proof that only changed affected pages route and body-only edits do not. Existing runner and helpers suffice.
- **F5:** correction of an existing test expectation, reserved for A. In `criterion 5: repair again routes the sent-back residual once; a second attempt is refused`, the second invocation submits the exact same decision against the same verdict/handoff. That must be a no-op, not a conflicting decision. Retain proof that a genuinely new further authorization cannot refill the attempt.
- **F9:** correction of an existing test expectation, reserved for A. In `criterion 5: an accept voids on a judged-entry change and keeps on a body-only change`, `seedResidual` leaves only peer-9 named, then arm A edits removed site-1. Bind the test's residual to the page it edits, and retain both changed-judged-entry invalidation and body-only preservation. Existing runner and helpers suffice.

A must rerun the exact planned satellite suite after these corrections. The product-side changes for these findings are implemented, but acceptance of the complete criterion proof remains pending that run.

Operator actions: none. A's positional-reference Nit is covered by F8. Sent-back awaiting entries drop from the successful state through the existing filtered `awaitingNow`; no separate accumulation fix was added. B holds no separate reusable Nit for this handoff.

Next requested phase: `check.fix`, slot A.

## check.review recheck — 2026-10-30

Verdict: **ready**.

Original reviewed base: `ce988010ebd3bf2fb3b7d7dd042a4f06d08026bc`.
Original reviewed head: `a80aee2f024078cc73502d63417e50ee531d8aa4`.
B's repaired handoff: `691340b49794526458e85b4f4a099f8acb1cd5e3`.
Current reviewed head: `89b112ee85e262ef0f6a553d3029f70d99bca0d9`.

The recorded B repair work remains the evidence for a80aee2f02..691340b497. The only additional commit is `89b112ee85`, whose parent is exactly B's handoff. No check.fix branch refresh occurred, so no range-diff is needed. This recheck inspected that remaining test-only diff and confirmed the earlier repairs against the current proof results. No product code, runner, dependency, fixture helper, AREA.md, lesson file or doc changed in A's correction.

### Findings confirmed

- **F2 resolved:** the changed-page test now introduces the new finding immediately after the edits. Removing the intermediate kept judgment leaves the comparison baseline at the first judgment, so it still proves changed affected pages route and body-only edits do not. Kept-reference routing on unchanged pages remains covered by `criterion 2: a kept finding routes only its named subset` and `F3 a kept page subset allows current passages and directions, and needs none at the bound`. The separate F2 reproduction still catches failure to advance the baseline.
- **F5 resolved:** identical repair-decision replay must succeed without changing cycle state. A different reason for the consumed reference still fails. The separate F6 reproduction retains the one-further-attempt check, including later runs and a different handoff.
- **F9 resolved:** both arms now edit peer-9, which is the residual's actual named page. The judged opening edit invalidates acceptance; a later body-only paragraph preserves it. The assertions still inspect the refusal/consumption state and successful disposition with empty repairs.

The previously implemented F1, F3, F4, F6, F7, F8 and F10 repairs remain unchanged. All nine B reproductions pass in the current full suite. A F1 is covered by B F1's bound reproduction. All initial blocking findings and all three handed-off expectation corrections are resolved.

The new `Test-Change:` trailer in `89b112ee85` names the exact existing test path and cites the review-B F2/F5/F9 handoff. It satisfies installed akrogon's `src/test-files.ts` rule. Each changed expectation is substantiated by the brief/design outcome described above; no unrelated expectation or past-regression guard was removed. The changed tests still invoke the real verifier through the existing boundary.

### Verification

Read all evidence with `akrogon log`:

- `check fixa-red-check: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-fixa-red-check-1793326284295-4022191.log` — the same three old expectations failed before A's correction.
- `check fixa-criteria: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-fixa-criteria-1793326381170-4023648.log` — 26 cycle cases pass.
- `check fixa-satellite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-fixa-satellite-1793326397536-4023836.log` — exact planned `bun run test:satellite-content`, **538 pass / 0 fail**, including every B reproduction and the three corrected tests.
- `check fixa-v2close: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-fixa-v2close-1793326400573-4025344.log` — exact planned isolated close suite, **4 pass / 0 fail**.
- Configured `akrogon verify` is green on `89b112ee85`; its current kept cheap log is `/home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-cheap-1793326418882-4025961.log`, with that head recorded and no failed checks.
- `check recheck-b-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-recheck-b-diff-1793326447586-4036649.log` — unique authoritative leaf, current head, clean worktree, complete new commit/trailer/diff and whitespace check.
- `check recheck-b-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-recheck-b-context-1793326481870-4037432.log` — exact parent and commit time, current procedure and corrected test bodies.

The full satellite and close runs follow the latest test commit; there is no later test/helper edit. The commands retain the planned runner semantics and all cases. No proof-command correction, known-red exemption or live judge call is claimed. Existing current evidence was reused rather than rerunning completed checks.

No documented behavior changed in A's test correction. The current verify procedure was read against its repair contract. No new blocking finding, Nit or operator action was introduced by the repair. B holds no reusable Nit requiring a lesson entry.

Requested destination: `merge`.

## merge — 2026-10-30, attempt 798dd905-6e7a-422d-b407-aec1e8ba971d

Applied top and tested head: `89b112ee85e262ef0f6a553d3029f70d99bca0d9`.
Rebase target / batch built_on: `ce988010ebd3bf2fb3b7d7dd042a4f06d08026bc`.
The existing branch is clean and still equals the supplied top. No fetch or rebase was performed.

The automatic land run handed over red merge receipt `b8bb48bd-6021-4cb3-9987-d9db45710a20`. Its sole configured merge command was exactly `bun run framework:verify`, exit 1. Read the receipt and retained output:

- `check merge-b-red-receipt: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-merge-b-red-receipt-1793326842957-74844.log`.
- Red command output: `/home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-verify-1793326767520-4078370.log`, read with `akrogon log` and focused on failing test blocks. The satellite-content suite itself passed 538/0 inside that merge run.

All five failing cases exit at the new phase-entry precondition:

`VERIFY_PHASE_ENTRY: snapshot is "unreadable", expected a content-verify entry for <network_id>`.

Affected fixture consumers:

- **M1:** `.claude/hooks/tests/client-voice-spine.test.ts`, stage-4 compatibility and stage-5 post-review compatibility cases, network `summit-notes-2026-q4`.
- **M2:** `.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts`, mixed-peer network case, network `editorial-identity-e2e-2026-q1`.
- **M3:** `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts` via `one-client-link-e2e-runner.ts`, six-site real verify/audit case, network `one-client-link-e2e-2026-q2`.
- **M4:** `.claude/workspaces/seo/satellite-network/test/rework-content-review.test.ts`, refreshed-evidence finalize/verify case, network `summit-notes-2026-q4`.

Judgment: these are caused by the leaf's required phase-entry gate, not base reds or flaky output. The fixture invokers still need the same mechanical state seed already added to the satellite-content consumers. No assertion, expected result, captured content or operator authorization needs correction. Seed the root workspace selector and matching content-verify workspace state at each verifier boundary, then commit the fixture-only change with one `Test-Change:` trailer per existing test path and rerun only through `akrogon verify --attempt 798dd905-6e7a-422d-b407-aec1e8ba971d`.

### Merge fixture repair and green rerun

Mechanical fixture repair: `3100b7fe72bd8dafdca95b22969e97d46c1eedfd`, 19 added lines across the four fixture consumers above. It seeds only the required content-verify entry (root selector where absent, blueprint, bound network, phase, index and entry time). Existing assertions, expected results, recorded content, verifier behavior and runner configuration are unchanged. Each touched test path has a source-backed `Test-Change:` trailer. No new live/paid action or re-recording occurred.

- `check merge-b-fixture-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-merge-b-fixture-diff-1793326923513-76320.log`.
- `check merge-b-fixture-commit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-merge-b-fixture-commit-1793326938918-76703.log`.
- `akrogon verify --attempt 798dd905-6e7a-422d-b407-aec1e8ba971d`, run `169a1289-164a-4380-9850-8c4a32a59730`, completed `verify merge 3100b7fe72bd8dafdca95b22969e97d46c1eedfd: green`.
- `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/copy-judgment-convergence/copy-judgment-bound/implementation/check-verify-1793327182910-76879.log`, read back with `akrogon log`. All five previously failing cases now pass; the required satellite-content suite remains 538/0 inside the complete merge check.
- No advisory failure or unresolved operator action remains. The red was leaf-caused, so no unchanged-head retry, known-red comparison or base-red issue filing was appropriate.

The completion owner's ISSUE.md and both leaf briefs were gathered. Proceeding to the attempt-bound landing gates.





