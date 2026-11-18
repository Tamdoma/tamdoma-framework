# walk-rewind: slot B initial review

Date: 2026-11-18
Phase: check.review
Base: `08e322db25ae3b550cff210c1a5c8c44cb3637c3`
Reviewed head: `9a8139477f10ed74321226b7015da818453e3d10`
Verdict: **ready**

## Findings

No Fixes, Nits, or operator actions. Reviewed independently without reading
the peer review or contacting the peer. No code edits or commits in this pass.

## Contract and implementation review

Read the brief, design, complete plan and implementation report, then the
12-file base-to-head diff. Followed `docs/reference-index.md` into the hooks
and workflow area pages, `phase-lifecycle.md`, `invoke-contract.md`,
`interaction-checkpoints.md`, `parallel.md`, `state-and-modes.md` and
`blueprint-call.md`. No AREA.md changed, so no changed-area path inventory
applies. No lesson list was used as review input and no lesson was removed.

| Criterion | Judgment |
|---|---|
| C1: checked rewind, fresh entry, preserved walk, target admission | `rewindChecked` resolves the effective sequence before mutation, refuses a stale tuple, changes only the tuple and active skill, and preserves blueprint, bindings and selected extensions. The CLI uses the root lease and progression writer. RW1/RW2 and the spawned CLI case exercise these boundaries. |
| C2: record pruning and checkpoint re-arming | Checked every D2 record class against its live type and consumers. Dispatches, attempts and deferrals use handoff attribution. Failed attempts are included. Phase-field stores, checkpoint outcomes, the legacy gate and cohort covering slot follow the plan. Earlier records remain. Deleted dispatch commit evidence uses the same extracted staging helper as forward cleanup. Manual targets arm immediately. Worker checkpoint targets have no gate until their fresh completion uses the existing posttool checkpoint branch. RW3/RW4/RW9 cover the changed transition. |
| C3: old completion evidence cannot admit the next slot | Both handoff and log mtimes must meet the new entry time. The current-phase and earlier-phase admission branches remain intact. RW5 covers refusal after an actual rewind, cases 15/16 discriminate each stale file, and case 17 admits fresh evidence. |
| C4: refusal without transition | Unfinished active-blueprint dispatches, absent/equal/later targets and this walk's open caller frame all refuse before the pruning or write transform. The frame is read from the root sentinel and matched to the active workspace and blueprint identity. RW6/RW7/RW8 cover the named refusals and the foreign-frame allowance. |
| C5: dead reset readers and protocol removed | Checked the validator deletions and orchestrator changes. Step 0a and the dangling protocol reference are gone. The saved absence proof is green. Checked-writer guidance names the new CLI in the affected documents and tuple refusal messages. |

The extraction of `stageDeletedDispatchFiles` preserves the forward path's
reason, commit key, enabled predicate and held-file replacement behavior.
Traced checkpoint completion through `posttool/posttool-core.ts`, and normal
handoff creation through the resolver and log collision guard. A new draft
uses a new handoff ID and log path, so retained old logs do not require
overwriting completed-run evidence to rerun the target.

## Verification evidence

Read the cited saved logs with `akrogon log`. Existing evidence is current:
the last test-fixture correction and product commits were committed at
09:50:49Z, before the final proofs starting at 09:50:52Z. No later test,
fixture, helper, runner or configuration change exists at the reviewed head.
The test commands use the plan's unfiltered `bun test --isolate ./...`
boundaries. No proof-command correction, skip or disabled planned test was
introduced.

Paths below are relative to this leaf's `implementation/` folder.

| Evidence | Saved result |
|---|---|
| `bun test --isolate ./.claude/hooks/tests/manual-phase-close.test.ts` | `final-manual-phase-close`: exit 0, 26 pass / 0 fail. `check-final-manual-phase-close-1794995453249-319776.log` |
| `bun test --isolate ./.claude/hooks/tests/validate-phase-sequence.test.ts` | `final-validate-phase-seq`: exit 0, 27 pass / 0 fail. `check-final-validate-phase-seq-1794995453759-320659.log` |
| `bun test --isolate ./.claude/hooks/tests/phase-advance-replays.test.ts` | `final-phase-advance-replays`: exit 0, 50 pass / 0 fail. `check-final-phase-advance-replays-1794995475783-321662.log` |
| Criterion-5 absence proof | `final-c5-grep`: exit 0, empty output. `check-final-c5-grep-1794995476064-331267.log` |
| Remove freshness predicate temporarily | `deliberate-break-freshness`: exit 1, exactly cases 15/16 fail by admitting stale evidence. `check-deliberate-break-freshness-1794995441470-315460.log` |
| Disable caller-frame refusal temporarily | `deliberate-break-frame`: exit 1, RW8 fails with `rewound` instead of `refused`. `check-deliberate-break-frame-1794995446297-316850.log` |
| Configured repository check through `akrogon verify` | `cheap`: exit 0. `check-cheap-1794995506918-332515.log`. Verify run `72fc7139-fdc8-4fda-bfb8-c48654e1548e` in `issues/verify-runs.jsonl` records the exact reviewed SHA/tree, setup 0 and cheap 0. |

