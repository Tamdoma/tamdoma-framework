# Slot B review

Date: 2026-10-21
Phase: check.review, initial blind review
Base: `8a80781b477f487c012ab16da67aec112b40190e`
Reviewed head: `7227380b25a0a4881a7a047c923ffb7cce9807a7`
Verdict: **ready**

## Findings

No Fixes or Nits. No operator actions.

Reviewed the full ten-file diff against the brief, design, plan, implementation notes and report. Debate artifacts are absent as expected for `debate: no`. No peer review was read.

- F1: All identity consumers use the dispatch handoff, directly or through its path. Completion and the real recheck script resolve the worker after the claim disappears. The log-route gate already reads that same source. No identity reader of `slot_dispatches` remains.
- F2: Claim counting, duplicate refusal, TTL pruning, release and attempt cleanup remain intact. Removing `worker` changes no remaining claim consumer. The explicit sessionless refusal preserves the previous rejection after removing its incidental schema-mismatch cause.
- F3: Changes stay within the leaf. No excluded phase-supersession or handback-offer behavior changed. No dependency, runner, skipped test or filtered configured check was introduced.

Opened `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/hooks/README.md`, `.claude/docs/validation.md` and the affected schema/phase rules. No documented behavior changed: the fix restores completion against the dispatched worker and preserves the documented verification contract. No AREA.md is changed or deleted. No lesson removal is present.

## Verification

All cited logs were read with `akrogon log`. Paths below are relative to this leaf unless absolute.

- C1: Recorded base-red completion actually returns `LOG_FACTS_UNRESOLVED`, field `skill`, because the worker log names `write-batch` while completion expects `meta-batch-slot-1`. `check c1-resumed-completion: 1 implementation/check-c1-resumed-completion-1792570872196-2281405.log`. Current planned command passes: `check c1-resumed-completion: 0 implementation/check-c1-resumed-completion-1792571532063-2626025.log`.
- C2: Recorded base-red spawned recheck reports the same worker/slot mismatch: `check c2-recheck-worker: 1 implementation/check-c2-recheck-worker-1792570855245-2279446.log`. Current planned command passes and the persisted notice names the worker: `check c2-recheck-worker: 0 implementation/check-c2-recheck-worker-1792571535094-2631615.log`.
- C3: The real log-route validator accepts the worker-named log: `check c3-same-skill: 0 implementation/check-c3-same-skill-1792571537725-2635183.log`. Together with C1 this proves that the edit hook accepts the skill completion expects.
- C4: The planned session-cap command passes, including the sixth-claim refusal without a new record: `check c4-claim-cap: 0 implementation/check-c4-claim-cap-1792571541037-2637613.log`.

The base-red evidence is from the pre-refresh base `5ccdda904`, as explicitly recorded in the plan/report. The post-refresh proofs above are on the reviewed head and follow the latest test/helper edits. No proof-command correction was made.

Required configured check: existing `akrogon verify` on reviewed head is green, including hook typechecks. Reused its unchanged-head evidence rather than repeating the full suite: `check cheap: 0 implementation/check-cheap-1792571576124-2642413.log`.

Independent review runs on the reviewed head:

- `akrogon run-check --name review-b-slot-tests -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun test ./.claude/hooks/tests/slot-dispatch.test.ts'`: 24 pass, 0 fail, including every done-criterion. `check review-b-slot-tests: 0 implementation/check-review-b-slot-tests-1792571956457-2979531.log`.
- `akrogon run-check --name review-b-caller-tests -- bun test --isolate ./.claude/hooks/tests/slot-render-fit.test.ts ./.claude/hooks/tests/subagent-stop-handler.test.ts`: 28 pass, 0 fail. Covers the other two changed test files and their real callers. `check review-b-caller-tests: 0 implementation/check-review-b-caller-tests-1792571988361-3009284.log`.

Earlier full-file run remains **inconsistent**: `check slot-dispatch-tests: 1 implementation/check-slot-dispatch-tests-1792571443692-2512891.log` failed while recording a block with `git rev-parse exited 128: fatal: not a git repository`. That shared ledger/git path is unchanged by this leaf. The exact-command retry was green: `check slot-dispatch-tests: 0 implementation/check-slot-dispatch-tests-1792571462515-2531381.log`. The independent current-head run above is also green. No known-red allowance was used.

