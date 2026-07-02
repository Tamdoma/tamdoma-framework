# Position

The planning synthesis is execution-ready as a decision; what implementation planning must add is mechanics — where freeze artifacts live, what a green baseline means operationally, commit and checkpoint granularity, how a failed candidate gate is handled, and where parity notes accumulate. My position is that the implementation plan should be a strict transcription of the planning brief's four workstreams into an ordered, committable sequence with no new decisions, plus three implementation-grade corrections discovered against the live surface.

First correction: the subroutine ID map (freeze artifact 2) must be exhaustive over all thirteen live partitions — `batch`, `connectors`, `conventions`, `detection`, `discovery`, `invoke`, `loading`, `logging`, `mapping`, `media`, `prep`, `targeted`, `validation` — not the three the planning brief's symptom section names illustratively. An ID map built from the illustrative list would leave ten partitions unfrozen and unverifiable at diff-audit time. `.claude/skills/_shared/subroutines/`

Second correction: `_shared/libraries/` contains standalone prose libraries as loose `.md` files at the libraries root (`7r-journey-canon.md`, `7r-methodology.md`, `conversion-copy.md`, `html-artifact-fidelity.md`, `r1-r7-execution-method.md`, `report-build-method.md`, `report-structure.md`, `seo-conversion-manual.md`, `usability-readability.md`), not only as library folders. The export/import map (freeze artifact 1) and the Workstream C file inventory must include these path-referenced files, since a rename or split of any of them is a consumer-visible topology change outside the closed candidate list. `.claude/skills/_shared/libraries/`

Third correction: `_template/` is itself a composite root (`SKILL.md`, `kit/`, `libraries/`, `scripts/`, `subroutines/`), so the template placeholder inventory (freeze artifact 3) must sweep all five entries, not just `SKILL.md`. `.claude/skills/_template/`

All ten targeted gate names in the planning brief resolve to live script entries, so the verification lane can be transcribed as-is. `package.json`

# Recommended Direction

Structure the implementation plan as one ordered execution sequence with explicit checkpoint semantics:

1. **Step 0 — worktree and baseline.** Open the managed issue worktree; run all ten targeted gates plus `framework:verify` once, before any edit, and record exit codes in the implementation plan. A pre-existing red gate is a blocker (`Status: Blocked`), not an invitation to fix unrelated surfaces inside this leaf.
2. **Step 1 — freeze artifacts as committed records.** Generate the five freeze artifacts with reproducible commands (grep/glob-based inventories) and record them verbatim in `implementation/plan.md` before any edit, per the planning deliverable. Each artifact's generation command is recorded next to its output so the Workstream D diff-audit is a mechanical re-run-and-diff, not a judgment call.
3. **Step 2 — code polish, one commit per library**, in the planning-decided order (secret-env, image-slot-coverage, mockup-paragraph-coverage, humanizer-validator, then the two `.js` libraries format/comment-only). Each library's commit is gated on its own consuming runner going green and carries the parity note in the same commit. The `verify-secret-env-index.ts` self-test split is its own commit with its gate output captured.
4. **Step 3 — prose polish, one commit per blast-radius tier** (`_principles/` → subroutines across all thirteen partitions → library docs and INDEX files → `common-boilerplate.md` as its own checkpointed commit with the pre/post anchor grep recorded in the commit body → `_template/` last).
5. **Candidate protocol.** Each of the five evidence-gated candidates executes as its own commit whose message names the gate and its result. A failed gate means the candidate is skipped and written into the deferred-findings ledger with the failure evidence — never retried with widened scope inside this leaf.
6. **Parity-note ledger.** Parity notes accumulate in `implementation/plan.md` (the planning brief's stated destination) as a running ledger, one entry per changed file: exported API or frozen tokens, consumer runner or gate exercised, and the reason observable behavior is unchanged.
7. **Closeout.** Re-generate all five freeze artifacts, diff against the frozen copies (must be empty except candidate-sanctioned deltas, each mapped to its recorded gate evidence), run `framework:verify`, write the deferred-findings ledger (skip-marker rejection, `patterns/index.md` policy fork, template-drift known property), and update index rows only where purposes changed.

This adds no decision the planning brief did not already make; it fixes the granularity so every step is independently revertable and every gate failure has an unambiguous owner commit.

# Risks

- Baseline pollution: if any targeted gate is already red before edits, blame for later failures becomes ambiguous. Mitigated by Step 0's recorded baseline and the blocked-status rule rather than in-leaf drive-by fixes. `package.json`
- Freeze-artifact staleness: sibling leaves (06–12) may merge into `main` while this leaf's worktree is open, changing consumer reference counts. Mitigated by re-running the artifact generation commands at closeout against the merge-time tree, not trusting the Step 1 snapshot alone.
- Candidate cascade: the OAuth-refresh extraction touches three connector files at once; if its injection-mechanism gate fails midway, a partial extraction is worse than none. Mitigated by the one-commit-per-candidate rule — the candidate lands atomically or is reverted atomically. `.claude/skills/_shared/subroutines/connectors/`
- `common-boilerplate.md` remains the single highest-risk file: no scanner verifies its anchors, so the pre/post anchor grep recorded in the checkpoint commit is the only regression net. Any anchor-affecting edit without that recorded grep is a review-rejectable defect. `.claude/skills/_shared/common-boilerplate.md`
- Volume risk: ~24.1k lines across three roots invites fatigue-driven mechanical edits late in Workstream C. The blast-radius order already puts the highest-risk files (`common-boilerplate.md`, `_template/`) last, which is also where fatigue peaks; the checkpoint-commit protocol for exactly those two steps is the counterweight.

# Simpler Alternative

If the full sequence proves too large for one implementation pass, cut at the Workstream B/C boundary: land Step 0–2 (baseline, freeze artifacts, all code polish with gates green) as a first reviewable increment, then Step 3 (prose) as a second, with `framework:verify` and the closeout diff-audit run at the end of each increment. This changes no scope, no acceptance criteria, and no candidate list — it only splits the review payload. I would not split further; per-library review increments would multiply baseline re-runs without reducing risk, since each library commit is already independently gated.

# Checklist

- [ ] Step 0: open worktree; record baseline exit codes for all ten targeted gates plus `framework:verify` in `implementation/plan.md`; halt as Blocked on any pre-existing red.
- [ ] Step 1: generate and commit freeze artifacts 1–5 with their generation commands recorded verbatim in `implementation/plan.md`; artifact 2 covers all thirteen subroutine partitions; artifact 1 includes the loose `.md` prose libraries at the libraries root; artifact 3 sweeps all five `_template/` entries.
- [ ] Step 2: one commit per library in decided order, each gated on its consuming runner, each carrying its parity note; `verify-secret-env-index.ts` split as its own gated commit; `.js` libraries format/comment-only absent an approved Locked-Decision-10 case.
- [ ] Step 3: one commit per prose tier in blast-radius order; `common-boilerplate.md` checkpoint commit embeds the pre/post anchor grep; `_template/` commit last under the preservation-first rubric.
- [ ] Candidates: each of the five candidates is one atomic commit naming its gate and result; failed gates route to the deferred-findings ledger with evidence, no retries with widened scope.
- [ ] Closeout: re-generate all five artifacts and diff (empty modulo candidate-sanctioned deltas); `framework:verify` green; deferred-findings ledger written; parity-note ledger complete; index rows updated only where purposes changed.

## Rebuttal Addendum

Codex's independent position and mine agree on the skeleton — freeze artifacts before edits, library-by-library code polish in the planning order, blast-radius prose order, candidates gated not pre-approved, parity notes per file, targeted gates then `framework:verify`. The rebuttal points below are the deltas.

Accepted with evidence: Codex's path resolution for the split candidate is correct and mine was under-specified. `digital-pr-angle-library.md` lives at `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md` inside a library folder that already holds `SKILL.md`, `INDEX.md`, and three sibling documents, so the split candidate operates inside an existing library folder, not on a loose file. `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md` The synthesis should record the resolved path in the implementation brief's `## Doc/Code Tensions` as Codex proposes. This also refines my own second correction: the loose `.md` files I inventoried at the libraries root are real, but the freeze map must distinguish loose prose libraries from folder-internal documents, because the two have different reference-path shapes.

Pushback on the Simpler Alternative: Codex's fallback drops OAuth extraction, the `digital-pr-angles` split, and the `_template` trim pre-emptively. That re-litigates planning. The planning synthesis already priced each candidate with its own evidence gate; a candidate whose gate fails routes itself to the deferred-findings ledger at zero extra risk, and a candidate whose gate passes was proven parity-safe by construction. Dropping candidates before their gates run discards approved value without buying safety the gate protocol does not already provide. The right fallback axis is the one my Simpler Alternative names — split the review payload at the Workstream B/C boundary — not shrinking the candidate list. Reserve Codex's candidate-skipping fallback for the case where a gate itself proves un-runnable (for example, the `meta-create-skill` byte-equivalence harness cannot be constructed), which is a gate failure and already handled.

Gap in Codex's position — execution mechanics are unspecified. Codex says what the plan must contain but not how execution stays auditable: no commit granularity, no atomicity rule for multi-file candidates (OAuth extraction touches three connectors at once — a partial landing is worse than none `.claude/skills/_shared/subroutines/connectors/`), no handling for a pre-existing red baseline gate, and no answer to freeze-artifact staleness while sibling leaves merge. The synthesis should adopt my one-commit-per-library / one-commit-per-tier / one-atomic-commit-per-candidate protocol, the Blocked-status rule for a red baseline, and closeout re-generation of all five artifacts against the merge-time tree.

Gap in Codex's freeze-artifact coverage: Codex transcribes the five artifacts from planning but does not correct their inventories against the live tree. The subroutine ID map must cover all thirteen live partitions, the export/import map must include the loose prose libraries at the libraries root, and the template inventory must sweep all five `_template/` entries (`SKILL.md`, `kit/`, `libraries/`, `scripts/`, `subroutines/`). `.claude/skills/_shared/subroutines/`, `.claude/skills/_shared/libraries/`, `.claude/skills/_template/` Without these, the closeout diff-audit silently under-covers the frozen surface.

Net: adopt Codex's path resolution and its Doc/Code-Tensions recording; adopt my execution mechanics, inventory corrections, and B/C-boundary fallback; keep the full closed candidate list with gates as the only filter. No operator fork — every delta resolves on evidence.

## Addendum Log

- Scaffold created at series materialization; no consultant pass has run yet.
- Claude independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and live codebase grounding only; peer consultant file intentionally not read (2026-07-02).
- Claude implementation rebuttal addendum written against Codex's independent implementation position only; Codex's rebuttal addendum intentionally not read (2026-07-02).