The earlier fail-first runs and the two planned deliberate breaks establish
the expected red-to-green discrimination. The fixture-mismatch log
`check-u1-manual-phase-close-1794995353359-265728.log` records the unresolved
fixture blueprint before correction. Final proofs supersede that red.
No unexplained red, abandoned capture pair, known-red waiver, paid launch
or live operation is present in this pass's evidence. The leaf has no grants
or required environment values. No checks were rerun because the reviewed
head is unchanged and the planned evidence is complete.

## Test-Change trailers

Enumerated `<target>..HEAD` using the configured target base above, and
checked the path classification in akrogon's `src/test-files.ts`. All three
changed existing test paths are covered. No old regression case was deleted.

`6ebd4c9fc65daefc365b5fed6e74ebe4f8e9ed49`:

```text
Test-Change: .claude/hooks/tests/manual-phase-close.test.ts — test-rewind fixture blueprint plus RW1-RW9: tuple+fresh entered_at+gate re-arm+admission (criterion 1), record pruning keep/drop across every class, cohort keep/drop, held-files staging, worker-checkpoint target (criterion 2), and the three refusals with unchanged state (criterion 4); shown red on missing rewindChecked (check-red-manual-phase-close)
Test-Change: .claude/hooks/tests/validate-phase-sequence.test.ts — cases 15-17 pin DONE-evidence freshness to phase_entered_at (stale handoff and stale log refuse, fresh admits) for criterion 3; shown red discriminatively (check-red-validate-phase-seq)
Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts — rewind cli spawned boundary: --to rewinds, usage exits 2, later target exits 1; shown red on missing script (check-red-phase-advance-replays)
```

Accepted: additions map to the brief's mechanical outcomes and exercise the
real progression, validator and CLI boundaries rather than mocking those units.

`ab9b696ec931dc3f8eae127deda313eed0964742`:

```text
Test-Change: .claude/hooks/tests/manual-phase-close.test.ts — correct three seeded fixture defects found by worker evidence: test-rewind gains artifact_root (global-scope blueprints reject missing roots, resolveBlueprint null) and an extension_points offer after p5 so RW2's selected_extension_ids resolves; seeded dispatch handoffs carry a non-.spec deliverable_dir so held-files staging has roots; RW3's pending_verification_gates keep-check prefix fixed to 'g' to match seeded keys; no existing expectation changed
```

Accepted after inspecting the correction diff and source: the blueprint must
resolve, the selected extension must be offered, dispatch output roots must
exist in the handoff contract, and the seeded gate key is `g-early::default`.
The prefix correction makes the existing keep assertion inspect that seeded
entry instead of looking for a nonexistent `g--early` entry. It preserves
the criterion's assertion and weakens no old regression. All final proofs
ran after these corrections.

## Disposition

Request `merge` with B verdict `ready`. The phase command determines the
aggregate initial-review result. No reusable Nit remains to record.

## 2026-11-18 check.repair

Starting head: `9a8139477f10ed74321226b7015da818453e3d10`.
Repaired head: `a494dea5842a36f239242da0b52efd0036915ed6`.
Read both initial reviews. A Fix 1 is the only Fix. No operator action or
handoff to A is required.

### A Fix 1 repaired

Commit `a494dea5842a36f239242da0b52efd0036915ed6` removes the obsolete
phase-reset archive claim from `invoke-contract.md`. This is a doc-only
repair in its own commit. The existing deliverable versioning steps remain.

Before, at the reviewed head:

> Phase resets still archive deliverables before invocation via [state-and-modes.md](./state-and-modes.md).

That sentence is absent at the repaired head. The following sentence,
"Skills should still version anything they find on disk," remains. Read
`state-and-modes.md` and searched hooks, workflow and docs for the archive
claim. This was its only occurrence. No product or test change was needed.

### Verification

Reran the plan's two criterion-5 grep commands, accepting each grep's
expected no-match status as success. Read the empty saved log back with
`akrogon log`:

```text
check repair-c5-grep: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-rewind/walk-rewind/implementation/check-repair-c5-grep-1794995879786-445129.log
```

The earlier criterion 1–4 proofs remain current because only this prose
sentence changed. Their tests, product code, helpers, fixtures, configuration
and lockfiles are unchanged. No Test-Change trailer is needed for this
doc-only repair. Fresh `akrogon verify` passed on the committed repaired
head. Verify run `73c51358-4528-492f-a451-d6eb8f90b0e7` records setup 0 and
`cheap` 0 in `issues/verify-runs.jsonl`, with log
`implementation/check-cheap-1794995947937-460579.log` read back through
`akrogon log`. Its receipt printed:

```text
verify leaf a494dea5842a36f239242da0b52efd0036915ed6: green
```

### Deferred Nit

A Nit 1 remains deferred: parallel.md's pre-existing closed writer list
omits `reconcile-phase.ts`. No observed run was misdirected, and the live
refusal diagnostic and invoke contract provide the correct list. It is not
part of the Fix repair. Recorded the reusable judgment in the registered
checkout's `learnings/LESSONS.md` and
`learnings/history/2026-11-18-closed-writer-list-drift.md`, left uncommitted
for the operator. No matching failure mechanism was found in the active
list. This documentation judgment requires neither a fixed-pattern check
nor a seed filing.

### Repair disposition

All Fixes repaired. No Handed to A items or operator actions remain.
Request merge with the existing non-blocking Nit recorded above.