## Test-Change trailers

Enumerated from `8a80781b477f487c012ab16da67aec112b40190e..HEAD`; checked against the installed `src/test-files.ts` path rule.

Commit `eb8f1abd42c442e91ef56a72aa5dd990a796ebba`:

> Test-Change: .claude/hooks/tests/slot-dispatch.test.ts plan.synthesis test-first for slot-worker-identity — new resumed-completion, spawned recheck and shared-skill cases; resolver cases rewritten to resolveDispatchIdentity(invokedSkill, handoff-or-path); claim calls drop the removed worker field

Accepted: brief C1–C3 and binding design require handoff identity even without a claim. The old resolver assertions contradicted that behavior. Removed worker-field assertions describe a field the design explicitly allows removing after its last reader disappears. Claim/release/cap behavior remains tested.

Commit `7227380b25a0a4881a7a047c923ffb7cce9807a7`:

> Test-Change: .claude/hooks/tests/slot-dispatch.test.ts sessionless-slot case renamed and expectation moved from the removed incidental schema block (Handoff skill mismatch) to the new explicit slot-unattributable refusal; fixture now seeds one deliverable unit file so verification reaches the identity path

Accepted: the traced admission path and plan implementation note explain why the previous mismatch expectation becomes false under the locked identity decision. Rejection remains asserted. The deliverable fixture makes the C1 scenario valid without bypassing verification.

> Test-Change: .claude/hooks/tests/slot-render-fit.test.ts claim and resolver calls updated to the handoff-sourced signatures; no expectation changed

Accepted: required signature migration. The real enforcement assertion still refuses a render over ten pages.

> Test-Change: .claude/hooks/tests/subagent-stop-handler.test.ts claim call drops the removed worker field; no expectation changed

Accepted: required signature migration. Existing stop, release and effort assertions remain.

No reusable Nit is held, so no lesson was added. No code changes or commits were made during review.

## Merge attempt 2026-10-21: red, handed to A

Attempt: `49dbd472-c9cb-4e36-b34b-09318382029c`
Prior reviewed head: `7227380b25a0a4881a7a047c923ffb7cce9807a7`
Rebase target: `5d6e3162dc9a2f1b3e0400d2e06fe74ef235e31a`
Applied and tested head: `0ef1fb7efd0b7e528626bd3c1fbde38ed5930b85`
Rejected verify run: `570ad559-ff5c-4bbe-8caa-276ee7f5db03`

The command applied the rebase and ran `akrogon verify --attempt 49dbd472-c9cb-4e36-b34b-09318382029c`. Configured failing merge command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Evidence: `check verify: 1 implementation/check-verify-1792572294680-3083367.log`, read with `akrogon log`. Cheap stage passed. Core stage failed with two named real CLI fixture tests in `.claude/hooks/tests/enforcement-parity.test.ts`; 4427 hook tests passed, two failed. The runner completed, and `framework:verify:core` and `framework:verify` exited 1.

- F4, Fix: `pretool-skill-baseline: allowed_slot_dispatch_writes_record` still requires `slot_dispatches["sess-slot-allowed:meta-batch-slot-6"].worker === "write-batch"` in `.claude/hooks/tests/harness/fixtures/pretool-skill-baseline.json`. Its real Skill admission runs `claimSlotDispatch`, whose leaf change deliberately removes this field under D2. The live full suite therefore fails with `State missing expected subset` naming that field. This blocks the required merge check. Correct the fixture to prove the remaining claim record contract, citing the locked design and D2.
- F5, Fix: `pretool-skill-baseline: blocked_unmapped_slot` in the same fixture still requires stderr `Handoff skill mismatch`. Its real sessionless slot dispatch now reaches this leaf's explicit `slot-unattributable` rejection, as recorded in the implementation note and already reflected in `slot-dispatch.test.ts`. The full suite fails with `Stderr missing: "Handoff skill mismatch..."`. This blocks the required merge check. Correct that outdated expectation while retaining the refusal assertion, citing the real admission path and the implementation note.

