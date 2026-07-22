# Position

The brief is sound and the operator-settled forks remove the only real design ambiguity. My position concerns sequencing, the exact shape of the sidecar writer, and two risks the brief under-weights.

**The sidecar carrier is a small patch to an existing rule, not a new mechanism.** `library-injection.ts` already assembles the complete injection block (`injectionBlock`, built from the same sections it puts into `updatedInput.prompt`) and already owns the fail-closed posture via `pushBlock` on `library-injection-missing` (.claude/hooks/infrastructure/enforcement/rules/library-injection.ts). The sidecar writer is: derive `<handoff-path>.replace(/\.json$/, '.libraries.md')`, write `injectionBlock` to it before returning, `pushBlock` on write failure. The rule keeps setting `result.updatedInput` exactly as today (.claude/hooks/infrastructure/enforcement/rules/library-injection.ts). No new rule, no new priority slot, no engine change.

**Sequence the sidecar before the rename.** The sidecar restores a live broken guarantee — every worker on this harness currently runs without its libraries — while the rename is hygiene. Land the sidecar against the current internal vocabulary; the mechanical rename then sweeps the new code along with everything else. The reverse order delays the P0 repair behind a 40-file rename, and interleaving them makes the behavior-preservation claim unverifiable. Note the coupling either way: the rule is keyed on the canonical tool name via `appliesTo.tools: ['Task']`, so whichever lands second must account for the first (.claude/hooks/infrastructure/enforcement/rules/library-injection.ts).

**The rename is bounded and mechanical**: 86 `'Task'` occurrences across 40 files under `.claude/hooks/` (grep count from this pass), concentrated in rule `appliesTo` declarations, the normalizer, adapters, and tests. `normalize.ts` is the single choke point — `normalizeInvocation` maps `Agent` → `'Task'` in one line, and every downstream rule consumes the canonical output (.claude/hooks/infrastructure/enforcement/normalize.ts). Flipping the canon is one edit at the choke point plus a mechanical constant sweep, which is exactly the shape `hooks:typecheck` + `hooks:verify` can lock.

**The path-lane guard change is required, confirmed live**: the recognized `orchestrator/` pattern set admits only `orchestrator/handoffs/.+\.json`, so sidecar writes would be rejected today without the new `handoffs/*.libraries.md` pattern (.claude/hooks/validation/validate-spec-path.ts).

# Recommended Direction

Adopt the brief with this execution ordering and two sharpenings:

1. **Workstream 1 first (sidecar), on current vocabulary.** Extend `library-injection.ts` to write the already-assembled `injectionBlock` to the handoff-sibling path; `pushBlock` on write failure; keep `updatedInput` emission unchanged. Add the `handoffs/*.libraries.md` pattern beside the existing handoff pattern in `validate-spec-path.ts`. Amend `skill-shape-contract.md` Step 0 with the one-line read obligation. Overwrite semantics for the sidecar are safe and desirable: content is deterministic per handoff, so a re-spawn simply rewrites the same bytes — state this explicitly in the implementation plan so nobody adds an existence guard.
2. **Workstream 2 second (rename), as one atomic mechanical commit** gated on `hooks:typecheck` + `hooks:verify` passing before and after, so any behavior delta is attributable to the rename alone. Rename test files whose names speak the old canon (e.g. `test-task-lane-scope-tripwires.ts`) in the same pass; leave nothing that forces a maintainer to learn the dead name.
3. **Workstream 3 last (prose collapse + native-mechanism documentation)** — it depends on the final vocabulary.

# Risks

- **Worker compliance with the sidecar is prose-enforced only.** The hook can prove the sidecar exists; nothing mechanical proves the worker read it. The shape-contract amendment plus the sentinel re-probe is the accepted mitigation, but the probe should be written up as a repeatable procedure (probe skill spawn + marker-string check) in the implementation plan, not a one-off anecdote — it must be re-runnable on every harness upgrade per the brief.
- **The rename's blast radius includes prose-coupled tests.** Several tests assert normative documentation strings (e.g. spawn-authorization docs assertions per the reference index row for `test-spawn-authorization-controls.ts`); a rename that touches runbook prose can break tests that pin that prose (.claude/docs/reference-index.md). Run the full `hooks:verify` after the prose collapse too, not only after the code rename.
- **Dropping the `Task` alias is irreversible for older harnesses.** Operator-settled and acceptable for this pinned install; the residual risk is only that the settings/normalizer removal must land in the same commit as the matcher removal, or a harness emitting `Task` mid-window would bypass enforcement silently. Same-commit atomicity is the mitigation.
- **Sidecar cleanup assumption needs verification at implementation time**: the brief asserts sidecars are cleaned with their handoffs; the implementation plan must locate the actual handoff cleanup path and confirm `.libraries.md` siblings ride it rather than accumulate.

# Simpler Alternative

Flip only the internal canonical string and matcher registration but keep the adapter filenames `pretool-task.ts` / `posttool-task.ts`. This halves the diff (no `settings.json` command-path edits, no reference-index row renames) and delivers most of the maintainer clarity. Rejected against the acceptance criteria: the brief requires exactly one canonical name across adapters and their filenames, and a file named after the dead vocabulary re-pays the confusion tax this issue exists to end — but it is the fallback if the rename proves riskier than expected mid-implementation.

# Checklist

