# implement pass report — resolver-log-path

Slot A, 2026-11-12→13. No paid launches occurred (design 5a): every command was local bun/git/akrogon; no count lines owed.

## Landed commits (after test commit 9314bf19b5)

- `1b5f0776e6` — builder + judge + resolver fill (U1)
- `860482863a` — docs + lesson retirement/new lesson (U2)
- `b14db6d60c` — pretool/admission/analytics/mini fixtures (U3)
- `5c359ad5d7`, `b78ca894d0`, `4156c077c3` — skills + hooks-tests fixture sweep (U4)
- `67cb94c535`, `54fb98c94e`, `dbf8b91b32` — selftest-residual fixture sweep (U5, added after the first `hooks:selftest` run showed 44 fixture-refusal failures U4 missed)

## Wave record

- Wave 1: U1, U2 (regrouped; U3 needed the landed judge + rewritten runbook to verify, so it moved to wave 2 per Implementation notes in plan.md)
- Wave 2: U3, U4
- Repair wave: U5 (red `hooks:selftest` became its sub-brief with the failing log pasted)
- All five workers returned complete reports; every worktree removed after its cherry-picks landed.

## Kept command output (check <label>: <exit>)

- `check c1-fill: 0` — resolver fills canonical log_path (7 cases)
- `check c2-judges: 0` — builder passes both judges for every servable registry skill (4 cases, 192 expects)
- `check c3-dispatch: 0` — malformed `.spec` `.md` log_path refuses at admission, exit 2, names rule + expected path (48 cases)
- `check c5-batch: 0` — emitted basename = `logBasename(id)`, UTC date proven under `TZ` divergence (47 cases)
- `check c6-docs: 0` — doc-scan finds no refused example
- `check c7-runbook: 0` — mini-blueprint runbook names resolver fill, both modes resolve (5 cases)
- `check hooks-selftest: 0` — 5110 pass / 0 fail across 336 files
- `check skills-sweep: 0` — 48 pass across 5 skills-test files
- `check cheap: 0` — install + own-modules + framework:verify:cheap
- Intermediate picks: `check wave1-u1-pick: 1` (doc-scan only, expected before U2), `check wave1-u2-pick: 0`, `check wave1-typecheck: 0`, `check wave2-u3-pick: 0`
- Known-red captures during planning/verification: `check c5-batch: 1` once (test-isolation artifact of `-t` filtering inside one file's fixture chain — the emitted handoff is written by an earlier test in the same file; full-file run is green)

## Mismatches and notes

- U1: `run-residue-triage-proof.ts` keeps its own `localToday` — different purpose (triage-log date), outside owned paths; judged out of scope, not a mismatch.
- U2: §7's `grep -c '2026-09-19'` informational line counted three unrelated same-date lessons; the retired line is gone (`grep -c handoff-log-path` = 0).
- U3: `-t 'malformed log_path'` matched zero tests (case named `a malformed .spec .md log_path…`); the full-file run carries the criterion-3 evidence.
- U5 K1: combined non-isolated `bun test` shows 6 env-pollution fails also present on unmodified baseline; `hooks:selftest` runs `--isolate` and is fully green.
- U4's sweep (49 files) and U5's (12 more + 2 fixture JSONs) are what the landed judge legitimately refuses — fixture canonicalization is the leaf's scope.

## check.fix pass (2026-11-13, slot A, fix_rounds 1)

B's check.repair authored F2-doc/F3/F4 fixes (`f1ba3c72b3`, `8bef87c875`, `572dac5935`) and handed A three items. A's repairs:

- **F1 trace-receipt provenance** — `cdd4175915`. `trace-receipt.json` restored to its recorded 2026-11-09 provenance (`source_revision 5c26a79`, `source_skill_tree 9b988cf`, verified: `git rev-parse 5c26a79:.claude/skills/design-create-components` → `9b988cf`). The gate could not accept honest-but-stale provenance: it compared the recorded tree only against HEAD's, so any skill-source edit (this leaf's own doc line inside `design-create-components`) invalidated every existing receipt — that forced recapture or relabel, exactly what U5 did. `checkShapeInlineTrace` now refuses `revision-mismatch` only when the recorded tree is neither HEAD's nor the named revision's; an unresolvable revision (the shallow replay checkout) keeps the HEAD comparison. The test seeds consistent provenance and asserts integrity, not freshness. Red→green: `check fix-f1-red: 1` (2 fails with restored provenance, pre-fix) → `check fix-f1-green: 0` (9 pass).
- **F2 doc-scan bracket tokens** — `6d288b7b73`. The regex tail `[^\s`'")\]]*` dropped `]`, truncating `logs/[category]/…` tokens before the `.md` gate so they were silently skipped. Removing `]` from the exclusion makes every complete token reach `decideSpecPath`. Verified before commit: all 8 remaining `.md` doc tokens under the corrected regex are allowed (the template example B flagged was already removed by B's `f1ba3c72b3`). `check fix-f2-green: 0` (47 pass).
- **Typecheck** — `check fix-typecheck: 0`.

### Proof-command correction (plan.synthesis rule)

- Old: `bun test .claude/hooks/tests/batch-scripts.test.ts` (plan's c5/c6 command). Bun treats a non-matching pattern as a name filter: 0 tests ran, exit 1 — recorded red at B's `check-c6-docs-1794527486832` and `check-c6-docs-1794527506940`, both runner-owned no-match verdicts, no cause in the diff.
- New: `bun test ./.claude/hooks/tests/batch-scripts.test.ts` — bun's own suggested spelling; same file, same cases, zero filter. Equivalence: identical test selection, proven by `check fix-f2-green: 0` running all 47 cases.
- Deliberate-break evidence (recorded at fix_rounds 2, correcting the false claim below): the corrected command ran red with a temporary refused bracket-bearing example in `_template/SKILL.md` — `check fix-f6-red: 1`, the doc-scan failing with the exact `logs/[category]/[skill-name]/[YYYY-MM-DD]-[task-name].md` refusal — then green after the example was removed, `check fix-f6-green: 0` (47 pass). The claim previously here citing B's no-match runs and the shape-test log was wrong: neither ran the doc-scan case.

## check.fix pass 2 (2026-11-13, slot A, fix_rounds 2)

B's re-check handed two items; both repaired on `e626ac790`:

- **F5 source binding** — reverted the unnecessary alias log-return doc line inside `design-create-components/whole-skill-default.md` (locked design excludes alias-folder docs), restoring the skill tree (`9b988cf`) the recorded 2026-11-09 capture names; restored the original HEAD-tree `revision-mismatch` gate and its freshness test from before `cdd4175915`. Receipt provenance stays original — the tree now equals HEAD's legitimately. `check fix-f5-green: 0` (9 pass). The earlier `fix-f5-green: 1` run predates the commit that made `HEAD:.claude/skills/design-create-components` resolve to `9b988cf`; it is the red the repair fixed, not a second defect.
- **F6 deliberate break** — covered above: `check fix-f6-red: 1` → `check fix-f6-green: 0` with real red output naming the refused token.

