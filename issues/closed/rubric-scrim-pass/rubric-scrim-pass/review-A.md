# Review A: rubric-scrim-pass

Initial review. Base `aed2348e2`, reviewed head `aba922bfc` (tree identical to verify head `106ac8ce`).

## Criteria

- **C1** met. The `Text over photos` bullet (rubric line 66) now carries the four clauses verbatim-bound: (a) hero text on the opaque `bg-surface-card`/`surface_foreground` pair, (b) the `.hero-scrim` `rgba(0,0,0,.65)`/white-foreground pass gated on the PNG showing all text clearly readable, (c) every other translucent or non-pair surface failing at that width, (d) `section-background` confined to the opaque pair with placement and surface named together.
- **C2** met and live-verified. `rubric-scrim-agreement.test.ts` reads the class and rgba from the rubric text and binds them to `tokensToStylesheet` output and `checkStylesheet` verdicts, including the strict negative (`rgba(1,2,3,.5)` rejected on the same class). Single-side drift fails: rubric→parse miss, styles.ts→rule assert, allowlist→probe finding; renderer/allowlist vs other values stays covered by the in-file self-test. Red-before-fix recorded in plan.md; green runs `check rubric-scrim-agreement: 0` (head worktree) and `check rubric-scrim-agreement-final: 0` (post-rebase).
- **C3** met. Both recordings fresh: stub `source_revision ad289419` (the rubric commit), distinct-15 `485b8686`, each one attempt, disposition `complete`, opus-5-5/medium, run serially under the consumer flock with a commit between. Replay `check unit-outcome-proof: 0` (32/32) includes `recording revisions pin the current rubric` green for both.
- `checks`: `verify cheap: 0` / `verify leaf 106ac8ce3: green`; head `aba922bfc` has the same tree.

## Test-Change trailers

One trailer-only commit `aba922bfc` cites all 21 fixture paths (15 replaced, 6 added) plus `check-unit-outcome-proof.test.ts`, each with a source and reason; every cited change is a regenerated live artifact under criterion 3's fresh-recording requirement or the cited POST_RUN correction. The `106ac8ce` trailer is duplicated there because git's trailer parser silently drops multi-line trailer values (lesson recorded).

## Scope and exclusions

24 files: rubric, one new test, two recording dirs, one checker line. No renderer/styles/allowlist edits, no case-dir edits, no production export — exclusions kept. No AREA.md touched; no docs claim the old bullet (the only other `Text over photos` occurrences are inside fixture transcripts, which are historical records).

## Findings

N1 (nit). Both fresh recordings carry `unit-outcomes.json.lock` in the `files/` mirrors while neither 2026-10-22 recording does, though the flock mechanism (`f518e1525`, 2026-10-08) predates them. The POST_RUN correction absorbs it and replay is green; the provenance asymmetry (possibly a removed `.lock` in an earlier mirror step, or recorder drift since) is unresolved. Deferred: no consequence today — the file is empty, read only as a post-run path. Promotes to a Fix if a replay or recorder change starts treating `files/` leftovers as seeded inputs, or a future recording drops the `.lock` and a reader grows to expect it.

N2 (nit). The agreement test's bullet split treats `:` as a sentence boundary, matching the bullet's own `Text over photos:` lead; a future clause-initial colon inside the scrim sentence would split it early and only tighten the assertion. Cosmetic; promote only if a legitimate rewrite ever needs a colon inside clause text.

## Verdict: ready

No Fixes. Both nits deferred with no live consequence.