- [ ] Sidecar writer in `library-injection.ts`: derive sibling path by `.json` → `.libraries.md` suffix swap; write `injectionBlock`; `pushBlock` on failure; no existence guard (deterministic overwrite).
- [ ] `validate-spec-path.ts`: add `orchestrator/handoffs/.+\.libraries\.md` pattern beside the existing handoff-file pattern.
- [ ] `skill-shape-contract.md`: one-line Step 0 sidecar-read obligation; no per-SKILL.md edits.
- [ ] Test: handoff resolver and duplicate-id admission unaffected by `.md` siblings in `handoffs/`.
- [ ] Test: sidecar write failure blocks the spawn.
- [ ] Repeatable sentinel probe procedure documented; run once end-to-end and record the result version-stamped.
- [ ] Rename commit: `normalize.ts` canon flip to `'Agent'`, `Task` alias removed, rule `appliesTo` sweeps, adapter renames + `settings.json` paths, `Task` matcher blocks deleted, test renames, HALT vocabulary.
- [ ] `hooks:typecheck` + `hooks:verify` green after each workstream, and again after prose collapse.
- [ ] Rename history paragraph in `invoke-contract.md`; parentheticals stripped; legacy name grep across runbooks returns only the one reference.
- [ ] `context: fork` limitation (#17283) and load-bearing Agent-lane documented; reference-index rows updated for every renamed surface.

## Rebuttal Addendum

Codex's position and mine converge on sequencing (P0 sidecar first, rename second, prose last), on the rename being a coordinated migration rather than prose cleanup, and on fail-closed sidecar semantics. Codex's central critique — the bootstrap gap — is one my position missed, and I verified it live before conceding it.

**Conceded: the bootstrap gap is real.** The canonical spawn prompt tells the worker only to "Execute Step 0 and any additional Step 0.x startup steps defined by this skill" (.claude/workflow/orchestrator/invoke-contract.md), and Step 0 is skill-local text in each `SKILL.md` (.claude/skills/_template/SKILL.md); no runtime path loads `skill-shape-contract.md` into a worker. My position treated the shape-contract-only amendment as sufficient because the operator locked it; Codex shows the locked option alone is not executable for existing workers. The repair is lock-compatible: the operator's fork excluded per-SKILL.md edits, and Codex's proposal touches neither SKILL.md files nor the shape contract's role — it adds one sentence to the canonical spawn prompt pattern, the single surface every worker actually receives. Note the two patterns already duplicate the Step 0 sentence verbatim (.claude/workflow/orchestrator/parallel.md), so amending both follows existing convention rather than introducing new duplication; synthesis should record this as an executability completion of the locked fork, not a re-opening.

**Conceded: worker-side single-consumption condition.** The rule checks the idempotence marker only on the incoming prompt before it emits both carriers (.claude/hooks/infrastructure/enforcement/rules/library-injection.ts), so if upstream ever honors `updatedInput`, nothing hook-side prevents double delivery. Codex's guard — read the sidecar only when the received prompt lacks the injection marker — costs one clause in the same spawn-prompt sentence and closes the path my "idempotence marker covers it" framing left open.

**Conceded: pre-authorization staging.** Verified live: `library-injection` runs at priority 22 and `spawn-gate` at 40, and spawn-gate genuinely blocks via `pushBlock` (.claude/hooks/infrastructure/enforcement/engine.ts; .claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts). A sidecar can be staged for a spawn that is then refused. Codex's stance — accept and test the bounded staging behavior rather than build a transaction layer — is right, and it independently confirms my no-existence-guard/deterministic-overwrite position: a blocked-then-retried spawn must rewrite identical bytes.

**Accepted with upgrade: atomic publication.** My position specified a plain write; Codex's temp-sibling-plus-rename follows the hook runtime's existing state-publication durability pattern (`writeHookState` renames a temp file into place, .claude/hooks/infrastructure/hook-state-core.ts) and costs little. Adopt it.

**Accepted stronger form: the cleanup claim.** My position said "verify the cleanup path at implementation time"; Codex's bounded scan found no production cleanup owner at all — only fixture cleanup. Its stronger posture is correct: remove the promise from the plan or name a real owner; do not build cleanup infrastructure for the sidecar alone.

**Real catches I fold in:** Codex's rename checklist covers surfaces mine under-enumerated — `checksums.json`, package scripts, fixtures, and direct adapter test invocations (.claude/hooks/checksums.json per Codex's anchors). These belong in the atomic rename commit's sweep list.

**Where I hold my position:** Codex's "one byte-identical injection block for both carriers" is already the natural implementation — `injectionBlock` is a single assembled value written to both outputs — so it is a constraint to test, not a design change. And Codex's two-commit Simpler Alternative is the same sequencing my Recommended Direction mandates; it should be promoted from alternative to the plan's ordering, which both positions independently support.

Net: adopt Codex's four corrections (runtime-visible discovery, worker-side single consumption, atomic sibling write, cleanup honesty) on top of my sequencing and bounded-rename framing. No unresolved fork between the positions remains that requires an operator call beyond synthesis noting the executability completion of the locked Step 0 fork.

## Addendum Log

- 2026-07-22: Scaffold created at import; planning grill pass ran in place of the initial position.
- 2026-07-22: Independent planning position written against the grill-sharpened brief.
- 2026-07-22: Rebuttal addendum written against Codex's independent planning position; bootstrap gap, single-consumption, staging, atomic-write, and cleanup claims verified live before concession.
