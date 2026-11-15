# Review A: formspark-allowance-floor

check.review, slot A, 2026-11-13. Base `bd0c54cfd7`, reviewed head `799b885165` (2 commits: `9abf31cfe4` tests, `799b885165` implementation).

## Evidence

- `git diff bd0c54cfd7..HEAD` inspected whole (7 files, +398/−15).
- `akrogon verify` receipt: `verify leaf 799b885165b2cfa17eaca4c2740aaaa38557b7aa: green` (configured `checks: cheap` on a fresh checkout).
- Criterion proof: `check criteria-proof-head: 0`, 65/65 on head (`implementation/check-criteria-proof-head-1794604625326-672760.log`); per-file greens `doctor-floor-green` 17/17, `provision-floor-green` 46/46, `subroutine-info-green` 2/2.
- Planned reds at planning recorded under `implementation/check-*-red-*.log` — each new test was red on missing behavior.
- Grants: none declared; no paid/live operation; count lines not applicable (all API reads replay P1–P3 shapes via `globalThis.fetch` mocks).
- `Test-Change:` trailers on both commits name every changed test file.

## Judgment vs plan, brief, design

- D1–D9 land as planned. `QUOTA_FLOOR`/`FORM_CEILING` have one definition site (`provision-run.ts`), doctor imports them.
- Criterion 1: `result.workspaces` carries `formCount` per non-FREE workspace, `null` on FREE; `/forms` is called exactly once per non-FREE workspace in list order (`formsWorkspaceIds` equality asserts order and count); configured workspace is never fetched twice — the counting loop supplies the `workspace` step's count. Proven.
- Criterion 2: `workspace-low-quota` at 4999 and 42, edges at 5000/0/FREE producing none; `workspace-near-form-cap` at 90, none at 89, present at 101. Entries name workspace id (`key` + detail), plan and number. Proven.
- Criterion 3: `ok`/`status` still derive from `steps` only; `info` cannot touch them (pushed into a separate list). Failed non-configured read → `workspace-forms-unread` + `formCount: null`; configured failure still yields `forms-check-failed` via `configuredFormsError` handed to the workspace step; FREE configured skips the read entirely (`plan === 'FREE' continue`) so `forms-check-failed` is unreachable there — the brief's stated exception. `info` is always present including zero-call paths (missing env, failed workspaces read). Proven.
- Criterion 4: provision low-quota pushes after `workspaceProblems` from the already-fetched list; near-cap inside the existing `missingForms > 0` branch after `form-cap`, gated `FORM_CEILING <= total <= FORM_LIMIT`; exact call-sequence test proves no new API calls; `problems` untouched by `info` pushes. The corrected `existing=99` row covers the inclusive ceiling the criterion names (existing+missing = 100 → info, no `form-cap`). Proven.
- Criterion 5: the print instruction sits inside the Step 3 `ok: true` bullet; the test isolates that bullet and asserts `info`/print/`type`/`detail`/log tokens. Proven at the doc boundary — this is a subroutine instruction; the only testable product is the text (precedent: `seo-spider-subroutines.test.ts`).
- Exclusions respected: no change to `workspaceProblems`, `form-cap` semantics, `REQUIRED_SCOPES`, receipt, `update-run.ts`, deploy code; no `.env` reads.
- Docs: README and `forms-provision.md` are the only surfaces describing this behavior (grep over `.claude/skills`, `integrations`, `docs`); both updated. No `AREA.md` in the diff. `learnings/LESSONS.md` untouched.
- No report gap material to correctness; report records refresh, proofs, limitation.

## Findings

### Nits

- N1: `doctor.ts` `workspace-near-form-cap` detail hardcodes `100` in the prose (`holds <n> of 100 forms`) instead of `FORM_LIMIT` from `provision-run.ts`. Concern: if `FORM_LIMIT` changes, the detail text lies while `FORM_CEILING` still works. Deferred: the cap is a docs-derived constant, the string is operator-facing prose the criterion does not pin, and importing `FORM_LIMIT` solely for a detail string adds coupling; wording coupling that does not fail today is a Nit per the bar. Promoted to a Fix if `FORM_LIMIT` ever diverges from 100 while this text survives.

### Fixes

None.

## Verdict

`nits` — all five done-criteria proven on the reviewed head; the single Nit does not block.
