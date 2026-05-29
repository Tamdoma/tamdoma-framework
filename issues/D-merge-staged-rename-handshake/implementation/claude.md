# Position

The approved planning decision (D1–D6 in `planning/plan.md`) is the execution contract and I do not reopen it. This independent implementation position is about **how to land it without breaking parity or the wired gate** — and grounding it against the live files changes three things from how an implementer might naively read the plan.

I read the four live merge copies, the four live check copies, the three guard surfaces, and the `package.json` script wiring this pass (I did not read `implementation/codex.md` — independent pass). Three execution facts dominate the plan:

1. **The merge NORMALIZE step is byte-identical between base and overlay.** `merge-issue` line 23 and `tamdoma-merge-issue` line 68 carry the *same* NORMALIZE sentence verbatim, including the precondition (`...neither checkout nor the worktree index holds same-slug duplicate prefixes or staged renames.`) and the foreign-dirty STOP precedent (`**stop** with the exact remedy git -C <main-checkout> stash push -m "<owning-issue>" -- <paths>; never auto-commit or auto-stash foreign work.`). So the (A) clause is authored **once** and inserted at one intra-sentence anchor that is identical across all four merge copies. The STOP remedy I must emit (D4) is not invented — it is **already in the skill**, reusable verbatim.

2. **The check-copy drift is entirely in the *later* half of the file.** `diff` shows the codex check copies add a reviewer-identity block only in the Review-Addendum-persistence bullets (step 7), the Review Addendum Format block, and a trailing-space on the `Next step:` example. The terminal-transition zone — `check-issue` lines 24–39 (review-state rename rules, `git mv`/`git add -A`) and lines 84–88 (`C-ready -> D-merge` / `C-fix -> D-merge` reflect-state) — is **byte-identical across claude and codex**. (B) therefore lands in a drift-free zone, which makes D6's "identical addition, no new drift" mechanically easy and verifiable.

3. **The wired coverage gate reads the LIVE skills, not a fixture copy.** `docs:check-merge-recipe-coverage` (in `framework:verify`) runs `check-merge-recipe-coverage.ts --fixture-dir .claude/workflow/fixtures/tamdoma-merge-issue --skill ~/.claude/skills/tamdoma-merge-issue/SKILL.md` and again against `~/.codex/...`. It feeds the **entire** fixture directory against the **live overlay merge copies**. The instant the new reconcile fixture lands in that directory, the gate fails unless the live `~/.claude` *and* `~/.codex` `tamdoma-merge-issue/SKILL.md` already satisfy the new token's predicates. So the live overlay-(A) edit, the `KNOWN_COVERAGE` token, and the fixture are a **forced atomic landing set** — the fixture cannot be committed ahead of the skill edit. Note the gate targets **only the overlay** (`tamdoma-merge-issue`), not base `merge-issue` and not the check skills (`.claude/docs/reference-index.md` locates these guard surfaces; the verification layer they implement is the validation taxonomy's "skill-specific verification-gate scripts" — `.claude/docs/validation.md`).

# Recommended Direction

Execute as five ordered workstreams. Snapshot first; edit content; wire the guard last so the gate flips green exactly once.

**Step 0 — Snapshot (rollback reference).** Capture `{bytes, sha256}` for all eight live copies before any edit. Pre-edit sha256 this pass: merge pair `cfa657…` (`merge-issue` claude == codex), `75ddea…` (`tamdoma-merge-issue` claude == codex); check `d5a64d…` (claude) / `694776…` (codex); tamdoma-check `b94e56…` (claude) / `de87f9…` (codex). These files are outside repo VC; the snapshot is the only rollback path.

