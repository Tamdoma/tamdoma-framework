# Implementation Brief — staged-rename-handshake

Execution plan synthesized from `implementation/claude.md` + `implementation/codex.md` (both independent positions + both rebuttal addendums) against inherited `planning/plan.md` (D1–D6). Execution-ready on approval (`I-synth → I-ready`).

## Inherited Intent Snapshot

- **Requested change:** Specify and implement the check→merge staged-rename handshake so a merge from `main` against a `D-merge-<slug>` worktree completes deterministically instead of dead-ending.
- **Execution outcome sought:** (A) NORMALIZE guarded auto-resolve in the four merge copies; (B) terminal `D-merge` commit in the four check copies; plus the coverage token, fixture, and inline test that prove both branches.
- **Why this implementation matters now:** The dead-end recurs on every merge that hits a self-owned staged rename and emits no operator-actionable remedy.
- **Constraints and exclusions:** Eight live skill files outside repo VC; preserve byte parity per runtime pair; auto-resolve must never widen to other-slug or content-bearing renames; no redesign of check-issue's Duplicate-State Guard or its intermediate staged-rename model beyond the terminal `D-merge` transition.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** This implementation synthesis is approved and the issue advanced to `I-ready`.

## Synthesis Resolution

Both consultants derived independently from the same D1–D6 and the same eight live skills and converged on the entire repair shape (snapshot-first; (A) placement and predicates; (B) terminal-only commit; two-predicate token; fixture; inline pass/fail test; layered verification). Two items needed resolving:

- **R1 — Plan-rewrite ownership (Merged).** Codex held that `implementation/plan.md` was still a `Pending` scaffold and must become execution-grade before any live skill edit; Claude agreed the brief must be execution-ready but located that rewrite in the **synthesis pass**, not as an implementer workstream, warning that an in-execution rewrite invites re-opening D1–D6. Resolved by *doing* the rewrite here: this brief is the execution-ready plan. The implementer executes a frozen brief and does **not** rewrite the plan or re-open D1–D6. Both constraints satisfied.
- **R2 — No-new-drift parity proof (Codex).** Claude's independent check ("assert `diff claude codex` is byte-identical to the pre-edit diff") is brittle: inserting the identical (B) clause in the early drift-free zone shifts the unified-diff hunk coordinates of the later codex-only reviewer-identity/trailing-space drift, so a raw diff-byte comparison can fail even though the pairwise relationship is semantically unchanged. Adopt Codex's robust form — capture the pre-edit check-pair difference, apply identical (B) to both copies, then prove the post-edit pairwise difference contains **only** the same pre-existing reviewer-identity/trailing-space drift and **no unequal copy of the new (B) text** (compare differing *content* lines, not raw diff bytes / line numbers).

## Implementation Scope

In scope (all per `planning/plan.md` D1–D6):

- **(A)** NORMALIZE precondition handling in the four merge user-skill copies (`merge-issue` + `tamdoma-merge-issue`, in `~/.claude` and `~/.codex`).
- **(B)** Terminal `C-ready/C-fix → D-merge` rename commit in the four check user-skill copies (`check-issue` + `tamdoma-check-issue`, in `~/.claude` and `~/.codex`).
- **Guard machinery** (repo-native, framework-owned): a coverage token in `.claude/workflow/scripts/check-merge-recipe-coverage.ts`, a fixture under `.claude/workflow/fixtures/tamdoma-merge-issue/`, and a case in `.claude/hooks/tests/test-merge-docs-scripts.ts`.
- **Parity verification**: fresh pre/post `{bytes, sha256}` snapshots proving each runtime pair stays in its required relationship and no new cross-copy drift is introduced.

## Non-Goals

- F1–F5 deterministic-merge routine from `fix-merge-skills`.
- `consult-issue` / `implement-issue` / worktree provisioning.
- Reconciling the pre-existing reviewer-identity drift in the check copies (preserved untouched — F5).
- Any redesign of check-issue's Duplicate-State Guard or its intermediate staged-rename model beyond the terminal transition.

