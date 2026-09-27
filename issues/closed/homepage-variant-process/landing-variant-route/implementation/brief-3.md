# Brief-3: variant-plan landing gate and fixtures

## 1. Goal

Enforce the landing data block in `verify-variant-plan.ts` with fixtures per case. Plan D8 plus N2. Criteria C7 (data block), C8.

## 2. Numbered acceptance criteria

1. When `meta.landing` is true, the verifier fails `VARIANT_PLAN_LANDING_FIELD` on a missing/empty landing field, `VARIANT_PLAN_LANDING_COPY` when `approved_copy_path` is not readable, `VARIANT_PLAN_LANDING_CONTENT` when a unit `content_files` lacks `approved_copy_path`, and `VARIANT_PLAN_LANDING_FORBIDDEN` when a unit `content_files` names `landing-page-variants.md`. Checks run at the end of `verifyPlan`, after the requirement checks. When `meta.landing` is false or absent, no landing checks run.
2. New fixture `landing-pass` (meta.landing true, full landing block, same `approved_copy_path` in all 3 units, 3 briefs each covering audience/offer/action/copy/form-intent in free prose) exits 0.
3. New fixtures `fail-landing-empty-field`, `fail-landing-unreadable-copy`, `fail-landing-missing-copy`, `fail-landing-forbidden-variants` exit 1 with their intended codes from criterion 1. Each named case is grepped in its named dir.
4. All pre-existing self-test cases still pass unchanged.

## 3. Read-first list

- `.claude/skills/design-create-mockup/scripts/verify-variant-plan.ts` (full file; copy the `halt` + `pathError` + `child` helpers and the self-test table pattern)
- `.claude/skills/design-create-mockup/test/variant-plan-fixtures/explore-freely/` (`_variant-assignments.yaml`, `manifest.yaml`, one brief, `content.md`)
- This skill folder's `ponytail.md` (at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`)
- Open the grounding index only on a gap.

## 4. Change list and needed interfaces

- Edit `verify-variant-plan.ts`: landing gate after the requirement loops, plus 5 self-test table rows (`landing-pass` 0; four fails 1 with codes).
- Build 5 fixture dirs by `cp -r explore-freely <name>`, then rewrite dir-internal repo-relative paths with `sed`, then mutate: `landing-pass` adds to `_variant-assignments.yaml`:
  ```yaml
  meta: {landing: true, ...}
  landing: {audience: ..., offer: ..., conversion_action: ..., approved_copy_path: .claude/skills/design-create-mockup/test/variant-plan-fixtures/landing-pass/content.md, form_intent: ...}
  ```
  and appends one free-prose paragraph covering the five facts to each of the 3 briefs. Each fail fixture mutates exactly one thing: empty `offer: ""`; `approved_copy_path` pointing at `missing-copy.md`; one unit `content_files` without the copy path; one unit `content_files` naming `landing-page-variants.md` (this fixture must also ship a readable `landing-page-variants.md` file in its dir per N2, or the earlier dangling-path check fires first).
- No brief-prose check in the verifier: it validates data only; prose is demonstrated by fixture briefs.

## 5. Do-not, reasons and exceptions

- Do not rename existing halt codes or cases (downstream tests pin them). Exception: none.
- Do not check brief prose content in the verifier (free prose is not machine-checkable; data block is the contract). Exception: none.
- Do not touch the review script or hook tests (briefs 4-5 own them). Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: reasons are locked codes and worker ownership; the only exception path is a revised brief from B.

## 6. Ordered steps

1. Build the 5 fixture dirs via `cp -r` + `sed` + mutations (criteria 2, 3); show red first: add the 5 self-test rows, run `bun run test:variant-plan`, and confirm the 4 new fail cases fail wrong (exit 0 or wrong code) before the gate exists.
2. Implement the landing gate at the end of `verifyPlan` with the 4 codes (criterion 1).
3. Run `bun run test:variant-plan` to green; confirm pre-existing cases unchanged (criterion 4).
4. Grep each intended code's trigger in its named dir (criterion 3).
5. Run the section 7 command.
- Advisory size: about 1 script plus 5 fixture dirs built by copy, under 20 turns; do not hand-read every copied file.

## 7. Commands

Run from the worktree root with this base:

```bash
export AKROGON_BASE=e82caed8ab25b47f5f0ffed1c72ed1cf130934ce
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold, `bun run test:variant-plan` exits 0, and the section 7 command exits 0. Paste the red-then-green `test:variant-plan` outputs and the section 7 result. No E2E artifact beyond the self-test log.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