**Step 1 — (A) in the four merge copies (author once).** Insert the reconcile/STOP clause as in-place sentences inside the NORMALIZE step, **after** `...duplicate prefixes or staged renames.` and **before** `Then make state committed:` (D2). The clause:
- *Reconcile branch:* when the only `issues/`-scoped staged change in the **primary checkout** is the merging slug's own pure rename — `R100` / zero content delta, single slug, source prefix = any non-`D-merge` lifecycle prefix, dest = `D-merge-<slug>` — run scoped `git restore --source=HEAD -- <that slug's prefixed paths>` in the primary checkout, then continue; the worktree's own rename is committed by (B), with `auto-commit-if-dirty.ts` remaining a backstop.
- *STOP branch:* on a content delta, a different slug, or multiple slugs, **emit** (do not auto-run) the scoped remedy `git -C <main-checkout> stash push -m "<owning-issue>" -- <exact offending paths>`; no `restore` in this branch.
Apply the identical text to `merge-issue` (base) and `tamdoma-merge-issue` (overlay) in both `~/.claude` and `~/.codex`. Because the NORMALIZE sentence is already byte-identical base==overlay==codex-twin, there is one clause string, inserted four times.

**Step 2 — (B) in the four check copies (drift-free anchor).** Add one sentence at the terminal `C-ready/C-fix → D-merge` transition: at that transition **only**, commit the staged rename on the worktree branch (so the branch is ≥1 ahead of `main`); leave `C-ready ↔ C-fix` and other intermediate transitions staged as active workflow state; do not touch the Duplicate-State Guard. The drift-free insertion anchor is the review-state-rename rule near `check-issue` line 39 (the `git mv`/`git add -A` bullet) or the reflect-state bullet near line 87–88 — both verified byte-identical across claude/codex. Apply identical text to all four check copies; do **not** reconcile the pre-existing reviewer-identity drift (F5/D6).

**Step 3 — Guard token (derive predicates from the shipped clause).** Add `normalize:staged-rename-reconcile` to `KNOWN_COVERAGE` in `check-merge-recipe-coverage.ts` with **two** AND'd predicates (mirroring the existing two-predicate `normalize:foreign-dirty-stop` model): predicate 1 anchored on the reconcile boundary (a distinctive literal from the clause, e.g. `git restore --source=HEAD` together with `D-merge`), predicate 2 anchored on the evidence-preserving STOP remedy (`stash push` + a stop verb). Author the Step-1 clause text first, then lift the predicate literals from it, so the gate validates the wording that actually shipped — not stale wording.

**Step 4 — Fixture + atomic landing.** Add `staged-rename-reconcile.transcript.md` under `.claude/workflow/fixtures/tamdoma-merge-issue/`, shaped like `foreign-dirty-normalize.transcript.md`: a `## Operator Actions` table whose `covered_by` column names `normalize:staged-rename-reconcile`. This fixture, the Step-3 token, and the Step-1 edits to the **two live overlay copies** must land together — the wired `docs:check-merge-recipe-coverage` reads those live overlay files, so committing the fixture first breaks `framework:verify`.

**Step 5 — Inline test (the runtime-independent gate).** Extend `test-merge-docs-scripts.ts` reusing the existing `MERGE_SKILL_WITH_NEW_RECIPES` / `NEW_RECIPE_FIXTURE` inline-string pattern (no new test file, no live-`~/.claude` reads): a passing case where skill prose carries both branches and the token is covered, and a **negative-assertion** case — feed prose that contains generic `staged rename` wording (and even the reconcile half) but is **missing the STOP-branch literal**, and assert the token is *not* covered. That is the D5 bar, and it is strictly stronger than the existing "skill omits all new recipes" negative already in the file.

**Step 6 — Verify & parity.** `bun run hooks:typecheck`; `bun run hooks:verify` (runs the inline test via `hooks:selftest`); `bun run docs:check-merge-recipe-coverage`; ideally `bun run framework:verify`. Re-sha256 all eight: assert merge pairs equal (`claude == codex` for both merge names); for the check copies, assert `diff claude codex` is byte-identical to the **pre-edit** diff (the same reviewer-identity hunks plus the trailing-space hunk) — i.e. (B) added to both, nothing else changed.

# Risks

1. **Gate-ordering break (Systems).** `docs:check-merge-recipe-coverage` reads the live `~/.claude` and `~/.codex` `tamdoma-merge-issue` copies (`.claude/docs/reference-index.md` locates it). Landing the fixture before the live overlay clause turns `framework:verify` red mid-edit. Mitigation: treat Steps 1(overlay)+3+4 as one atomic set; verify only after all three are in place.
2. **Guard becomes theater, or validates stale prose (QA).** Loose predicates let generic `staged rename` wording pass; predicates authored before the clause can drift from shipped wording. Mitigation: AND two predicates; lift their literals from the final clause text; prove the negative-assertion case (Step 5).
3. **New check-copy drift (DRY/parity).** Inserting (B) anywhere in the *later* Review-Addendum region entangles it with the pre-existing reviewer-identity drift and manufactures new drift. Mitigation: insert (B) only in the verified drift-free L24–39 / L84–88 zone; gate on the `diff claude codex` equivalence check in Step 6.
4. **Foreign-work data loss if the reconcile boundary leaks (Security).** The clause is prose the agent executes; `git restore --source=HEAD` is loss-free only for a pure rename. Mitigation: spell the four conjuncts explicitly (single slug, `R100`, source≠`D-merge`, dest=`D-merge`); keep `restore` out of the STOP branch; reuse the skill's existing foreign-dirty STOP shape verbatim (emit, never auto-run).
5. **Base-copy correctness is unguarded (Intent).** The coverage gate exercises only the overlay; base `merge-issue` gets (A) for correctness+parity but its only automated checks are sha256 equality to its codex twin and the inline test. Mitigation: do not read a green `framework:verify` as proof the base copies are right — assert the merge-pair sha256 equality explicitly in Step 6.
6. **Eight out-of-VC files (Scale/rollback).** No `git revert` is available. Mitigation: the Step-0 snapshot is the rollback; re-verify sha256 after.

