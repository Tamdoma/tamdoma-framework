# Brief 2: direct-HTTP wording in skill docs

## 1. Goal

Plan decision D9 / brief criterion 6: the SKILL description and the validation subroutine name direct HTTP, not a browser.

## 2. Numbered acceptance criteria

1. `.claude/skills/test-audit-satellite-network/SKILL.md` description line: `browser-backed dilutor liveness checks` becomes wording naming direct HTTP (e.g. `direct-HTTP dilutor liveness checks`). The file must contain `direct HTTP` (or `direct-HTTP`) and no `browser` substring.
2. `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md`: Purpose/Steps describe probing every distinct `pages[].dilutors[].url` with one direct HTTP GET — redirects bounded, timeout, one retry. Halt Conditions list `DILUTOR_LIVENESS_FAILED`, `DILUTOR_LIVENESS_UNVERIFIED`, `DILUTORS_MISSING`, `DILUTORS_UNREADABLE`, `DILUTORS_INVALID`. Outputs still name per-URL evidence in the audit report; add one line that challenge detection is `cf-mitigated`-header only so challenges served without it are not detected. No `browser` substring.
3. Frontmatter, table row in SKILL.md subroutine index, and all other files are unchanged in meaning; keep diffs minimal.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/test-audit-satellite-network/SKILL.md` line 6 (description) and the subroutine table row for `check-dilutor-liveness`
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md` (whole file, ~40 lines)
- A sibling subroutine for house style: `subroutines/validation/check-link-payload.md`

## 4. Change list and needed interfaces

Owned paths (yours alone this wave):
- `.claude/skills/test-audit-satellite-network/SKILL.md`
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md`

The check's real behavior your text must match (parallel unit writes it; this contract is fixed):
- Probes are direct HTTP GETs; no browser anywhere.
- Retry once, only on timeout, connection failure or final 5xx; bounded redirect hops.
- `cf-mitigated: challenge` header (any status) or final 401/403/429 → `DILUTOR_LIVENESS_UNVERIFIED`; other non-2xx/timeout/connection/loop/hop-limit → `DILUTOR_LIVENESS_FAILED`; unreadable/missing/invalid `dilutors.json` → `DILUTORS_MISSING`/`DILUTORS_UNREADABLE`/`DILUTORS_INVALID` with file and field.
- No shared test resource; no chunk must land before yours.

## 5. Do-not, reasons and exceptions

- Do not edit any script, test, or other subroutine — your unit owns only the two doc files. Exception: none.
- Do not claim browser, Playwright or headless anything — the locked design rejected browser navigation. Exception: none.
- Do not rename the check or change frontmatter `name`/`version` — outside scope. Exception: none.
- Do not edit `dilutors.json` fixture text in other docs. Exception: none.
- Reasons restated: locked scope and design; a conflict returns as a mismatch to A, exception is a revised brief.

## 6. Ordered steps

1. Edit SKILL.md description line 6: replace `browser-backed` with `direct-HTTP`.
2. Rewrite the subroutine's Purpose/Steps/Halt Conditions/Outputs to match section 4's real behavior; update the Inputs bullet (`04-content/dilutors.json`, `dilutor_liveness_concurrency` stay accurate).
3. Grep both files for `browser`; assert zero hits.
4. Commit on your detached HEAD.

Advisory size: 2 files, under 10 turns.

## 7. Commands

- `grep -in browser .claude/skills/test-audit-satellite-network/SKILL.md .claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md` (expect no output)
- No test command is named for this unit; A runs the doc-assertion test from `dilutor-liveness.test.ts` after landing.

## 8. Done-when, evidence and report

Both files name direct HTTP, zero `browser` hits, committed diff; return the commit id and the fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