## Deliverables

1. **(A) Merge NORMALIZE guarded auto-resolve** — one clause, authored once, inserted byte-identically into all four merge copies: a reconcile branch (scoped `git restore --source=HEAD`) for the merging slug's own pure rename, and a STOP branch that emits the scoped `git stash push` remedy otherwise.
2. **(B) Check terminal `D-merge` commit** — one sentence, inserted identically into all four check copies in the drift-free zone, committing the rename on the worktree branch only at the `C-ready/C-fix → D-merge` transition.
3. **Coverage token** `normalize:staged-rename-reconcile` in `KNOWN_COVERAGE` with two AND'd predicates (reconcile boundary + evidence-preserving STOP).
4. **Fixture** `staged-rename-reconcile.transcript.md` whose `## Operator Actions` table references the token.
5. **Inline test** in `test-merge-docs-scripts.ts` — a passing case (both branches present) and a negative-assertion case (reconcile-only prose missing the STOP literal fails coverage).
6. **Parity evidence** — fresh sha256 snapshots and the R2 no-new-drift proof.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: (A) and (B) are in-place sentences (no new headings/subsections); the guard work reuses the existing `MERGE_SKILL_WITH_NEW_RECIPES` / `NEW_RECIPE_FIXTURE` inline-test scaffold and the `foreign-dirty-normalize.transcript.md` fixture shape — no new test file, no new placement location.

## Risks

1. **Predicate-widening = silent data loss (Security).** A broad "staged rename" match turns a safety stop into auto-deletion of un-attributable work. Mitigation: encode every reconcile conjunct explicitly — single slug, same slug, `R100`/zero content delta, source ≠ `D-merge`, dest = `D-merge-<slug>`; keep `git restore` out of the STOP branch; reuse the existing foreign-dirty STOP shape verbatim (emit, never auto-run).
2. **Gate-ordering break / atomic landing (Systems).** `docs:check-merge-recipe-coverage` (inside `framework:verify`) reads the **live** `~/.claude` and `~/.codex` `tamdoma-merge-issue` copies against the whole fixture directory (`.claude/docs/reference-index.md`); it is the validation taxonomy's layer-10 "skill-specific verification-gate script" (`.claude/docs/validation.md`). Landing the fixture or token before the live overlay (A) edit turns `framework:verify` red mid-edit. Mitigation: treat overlay-(A) + token + fixture as one atomic landing set; verify only after all three are in place.
3. **New check-copy drift (DRY/parity).** Inserting (B) in the later Review-Addendum region entangles it with the pre-existing reviewer-identity drift and manufactures new drift. Mitigation: insert (B) only in the verified drift-free terminal-transition zone (`check-issue` L24–39 / L84–88); gate on the R2 robust no-new-drift proof.
4. **Brittle parity proof (QA).** Raw diff-byte equality fails on line-number movement (R2). Mitigation: use the content-line / normalized comparison from R2, not raw diff bytes.
5. **Base-copy correctness is unguarded (Intent / coverage honesty).** The coverage gate exercises only the overlay (`tamdoma-merge-issue`); base `merge-issue` gets (A) for correctness+parity but its only automated checks are sha256-equality to its codex twin and the inline test. Mitigation: do not read a green `framework:verify` as proof the base copies are right — assert the base merge-pair sha256 equality as its own distinct check.
6. **Eight out-of-VC files, no `git revert` (Scale/rollback).** Mitigation: the fresh Step-0 snapshot is the only rollback path; re-verify sha256 after edits.

## Ordered Execution Structure

This brief is the frozen contract (R1). Execute the steps in order; do not rewrite this plan or re-open D1–D6 during execution.

**Step 0 — Fresh snapshot (rollback reference).** Capture `{path, bytes, sha256}` for all eight live copies *at execution time* (they are out of VC and may have moved since planning). Expected baseline to re-verify: merge pair `cfa657…` (`merge-issue` claude == codex) and `75ddea…` (`tamdoma-merge-issue` claude == codex); check `d5a64d…` (`check-issue` claude) / `694776…` (codex); tamdoma-check `b94e56…` (claude) / `de87f9…` (codex). If a baseline no longer matches, stop and re-ground before editing.

