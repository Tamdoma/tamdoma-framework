# Sub-brief 1 — package-layout-repair W1-U1: review records + schema

Worktree: `/home/ivan/.akrogon/worktrees/framework/package-layout-repair-u1` (detached at the leaf HEAD; `bun install --frozen-lockfile --backend=copyfile` before running tests).

## 1. Goal

Make the `design` review finding `{kind:'design', url_path, failure}` — `heading` is dropped from the write schema, the `ReviewFinding` type and the boundary parser, while old review files that still carry `heading` keep parsing. Plan decision **D1**. This is the only unit that owns the record surface; the verify script's `heading` references are W2's, not yours.

## 2. Numbered acceptance criteria

1. `parseSiteReviewValue` on `{kind:'design', url_path:'/', failure:'x'}` returns exactly `{kind:'design', url_path:'/', failure:'x'}`.
2. `parseSiteReviewValue` on `{kind:'design', url_path:'/pricing', heading:'card-grid', failure:'f'}` returns `{kind:'design', url_path:'/pricing', failure:'f'}` — the extra key is normalized away, never kept.
3. A `design` finding missing `failure` throws `SITE_REVIEW_INVALID` at `findings[0].failure`.
4. `writeSiteReview` emits only the new shape (a write object has no `heading` field because the type cannot hold one).
5. No other file is edited — `verify-rendered-review.ts`, run-fixtures.ts, docs and every `.test.ts` file are owned by other units or are already committed tests.

## 3. Read-first list

- `.claude/skills/_shared/libraries/site-review.schema.json` — owned; the findings `anyOf` design branch currently requires `url_path`,`heading`,`failure` and has no `additionalProperties` on the `anyOf` members.
- `.claude/skills/_shared/libraries/satellite-review-records.ts` — owned; `ReviewFinding` design variant at the type union (~line 60) and `parseFinding`'s design branch (~line 352).
- `.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` — the committed parse cases T-parse-1..3 in `describe('site-review record: P1-only shape')`; read, never edit.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owned paths (exclusive to this unit):

- `.claude/skills/_shared/libraries/site-review.schema.json`
- `.claude/skills/_shared/libraries/satellite-review-records.ts`

Changes:

- Schema `anyOf` design member: `required: ["url_path", "failure"]`; drop the `heading` property entry. Do NOT add `additionalProperties` anywhere — a legacy file's extra `heading` must still match the design member.
- `ReviewFinding` union: `{ kind: "design"; url_path: string; failure: string }` (drop `heading`).
- `parseFinding` design branch: return `{ kind: "design", url_path: requireString(entry, "url_path", `${field}.url_path`), failure: requireString(entry, "failure", `${field}.failure`) }` — delete the `heading` requireString line. The parser already reads only named keys, so acceptance 2 needs no extra code.

Do not touch the stale `_shared/libraries/satellite-review-records.test.ts` (pre-existing dead suite, out of scope, noted in plan.md).

## 5. Do-not, reasons and exceptions

- Do not edit any `.test.ts`, any `.md`, `verify-rendered-review.ts` or `run-fixtures.ts` — reasons: tests are committed and locked by the leaf's plan; worker-owned test fixes do not exist; a planned test that is wrong or red returns a mismatch, never a test fix. Exception: a revised brief from A authorizing the change.
- Do not add an `additionalProperties` guard or extra parser validation — reason: acceptance 2 requires legacy files to keep parsing; exception: none, the design locks tolerance.
- Do not widen the schema elsewhere — reason: minimum diff; exception: none.
- Do not commit anything outside the two owned files — reason: cherry-pick must land one clean chunk; exception: none.

## 6. Ordered steps

1. Read `ponytail.md`, the schema design branch, `parseFinding`, and the three T-parse cases in all-kind-review.test.ts.
2. Edit `site-review.schema.json` design member (acceptance 1).
3. Edit `ReviewFinding` and `parseFinding` (acceptance 1-3).
4. Run the section-7 command; all three T-parse cases must go green alongside the rest of the file.
5. Commit only the two files: `fix(package-layout-repair): drop heading from design review findings` (or similar).

Advisory size: 2 files, under 8 turns.

## 7. Commands

```bash
bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts
```

Run it via `akrogon run-check --name brief1-records -- <cmd>` from the worktree and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when: the two owned files carry the new shape, all T-parse cases and the rest of all-kind-review.test.ts pass, and one commit holds only the two files. Report the commit ID and paste the check citation line. Note: `verify-rendered-review.ts` still references `heading` at this stage — other units fix it; a typecheck red on that file is NOT your mismatch, but any red in the section-7 command is.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
