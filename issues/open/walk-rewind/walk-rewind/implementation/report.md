# Report: walk-rewind (implement, slot A)

## Changed files and reasons

Worker wave 1 (three parallel units, `implement: subagents`):

- **U1** `9a8139477f` (cherry-picked `4086b17502`):
  - `.claude/hooks/infrastructure/hook-state-checkpoint.ts` —
    `rewindChecked` + `RewindResult`: refusal order (unresolvable
    passthrough, bad/stale tuple naming enter/reconcile, absent/ambiguous/
    non-earlier target, unfinished blueprint dispatches by key, open
    `blueprint_call` frame naming this walk via `rootSpecPath` +
    `activeWorkspace` + `sameBlueprintIdentity`), then target-scoped pruning
    of every record class (dispatches/attempts/deferred by handoff
    attribution, phase-field classes, checkpoint_outcomes by index+name,
    cohort_tracker by covering slot vs target slot), unconditional
    `checkpoint_gate` clear, manual-target gate re-arm under the fresh
    `enteredAt`, single state.md write touching tuple + `active_skill` +
    `phase_entered_at` only.
  - `stageDeletedDispatchFiles` extracted from `deleteBlueprintPhaseRecords`
    (D4, staged): forward path keeps `'commit pending at phase close'` +
    `dispatch:` key; rewind uses `'commit pending at rewind'` + `rewind:` key.
  - `.claude/hooks/infrastructure/hook-state.ts` — re-export.
  - `.claude/workflow/scripts/rewind-phase.ts` — new CLI mirroring
    `reconcile-phase.ts`: `--to`, exits 0/1/2.
- **U2** `f37e4f9b20` (cherry-picked `5ef06b5ff7`):
  - `.claude/hooks/validation/validate-phase-sequence.ts` —
    `PhaseResetBlock`/`checkPhaseResetInvariants`/`state.phase_reset` reads
    deleted; `phase_entered_at` added to `StateFrontmatter`;
    `currentPhaseDoneLogPath` requires handoff + log `mtimeMs >=
    phase_entered_at` when finite (legacy admission unchanged when absent).
  - `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts` —
    `phase_reset` clause dropped from header.
  - `.claude/hooks/validation/validate-progression-tuple.ts` —
    docstring + both refusal strings name `rewind-phase.ts`.
- **U3** `cd6efd93f1` (cherry-picked `fb13e7e2cb`):
  - `invoke-contract.md` — Step 0a deleted; Step 8 writer list + go-back
    sentence.
  - `interaction-checkpoints.md` — `phase_reset` bullet + dangling Full
    Phase Reset Protocol link deleted.
  - `parallel.md` — tuple-writer enumeration gains `rewind-phase.ts`.

Test commits (planning-era, plus one correction):
- `6ebd4c9fc6` — RW1-RW9, cases 15-17, rewind cli (planned proofs).
- `ab9b696ec9` — fixture corrections from U1's mismatch evidence
  (`Test-Change` trailer): `artifact_root` for global-scope blueprint
  resolution, `extension_points` offering `fixture-extension-proof` after
  `p5` so RW2's selection resolves, non-`.spec` `deliverable_dir` on seeded
  handoffs so held-files staging has roots, `g` key-prefix fix.

## Commands run with results

- `check setup-install` 0 — `check-setup-install-1794993741803-3570225.log`
- Plan-time reds (pre-implementation): `check-red-manual-phase-close` 1
  (`rewindChecked is not a function`), `check-red-validate-phase-seq` 1
  (cases 15-16 admitted stale evidence), `check-red-phase-advance-replays` 1
  (missing CLI), plus `check-post-rebase-red-tests` 1 on rebased head.
- Worker returns: U2 `check-u2-phase-seq-test` 0 (27/27),
  `check-u2-phase-reset-grep` 0, `check-u2-typecheck` 0; U3
  `check-phase-reset-grep` 0, `check-rewind-references` 0; U1 committed
  after its mismatch was resolved by the test correction.
- Deliberate breaks (temporary, restored after each run):
  - `check deliberate-break-freshness` 1 — reverting D8's mtime gate fails
    cases 15-16. `check-deliberate-break-freshness-1794995441470-315460.log`
  - `check deliberate-break-frame` 1 — disabling D5's frame match fails
    RW8. `check-deliberate-break-frame-1794995446297-316850.log`
- Final proofs on committed head `9a8139477f`:
  - `check final-manual-phase-close` 0 — 26 pass / 0 fail (criteria 1, 2, 4;
    RW5 covers criterion-3's walk-level refusal).
    `check-final-manual-phase-close-1794995453249-319776.log`
  - `check final-validate-phase-seq` 0 — 27 pass / 0 fail (criterion 3).
    `check-final-validate-phase-seq-1794995453759-320659.log`
  - `check final-phase-advance-replays` 0 — 50 pass / 0 fail (CLI boundary).
    `check-final-phase-advance-replays-1794995475783-321662.log`
  - `check final-c5-grep` 0 — `phase_reset`/`Step 0a`/`Full Phase Reset`
    absent from hooks, workflow, docs (criterion 5). Empty log:
    `check-final-c5-grep-1794995476064-331267.log`
- `akrogon verify` on `9a8139477f`: **green** (receipt printed `verify leaf
  9a8139477f10ed74321226b7015da818453e3d10: green`).

## Bases and heads

- Refresh 1 (implement start): rebased `9ed11cb185 → 5dd899868d`, test
  commit `75bbc8cce → a6c0212e58`.
- Refresh 2 (after wave commits): rebased `5dd899868d → 08e322db25`,
  commits replayed as `6ebd4c9fc6, ab9b696ec9, cd6efd93f1, f37e4f9b20,
  9a8139477f`.
- `AKROGON_BASE` final: `08e322db25`; head `9a8139477f`.

## Notes for review

- U1 returned a mismatch on three planned-test fixture defects; corrected
  in `ab9b696ec9` with worker evidence (`Test-Change` trailer), then its
  product commit landed green.
- `phase_entered_at` freshness uses filesystem mtimes — log facts carry no
  timestamp field, so the file boundary is the only evidence clock.
- `phase_reset` frontmatter on old live state files becomes inert text;
  criterion 5 bans readers/names in code and docs only.
- `pending_inline_completions`, `active_declared_output_windows`,
  `pending_skill_stops`, `agent_lifecycle` are not pruned (not
  phase-attributed; unfinished dispatches refuse the rewind anyway, and any
  unfinished lane makes a rewind unreachable).
- Serial-solo check: plan had one wave of three units; run delegated.

## Known limitations

None known. All five done-criteria carry proofs on the committed head.
