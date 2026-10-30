# Sub-brief 2: subroutine doc update (overlay-contrast U2)

## 1. Goal

Implement the doc half of leaf `overlay-contrast` (criterion 4): `.claude/skills/test-verify/subroutines/verify/text-contrast-measurement.md` "Unresolved handling" must name both new unresolved reasons and the aria-hidden review outcome, and state that unresolved is never a measured pass. Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/website-checkers/overlay-contrast/plan.md`.

## 2. Acceptance criteria

1. The Unresolved handling section names `out-of-flow overlay` and `aria-hidden: decorative unless reviewed` as unresolved reasons alongside the existing gradient/opacity/pseudo-element reasons.
2. It gains the aria-hidden review outcome: the reviewer records the text as decorative, or measures it with pixel evidence and records the result.
3. It states an unresolved finding is never a measured pass.
4. Existing content is not weakened: the G18 pixel-evidence path and the "does not produce a repairs row" line stay.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (required reading)
- `.claude/skills/test-verify/subroutines/verify/text-contrast-measurement.md` — the owned file; the "Unresolved handling (W3C G18 pixel-evidence path)" bullet block and the PASS threshold "never count as passes" sentence.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/website-checkers/overlay-contrast/brief.md` — criterion 4 wording.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/website-checkers/overlay-contrast/design.md` — "Q4 (B FC8; C G7; adds)" paragraph, the locked aria-hidden review language.

## 4. Change list and needed interfaces

One file: `.claude/skills/test-verify/subroutines/verify/text-contrast-measurement.md`.

Extend the "Unresolved handling" bullet(s) to cover the new reasons and the aria-hidden review outcome, keeping the pixel-evidence option and the repairs-row sentence. Cross-reference step 2's enumeration of unresolved causes should stay consistent — it currently lists "gradient/image backgrounds, opacity-below-1 layers, and pseudo-element backgrounds"; update it to include the two new reasons so the subroutine's own steps are accurate.

Owned paths: the subroutine doc only. Shared test resource: none. No unit must land first.

## 5. Do-not, reasons and exceptions

- Do not edit any script, test or fixture — you own only the doc.
- Do not remove or weaken the G18 pixel-evidence path, the repairs-row sentence, or the never-pass statement — locked outcomes.
- Do not rename the reason strings; they must match the product output verbatim.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing the change.

Restated: doc-only edit preserving every existing review path; mismatch on any conflict rather than scope change.

## 6. Ordered steps

1. Update the cross-reference step 2 enumeration and the Unresolved handling block (criteria 1–4).
2. Run the grep checks below to confirm the required strings land.

Advisory size: about 1 file and under 4 turns.

## 7. Commands

Targeted check (run with `akrogon run-check`):

```bash
akrogon run-check --name u2-doc-strings -- sh -c "grep -q 'out-of-flow overlay' .claude/skills/test-verify/subroutines/verify/text-contrast-measurement.md && grep -q 'aria-hidden: decorative unless reviewed' .claude/skills/test-verify/subroutines/verify/text-contrast-measurement.md && grep -q 'decorative' .claude/skills/test-verify/subroutines/verify/text-contrast-measurement.md && grep -qi 'never a measured pass\|never count as pass\|never a pass' .claude/skills/test-verify/subroutines/verify/text-contrast-measurement.md"
```

## 8. Done-when, evidence and report

Commit only the subroutine doc (message like `docs(overlay-contrast): ...`). Return the commit ID plus the filled lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results, cite the `check u2-doc-strings: <exit> <path>` line>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
