# Brief 2 — stage docs, deletions, package wiring (plan D4)

Worktree: use the checkout you were spawned in.
Leaf: prior-pack-diff. Wave 1, unit U2.

## 1. Goal

Point the diff stage at the script, declare `analysis/surge-findings.json`, update consolidation order, and delete the fixture-only verifier — the surfaces plan D4 owns.

## 2. Acceptance criteria

- `subroutines/analysis/diff-vs-prior-run.md`: inputs become `manifest_path` (path) only; procedure invokes `bun .claude/skills/test-audit-backlink-portfolio/scripts/diff-vs-prior-run.ts --manifest <manifest_path>` and propagates its refusal; no agent comparison procedure remains; outputs keep `run_diff`/`analysis/diff.json`.
- `subroutines/analysis/patent-surge-detection.md`: gains `analysis/surge-findings.json` under `outputs_written` (a `PatentFinding[]` JSON file: the same emitted list, target + competitors, verbatim); procedure and verification list updated; keep the existing "returns patent_findings" text consistent.
- `subroutines/analysis/findings-consolidate.md`: `run_diff` input description now reads the value from `analysis/diff.json` (written by the diff script) verbatim; write order sentence states consolidation runs after the diff script.
- `subroutines/phases/whole-skill-analysis.md`: step 5 (patent-surge-detection) notes it writes `analysis/surge-findings.json`; step 13 invokes the script; step 14 reads `analysis/diff.json`. Order unchanged.
- `SKILL.md`: `analysis/diff-vs-prior-run` subroutine-table row's key inputs become `manifest_path`, outputs stay `RunDiff, analysis/diff.json`; any `RunArtifacts`-era wording for that stage corrected (grep the file for other diff mentions).
- `docs/diff-resolution.md`: updated — the diff is run by `diff-vs-prior-run.ts`; same pack path; refusal wording current.
- Deletions: `scripts/verify-diff-fixture.py`, `kit/fixtures/diff-vs-prior-run/` (whole tree, 95 files), the `"test:backlink-diff-fixture"` package.json script entry, and its token inside `framework:verify:rest-b`.
- `git grep -n "verify-diff-fixture\|diff-vs-prior-run.*fixture\|fixtures/diff-vs-prior-run"` returns nothing outside recordings/docs that legitimately name history.

## 3. Read-first

- The six files listed above.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md` — stage order.
- `package.json` lines ~143 and ~172.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owned paths: the docs listed, `scripts/verify-diff-fixture.py`, `kit/fixtures/diff-vs-prior-run/**`, `package.json`. Disjoint from U1 (`scripts/diff-vs-prior-run.ts`, `scripts/lib/run-diff.ts`, `libraries/run-diff-contract.md`) and U3 (slice fixtures).

`Test-Change` trailer rule: every commit must end with `Test-Change: <exact repo-relative path> <reason>` per changed/added/deleted test-matched file — that covers every file under `fixtures/` and `tests/`. Deleted fixture files each get a trailer (generate the list mechanically). `package.json`, `.py` scripts and `.md` docs are not test-matched.

## 5. Do-not

- Do NOT write or edit `backlink-audit-spine.test.ts` or any test file.
- Do NOT touch U1/U3 paths.
- Do NOT keep a stub verifier or redirect the fixture dir; the criterion is deletion.
- Return a mismatch with evidence instead of scope changes; exception is a revised brief from A.

## 6. Ordered steps

1. Rewrite `diff-vs-prior-run.md` (frontmatter inputs + procedure + remove "Temporary Implementation State"/"Blockers" that are now false; keep HALT/contract pointers).
2. Edit `patent-surge-detection.md`, `findings-consolidate.md`, `whole-skill-analysis.md`, `SKILL.md`, `docs/diff-resolution.md`.
3. `git rm` the verifier + fixture tree; edit `package.json`; commit with all `Test-Change` trailers for the fixture paths.
4. Grep for stragglers per section 2.

Advisory size: ~8 docs + deletions, under 30 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` — the `diff boundary deletions` describe must go green (doc names the script; verifier + fixture dir absent). Other blocks stay red until U4.
- `python3 .claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py` — confirm no reference to deleted fixture machinery.

## 8. Done-when, evidence and report

Docs consistent, deletions committed with trailers, deletion tests green. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
