# Worker brief 3: preflight contract docs (plan U3)

## 1. Goal

Update the two operator-facing docs for `build-pools.ts --check`'s new exit contract from the pool-parity leaf: `.claude/skills/arch-discover-providers/subroutines/finalize/build-pools-file.md` and `.claude/skills/arch-discover-providers/SKILL.md`. The script change lands in parallel (unit 1); the docs describe the landed contract, copied verbatim below — do not read or wait on the script.

## 2. Numbered acceptance criteria

1. `build-pools-file.md`'s exit-0 paragraph says `OK <n> files pass` means every expected frozen file validates AND the shared draw preview plus `dilutor-eligibility.json` gate passed — network-plan accepts these pools on the same inputs.
2. A new exit-4 paragraph documents stdout verdicts `MISSING dilutor-eligibility.json`, `STALE <config|citations|pages>`, `INVALID <detail>`: pools are valid; resume at `finalize/dilutor-fit` and run it to completion (never a halt, never a rebuild of pools). It replaces today's flow where the operator ran `dilutor-fit.ts --check` after a pools OK — keep that follow-up instruction or fold it in, whichever reads cleaner, but exit 4 must route to the fit step exactly as `dilutor-fit.ts --check`'s MISSING/STALE/INVALID already does.
3. The exit-1 paragraph gains the new halt codes: `POOL_DRAWS_UNCERTIFIED` (missing peer inputs for an update), `POOL_DRAWS_FAILED` (`<site_id>: <CODE> <detail> [need <n>] [have <n>]`, with `<site_id>: blocked` for later dependent sites and `<site_id>: independent: ...` lines) and `POOL_FIT_SHORTAGE` (`<site_id>/<slug>: subject <subject> need <count> candidates <n>`, one per short page). Remedy wording: fix the named pools or eligibility judgment, then rerun; never hand-edit frozen files.
4. `SKILL.md` lines 110, 143 and the checklist line at 148 that describe the preflight's `0/1/3` trio and the dilutor-fit verdicts are updated to include exit 4 routing to `finalize/dilutor-fit` (the existing sentence "A pool preflight that passed with the artifact missing or stale resumes here" stays correct — the artifact verdicts now also arrive via exit 4).
5. No other doc lines change; `EMPTY`/exit-3 and usage/exit-2 wording stays.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/arch-discover-providers/subroutines/finalize/build-pools-file.md` — section "1. Preflight" and the exit-code bullets.
- `.claude/skills/arch-discover-providers/SKILL.md` — lines ~93-148 (routing table, procedure, checklist).
- `.claude/skills/arch-discover-providers/subroutines/finalize/dilutor-fit.md` — for the verdict vocabulary already used (`MISSING`/`STALE`/`INVALID`, "resume").

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/arch-discover-providers/subroutines/finalize/build-pools-file.md`, `.claude/skills/arch-discover-providers/SKILL.md`. No code changes. Keep the docs' existing voice (terse, exit-code driven, halt codes verbatim).

## 5. Do-not, reasons and exceptions

- Do not edit any `.ts` file, test, fixture or other subroutine doc — docs are the only owned surface.
- Do not invent exit codes or halt codes beyond the three listed (`POOL_DRAWS_UNCERTIFIED`, `POOL_DRAWS_FAILED`, `POOL_FIT_SHORTAGE`, exit 4) — the contract is fixed by the plan.
- Do not rewrite the subroutine's structure; add/replace only the preflight exit-code bullets and the two SKILL.md lines.

Restating: return a mismatch with evidence instead of changing scope; the only exception is a revised brief from A.

## 6. Ordered steps

1. Read `build-pools-file.md`; rewrite the exit-0 bullet and add the exit-4 bullet; extend the exit-1 bullet's code list (acceptance 1–3).
2. Read `SKILL.md` around lines 93-148; update the routing/procedure/checklist sentences that enumerate the old `0/1/3` trio (acceptance 4).
3. Commit: `docs: document pool check parity verdicts` (no `Test-Change` trailer; docs only).

Advisory size: 2 files, under 15 turns.

## 7. Commands

No test commands for this unit — docs only. Verify no other file changed via `git diff --stat` before committing.

## 8. Done-when, evidence and report

Both files describe the landed exit contract with the verbatim verdict strings; diff is limited to the two owned files; commit id returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
