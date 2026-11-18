# Review A: walk-rewind (check.review)

Base `08e322db25`, reviewed head `9a8139477f`, worktree
`/home/ivan/.akrogon/worktrees/framework/walk-rewind`, diff
`git diff 08e322db25..9a8139477f` (12 files, +911/-81).

## Evidence read

- `implementation/report.md` and cited logs read back via `akrogon log`:
  `check-final-manual-phase-close` (26/0), `check-final-validate-phase-seq`
  (27/0), `check-final-phase-advance-replays` (50/0),
  `check-final-c5-grep` (empty log = no matches, correct),
  `check-deliberate-break-freshness` 1 (cases 15-16 red as planned),
  `check-deliberate-break-frame` 1 (RW8 leg 1 red as planned),
  `akrogon verify` green on `9a8139477f` per the report receipt.
- Live greps re-run at head: no `phase_reset` literal anywhere in
  `.claude/hooks`, `.claude/workflow`, `docs` (tests included); no
  `Step 0a`/`Full Phase Reset`; `state-and-modes.md` contains no
  reset/archive section (grep for `reset|archive` → nothing).
- AREA.md sweep: `.claude/hooks/AREA.md`, `.claude/skills/AREA.md`,
  `.claude/workflow/AREA.md` name no script individually (checked
  `advance-phase|enter-blueprint|reconcile-phase`) → no dead pointer.

## Judged against plan D1–D10 and brief criteria 1–5

- `rewindChecked` refusal order and mutation-after-refusals match D1/D10;
  D4 helper extraction shares `stageDeletedDispatchFiles` with the forward
  path unchanged; D5 frame read is scoped to `rootSpecPath` +
  `activeWorkspace` + `sameBlueprintIdentity`; D2 pruning list complete
  including failed attempts, orphan acceptances, legacy singleton gate,
  index+name-pinned checkpoint outcomes, covering-slot cohort rule;
  `checkpoint_gate` unconditional clear; D3/D6 single write touching tuple +
  `active_skill` + `phase_entered_at`; D7 CLI envelope exits 0/1/2.
- D8 freshness gate placed after phase + blueprint + non-residue +
  non-failed matching, inside the handoff loop — correct; `continue` keeps
  scanning for a fresher pair.
- D9 docs: Step 0a deleted, Step 8 writer list + go-back sentence,
  interaction-checkpoints bullet + dangling link deleted, parallel.md
  writer enumeration. Except one finding below.
- Test corrections `ab9b696ec9` carry `Test-Change` trailer with worker
  evidence; no existing expectation changed (verified: corrections are
  additive fixture fields plus a seeded-key prefix fix).
- Report records both planned deliberate breaks with red outputs and
  restore, all proof reruns on committed head.

## Findings

### Fix 1 — `invoke-contract.md:176` keeps a dead "Phase resets" claim and pointer

- Realistic source: the agent reading `invoke-contract.md`'s Deliverable
  Versioning section on any run.
- Consequence today: the line claims "Phase resets still archive
  deliverables before invocation via [state-and-modes.md]", but the
  `phase_reset` mechanism and every reader are deleted by this leaf and
  `state-and-modes.md` holds no reset/archive section — a wrong claim plus
  a dead pointer that misleads the agent to rely on archiving that no
  longer exists. `git show 08e322db25:.claude/workflow/orchestrator/invoke-contract.md`
  shows the line predates the leaf, but the leaf's job is removing the
  reset surface and the file is in the diff.
- Criterion hit: criterion 5 (the leaf removes the dead reset surface from
  orchestrator docs; this is its residue) and the docs gap in plan D9's
  checklist.
- Fix: delete the sentence (or rewrite it to say rewinds do not archive —
  deliverable versioning stays the on-disk rule), its own commit.

### Nit 1 — `parallel.md` writer list still omits `reconcile-phase.ts`

The edited line now reads "moves only through `advance-phase.ts`,
`enter-blueprint.ts`, and `rewind-phase.ts`" — a closed enumeration
missing `reconcile-phase.ts`, which owns the tuple. Pre-existing
incompleteness the edit widened. Deferred: an agent blocked from editing
by hand will find the real list in the refusal message and
invoke-contract.md; promoting evidence would be an agent mislead by the
omission.

## Verdict

`fix` — one doc-line deletion in a file already in the diff; route to
`check.repair` (slot B repairs doc Fixes).
