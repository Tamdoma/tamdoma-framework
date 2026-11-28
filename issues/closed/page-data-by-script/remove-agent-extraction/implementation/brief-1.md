# Implementation brief 1: delete the `_approved/` mirror (U1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/remove-agent-extraction-u1` (all reads/edits here only). Leaf branch base commit: `1977de2d90e481b02f133f42171f20ced49d4033`.

## 1. Goal

Delete the website-lane `_approved/` data mirror end to end (leaf plan decisions D1 and D2): the mirror tooling, the render-paragraph mirror reader, the render-paragraph mirror fixtures, every doc line that teaches mirror reads/writes/diffs, and the finished-site-assembly audit helper's mirror projection step. The mirror never existed as a live mechanism anymore: derived page data (spine rewrite in `prep/derive-page-data`) is the single read surface. Leaf done-criteria this unit serves: criterion 1 (no `_approved/` mirror), part of criterion 2 (coverage.md/content-extraction.md mirror steps gone), criterion 7 for the named proof files you delete.

## 2. Numbered acceptance criteria

1. The files `.claude/skills/dev-build-astro/scripts/approved-page-data.js`, `.claude/skills/test-verify/audit/verify-content-data.js`, `.claude/skills/test-verify/audit/verify-data-context-fields.js` no longer exist; the helper libraries `derived-data-projection.js`, `fixture-builder.js` and the audit `cross-reference-data.js` exist only in whatever form keeps the surviving audit checks working (see criteria 5-7).
2. `rg '_approved'` has zero hits anywhere in the repo except: the removal-pins test file `.claude/hooks/tests/removal-pins.test.ts` itself (it asserts the literal), any kit fixture tree that this unit deliberately keeps for underscore-skip coverage (renamed, see criterion 3), and git history.
3. No fixture tree under `.claude/skills/dev-build-astro/test/check-extracted-entries/` or `.claude/skills/test-verify/test/` or the render-paragraph coverage kit contains a directory named `_approved`.
4. `parallel.md` step 3 (`.claude/skills/dev-build-astro/subroutines/prep/parallel.md`) no longer contains any sentence about website-page extraction batching (the "For website pages..." sentence), per leaf plan D3/D4's lane pin — this edit belongs to unit 4, NOT you. Do not touch parallel.md. (Listed so you know the boundary.)
5. Every test and check that passes on the base commit and does not test a deleted mechanism still passes after your removal: concretely `bun test --isolate .claude/skills/_shared/libraries/render-paragraph-coverage/kit/*.test.ts`, `bun test --isolate .claude/hooks/tests/render-paragraph-coverage.test.ts` (if present), the render-paragraph kit fixture runner, and `.claude/skills/test-verify/audit` consumers run by `bun test --isolate .claude/workflow/scripts/*.test.ts` paths that reference them — discover with grep before deleting anything.
6. The render-paragraph coverage library no longer reads `src/data/_approved` or `src/offers/<slug>/data/_approved`; its `cleanDataCoverage`/`pairing` surface (whatever the actual file names are) has no mirror branch and no mirror regex carve-out. Public API signatures that external callers use must not change unless the mirror branch was their whole meaning; if a function exists solely for the mirror, delete it with its sole callers.
7. For the two mirror-boundary fixtures (`pass-approved-mirror-boundary`, `pass-verbatim-status-mirror` under the render-paragraph kit fixtures): first check whether any other fixture already covers underscore-prefixed directory skipping in the pairing walker. If yes, delete both fixtures entirely. If no, migrate exactly one of them (rename the directory to drop `approved-mirror` from its name, e.g. `pass-legacy-underscore-skip`, rename the `_approved` dir inside its fixture tree to another underscore-prefixed name like `_legacy` keeping file layout identical, update its `expected.json` only where the path strings change) so the skip rule keeps coverage. Update the kit test that names the fixture directory.
8. The finished-site-assembly audit helper (the file parallel.md cites as `finished-site-assembly-audit.ts` or similar — find it with grep for `approved-page-data` / `projection`) no longer imports or shells to `approved-page-data.js` and no longer runs a mirror projection/diff step; if that step was its only purpose and nothing else consumes it, delete the helper and its registration.

## 3. Read-first list

- `implementation/scout-approved-readers.md` in the leaf folder (copied at `<leaf>/implementation/`) — exhaustive reader inventory. NOTE: scout files are in the leaf folder in the registered checkout, not inside your worktree; read them at the absolute path `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-data-by-script/remove-agent-extraction/implementation/scout-approved-readers.md` (read-only).
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-data-by-script/remove-agent-extraction/implementation/scout-detail-2.md` (read-only) for proof-file line citations.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/` whole library.
- `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md` (mirror steps to delete), `.claude/skills/dev-build-astro/subroutines/prep/content-extraction.md`.
- `.claude/skills/dev-build-astro/SKILL.md` references to approved-page-data.
- The pin file `.claude/hooks/tests/removal-pins.test.ts` (read-only, it is your green target).
- `.pi` skill ponytail rules: keep the diff minimal, delete rather than adapt where nothing consumes.

## 4. Change list and needed interfaces