**Step 1 — (A) in the four merge copies (author once).** Insert the reconcile/STOP clause as in-place sentences inside the NORMALIZE step, **after** `...neither checkout nor the worktree index holds same-slug duplicate prefixes or staged renames.` and **before** `Then make state committed:` (D2), scoped to the **primary checkout**.
- *Reconcile branch:* when the only `issues/`-scoped staged change in the primary checkout is the merging slug's own pure rename — `R100` / zero content delta, single slug, source prefix = any non-`D-merge` lifecycle prefix, dest = `D-merge-<slug>` — run scoped `git restore --source=HEAD -- <that slug's prefixed paths>` in the primary checkout, then continue; the worktree's own rename is committed by (B), with `auto-commit-if-dirty.ts` remaining a backstop.
- *STOP branch:* on a content delta, a different slug, or multiple slugs, **emit** (never auto-run) the scoped remedy `git -C <main-checkout> stash push -m "<owning-issue>" -- <exact offending paths>`; no `restore` in this branch.
- The NORMALIZE sentence is byte-identical base == overlay == codex-twin, so this is one clause string inserted four times. The STOP shape is reused verbatim from the existing foreign-dirty precedent.

**Step 2 — (B) in the four check copies (drift-free anchor).** Add one sentence at the terminal `C-ready/C-fix → D-merge` transition: at that transition **only**, commit the staged rename on the worktree branch (so the branch is ≥1 ahead of `main`); leave `C-ready ↔ C-fix` and other intermediate transitions staged as active workflow state; do not touch the Duplicate-State Guard. Insert only in the verified drift-free zone (`check-issue` L24–39 review-state rename rule, or L84–88 reflect-state bullets). Apply identical text to all four check copies; do **not** reconcile the pre-existing reviewer-identity drift (F5/D6).

**Step 3 — Guard token (derive predicates from the shipped clause).** Add `normalize:staged-rename-reconcile` to `KNOWN_COVERAGE` in `check-merge-recipe-coverage.ts` with **two** AND'd predicates (mirroring the existing two-predicate `normalize:foreign-dirty-stop` model): predicate 1 on the reconcile boundary (a distinctive literal, e.g. `git restore --source=HEAD` together with `D-merge`), predicate 2 on the evidence-preserving STOP remedy (`stash push` + a stop verb). Author the Step-1 clause text first, then lift the predicate literals from it.

**Step 4 — Fixture + atomic landing.** Add `staged-rename-reconcile.transcript.md` under `.claude/workflow/fixtures/tamdoma-merge-issue/`, shaped like `foreign-dirty-normalize.transcript.md`: a `## Operator Actions` table whose `covered_by` column names `normalize:staged-rename-reconcile`. This fixture, the Step-3 token, and the Step-1 edits to the **two live overlay copies** must land together (Risk 2) — committing the fixture first breaks `framework:verify`.

**Step 5 — Inline test (runtime-independent gate).** Extend `test-merge-docs-scripts.ts` reusing the existing `MERGE_SKILL_WITH_NEW_RECIPES` / `NEW_RECIPE_FIXTURE` inline-string scaffold (no new test file, no live-`~/.claude` reads): a passing case where prose carries both branches and the token is covered, and a **negative-assertion** case — feed reconcile-only prose (one predicate satisfied) that is **missing the STOP-branch literal** and assert the token is *not* covered. This is strictly stronger than the existing "skill omits all new recipes" negative.

**Step 6 — Verify & parity.** `bun run hooks:typecheck`; `bun run hooks:verify` (runs the inline test via `hooks:selftest`); `bun run docs:check-merge-recipe-coverage`; ideally `bun run framework:verify`. Re-sha256 all eight: assert merge pairs byte-identical (`claude == codex` for both merge names — distinct check per Risk 5, since the gate covers only the overlay); for the check pairs, apply the **R2** robust no-new-drift proof (post-edit pairwise difference = the same pre-existing reviewer-identity/trailing-space content only, plus (B) identical on both sides).

