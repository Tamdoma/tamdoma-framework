# Implementation Brief

Imported seed: `issues/open/r0-intel-method-index-registration.md`
Sibling planning brief: `issues/open/r0-intel-registration/planning/plan.md`

## Inherited Intent Snapshot

**Requested change:** Register the seven `r0-intel-method/` component-library docs in `.claude/docs/reference-index.md` with one per-file row each.

**Execution outcome sought:** `bun issues/.scripts/audit-reference-index-drift.ts <base> <head>` returns zero drift rows for the `r0-intel-method/` path and `bun run framework:verify` stays green.

**Why this implementation matters now:** It is the operator-approved patch owner that lifts the `11s-integration-qa` hold without reopening the terminal `D-merge` leaf `04p-intel-method`.

**Constraints and exclusions:** Edit only `.claude/docs/reference-index.md`. Do not touch the component docs, the `INDEX.md` row, the integration-QA leaf, any merged `strategy-7r-audit` leaf, the audit script, or `issues/config.yaml`.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Here that means seven additive rows in the established format — no new structure.

**Execution trigger:** Planning synthesis approved; implementation synthesis complete and awaiting operator approval to advance to `I-ready`.

## Implementation Scope

- One file: `.claude/docs/reference-index.md`.
- Seven additive pipe-table rows for the component docs, placed immediately after the `r0-intel-method/INDEX.md` row (line 180).

## Non-Goals

- No directory-row alternative (it does not clear the audit; the same-parent `INDEX.md` file row suppresses `findCoveringDirectoryRow`).
- No edit to the `INDEX.md` row or any unrelated row.
- No "fix" of the neighboring `image-slot-coverage/INDEX.md` group (line 179), which also lacks per-file rows but is out of scope.
- No change to the audit script or `issues/config.yaml`.

## Deliverables

- Seven new reference-index rows.
- A clean drift audit for the `r0-intel-method/` path, run with a supported invocation against refs that actually surface the seven docs.
- Green `bun run framework:verify`.

## Complexity Posture

Lowest-net-complexity additive edit. No new abstraction, no parser change, no config change.

## Risks

- **Invisible rows (high if it slips).** A path cell that is not backtick-wrapped, or a mis-columned pipe row, is silently dropped by `parseReferenceIndexRows`, so the drift persists even though seven rows are visibly present. Mitigate by copying a neighboring row's exact shape (line 170 or 192) and swapping only the contents.
- **Vacuous green from the wrong refs (high).** The audit reads the index live from disk but computes added/removed paths from a `git diff` between two refs. If the chosen base already contains the seven docs (or the head does not), the diff surfaces no `r0-intel-method/` additions, the audit evaluates nothing for that path, and a zero result is meaningless. Mitigate by choosing a base ref that predates the docs' addition and a head that carries both the docs and the new rows.
- **Unsupported head argument.** "Working state" is not a valid head: the positional CLI passes the head straight to `git diff` as a ref. Use a real commit-ish head, or the `--worktree <slug>` lane — never the phrase or concept of an uncommitted tree.
- **Over-broad Related Docs (medium).** Copying every parent-level cross-reference onto every row makes the index noisier and less honest than the docs support. Keep each cell bounded.
- **Neighbor-row churn (medium).** An accidental edit to the `INDEX.md` row or any adjacent row violates the one-file, seven-addition contract even if verification passes.

## Implementation Synthesis

Both implementation consultants converged with no execution fork. The synthesis is mechanical: keep the seven-additive-row execution and lock two refinements the rebuttal round surfaced.

