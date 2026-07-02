# Implementation Plan

Issue root: `issues/open/polish-framework-quality/02-skills/05p-polish-shared-skills/`
Status: synthesized; awaiting operator approval to advance to I-ready.

## Inherited Intent Snapshot

Requested change: Polish `.claude/skills/{_shared,_principles,_template}` (~24.1k lines) to quality-standards Part I (code) and Part II (prose).
Execution outcome sought: the shared surface reads clean while every consumer-visible behavior — exported APIs, subroutine IDs, anchors, scanner-matched strings, template output — is byte-for-byte preserved and proven so by freeze-map diffs and green gates.
Why this implementation matters now: every skill leaf leans on this material; it is the denominator of the whole framework.
Constraints and exclusions: seed Operator-Locked Decisions bind in full (1, 2, 4, 5, 6, 7, 8, 9, 10, 16, 20); structural change is confined to the closed five-candidate list from `planning/plan.md`; no edits to consuming skills (leaves 06–12).
Complexity posture: prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
Execution trigger: issue reaches I-ready after operator approval of this synthesis.

## Implementation Scope

All code and markdown under `.claude/skills/_shared/**`, `.claude/skills/_principles/**`, and `.claude/skills/_template/**`, excluding `.claude/skills/_fixtures/**`. Implementation edits happen in the managed issue worktree; consult artifacts and lifecycle state stay in the control root.

Live-surface inventory corrections that bind the freeze artifacts (both consultants adopted):

- The subroutine ID map covers all thirteen live partitions of `_shared/subroutines/`: `batch`, `connectors`, `conventions`, `detection`, `discovery`, `invoke`, `loading`, `logging`, `mapping`, `media`, `prep`, `targeted`, `validation` — not the three the planning symptom section names illustratively.
- The export/import map includes the loose prose-library `.md` files at the libraries root (`7r-journey-canon.md`, `7r-methodology.md`, `conversion-copy.md`, `html-artifact-fidelity.md`, `r1-r7-execution-method.md`, `report-build-method.md`, `report-structure.md`, `seo-conversion-manual.md`, `usability-readability.md`), distinguishing loose prose libraries from folder-internal documents because the two have different reference-path shapes.
- The template placeholder inventory sweeps all five `_template/` entries: `SKILL.md`, `kit/`, `libraries/`, `scripts/`, `subroutines/`.

## Non-Goals

- No library API changes, subroutine ID changes, `common-boilerplate.md` anchor changes, scanner-matched string changes, or `_principles` policy changes.
- No edits to consuming skills (leaves 06–12) and no fixes to pre-existing red gates (those block the leaf instead).
- No structural change beyond the five named candidates; a candidate whose gate fails is deferred with evidence, never retried with widened scope.
- No resolution of the `patterns/index.md` test-requirement tension — it stays deferred to the operator at series closeout.

## Deliverables

- The five freeze artifacts recorded in this plan (via Review Addendum updates during execution), each with its reproducible generation command recorded next to its output.
- Recorded baseline exit codes for all ten targeted gates plus `framework:verify` before any edit.
- Polished library code and prose with a parity-note ledger entry per changed file.
- Each executed structural candidate's evidence-gate output; failed candidates in the deferred-findings ledger.
- Deferred-findings ledger: skip-marker rejected dedup, `patterns/index.md` policy fork, template-vs-population drift model as known property, plus any gate-failed candidates.
- Index rows updated only where purposes changed.

## Risks

- Anchor/scanner drift: no scanner verifies `common-boilerplate.md` anchors, so the pre/post anchor grep recorded at that checkpoint is the only regression net; an anchor-affecting edit without it is a review-rejectable defect.
- Baseline pollution: a pre-existing red gate makes later failures ambiguous; handled by the recorded baseline and the Blocked-status rule.
- Freeze-artifact staleness: sibling leaves may merge while this worktree is open; handled by re-generating all five artifacts at closeout against the merge-time tree.
- Candidate cascade: the OAuth-refresh extraction touches three connector files at once; handled by the atomic-candidate rule (lands whole with its gate evidence or not at all).
- Volume fatigue: ~24.1k lines put the highest-risk files (`common-boilerplate.md`, `_template/`) at the end of the prose pass where fatigue peaks; the checkpoint protocol for exactly those two steps is the counterweight.

## Ordered Execution Structure

Checkpoint semantics (merged from both consultants): execution proceeds through auditable checkpoints — each checkpoint's gate output is recorded before the next begins, and each structural candidate is atomic and independently reversible. The default realization is one commit per library, per prose tier, and per candidate; the binding requirement is the checkpoint audit trail and candidate atomicity, not one exact commit choreography.

1. **Step 0 — worktree and baseline.** Open the managed issue worktree. Run all ten targeted gates plus `framework:verify`; record exit codes here. Any pre-existing red → `Status: Blocked`, `Blocked by: <gate>`, `Unblocks when: <gate green on main>`; no in-leaf drive-by fixes.
2. **Step 1 — freeze artifacts.** Generate artifacts 1–5 with reproducible grep/glob commands, recorded verbatim with their outputs, honoring the three inventory corrections in `## Implementation Scope`:
   1. Export/import map for `_shared/libraries/**` (including loose root `.md` files) and `_shared/schemas/**`, with consumers under `.claude/skills`, `.claude/hooks`, `.claude/workflow`.
   2. Subroutine ID map across all thirteen partitions (two-segment kebab-case, dispatch-table references).
   3. Template placeholder/scaffold inventory across all five `_template/` entries.
   4. Scanner-matched string list from `scan-skill-shape.ts` and `scan-section-shape-alignment.ts`, the 13 `section-shape-contract.ts` exports, and the humanizer-contract machine-parsed blocks.
   5. Anchor-ID inventory for `common-boilerplate.md` with per-anchor reference counts.