## Review Addendum

- Last review date: 2026-05-29
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.8 (claude-opus-4-8)
- Addendum authored by: Claude
- Issue state: D-merge-staged-rename-handshake
- Summary: Merge-ready. The C-fix repair (commit `a037de3f`) closes the prior blocking finding: predicate 2 now keys on `names a different slug` / `spans multiple slugs` — phrases unique to the live STOP branch — co-occurring with `stash push`, so deleting the live STOP-branch sentence leaves the token NOT covered (empirically reproven this pass; reconcile-only control also uncovered, full overlay covered). The strengthened inline negative now models the live skill (reconcile `R100 / zero content delta` + foreign-dirty `stash push`, STOP branch absent → uncovered). (A) intact in all four merge copies, merge pairs byte-identical (`b53151…`/`420a4f…`); (B) byte-identical across all four check copies (`1708ee…`) with R2 holding (only pre-existing reviewer-identity/trailing-space drift); 28/28 inline tests, recipe-coverage gate (both live overlays), and typecheck all green. No outstanding fixes.

### Fix Checklist

- [x] Make `normalize:staged-rename-reconcile` predicate 2 fail when the live overlay's staged-rename STOP branch is removed (`.claude/workflow/scripts/check-merge-recipe-coverage.ts:37`).
  - [x] Root cause: predicate 2 (`(content delta|different slug|multiple slugs)` + `stash push`, whole-content) keys on `content delta`, which is **not** unique to the STOP branch — the reconcile branch contains `R100 / zero content delta` and the pre-existing foreign-dirty line contains `stash push`, so the AND is satisfied with the STOP branch fully deleted. Empirical proof (probe against the live `~/.claude/skills/tamdoma-merge-issue/SKILL.md`, since removed): deleting the live STOP-branch sentence while keeping the reconcile + foreign-dirty lines leaves the token reported "covered" (predicate 1 still matches the reconcile branch's `git restore … D-merge`; predicate 2 still matches reconcile's "content delta" + foreign-dirty's "stash push"). This is the same collapse as the previous cycle, shifted to a different leaking phrase.
  - [x] Smallest fix: drop `content delta` from predicate 2's alternation and key on a condition unique to the staged-rename STOP branch (`different slug` / `multiple slugs`, or a STOP-branch-only literal such as `STOP branch` / `never auto-run`) co-occurring with `stash push`. Acceptance bar: deleting the live STOP-branch sentence must leave the token **not** covered, while the full skill stays covered and the reconcile-only and foreign-dirty-only cases stay uncovered.
  - [x] Strengthen the inline negative test in `.claude/hooks/tests/test-merge-docs-scripts.ts` to model the live skill: a case where the reconcile prose contains `zero content delta` **and** the foreign-dirty `stash push` line is present but the staged-rename STOP branch is absent, asserting `normalize:staged-rename-reconcile` is NOT covered. The current foreign-dirty-only negative (`test-merge-docs-scripts.ts:330`) uses reconcile prose without `content delta`, so it never exercises this leak — that is why it stays green while the live skill is unguarded.
  - [x] Re-run `bun run hooks:typecheck`, `bun .claude/hooks/tests/test-merge-docs-scripts.ts`, `bun run docs:check-merge-recipe-coverage`, `bun run hooks:verify`; re-run the live STOP-branch deletion probe to confirm closure; and re-verify merge-pair sha256 (`b53151…`/`420a4f…`) + check-pair R2 still hold after the predicate edit.

## Regression Checklist

### (A) Merge copies
- [x] Clause inserted after the staged-rename precondition, before `auto-commit-if-dirty.ts`, in all four merge copies; primary-checkout-scoped.
- [x] Reconcile branch: four explicit conjuncts; scoped `git restore --source=HEAD -- <slug paths>`; then continue.
- [x] STOP branch: emit (never run) scoped `git -C <main-checkout> stash push -m "<owning-issue>" -- <paths>`; no `restore`.
- [x] `merge-issue` claude == codex and `tamdoma-merge-issue` claude == codex after edit (distinct sha256 assertion — Risk 5).

### (B) Check copies
- [x] Terminal-only commit sentence at the drift-free L24–39 / L84–88 anchor in all four check copies.
- [x] Intermediate transitions left staged; Duplicate-State Guard intact; reviewer-identity drift untouched.
- [x] R2 proof: post-edit check-pair difference is only the pre-existing reviewer-identity/trailing-space drift; (B) identical on both sides; no unequal copy of (B).

### Guard work (atomic — Risk 2)
- [x] `normalize:staged-rename-reconcile` added to `KNOWN_COVERAGE` with two AND'd predicates lifted from the shipped clause.
- [x] `staged-rename-reconcile.transcript.md` fixture references the token in `covered_by`.
- [x] Inline pass case + negative-assertion case (missing-STOP) added to `test-merge-docs-scripts.ts`.
- [x] Overlay-(A) + token + fixture landed as one set before running `framework:verify`.

### Verification
- [x] `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run docs:check-merge-recipe-coverage` (ideally `bun run framework:verify`) all green.
- [x] Fresh post-edit sha256 captured for all eight; merge pairs byte-identical; check pairs satisfy R2.
- [x] Foreign-dirty STOP and existing NORMALIZE recipes confirmed behavior-unchanged.
- [x] Live STOP-branch deletion probe fails with the staged-rename token unmatched while the full overlay remains covered.

## Rollout Notes

Skill files live outside repo VC; the fresh Step-0 `{bytes, sha256}` snapshot is the only rollback reference (no `git revert`). The overlay-(A) edit, the coverage token, and the fixture form a forced atomic landing set because the wired `docs:check-merge-recipe-coverage` reads the live overlay copies — land them together or `framework:verify` goes red mid-edit.

## Done Means

The check→merge staged-rename handshake is specified end to end: check-issue commits the terminal `D-merge` state, merge-issue deterministically reconciles the residual main-checkout rename or stops with an exact emitted remedy, the guard machinery proves both branches (including the negative case), each merge runtime pair stays byte-identical, and the check copies carry (B) identically with no new drift (R2 proof passing).

## Addendum Log

- 2026-05-29 — Scaffold seeded during portable seed import. Awaiting planning synthesis before execution detail filled in.
- 2026-05-29 — Implementation synthesis. Both independent positions + both rebuttal addendums evaluated; positions converged on the entire repair shape. Two resolutions recorded: R1 (plan-rewrite ownership — Merged; this synthesis is the frozen execution brief, implementer does not rewrite) and R2 (no-new-drift parity proof — Codex; robust content-line comparison replaces brittle raw diff-byte equality). Scaffold rewritten into an execution-grade brief (scope, deliverables, six risks, Step 0–6 ordered execution, regression checklist, rollout notes, done means). State advanced `I-draft → I-synth` (both rebuttals substantive); stays `I-synth` pending approval. Grounding: `.claude/docs/framework-overview.md`, `.claude/docs/validation.md`, `.claude/docs/reference-index.md`.
- 2026-05-29 — Implementation synthesis approved by operator. Issue root advanced `I-synth → I-ready` (worktree filesystem rename; main checkout holds only the immutable seed `.md`, nothing to sync). Duplicate-State Guard verified exactly one canonical root for the slug pre- and post-rename. Brief is the frozen execution contract; next durable step is `implement-issue`. Grounding: none.
- 2026-05-29 - QA reviewer pass by Codex (GPT-5 Codex session). No contract findings. Verified live skill clauses, guard token/fixture/test, merge-pair sha256 equality, check-pair R2 no-new-drift evidence, and reran `bun run hooks:typecheck`, `bun run hooks:verify`, and `bun run docs:check-merge-recipe-coverage`; implementer-reported `framework:verify` remained green with pre-existing warnings only. Grounding: `.claude/docs/reference-index.md`, `.claude/docs/framework-overview.md`, `.claude/docs/validation.md`, `.claude/workflow/skill-shape-contract.md`.
- 2026-05-29 - Implementation finalized by Codex. Full `framework:verify` passed, same-slug duplicate guard checked the active worktree, main checkout, and worktree index, and issue root advanced `I-ready -> C-ready` for independent checking.
- 2026-05-29 - Contract review by Codex (GPT-5 Codex session). No findings. Reran targeted and full verification, confirmed framework anchors and doc/code tensions are current, and advanced the active issue root `C-ready -> D-merge`; main checkout still held only the immutable seed root artifact, so there was no main issue root to rename. Grounding: `.claude/docs/reference-index.md`, `.claude/docs/framework-overview.md`, `.claude/docs/validation.md`, `.claude/docs/naming-convention.md`, `.claude/workflow/skill-shape-contract.md`.
- 2026-05-29 - Second contract review by Codex (GPT-5 Codex session). No findings. Re-inspected the current `D-merge` root, repo diff, fixture, live skill clauses, skill hashes, active worktree index, and main/worktree same-slug state; reran `bun run hooks:typecheck`, `bun run docs:check-merge-recipe-coverage`, `bun run hooks:verify`, and `bun run framework:verify`. Grounding: `.claude/docs/reference-index.md`, `.claude/docs/framework-overview.md`, `.claude/docs/validation.md`, `.claude/docs/naming-convention.md`, `.claude/workflow/skill-shape-contract.md`.
- 2026-05-29 - Independent contract review by Claude (Claude Opus 4.8, claude-opus-4-8), operator-requested ("check codex implementation. Check code quality as well."). Diverges from the two prior Codex "no findings" passes, which had committed the issue to `D-merge` during this review. Verified independently (not trusting the prior checkmarks): (A) present in all four merge copies with every D3 conjunct, merge pairs byte-identical (sha256 `b53151...` / `420a4f...`); (B) present and byte-identical in all four check copies with the R2 proof passing (each pair's claude-vs-codex diff is only the pre-existing reviewer-identity/trailing-space drift; no unequal copy of (B)); fixture well-formed under `.claude/workflow/fixtures/` (honors framework-overview.md L519; validation.md layer-10 gate); `bun run hooks:typecheck`, `bun run docs:check-merge-recipe-coverage` (both live overlays), and `test-merge-docs-scripts.ts` (27/27) all green. One weak-verification finding: `normalize:staged-rename-reconcile` predicate 2 (`stop|halt|refuse` + `stash push`) is satisfied by the pre-existing `normalize:foreign-dirty-stop` remedy alone, so the two-predicate AND collapses to predicate 1 on the live skill and the gate cannot catch removal of the new STOP branch (the safety-critical half, plan Risk 1) — proven by deleting the live STOP sentence and observing the token still reported "covered". Reopened `D-merge -> C-fix` (staged `git mv`, intermediate transition kept uncommitted; main holds only the immutable seed `.md`, nothing to sync). Fix routed to a follow-up implement-issue pass via the refreshed Review Addendum. Grounding: `.claude/docs/validation.md`, `.claude/docs/framework-overview.md`.
- 2026-05-29 - QA reviewer pass by Codex (GPT-5 Codex session) for Claude's `C-fix` addendum. No findings. Verified predicate 2 now requires staged-rename STOP evidence (`content delta` / `different slug` / `multiple slugs`) with `stash push`, verified the new inline foreign-dirty-only negative case, rechecked the new transcript fixture, rechecked live merge/check skill clauses and hashes, and reran `bun run hooks:typecheck`, `bun .claude/hooks/tests/test-merge-docs-scripts.ts` (28/28), `bun run docs:check-merge-recipe-coverage`, `bun run hooks:verify`, and `bun run framework:verify`. `framework:verify` passed with only the pre-existing `test-audit-backlink-portfolio` contract warnings. Grounding: `.claude/docs/reference-index.md`, `.claude/docs/framework-overview.md`, `.claude/docs/validation.md`, `.claude/workflow/skill-shape-contract.md`.
- 2026-05-29 - Contract review by Codex (GPT-5 Codex session) after the C-fix repair. No findings. Rechecked the guard predicate, fixture, inline tests, live merge/check skill clauses, pair hashes, framework anchors, doc/code tensions, and same-slug issue state; reran `bun run hooks:typecheck`, `bun .claude/hooks/tests/test-merge-docs-scripts.ts` (28/28), `bun run docs:check-merge-recipe-coverage`, `bun run hooks:verify`, and `bun run framework:verify`. Advanced `C-ready -> D-merge` for merge handoff. Grounding: `.claude/docs/reference-index.md`, `.claude/docs/framework-overview.md`, `.claude/docs/validation.md`, `.claude/docs/naming-convention.md`, `.claude/workflow/skill-shape-contract.md`.
- 2026-05-29 - Second independent contract review by Claude (Claude Opus 4.8, claude-opus-4-8), operator-requested re-check ("check codex implementation. Check code quality as well."). The C-fix predicate repair (predicate 2 retargeted to `content delta`/`different slug`/`multiple slugs` + `stash push`, plus a foreign-dirty-only negative test) had been re-checked by Codex and committed `C-fix -> D-merge` (`c2161a61`). Re-verified live (not trusting the prior checkmarks): (A) unchanged with every conjunct, merge pairs byte-identical `b53151…`/`420a4f…`; (B) present and byte-identical in all four check copies, R2 holding (check-pair content diff is only the pre-existing reviewer-identity/trailing-space drift); 28/28 inline tests, recipe-coverage gate (both live overlays), and typecheck all green. Finding (repeat, still blocking): the predicate-2 repair does not close the gap on the live skill — `content delta` also appears in the reconcile branch (`zero content delta`) and `stash push` in the pre-existing foreign-dirty line, so deleting the entire STOP branch leaves the token still "covered" (reproduced via a throwaway probe against the live overlay, since deleted). The new inline negative test passes only because its fixture's reconcile prose omits `content delta`, so it does not model the live skill. Reopened `D-merge -> C-fix` (staged `git mv`, intermediate transition kept uncommitted; `c2161a61` not rewound; main holds only the immutable seed `.md`, nothing to sync). Fix routed to a follow-up implement-issue pass via the refreshed Review Addendum. Grounding: `.claude/docs/validation.md`, `.claude/docs/reference-index.md`.
- 2026-05-29 - QA reviewer pass by Codex (GPT-5 Codex session) for Claude's second `C-fix` addendum. No findings. Verified predicate 2 now keys on staged-rename STOP-only literals (`names a different slug` / `spans multiple slugs`) with `stash push`, verified the inline negative includes `R100 / zero content delta` plus the foreign-dirty `stash push` line while omitting the staged-rename STOP branch, and reran the live STOP-branch deletion probe: full overlay covered, STOP-deleted overlay unmatched. Reran `bun .claude/hooks/tests/test-merge-docs-scripts.ts` (28/28), `bun run docs:check-merge-recipe-coverage`, `bun run hooks:typecheck`, and `bun run hooks:verify`; rechecked merge-pair sha256 equality (`b53151…` / `420a4f…`) and the terminal check sentence in all four check copies. Grounding: `.claude/docs/reference-index.md`, `.claude/docs/validation.md`.
- 2026-05-29 - Implementation repair finalized by Codex (GPT-5 Codex session). Tightened the staged-rename reconcile coverage predicate to STOP-branch-only literals, strengthened the leak-shaped inline negative, reran targeted and full framework verification, and prepared the issue for `C-fix -> C-ready` independent review. Grounding: `.claude/docs/reference-index.md`, `.claude/docs/framework-overview.md`, `.claude/docs/validation.md`, `.claude/workflow/skill-shape-contract.md`.
- 2026-05-29 - Third independent contract review by Claude (Claude Opus 4.8, claude-opus-4-8), operator-requested re-check ("check codex implementation now"). The C-fix repair was committed by Codex as `a037de3f` and the issue routed `C-fix -> C-ready` for independent checking. Re-verified live, not trusting the prior checkmarks: predicate 2 now keys on `names a different slug` / `spans multiple slugs` (unique to the live STOP branch) co-occurring with `stash push`; empirical probe against the live `~/.claude/skills/tamdoma-merge-issue/SKILL.md` (since removed) confirms the prior gap is CLOSED — deleting the STOP-branch sentence leaves the token NOT covered while the full overlay stays covered and the reconcile-only control is also uncovered. The strengthened inline negative (`test-merge-docs-scripts.ts`) now models the live skill (reconcile prose carrying `R100 / zero content delta` + the foreign-dirty `stash push` line, STOP branch absent → asserts uncovered) and passes. (A) intact in all four merge copies, merge pairs byte-identical (`b53151…` / `420a4f…`); (B) byte-identical across all four check copies (`1708ee…`), R2 holding (each check pair's claude-vs-codex diff is only the pre-existing reviewer-identity/trailing-space drift, no unequal copy of (B)); `bun run hooks:typecheck`, `bun .claude/hooks/tests/test-merge-docs-scripts.ts` (28/28), and `bun run docs:check-merge-recipe-coverage` (both live overlays) all green. No findings. Advanced `C-ready -> D-merge` (committed staged rename, terminal transition; main holds only the immutable seed `.md`, nothing to sync). Grounding: `.claude/docs/validation.md`, `.claude/docs/reference-index.md`.

## Framework Anchors

### Skills

- `merge-issue` / `tamdoma-merge-issue` / `check-issue` / `tamdoma-check-issue` are **global user-skills** under `~/.claude` and `~/.codex`, not framework-native skills in this repo's `.claude/skills/`. They are the surfaces being changed (skill sources, not framework docs).

### Documentation

- `.claude/docs/framework-overview.md` (L519) — `issues/` is the working surface jointly owned by the `consult-issue` / `implement-issue` / `check-issue` / `merge-issue` lifecycle; verification scripts must not source canonical data from `issues/`. Grounds the (A)+(B) ownership split and why the guard fixture/test live under `.claude/`.
- `.claude/docs/validation.md` (L15–16) — verification layers 9 (deterministic deliverable verification) and 10 (skill-specific verification-gate scripts); the recipe-coverage guard is a layer-10 gate.
- `.claude/docs/reference-index.md` (L229/235/308) — locates the three guard surfaces (`fixtures/tamdoma-merge-issue/`, `check-merge-recipe-coverage.ts`, `test-merge-docs-scripts.ts`) with `validation.md` as their Related Doc.

### Workflow

- `.claude/workflow/orchestrator.md` — activation marker (present).
- `.claude/workflow/scripts/check-merge-recipe-coverage.ts` — `KNOWN_COVERAGE` token + two-predicate model the guard work extends (live code).
- `.claude/workflow/fixtures/tamdoma-merge-issue/foreign-dirty-normalize.transcript.md` — fixture shape the new reconcile/stop fixture mirrors (live fixture).
- `.claude/hooks/tests/test-merge-docs-scripts.ts` — inline-string recipe-coverage test pattern the new cases reuse (live test).

### Principles

- None consulted.

### Root Artifacts

- None.

## Doc/Code Tensions

- The closed tension this issue fixes: `framework-overview.md` (L519) frames the four lifecycle skills as jointly owning the `issues/` surface, yet the live skills contradicted that coherence at the hand-off — `check-issue` labels its staged `D-merge` rename "active workflow state" while `merge-issue` NORMALIZE rejected the same staged rename with no recovery path. The (A)+(B) handshake supplies the missing cross-skill contract.
- Pre-existing live-surface tension preserved, not fixed (F5): the seed asserted "all four check copies remain byte-identical per pair," but sha256 shows the codex check copies carry an extra reviewer-identity block. The acceptance criterion is "identical addition of (B), no new drift" (R2), not byte-identity that does not currently hold.