Owned paths (you alone edit these): `approved-page-data.js` and every file under `.claude/skills/dev-build-astro/scripts/` referencing it; `.claude/skills/test-verify/audit/verify-content-data.js`, `verify-data-context-fields.js`, `cross-reference-data.js` and any helper under `.claude/skills/test-verify/` used only by them; `.claude/skills/dev-build-astro/scripts/derived-data-projection.js`, `fixture-builder.js` IF nothing else consumes them — grep the whole repo first; `.claude/skills/_shared/libraries/render-paragraph-coverage/` library + kit fixtures; `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md`; `.claude/skills/dev-build-astro/subroutines/prep/content-extraction.md`; `.claude/skills/dev-build-astro/SKILL.md`; `.claude/skills/test-verify/` audit registrations; finished-site-assembly audit helper; `.claude/hooks/tests/` files that test ONLY the deleted surface (see criterion 7 of the leaf plan); `.claude/workflow/scripts/` tests referencing the deleted audit files. Do NOT edit: `parallel.md`, `check-extracted-entries.js` or its fixtures, `unit-outcomes.ts`/`batch-lane.ts`/`run-unit-outcome-proof.ts`, any blueprint, `package.json`, `dev-build-emdash` tree, `page-data-guidance.ts` (its regex carve-out is unit 4's deletion — read it so you don't collide, do not touch it).

Chunks that must land first: none. Shared test resources: none. Consumed outputs: none.

Commit granularity: as few commits as make review clean (1-3). Every commit that changes an existing file matching `src/test-files.ts` path rules (test files) carries `Test-Change: <exact path> <source and reason>` trailer; fixture deletions inside kit/test trees count as test files when they are tracked as tests — when in doubt add the trailer citing "leaf remove-agent-extraction brief: mechanism deleted".

## 5. Do-not, reasons and exceptions

- Do not edit `parallel.md`, blueprints, `check-extracted-entries.js`, outcome-evaluator files, or `package.json` — those are other units' owned paths; collision produces cherry-pick conflicts. Exception: none.
- Do not weaken or delete a surviving test that exercises live behavior (underscore-skip coverage, audit checks for derived data); migrate it as criterion 3/7 describe. Exception: if a test tests ONLY the mirror mechanism, delete it and cite the leaf brief in the Test-Change trailer.
- Do not keep any `approved-page-data` string, even in comments, outside the allowed literal in the pin test. Exception: the pin file itself.
- Do not run `git stash` (shared across worktrees). Set work aside with a WIP commit, then before returning `git reset --soft 1977de2d90e481b02f133f42171f20ced49d4033` and recommit as your final commits. Exception: none.
- Return a mismatch with evidence instead of changing scope or interfaces. Exception: a revised brief from A authorizing the change.
- If deleting a helper breaks a consumer you did not expect, that is evidence of a missing inventory entry — return a mismatch unless the fix is 1-2 lines adapting the consumer to read derived data directly (the spine's read surface), which you may do inside your owned paths only if the consumer file is not owned by another unit; otherwise mismatch.

Restating: the exclusions exist to prevent wave collisions and accidental weakening of live coverage; the only authorized deviations come from A in a revised brief.

## 6. Ordered steps

1. Read the scout inventories and grep the repo for `approved-page-data`, `_approved`, `verify-content-data`, `verify-data-context-fields`, `derived-data-projection`, `fixture-builder`, `cross-reference-data` to build the exact delete/migrate list (criterion 1, 2).
2. Check underscore-skip coverage and decide delete vs migrate for the two mirror fixtures (criterion 7); make the fixture change.
3. Delete the mirror tooling files; adapt/delete the audit helper and registrations; remove mirror branches from the render-paragraph library (criteria 1, 6, 8).
4. Rewrite `coverage.md` step 4 so the website lane has no mirror diff/save step — the spine rewrite plus misfit gating is the whole lane; remove mirror mentions from `content-extraction.md` and `dev-build-astro/SKILL.md` (criterion 2). IMPORTANT: the offer lane keeps its `check-extracted-entries` run, the EVIDENCE-CHOICE machinery and the census inputs verbatim — do not rewrite offer-lane semantics, only delete mirror/approved-revision steps.
5. Run the targeted commands below; iterate until green.
6. `rg '_approved'` sweep: confirm zero hits outside allowed literals (criterion 2).
7. Commit, reset-soft+recommit if you made WIP commits, return report.

Advisory size: about 20-30 files touched (most deletions), under 80 turns. Beyond that, return a mismatch with evidence.

## 7. Commands

Run these targeted commands (through `akrogon run-check --name <label> -- <cmd>` so output is kept; cite the printed `check <label>: <exit> <path>` lines):

```
akrogon run-check --name u1-render-kit -- bun test --isolate .claude/skills/_shared/libraries/render-paragraph-coverage/kit/*.test.ts
akrogon run-check --name u1-pins -- bun test --isolate .claude/hooks/tests/removal-pins.test.ts
```

The pins file will not be fully green after your unit alone (other units own other pins); the pins that must flip green for you: `no approved-page-data tooling`, `coverage/content-extraction mirror steps gone`, `no _approved outside named literals`, `no _approved fixture trees`, `render-paragraph mirror reader gone` — i.e. every criterion-1 pin plus the criterion-2 mirror pins. Pins for outcomes/blueprints/checker stay red; ignore those. Additionally discover and run any test file that directly references the deleted audit/helper files (grep first) and confirm it is either deleted with them or green after adaptation.

## 8. Done-when, evidence and report

Done when: criteria 1-8 hold, the targeted commands pass, the criterion-1/2 pins in removal-pins are green, and your commits are on HEAD of the worktree branch. Report must include the four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results, with check-label log citations>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