3. **Step 2 — code polish, one checkpoint per library**, in order: `secret-env`, `image-slot-coverage`, `mockup-paragraph-coverage`, `humanizer-validator`, then the two CommonJS libraries (`markdown-leak-walker`, `meta-slice`) format/comment-only unless a Locked-Decision-10 restructuring case is recorded here first. Each checkpoint requires its consuming runner green and its parity note written. Part I rules apply; the sync/async equivalence trap (`readJson` → `Bun.file().json()`) is restructuring, not polish. The `verify-secret-env-index.ts` self-test split executes as its own atomic candidate checkpoint under `validators:verify-secret-env-index`.
4. **Step 3 — prose polish, one checkpoint per blast-radius tier:**
   1. `_principles/` — meaning frozen, filenames and category bindings untouched; add the `principles-meta.md` cross-reference to the scanner's 500-line ceiling (discoverability only).
   2. `_shared/subroutines/` across all thirteen partitions — Part II pass; IDs, injected tokens, and HALT codes frozen. Candidates executed here: frontmatter normalization + `gsc-api-cookbook.md` type fix (gate: `skills:scan`); OAuth token-refresh extraction from `gsc-api.md`/`ga4-admin-api.md`/`gtm-api.md` (gate: injection mechanism resolves the extracted reference from each connector, halt tokens and step semantics byte-stable; atomic across all three files).
   3. Library docs and INDEX files — humanizer-contract machine-parsed blocks byte-frozen. Candidate executed here: `digital-pr-angles/digital-pr-angle-library.md` per-topic split, `git mv`-derived (gate: no consuming skill references the current path).
   4. `common-boilerplate.md` — its own checkpoint; anchor inventory grep-verified pre/post and recorded; bold-as-heading promotion only if existing anchor slugs are proven heading-derived and unchanged.
   5. `_template/` — last, preservation-first rubric; artifact-3 items stay. Candidate executed here: inline-dispatch-summary trim to a pointer at `common-boilerplate.md#dispatch-contract` (gate: `meta-create-skill` generated output structurally byte-equivalent).
5. **Step 4 — closeout.** Re-generate all five freeze artifacts against the merge-time tree and diff against Step 1 (empty modulo candidate-sanctioned deltas, each mapped to its recorded gate evidence). Run `framework:verify`. Write the deferred-findings ledger. Update index rows only where purposes changed.

Fallback if the leaf proves too large for one pass: split the review payload at the Step 2/Step 3 boundary (code increment first, prose increment second), running `framework:verify` and the closeout diff-audit at the end of each increment. The candidate list does not shrink as a fallback; candidates exit only through their gates.

## Review Addendum

None yet.

## Regression Checklist

- [ ] Baseline recorded: `validators:verify-fixtures`, `validators:verify-mockup-coverage-fixtures`, `validators:verify-image-slot-coverage-fixtures`, `validators:verify-secret-env`, `validators:verify-secret-env-index`, `validators:rule-consistency`, `sections:scan`, `skills:scan`, `test:migrate-deploy-workers:typecheck`, `framework:verify` — all green before any edit.
- [ ] Targeted gates re-run at each checkpoint whose surface they cover; recorded green before the next checkpoint.
- [ ] Freeze-map grep-diffs at closeout: exported names, subroutine IDs (thirteen partitions), INDEX contracts, anchor IDs, injected-token strings, HALT codes, template placeholders (five entries), fixture expected values, package script names — byte-identical modulo candidate-sanctioned deltas.
- [ ] Each executed candidate has its named gate output recorded; each skipped candidate has a deferred-findings entry with failure evidence.
- [ ] Parity-note ledger complete: code files name exported API + consumer runner + behavior-unchanged reason; prose files name the Part II rule applied + frozen tokens preserved.
- [ ] `patterns/index.md` untouched; its tension present in the deferred-findings ledger.
- [ ] `framework:verify` green at leaf completion.

## Rollout Notes

No runtime deployment surface — all changes are repo-internal shared skill material verified by repo gates. Rollout is the merge itself: merge the worktree branch only after the closeout diff-audit and `framework:verify` are green, so consuming leaves (06–12) planning against this surface see either the old state or the fully verified new state, never an intermediate one.

## Done Means

Every changed file has its parity note, all ten targeted gates and `framework:verify` are green, the five freeze-artifact diffs are empty modulo gate-evidenced candidate deltas, every candidate landed or is deferred with evidence, and no consumer can observe any difference.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `package.json`
- `.claude/skills/_shared/common-boilerplate.md`
- `.claude/hooks/scripts/scan-skill-shape.ts`
- `.claude/skills/_shared/schemas/section-shape-contract.ts`
- `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`
- `.claude/skills/_shared/subroutines/`
- `.claude/skills/_shared/libraries/`
- `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`
- `.claude/skills/_template/`

## Doc/Code Tensions

- The planning brief's split candidate names `digital-pr-angle-library.md` without its containing folder; the live path is `.claude/skills/_shared/libraries/digital-pr-angles/digital-pr-angle-library.md`, inside a library folder that already holds `SKILL.md`, `INDEX.md`, and sibling documents. Resolved: this plan and the candidate's consumer-reference check use the live path.
- The planning brief's symptom section names three subroutine partitions illustratively; the live tree has thirteen. Resolved: freeze artifact 2 and the Step 3 prose pass cover all thirteen.
- `patterns/index.md` test-requirement tension inherited from planning; stays deferred (recorded in the deferred-findings ledger for operator disposition at series closeout).

## Addendum Log

- Scaffold created at series materialization.
- Implementation synthesis merged both independent implementation positions and both rebuttal addendums into this execution brief (2026-07-02).
