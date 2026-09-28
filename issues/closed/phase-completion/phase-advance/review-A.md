# Review A: phase-advance

Base: `d45be551ada54b2d95f87196f4ef8e0b94f25254` (gate-repairs merged). Reviewed head: `f77c0af99` (single commit `phase-advance: checked progression ...`). Debate: no positions/rebuttals (debate: no). Read: brief.md, design.md, plan.md + implementation notes, implementation/report.md, ponytail.md, all three AREA.md files (no AREA.md in the diff; every path they name exists), docs/reference-index.md (no stale pointers).

## Verification evidence

- `bun run hooks:typecheck` — clean (exit 0).
- `AKROGON_BASE=d45be55... bun run hooks:parity` — 17 pass / 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing `outputs_written` warnings on test-audit-backlink-portfolio only).
- `bun run hooks:verify` — exit 0, `Ran 1840 tests across 119 files`, 0 fail; parity, library, context-loading, mojibake, image-prop scans pass. Log: `/tmp/hooks-verify-phase-advance.log`.
- `bun .claude/hooks/validation/validate-progression-tuple.ts` self-check — all probes behave (tuple fields refused naming both scripts, `workflow_state`/new-file/missing-file allowed).
- Checksums diff touches exactly the 21 touched/new hook `.ts` entries; `scripts/` is excluded by the generator by design, so `effort-evidence-reconcile.ts` correctly absent.
- Blueprint inventory check (all `.claude/workspaces/*/blueprints/*.md`): no cohort slot mixes parallelizable/repairs_with members with ordinary members today; `development-render-verify` (ecommerce, national-brand) is parallelizable+repairs_with but non-cohort.
- Doc claims verified against live surfaces: `orchestrator.md`, `invoke-contract.md`, `parallel.md`, `state-and-modes.md` describe the checked completion and the `advance-phase.ts --from` close accurately; `admin-select-blueprint/SKILL.md` step 5 runs `enter-blueprint.ts`; `state-template.md` carries `phase_entered_at`; satellite `resolve-gate.ts` scripts already route approve through `resolveCheckpointGate` (unchanged, correct).

## Findings

### F1 (Fix) — cohort membership of `parallelizable`/`repairs_with` phases is broken in both completion orders

`checkedProgression` (`.claude/hooks/posttool/posttool-core.ts:418-448`) records the matched phase in the cohort tracker *before* the parallelizable/repairs early return, and deletes the tracker when the last member's completion arrives. For a cohort slot containing a CLI-close member (`parallelizable` or `repairs_with`) and an ordinary member:

- Ordinary completes last: the parallelizable member's raw hook completion counted as its close record, so the tracker hits `completed.length === phases.length`, is deleted, and the slot advances at `posttool-core.ts:451-457` with no manifest coverage or gate check for the parallelizable member. A subsequent `advance-phase --from <par> --manifest` exits 0 as 'already-left', so the coverage enforcement of criterion 9/D10 is silently bypassed.
- Parallelizable member completes last: the tracker is deleted by the parallel return while the slot is still current. `advance-phase --from <par>` then recreates an empty tracker (`advance-phase.ts:435-451`), records only the parallelizable member, and returns `cohort-waiting` forever — the ordinary member's `--from` refuses with "this phase advances from its completion" and can never be recorded. The slot can never close without a redundant re-dispatch of the ordinary member.

Both outcomes are deterministic from the code path and reproducible on any blueprint declaring a `parallel-with` member that is `parallelizable` or `repairs_with`. No shipped blueprint has that shape today (verified above), which is why the green suite misses it — but the shape is legal per `ParsedPhase`/`computePhaseSlots`, and the leaf's own replay fixture `test-adv-cohort` (all-parallelizable cohort) sits one flag away from it.

Falls under acceptance criteria 6/9: a parallelizable member's hook completion is being treated as a recorded close, so the cohort either advances without the member's artifact evidence or deadlocks. The aligned fix: the hook records cohort membership only for members that advance from hook completion (ordinary); `parallelizable`/`repairs_with` members return before the tracker write so their `advance-phase` close is the record. The all-parallelizable cohort case stays correct under that change since every member closes via CLI.

### N1 (Nit) — duplicate `advanceFromChecked` call in `checkedProgression`

`posttool-core.ts:361` calls `advanceFromChecked` only to detect `missing-entry-time`, then `:413` calls it again for the write transform. Same inputs, pure function, harmless — but two calls with two discarded `enteredAt` timestamps is a readability cost; an early `phaseEnteredAt === null` guard would read cleaner.

### N2 (Nit) — dead compatibility wrappers