- **Execution (both sides):** add exactly seven parser-visible per-file rows immediately after the `r0-intel-method/INDEX.md` row, in the live three-column shape `` | `<path>` | <Purpose> | <Related Docs> | ``, each path cell backtick-wrapped so `parseReferenceIndexRows` reads it (`issues/.scripts/audit-reference-index-drift.ts`). One file, additive only, directory-row rejected.
- **Refinement 1 — concrete per-doc Related Docs map (Codex's contribution, adopted by Claude).** The bounded rule stays: every row links the parent `r0-intel-method/INDEX.md`, and a row adds an OCEAN or persuasion-doctrine cross-reference only when its own doc applies that relationship. Codex's grounded starting map: `input-distillation.md` applies OCEAN plus the persuasion brain-layer / relatability models; `harvest-to-saturation.md`, `recon.md`, and `keyword-opportunity.md` name the brain-layer model; `brief-intake.md`, `voc-mining.md`, and `intel-sources.md` carry the parent index only. This is the implementer's starting hypothesis, to be confirmed against each doc body in Step 1 before authoring — not pre-verified fact.
- **Refinement 2 — supported verification invocation (Codex's correction, accepted by Claude).** Claude's "head = working state" wording is replaced. The audit's positional mode takes two real refs (`git -C <repoRoot> diff --name-status --find-renames <baseRef> <headRef>`); the only other lane is `--worktree <slug>`, which derives head from the slug's branch and base from `git merge-base main <head>`. The reference index content is always read live from disk. So verification must (a) use a supported invocation shape, and (b) pick a base that predates the seven docs so the diff actually surfaces them as added paths and the audit evaluates the now-present rows.

No residual fork remains; the phase is ready to advance on operator approval.

## Ordered Execution Structure

1. Read each of the seven component docs (`brief-intake.md`, `harvest-to-saturation.md`, `voc-mining.md`, `input-distillation.md`, `recon.md`, `intel-sources.md`, `keyword-opportunity.md`) to source an honest, component-specific Purpose cell and to confirm which docs actually assert an OCEAN or persuasion-doctrine relationship (see the per-doc map in `## Implementation Synthesis`).
2. Insert seven backtick-pathed rows immediately after `reference-index.md` line 180, in `INDEX.md` order, matching a neighbor row's exact three-column shape. Every Related Docs cell starts with the parent `r0-intel-method/INDEX.md`; add a cross-reference only where Step 1 confirmed the doc applies it.
3. Verify the drift is cleared with a supported invocation: either `bun issues/.scripts/audit-reference-index-drift.ts <base-ref> <head-ref>` with two real commit-ish refs, or `bun issues/.scripts/audit-reference-index-drift.ts --worktree <slug>`. Choose a base that predates the seven docs' addition so the diff surfaces them as added paths; confirm the diff actually lists the `r0-intel-method/` docs, then confirm zero output rows whose path starts with `.claude/skills/_shared/libraries/r0-intel-method/`.
4. Run `bun run framework:verify`; confirm no gate regressed.
5. Diff-review `.claude/docs/reference-index.md`; confirm exactly the seven additive rows changed and the `INDEX.md` row is byte-unchanged.

## Review Addendum

### Review - Codex

- Last review date: 2026-06-21
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: I-ready (authoritative lifecycle state at review time)
- Merge readiness: implementation-ready; lifecycle review-state advance still pending
- Summary: No blocking implementation findings. The reference-index diff is scoped to seven additive, parser-visible rows; bounded Related Docs cells match the component docs; drift audit and framework verification are green.

#### Fix Checklist
- [x] No required implementation fixes found.
- [x] Residual workflow risk recorded: lifecycle phase still reports `I-ready`, so finalization should only proceed after the lifecycle state is advanced through the normal review/finalization path.

### Review - Claude

- Last review date: 2026-06-21
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.8 (claude-opus-4-8)
- Addendum authored by: Claude
- Issue state: C-ready (authoritative lifecycle state, re-derived fresh this review via `bun issues/.scripts/lifecycle.ts phase issue r0-intel-registration`)
- Merge readiness: merge-ready, awaiting operator approval
- Summary: No blocking implementation findings. The worktree branch carries exactly seven additive, parser-visible rows immediately after the `r0-intel-method/INDEX.md` row; the INDEX row and all neighbors are unchanged; each Related Docs cell is honest against its own doc body; and the drift genuinely clears under a meaningful audit. One non-blocking verification-method caveat is recorded for the downstream A2 re-audit.

#### Fix Checklist
- [x] No required implementation fixes found; the deliverable is content-correct.
- [x] Confirmed exactly seven additive rows in `.claude/docs/reference-index.md` (worktree diff against `merge-base`), each a parser-visible backtick-wrapped three-column row; `INDEX.md` row byte-unchanged; no row outside the seven changed.
- [x] Confirmed Related Docs honesty against the doc bodies: `input-distillation` (OCEAN + resonance + relatability), `harvest-to-saturation`/`recon`/`keyword-opportunity` (resonance brain-layer), and `brief-intake`/`voc-mining`/`intel-sources` (parent-only) all match what each doc actually asserts.
- [x] Ran the **meaningful** drift audit — base `79f26710^` (predates the docs, so the diff surfaces all seven as added) against the worktree branch, reading the worktree's live reference-index: `rows: []`. The drift truly clears.
- [x] Recorded the verification-method caveat (below) so the downstream `11s-integration-qa` A2 re-audit is not run with a vacuous invocation.
- [x] Residual (accepted, non-blocking): `framework:verify` was not independently re-run this pass; relying on Codex's recorded green. The change is seven additive markdown rows with no code surface touched.

## Regression Checklist

- [x] Each of the seven new rows uses the live three-column shape with a backtick-wrapped path cell.
- [x] Each Related Docs cell links the parent `r0-intel-method/INDEX.md` and carries only the cross-references its own doc asserts.
- [x] `INDEX.md` row unchanged.
- [x] No row outside the seven additions changed.
- [x] Drift audit clean for `r0-intel-method/`, run with a supported invocation whose diff actually surfaces the seven docs.
- [x] `framework:verify` green.

## Rollout Notes

After this lands, re-run check-issue / the A2 audit on `11s-integration-qa` to lift its hold.

## Done Means

Seven per-file rows registered in the established format, the drift audit clean for the `r0-intel-method/` path under a supported invocation, and framework verification green.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `issues/.scripts/audit-reference-index-drift.ts`
- `.claude/skills/_shared/libraries/r0-intel-method/`

## Doc/Code Tensions

- Inherited from planning: the single covering directory row does not clear the audit because the same-parent `INDEX.md` file row suppresses `findCoveringDirectoryRow`.
- Verification-invocation tension (surfaced in the implementation rebuttal round and confirmed against the live script): the audit's positional CLI passes `<base-ref> <head-ref>` straight into `git diff`, so a head argument must be a real commit-ish ref, not an uncommitted "working state." The supported lanes are two real refs or `--worktree <slug>` (which auto-derives head from the slug branch and base from `git merge-base main <head>`); the reference-index content is always read live from disk regardless of lane (`issues/.scripts/audit-reference-index-drift.ts`).
- **Vacuous-green trap for THIS issue, confirmed at check time (Claude review).** The `--worktree r0-intel-registration` lane derives base = `git merge-base main worktree-r0-intel-registration` = `11dd6743`, which is a descendant of the docs-authoring commit `79f26710` (`feat(strategy-7r-audit): author r0-intel-method ...`). So the worktree-lane diff never surfaces the seven docs as added paths, and its `rows: []` is vacuous — it proves nothing about coverage. The only meaningful verification for this issue runs a base that predates the docs and reads a reference-index that carries the rows: `bun issues/.scripts/audit-reference-index-drift.ts "79f26710^" worktree-r0-intel-registration --repo <worktree-root>` → diff surfaces all seven docs as `A`, audit returns `rows: []`. The downstream `11s-integration-qa` A2 re-audit must use a base predating `79f26710` (or run after these rows are merged to the checkout it audits), not the bare `--worktree` lane (`issues/.scripts/audit-reference-index-drift.ts`).

## Addendum Log

- 2026-06-21 — Review - Claude (Claude Opus 4.8, claude-opus-4-8): Contract review at lifecycle phase `C-ready` (re-derived fresh). No blocking implementation findings — seven additive parser-visible rows, INDEX row byte-unchanged, Related Docs honest against each doc body. Found and recorded a vacuous-green trap: the bare `--worktree` lane's base post-dates the docs commit `79f26710`, so it proves nothing; ran the meaningful audit (base `79f26710^`, worktree reference-index) and confirmed `rows: []`. Verdict: merge-ready, awaiting operator approval. Residual: did not independently re-run `framework:verify` (relied on Codex's recorded green).
- 2026-06-21 - Review - Codex (GPT-5 Codex): QA found no blocking implementation issues. Verified seven additive parser-visible rows, bounded Related Docs, unchanged parent INDEX row, meaningful drift audit, and green `bun run framework:verify`; residual workflow risk is that lifecycle state still reports `I-ready` at review time.

- 2026-06-21 — Implementation scaffold seeded during import; awaits planning approval before implementation consult passes.
- 2026-06-21 — Implementation synthesis: both implementation positions and both rebuttals converged with no execution fork. Locked the per-doc Related Docs map (as a Step-1-confirmed starting hypothesis) and corrected the verification wording from "head = working state" to a supported invocation (real base/head refs or `--worktree <slug>`) against a base that predates the seven docs. Confirmed the CLI contract against `audit-reference-index-drift.ts`.
