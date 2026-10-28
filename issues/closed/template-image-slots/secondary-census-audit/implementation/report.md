# Implementation report: secondary-census-audit

Serial-solo run (plan: every wave holds one unit). Base `30aa3d723` (=`origin/main`, rebase no-op). Head `c81cf12b8`.

## Changed files

- `.claude/skills/_shared/scripts/image-slot-assignment.ts` — D1–D3: `assignImageSlots` loads docs first; when `templates.length > 0`, `--writer-manifest`/`--secondary` are required, files must exist, and `resolveFamilies` runs before any write with `ok:false` throwing the JSON error list. `try/catch` + ignored `ok:false` deleted. Usage text records the requirement.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — D4: Gate 0 `--secondary` is `<output_path>/_secondary-units.txt`, written every run.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` — D5: `secondary_path` resolves from `compositions_dir`; Step 0 conditional append kept, "surface as gaps" sentence removed; any `assign` exit 1 halts `VALIDATION_BLOCKED`. `inputs.secondary_path` removed.
- Tests + fixtures committed first on `d2b4fb8cc` (see trailers).
- `capture.ts`/`phase-handoff.json` — D7 seed changes only; not run.

## Proofs

- `check c-impl: 0` — `bun test image-slot-assignment.test.ts media-intake-spine.test.ts` on `c81cf12b8`, 44/44. Covers criteria 1–4 (new CLI cases) and 6 (stage 3b positive expansion + UNASSIGNED_PAGE refusal with byte-identical tree).
- `check c5: 0` — criterion 5 greps pass: `_secondary-units.txt` named in both contracts, `inputs.secondary_path` absent from the audit doc.
- `akrogon verify` — green on `c81cf12b8` (verify leaf receipt).
- Planning-pass evidence carried: `check c2: 1`, `c3: 1`, `c6: 1` red on the unfixed head; condition reds `cond-d2-secondary: 1`, `cond-d1-customonly2: 1` via discarded temp edits; `check spine-full: 0` (18/18); `bun run hooks:typecheck` clean.

## Notes / limitations

- Stage 3a recorded model outputs untouched; the replayed property (findings == `check` output) is unaffected since `check` takes no census input. Held disagreement from B's review noted in the design stands: no fresh paid audit capture.
- `capture.ts` seed edits align a future recapture; the script was not run (no grant needed).
- The spine's second `assign` call (two-member test) repoints `--secondary` to the temp compositions `_secondary-units.txt`; privacy is filtered by the resolver as a non-census id — unchanged behavior.
- During planning, `git checkout` accidentally reverted in-flight product edits twice; recovered by reapplying the exact diff, verified by green reruns before commit. No stray edits remain: `git status` clean.
- Commit history was re-created once at implement start (soft reset + two clean commits) so the test commit carries all `Test-Change:` trailers and the product commit its feat message; content identical to the verified tree.

## check.fix round 1 (review-B F1)

- Before: `c81cf12b8`. After: `d4dedfcab`. Refresh: `origin/main` = `30aa3d723` unchanged; rebase no-op.
- Repair: stage 3b gained a grown-pool positive run on a third temp dir — `plumbing|hero|image` binds a real manifest slot while `privacy` gains none. The recorded-mirror gap set and the refusal case are untouched.
- Deliberate-break red: `check fix-f1-break: 1` — `templateEntities = new Map()` after resolution → `template member plumbing holds a manifest slot` fails at line 448.
- Green: `check fix-f1-green: 0` (23 assertions); `check c-impl-f1: 0` (44/44, 552 asserts); `akrogon verify` green on `d4dedfcab`.
- Commit: `d4dedfcab` test commit with `Test-Change:` trailer citing review-B F1.

## Done-criteria

1. Template + SECONDARY page in `_secondary-units.txt` → `assign` exit 0, members' slots assigned. Proven: c-impl file run, case "expands a template composition" + spine 3b.
2. Page in no composition and not in the list → exit 1, `UNASSIGNED_PAGE` naming the page, tree byte-identical. Proven: "refuses UNASSIGNED_PAGE" case + spine 3b negative (privacy dropped → refusal).
3. Writer manifest or SECONDARY file absent → exit 1 naming input, nothing written. Proven: "missing census input" case (flags absent + missing paths).
4. Custom-only tree assigns with no census inputs. Proven: "custom-only" case.
5. Contract texts as above. Proven: c5 greps.
6. Spine stage 3b expands via SECONDARY-listed privacy and refuses `UNASSIGNED_PAGE` when omitted. Proven: c-impl + earlier c6 runs.
