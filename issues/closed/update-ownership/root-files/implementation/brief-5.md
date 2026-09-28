# Brief-5: repair full-suite reds (R5/R6 plus transition migration)

## 1. Goal

Turn the full `test:factory-update` suite green (leaf `root-files`): two prod rule-alignments R5/R6 from the plan's Implementation notes plus migration of the two transition fixtures to new-shape incoming releases. Briefs 1-4 are landed; this unit repairs only, changing no frozen interface or output line.

## 2. Numbered acceptance criteria

1. R5: `planBlock` returns `unchanged` when both splits are well-formed blocks and HEAD block equals incoming block, without consulting provenance; the seven `never shipped` reds go green without touching those fixture files.
2. R6: the markerless walk set is `differing ∪ sharedDiffering` (shared paths with both tree entries present and unequal, compared at tree level); `lifecycle-first-adoption` clean case exits 0 on the production runner with no history walk.
3. `transition-single` and `transition-five` migrated: synthetic incoming release carries a marked `.gitignore` (wrap before `publishRelease`), asserts extended for the adopted `.gitignore`; both files green with old-halt, abort-adopt and marker/commit asserts intact.
4. No regressions: every `markerless-*`, `transition-*`, `genesis`, `lifecycle-first-adoption`, `root-*`, `check-output`, `install`, `marker-atomicity`, `recovery`, `lifecycle-edits`, `lifecycle-clean`, `check-mode` fixture file passes; `bun run skills:typecheck` and the §7 command pass.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/update-ownership/root-files/plan.md` (R5, R6, D2, D3, D10)
- `.claude/skills/admin-factory-update/scripts/root-files.ts` (`planBlock`, recognised check)
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (walk-set construction near `readShippedTuples`)
- `.claude/skills/admin-factory-update/test/transition-single.fixtures.ts` (migration pattern; five mirrors it)
- Full-suite log `/tmp/factory-update-tests/2026-09-26T15-27-15.957Z.log` (failing outputs)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (smallest diff; no new helpers)

## 4. Change list and needed interfaces

Files relative to `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/root-files`:

- `.claude/skills/admin-factory-update/scripts/root-files.ts` (R5 only).
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (R6 only).
- `.claude/skills/admin-factory-update/test/transition-single.fixtures.ts` (migrate).
- `.claude/skills/admin-factory-update/test/transition-five.fixtures.ts` (migrate).

Binding facts (failing outputs pasted from the full-suite log):

- `genesis, markerless-adopted-then-retired, markerless-adoption, markerless-first-parent, markerless-pre-adoption-untouched, markerless-shallow, markerless-two-paths`: `adoption failed: exit=1 out=refusal: .gitignore .gitignore block never shipped; refusing unmatched overlap`. Cause: identical marked files consult empty provenance. R5 places the equality short-circuit after both splits validate as `block` and before the recognised check. Never-shipped refusals for genuinely differing blocks/keys (pinned by `root-markerless`) must still fire.
- `lifecycle-first-adoption`: `clean first adoption failed: exit=1 err=Release history ended at 233f0159... before reaching genesis b8026b2b...`. Cause: widened walk set forces a history walk on a no-diff adoption. R6 builds `sharedDiffering` from `readTree` entries (`head.get(p)`/`incoming.get(p)` both present, `!entriesEqual`) without content reads; walk call stays single. The diverged case in the same file (genesis entry) must stay green.
- `transition-single, transition-five`: `adoption run failed: exit=1 out=refusal: .gitignore incoming .gitignore has no framework block` plus a `CLAUDE.md block differs` line. The CLAUDE line is R5 (OLD_BASE `CLAUDE.md` is blocked and identical to incoming). The `.gitignore` line is correct per D3 (old-shape incoming must refuse): migrate by wrapping the synthetic framework `.gitignore` in `# >>> tamdoma-framework >>>` / `# <<< tamdoma-framework <<<` lines in the release commit before `publishRelease` (middle bytes otherwise untouched), so the fixture models an old-updater consumer adopting a new-shape release. Consumer HEAD `.gitignore` stays unmarked (adoption path, plan A1). Extend the assert owned lists with the adopted `.gitignore` (`owned.concat([".gitignore"])` for `assertOutsideOwnedUnchanged`; `assertOwnedMatchesRelease` keeps `owned` since adoption legitimately differs from release bytes). OLD_BASE `package.json` already carries `type`/`engines`; do not touch package handling. Keep the old-run halt asserts and abort-adopt flow byte for byte.

## 5. Do-not, reasons and exceptions

- Do not touch any other fixture file: the seven never-shipped reds must go green through R5 alone, proving the fix is in the shared rule and not per-caller patching.
- Do not change any interface, output line or refusal wording: later phases pin them. Anything more returns a mismatch with conflict, code evidence and the smallest correction. Exception: a revised brief from B.
- Do not accept unmarked incoming `.gitignore` in prod code: D3 refuses it, and the transition migration is the sanctioned path.
- Do not run the whole `run-fixtures.ts` suite: B reruns it after this unit. Run only §7 plus the §6 file set.
- Do not commit, do not write under `issues/` in the worktree, do not open or write `.env*`, delete scratch and stop every registry before finishing.
- Restated: four files only (reds fixed by rule, not by fixture edits); interfaces frozen (mismatch, not drift); incoming markers stay mandatory (migrate the release, not the rule); targeted files only (full suite is B's); no commits, no worktree `issues/`, no `.env`, no leftover scratch or listeners.

## 6. Ordered steps

1. Apply R5 in `planBlock` and R6 in the walk-set construction (criteria 1-2).
2. Migrate both transition fixtures (criterion 3).
3. Run to green: `genesis`, `lifecycle-first-adoption`, all `markerless-*`, both `transition-*`, all `root-*`, `check-output`, `install`, `marker-atomicity`, `recovery`, `lifecycle-edits`, `lifecycle-clean`, `check-mode` with `bun <file>` from the test dir, then `bun run skills:typecheck` and §7 (criterion 4).

Advisory size: about 4 files, under 30 turns.

## 7. Commands

Changed-test command (run with this exact base):

```bash
export AKROGON_BASE=d7d4d0b4f4ba948e6e2f1b0a6d80b0673a9084d7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted verification for this unit (not the full suite): the §6 file set plus `bun run skills:typecheck`.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted before/after outputs for one R5 file, the R6 clean-adoption file and one transition file, plus results for every §6 file, typecheck and changed-test output. Keep limitations and unverified criteria explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
