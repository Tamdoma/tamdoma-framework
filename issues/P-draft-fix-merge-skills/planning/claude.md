# Position

The 02p merge was painful for one structural reason: the merge skills encode the *happy path* deterministically but leave every *deviation* to live LLM judgment, and one of those deviations (cleanup) points at a contract that does not exist. The fix is not "add more guidance" — guidance is what failed. The fix is to **move the deviations into deterministic, testable code and a self-contained contract**, so the skill stops re-deriving the same decisions (often inconsistently) on every run.

I treat the five failure classes in `plan.md` as the real specification. F2 and F4 are the highest-severity because they caused, respectively, a *false* route-back (wasted work, near-miss data interpretation) and *silent residue accumulation across runs* (the issue roots I should have deleted but didn't). F3 is the most dangerous in potential — a blanket `-X theirs` would have silently destroyed a `reference-index.md` row — even though it did not actually fire because it was caught by hand. A skill that depends on the operator catching `-X theirs` is one bad day from data loss.

The merge skills are **global user-skills** (`~/.claude/skills/`, `~/.codex/skills/`), not framework-native skills, so they must remain self-contained and portable; their framework-native helpers live in this repo and already have a regression seam through `check-merge-recipe-coverage.ts` and `test-merge-docs-scripts.ts` (`.claude/docs/reference-index.md`). That seam is the lever: it lets in-repo tests assert global-skill text, so encoding behavior as a framework-native script + fixture is *cheaper and safer* than encoding it as more prose.

# Recommended Direction

My position on each open fork:

- **Fork 1 — Build the framework-native classifier script.** The merged/pending predicate is non-trivial git logic (branch ancestry, worktree-ahead check, deliverable presence). Prose re-derived per run is exactly what produced F4. A script under `.claude/workflow/scripts/` fits the existing pattern, gets `--self-test` + `test-merge-docs-scripts.ts` coverage, and matches the precedent set by `audit-reference-index-drift.ts` (`.claude/workflow/scripts/audit-reference-index-drift.ts`).
- **Fork 2 — Auto-sweep `MERGED` residue, no confirmation prompt; conservatism lives in the predicate, not a prompt.** Requiring a confirmation reintroduces the human-in-the-loop the issue exists to remove. Safety comes from the predicate being strict (branch gone *and* deliverables in `HEAD` *and* no ahead worktree) and from logging every deletion and every `PENDING`/`UNKNOWN` kept. The current issue's own root is always removed in finalize; prior-run residue is swept only when it is provably `MERGED`.
- **Fork 3 — Bounded `SERIES.md` reconcile by the merge skill.** This is not a boundary violation: `issue-series-structure.md` puts state updates out of scope for the *materializer*, not for merge time. A key-matched edit to the merged leaf's row (State → terminal, neutralize the now-dangling Issue Root path) is mechanical, not authorship, and it kills F5 at the moment the staleness is created (`issue-series-structure.md`).
- **Fork 4 — Inline the cleanup-commit contract in all four `SKILL.md` files.** The skills run in arbitrary repos; when framework markers are absent they fall back to base behavior, so a contract stored as a framework repo doc would be unreachable exactly when the base skill needs it. The ordering (merge commit → optional `docs:` → `chore(<slug>): remove merged issue folder`) is short enough to inline. DRY across four files is already handled by the parity discipline.
- **Fork 5 — Harden `audit-reference-index-drift.ts` with a worktree-name mode.** F2 happened because the base ref and `--repo` were hand-assembled and assembled wrong. Structural prevention (the script derives `merge-base` and the worktree path itself) beats "pin it in prose and hope." Keep the raw 3-arg mode for `--self-test` (`.claude/workflow/scripts/audit-reference-index-drift.ts`).
- **Fork 6 — Treat a foreign-dirty `main` as a hard precondition with a deterministic single-command remedy, not an auto-commit and not an interactive question.** This is the one place I do *not* optimize for "never stop." Auto-committing another issue's in-progress work onto the shared `main` branch is an irreversible, outward-facing action that violates the no-fallback/no-guessing rules. But it also should not be an open-ended "what do you want to do?" The skill detects it deterministically, refuses to start, and prints the exact command to clear it (commit-to-attributed-checkpoint or stash). Deterministic and safe — the operator's prior "commit main first" was a one-time directive, not a standing license to commit foreign WIP automatically.

Beyond the forks, I hold one cross-cutting constraint, now recorded as `## Simplification Constraint` in `plan.md`: this change must be **net-subtractive**. Every script call we add has to retire more prose than it costs, so the four `SKILL.md` files end up shorter. This is not a separate effort from the fix — the five-stage routine is a more compact re-encoding of the current 7-step workflow plus D1/D2/D4, and the preserved outcomes (merge, push, docs/index, broadcast, cleanup) are untouched because they are the script outputs. The savings are real precisely because today's token spend goes to the model re-deriving decisions from prose, not to the merge itself.

# Risks

- **Cross-location drift.** The biggest risk is the four `SKILL.md` files silently diverging. Mitigation: every edit mirrored and re-verified with the existing parity-evidence approach; `check-merge-recipe-coverage.ts` run against the global path as a gate (`.claude/workflow/scripts/check-merge-recipe-coverage.ts`).
- **Recipe-coverage cap.** New edge cases numbered `D9`+ will silently fail coverage because `namedRecipeCovered` is capped at `/^D[1-8]$/`. Mitigation: either express new behavior through `KNOWN_COVERAGE` tokens (preferred) or lift the cap explicitly and test it.
- **Predicate false-negatives.** A `MERGED` issue whose deliverables were later moved/renamed could read as `UNKNOWN` and never be swept. Acceptable: `UNKNOWN` defaults to keep + report, so the failure mode is residue-left-with-a-log, never wrongful deletion.
- **Out-of-repo blast radius.** Skill edits are not captured by this repo's git, so this very issue's merge/cleanup cannot roll them back. Mitigation: treat Workstream B as a manual, reviewed change with the parity gate as the safety net.
- **Series reconcile mismatch.** If a leaf's row cannot be uniquely key-matched in `SERIES.md`, the bounded reconcile must no-op and emit a follow-up rather than guess.

# Simpler Alternative

If the consultant pass wants the smallest viable change instead of the full build: do **only** F2 + F4. Harden the audit script (Fork 5) and add the merged-residue classifier + finalize/sweep contract (Forks 1, 4) — these two killed the most operator time and the only data-loss-adjacent residue. Defer F1's foreign-dirty normalization (Fork 6) and the `SERIES.md` reconcile (Fork 3) to a follow-up, keeping them as "stop with a precise diagnostic" in the interim. The file-class conflict ban on `-X theirs` (F3) is one paragraph and should ship regardless because its downside is catastrophic and its cost is near zero.

# Checklist

- [ ] Resolve the six forks in synthesis (or escalate Fork 2 / Fork 6 to the user if Codex diverges on the destructive-action posture).
- [ ] Confirm the new classifier's exact name/location against `.claude/workflow/scripts/` naming conventions before implementation.
- [ ] Confirm whether new recipes are added as `KNOWN_COVERAGE` tokens or `D9`+ edge cases, and update `check-merge-recipe-coverage.ts` accordingly.
- [ ] Add the reference-index row for the new script in the same change that adds the script, so the drift audit this issue hardens stays self-consistent.
- [ ] Re-verify four-file parity and run `bun run hooks:verify`.
- [ ] Dry-run the routine against the 02p incident and the pending 03p merge.
- [ ] Enforce the net-subtractive gate: measure each `SKILL.md` length before/after and confirm all four shrank with coverage still green.

## Rebuttal Addendum

Pending Codex independent position.

## Addendum Log

- 2026-05-29: Initial independent Claude planning position written from `planning/plan.md` and live framework grounding. Positions taken on all six forks; Fork 2 and Fork 6 flagged as the likely escalation points on destructive-action posture.
- 2026-05-29: Added the net-subtractive constraint to Recommended Direction and checklist after the operator approved folding it into `plan.md`. Independent position not otherwise rewritten; no rebuttal addendum exists yet, so no reset needed.