# Simpler Alternative

**Adopt the lowest-surface form as primary:** express (A) and (B) as in-place sentences (no new headings/subsections) and fold the new token's coverage into the **existing** `MERGE_SKILL_WITH_NEW_RECIPES` / `NEW_RECIPE_FIXTURE` test scaffold rather than authoring new consts or a new test file. This reuses the host's existing inline-test and fixture-table primitives, adds no new placement location, and keeps the diff minimal — it is both the simplest and the correct path, so I recommend it as the execution shape, not merely as a fallback.

**Considered and rejected (lower bound):** a dedicated new test file plus new skill subsections for the reconcile recipe. Rejected — it multiplies surface and drift risk across eight out-of-VC files for no behavioral gain, and the existing scaffold already models exactly this token-coverage assertion.

# Checklist

### Step 0 — Snapshot
- [ ] Record `{bytes, sha256}` for all eight live copies (merge pair `cfa657…`/`75ddea…`; check `d5a64d…`/`694776…`; tamdoma-check `b94e56…`/`de87f9…`).

### Step 1 — (A) merge copies
- [ ] Author one reconcile/STOP clause; insert after `...duplicate prefixes or staged renames.` and before `Then make state committed:` in all four merge copies.
- [ ] Reconcile branch: scoped `git restore --source=HEAD -- <slug paths>` in the primary checkout on the four-conjunct pure-rename match, then continue.
- [ ] STOP branch: emit (never run) `git -C <main-checkout> stash push -m "<owning-issue>" -- <offending paths>`; no `restore`.
- [ ] Confirm `merge-issue` claude == codex and `tamdoma-merge-issue` claude == codex after the edit.

### Step 2 — (B) check copies
- [ ] Add the terminal-only commit sentence at the drift-free L24–39 / L84–88 anchor in all four check copies.
- [ ] Leave intermediate transitions staged; leave the Duplicate-State Guard intact; do not touch the reviewer-identity drift.

### Step 3 — Guard token
- [ ] Add `normalize:staged-rename-reconcile` to `KNOWN_COVERAGE` with two AND'd predicates, literals lifted from the shipped Step-1 clause (reconcile boundary + evidence-preserving STOP).

### Step 4 — Fixture (atomic with Steps 1-overlay & 3)
- [ ] Add `staged-rename-reconcile.transcript.md` under `.claude/workflow/fixtures/tamdoma-merge-issue/` with an `## Operator Actions` table referencing the new token.

### Step 5 — Inline test
- [ ] Extend `test-merge-docs-scripts.ts` (reuse existing inline-string scaffold; no live-`~/.claude` reads): passing case (both branches) + negative-assertion case (generic/reconcile-only prose missing the STOP literal fails coverage).

### Step 6 — Verify & parity
- [ ] `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run docs:check-merge-recipe-coverage` (ideally `bun run framework:verify`) all green.
- [ ] Re-sha256: merge pairs byte-identical; `diff` of each check pair equals its pre-edit diff exactly (no new drift).
- [ ] Confirm the foreign-dirty STOP and existing NORMALIZE recipes are behavior-unchanged.

## Rebuttal Addendum

I read Codex's independent position (`# Position` through `# Checklist`); I did not read its rebuttal addendum (still pending). We derived independently from the same approved D1–D6 and the same eight live skills, so the **repair mechanics converge**: snapshot-first; (A) after the staged-rename precondition and before `auto-commit-if-dirty.ts`; scoped `git restore --source=HEAD` confined to the four-conjunct pure-rename branch; an emit-not-run scoped `git stash push` STOP with no `restore`; terminal-only `D-merge` commit in the four check copies with the Duplicate-State Guard untouched; a two-predicate coverage token that rejects bare `staged rename` prose; pass+fail inline tests. I have no quarrel with that — Codex's Risk 1 (predicate-widening = data loss) and Risk 2 (primary checkout ≠ worktree, asymmetric) are exactly right and match F2/F4.

Four differences, ordered by materiality.

