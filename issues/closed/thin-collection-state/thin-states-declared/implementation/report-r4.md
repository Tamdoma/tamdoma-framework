# Repair report R4 — image validation survives thin suppression in check mode

Commit: 0063381df7 on branch thin-states-declared (worktree /home/ivan/.akrogon/worktrees/framework/thin-states-declared-r4)

## The repair

One file changed: .claude/skills/dev-build-astro/scripts/extract-template-family.ts (4 insertions, 3 deletions).

Split the single boolean into two:

- `thinDeclared` — true exactly when the thin-resolution key declares `thin_form` (`thinForm === 'comp-section-note' || thinForm === thinKey`). No check-mode blanket.
- `thinValid` — `check === true || thinDeclared`. Unchanged role: gates only the collection-blank exemption in shownErrors (derive.ts).

The implicit-image suppression (`thinRendered`) now keys on `thinDeclared` instead of `thinValid`. In check mode `fold.components` is null and `thinKey` resolves to undefined, so `thinDeclared` is false for every section: no bare `variant: "image"` is suppressed in check mode, and `foldSectionImages` synthesizes the implicit image slot and validates alt as designed. In write mode suppression still applies only when the component actually declares and renders the thin form.

## Verification evidence

1. fail-check-image-bare-variant → [PASS] (was: FAIL, "services expected non-zero exit" before the repair; IMAGE_ALT_MISSING now fires in check mode).
2. pass-template-thin-variant-declared → [PASS], unchanged.
3. fail-template-thin-variant-undeclared → [PASS] as a fixture run. Ran the extraction manually to inspect raw output; both lines present:
   `PAGE_DATA_MISFIT SECTION_FIELD_EMPTY service-a service-a.md:11 types shown:items`
   `PAGE_DATA_MISFIT IMAGE_ALT_MISSING service-a service-a.md:9 types types image`
   The expected finding is intact; the IMAGE_ALT_MISSING noise accompanies it exactly as the brief anticipated.
4. pass-check-clean → [PASS], fail-check-mode → [PASS]; unchanged.
5. Full extraction suite green — with a deviation, see D1: `bun run test:extract-template-family` → 54 pass / 0 fail, 5386 expect() calls, fixture runner plus buffalo-snapshot, buffalo-pages, item-stability all green.
6. `bun run hooks:typecheck` → exit 0, clean.

## Deviations

D1 — The brief's outcome 5 names `bun run .claude/skills/dev-build-astro/scripts/test-all-extract-template-family.ts`; that file does not exist in the tree. The matching npm script `test:extract-template-family` (package.json line 105) runs the fixture verifier plus the three companion test files, which is the broader coverage the brief intended. Ran that instead.

D2 — The brief describes "both call sites (single-composition path ~line 668-715; the template-family path mirrors it)". Only one suppression call site exists: derivePage is the single unified derivation loop for both single-composition and template-family families (grep for thinValid/thinRendered/foldSectionImages across scripts/ confirms it, and git log -S shows thinRendered entered in a single commit, d2a8c79c85). The fix at that one site therefore covers both lanes. No second edit was needed or possible.

## Judgment calls

J1 — The anticipated write-mode regression did not occur: pass-template-thin-variant-declared stays green because `thinDeclared` is true for its declaring member, so suppression still applies before any alt validation. No fixture edits, no conflicts to report.

J2 — Reused the existing thinValid computation shape inline rather than restructuring; the diff is four lines and matches the brief's minimal shape.

## Owned files

Only .claude/skills/dev-build-astro/scripts/extract-template-family.ts modified. No fixtures touched. No other files in the diff.