Both causes are in the leaf diff, so the unrelated-red retry and known-red allowance do not apply. B made no repair and did not repeat the unchanged full run. The initial targeted review missed this fixture consumer; the complete merge suite exposed it.

### Handed to A

F4 and F5 both require correcting existing test expectations. This is the merge/check-repair exception, not a mechanical repair B can perform. Update the fixture with a `Test-Change:` trailer citing the design/real admission behavior, record the rejected run above and current corrected proof, and rerun the required checks through `akrogon verify`. No product change or new proof machinery is indicated by these failures.

No push or merge occurred. The worktree remains clean at the rejected head.

## Re-check 2026-10-21 after check.fix

Verdict: **ready**. F4 and F5 are resolved. No new Fixes, Nits or operator actions.

Reviewed repair range: `0ef1fb7efd0b7e528626bd3c1fbde38ed5930b85..f963877cc5f7822da2b1eee8372788fafb7a30b2`. Base remains `5d6e3162dc9a2f1b3e0400d2e06fe74ef235e31a`; the report records a no-op refresh. Independently computed `git range-diff 5d6e3162dc9a2f1b3e0400d2e06fe74ef235e31a..0ef1fb7efd0b7e528626bd3c1fbde38ed5930b85 5d6e3162dc9a2f1b3e0400d2e06fe74ef235e31a..f963877cc5f7822da2b1eee8372788fafb7a30b2`: both existing commits are unchanged, with only repair commit `f963877cc` added. Evidence read back: `check recheck-b-repair-diff: 0 implementation/check-recheck-b-repair-diff-1792572548931-3271438.log`.

The sole changed file is `.claude/hooks/tests/harness/fixtures/pretool-skill-baseline.json`. F4 now checks the real claim's session, slot and handoff path instead of the removed worker field. F5 retains exit 2 and requires the actual `slot-unattributable` refusal. The occupied-slot fixture drops the obsolete field while retaining the occupied-slot rejection. No cases, runner configuration or product behavior changed. Opened the live fixture runner, claim/admission implementations, hooks AREA and validation docs. No documented behavior changed, no AREA file changed and no lesson was removed.

Repair trailer in `f963877cc5f7822da2b1eee8372788fafb7a30b2`:

> Test-Change: .claude/hooks/tests/harness/fixtures/pretool-skill-baseline.json merge-run failure evidence 570ad559 — worker field gone under D2, sessionless slot refusal is slot-unattributable; occupied-slot seed updated to the real record shape; no surviving expectation weakened

Accepted against the recorded real CLI output, D2 and the live sessionless admission path. The fixture matches the installed `src/test-files.ts` rule. Earlier trailers remain as previously reviewed.

The implementation report preserves the rejected full command, both failures, rejected base/head, reproduction command and repaired head/result. Its narrow replay uses the same real fixture runner and was red on the rejected head. This is the permitted narrow reproducing command after a red merge, not a correction to a planned proof command.

- Red: `akrogon run-check --name repro-fixture-red -- bun test -t "pretool-skill-baseline" ./.claude/hooks/tests/enforcement-parity.test.ts`, on rejected head `0ef1fb7ef`: seven pass, both F4/F5 fail. `check repro-fixture-red: 1 implementation/check-repro-fixture-red-1792572460722-3262819.log`.
- Green: same runner, arguments and scope under label `repro-fixture-green-head`, on repaired head `f963877cc`: nine pass, zero fail. `check repro-fixture-green-head: 0 implementation/check-repro-fixture-green-head-1792572516495-3269711.log`.
- Required checks: `akrogon verify` on repaired head is green. `check cheap: 0 implementation/check-cheap-1792572509991-3264104.log`.

Read all three logs with `akrogon log`. Existing C1–C4 proof inputs are unchanged by this fixture-only repair, so those proofs stand. The full merge suite remains the next merge attempt's responsibility. No repeat checks were needed for this unchanged head. No code edits or commits were made during re-check.