`advancePhaseFromSnapshot`/`advancePhase` in `hook-state-checkpoint.ts` (and their facade exports) have no remaining non-test callers after this leaf. Report calls them "thin wrappers" kept deliberately; they are now untestable public surface — fine to keep, worth deleting later.

### N3 (Nit) — no migration for pre-existing `deferred_progressions`

`DeferredProgression.opened_at` is a new required field. A deferred entry written before this leaf lacks it; `applyDeferredProgression` replays `opened_at: undefined` so the checked completion can never pass, permanently blocking that phase's close until the record is cleared by hand. In-flight deferred entries are rare and hook state is transient, but a one-line `opened_at ?? 0`-style fallback on the replay read — or a comment noting the drain requirement — would cover the upgrade edge.

### N4 (Nit) — `_schema_version`/`_created_with` dropped from step-5 writes

`enterBlueprintChecked`'s `managedFields` (and the updated SKILL.md block) no longer write `_schema_version: "1.1.1"`/`_created_with`. Existing keys are preserved by `upsertProgressionField`, but `state-template.md` seeds `1.1.0` and `compareVersions` treats it as legacy, so state.md frontmatter validation runs in compatibility mode (warnings only, `required_fields` unenforced) on a file the old recipe used to upgrade to current. Cosmetic today; worth a line in the skill doc or restoring the two fields in managedFields.

## Verdict (initial pass, head `f77c0af99`)

`fix` — F1 is a concrete wrong-behavior defect in the cohort/CLI-close interaction; the rest is solid. Everything else traced clean: single `withProgression` writer, check-first ordering, `opened_at` plumbing, bind/registry rules, manifest/gate close rules (repairs-file candidates match gate-repairs D3 locations), tuple guard, docs, and green full verification.

## Re-check after check.fix r1 (head `3706e8cd2`, diff `f77c0af99..3706e8cd2`)

- F1 confirmed resolved. `checkedProgression` now returns `parallel`/`repairs` before the cohort-tracker write (`posttool-core.ts:413-421`), so CLI-close members never enter the tracker and the tracker's `phases`/`completed` accounting is hook-member-only... correct: tracker still lists all slot phases (built from `slot.phases`), the CLI close records the parallelizable member on top of hook-recorded members, and slot advance requires every member recorded. New replays `cohort: mixed slot, ordinary hook completion first` and `parallelizable hook completion first` prove both orders end at `after` (index 2) via the `--manifest` close, with the just-left no-op afterward. Ordinary and all-parallelizable cohort replays still pass.
- N1 resolved: single `advanceFromChecked` call; missing-time checked directly with exported `missingEntryTimeStop`.
- N3 partially addressed per intent: a comment on `DeferredProgression.opened_at` documents the drain requirement — acceptable per the nit's either/or.
- N4 resolved: `_schema_version`/`_created_with` added to `managedFields`; replay asserts both.
- `--at` bare arg now exits 2; `parallel-worker-done` names the close command; peer-slot replays (dual-flag gate, pending-gate refusal, R4 single-dispatch, TTL-old supersession) added — all through real entry points.
- No defects introduced by the repair: the moved early return preserves the slot/time check ordering (it still runs first), checkpoint gating still precedes the return, and `deleteBlueprintPhaseRecords` on advance still clears all slot phases' records.
- Verification rerun on `3706e8cd2`: `bun run hooks:verify` exit 0, `Ran 1848 tests across 119 files`, 0 fail (log `/tmp/hooks-verify-repair.log`). Checksums diff is surgical: exactly the 5 touched hook entries.

## Verdict (re-check)

`ready`

## Merge evidence

- Rebase: `git fetch origin` then `git rebase origin/main` — clean, no conflicts. Rebase target `23b3740c6` (new `AKROGON_BASE`); prior reviewed head `3706e8cd2`; resolved head `5202335b8` (commits re-id'd `afe70c7c6` + `5202335b8`, no range-diff needed since no conflict edits).
- Checks on `5202335b8` with `AKROGON_BASE=23b3740c66bd2b984ad97a23906efbec333f61fc`: `hooks:parity` 17 pass / 0 fail; `contracts:verify` ok (pre-existing test-audit-backlink-portfolio warnings only); `hooks:selftest` `Ran 1848 tests across 119 files`, 1848 pass / 0 fail.
- Lesson recorded from held nit/F1 mechanism: `learnings/LESSONS.md` line + `learnings/history/2026-09-26-category-return-after-shared-bookkeeping.md` in the registered checkout, left for operator commit.
- Push: `HEAD:main` fast-forward.