**1. Codex's lead step — "rewrite `implementation/plan.md` before execution" — is real but mislocated (Intent / phase-boundary).** Codex foregrounds, correctly, that the plan still says `Pending` and cannot be executed as-is; I took the synthesized brief as a given and went straight to execution workstreams, so I concede Codex is the more careful read of the *current* `I-draft` state. But that rewrite is the **synthesis pass's** deliverable — the `I-synth → I-ready` rewrite the consult lifecycle already owns — not an implementation-execution workstream and not a consultant's job. Listing it as implementation step 1, checklist item 1, and the "Simpler Alternative" blurs the synthesis/execution boundary and invites the implementer to re-open D1–D6 mid-execution. Net: agree the gate exists; disagree on owner and placement. The execution brief must exist before `implement-issue` runs, produced by synthesis and frozen on entry.

**2. The wired coverage gate imposes a landing-order constraint Codex leaves implicit (Systems / regression).** Codex's step *ordering* is safe by luck — the overlay edit (step 3) precedes the fixture (step 6) — but the plan never names *why* order matters. `docs:check-merge-recipe-coverage` (inside `framework:verify`) reads the **live** `~/.claude` and `~/.codex` `tamdoma-merge-issue` copies against the **whole** fixture directory; it is the validation taxonomy's layer-10 "skill-specific verification-gate script" (`.claude/docs/validation.md`) and is located as a guard surface in `.claude/docs/reference-index.md`. So the overlay-(A) edit + token + fixture are a **forced atomic landing set**: a fixture committed ahead of the live overlay edit turns `framework:verify` red mid-edit. My position encodes that coupling (Step 4 / Risk 1); Codex's is correct-by-accident and fragile to reordering or incremental commits. Adopt the coupling as an explicit landing rule.

**3. "No new drift" needs a falsifiable check, not an intent (QA / parity).** Codex's verification says "compare only the intended text addition across the four check copies." That proves the (B) addition is *present*; it does not prove nothing *else* moved. The mechanical form is: assert that `diff claude codex` for each check pair is **byte-identical to the pre-edit diff** — same reviewer-identity hunks, same trailing-space hunk, plus (B) on both sides, nothing else. That converts "no new drift" from a reviewer judgement into a reproducible gate, which is what D6 requires.

**4. Base-copy correctness is unguarded — Codex's verification list quietly assumes otherwise (Intent / coverage honesty).** Codex lists "merge runtime-pair equality" but treats a green `framework:verify` as full coverage. The coverage gate exercises **only** the overlay (`tamdoma-merge-issue`); base `merge-issue` gets (A) for correctness and parity, but its only automated checks are sha256-equality to its codex twin and the inline test. Do not read green `framework:verify` as proof the base copies are right — assert the base merge-pair sha256 equality as its own distinct line.

One sharpening on the shared guard (DRY): the negative test should feed **reconcile-only prose missing the STOP literal** — one predicate satisfied, the other not — not merely "generic `staged rename`" prose. With two AND'd predicates, the reconcile-only skill is the real adversarial case that the existing "omits all recipes" negative does not exercise.

Net: I do not move off my six-step shape. I adopt Codex's explicit framing that the execution brief must be synthesized before execution (relocating ownership to the synthesis pass), and I hold that Codex's plan needs the atomic-landing constraint, the pre-edit-diff equality check, and the base-copy caveat made explicit to be safe rather than safe-by-accident.

## Addendum Log

- 2026-05-29 — Initial independent implementation position. Grounded against the four live merge copies, four live check copies, three guard surfaces, and `package.json` wiring. Established three execution facts that shape the plan: (1) the merge NORMALIZE step is byte-identical base==overlay==codex-twin, so (A) is authored once and the STOP remedy is reusable verbatim from the live foreign-dirty precedent; (2) the check-copy reviewer-identity drift sits only in the later Review-Addendum region, so (B) lands in a verified drift-free zone; (3) `docs:check-merge-recipe-coverage` reads the live `~/.claude`+`~/.codex` overlay copies, forcing the overlay-(A) edit + token + fixture into one atomic landing set. Recommended a six-step ordered execution with snapshot-based rollback and a parity-by-diff verification. Rebuttal addendum pending. Grounding: `.claude/docs/validation.md`, `.claude/docs/reference-index.md`.
- 2026-05-29 — Claude rebuttal addendum vs Codex's independent implementation position (did not read Codex's pending rebuttal). Converged on all repair mechanics (both derived from D1–D6 + the eight live skills). Four differences: (1) Codex's "rewrite implementation/plan.md" is correct but is the synthesis pass's deliverable, not an implementation workstream — conceded the phase-boundary point, relocated ownership; (2) the wired `docs:check-merge-recipe-coverage` reads the live overlay copies, so overlay-(A)+token+fixture are a forced atomic landing set Codex left implicit; (3) "no new drift" needs the pre-edit-diff-equality check, not "compare the addition"; (4) base-copy correctness is unguarded by the overlay-only gate. Grounding: `.claude/docs/validation.md`, `.claude/docs/reference-index.md`.
