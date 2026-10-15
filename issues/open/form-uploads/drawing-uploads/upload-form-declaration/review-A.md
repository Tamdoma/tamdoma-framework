# Review A: upload-form-declaration

Base reviewed: `f7ecb5119` (AKROGON_BASE). Head reviewed: `764e5e352` + the
trailer-citation empty commit (`0ab65e1c` — citation commit only, no content).
`debate: "no"` → no positions/rebuttal artifacts expected; none exist.

## Verification evidence

- `akrogon verify` green on `764e5e352` (report.md, `check-cheap-1792101180908`).
- `check proof-upload-cases: 0` — live runner upload-ready/upload-unclear, grant-confined.
- `check offer-forms-upload: 0`, `check csp-upload: 0`, `check upload-browser: 0` — all cited in report.md.
- Diff inspected in full (`f7ecb5119..HEAD`, 18 files): product change is `write-policy.ts` (+`file_upload_field` in `FORM_FIELDS`, +`connect-src 'self'` contribution) and the new `upload-field.html` canonical snippet; everything else is docs, tests, and the runner case rows.
- Snippet contract checked against INDEX `static-post` (`type="submit"` required) — `form.querySelector('[type="submit"]')` is consistent; `x-file-name` URI-encoded, `url` read, space-joined links, pending counter gates submit, failure paths still submit. Matches brief.
- No `AREA.md` in the diff. `learnings/LESSONS.md` untouched.
- Test-Change trailers judged: each cites a real source (plan criteria, worker report, rebase conflicts, lint). `0ab65e1c` is an empty citation commit for `run-formspark-build-wiring-proof.ts` (c362304f7 was a doc-comment change on a test-matched path).

## Findings

### Fix 1 — `finalize/forms-declaration.md` is not tied to `file_upload_field`

- **Source**: done-criterion 2 names `finalize/forms-declaration` among the seven docs `DOC_CONTRACTS` ties to `file_upload_field` ("ties `file_upload_field` and its rules to … `finalize/forms-declaration`").
- **Reality**: `DOC_CONTRACTS` in `run-fixtures.ts` (`:76-81`) requires `offer_slug`, `formsKeyEnvFor`, `form_key`, `form_entries`, `offers.yaml` for `subroutines/finalize/forms-declaration.md` — `file_upload_field` is absent, and the doc itself never names `file_upload_field` (grep returns one unrelated `form_key` line). Criterion 2's required tie to this doc is unmet: nothing proves the merge carries the field, and a reader of forms-declaration cannot learn the field passes through it.
- **Consequence today**: the done-criterion scenario named ("ties … to finalize/forms-declaration") is unproven; if the doc later dropped carry-through wording (or someone argues entries carry only listed fields) no test fails.
- **Criterion hit**: criterion 2 (named scenario → blocks per skill rule).

## Verdict

`fix` — one Fix, everything else checked out. All proofs green, diff minimal, snippet matches the brief's browser contract, docs consistent across the pipeline.

## Notes (non-blocking)

- `bun.lock` newly committed in the formspark fixture — generated artifact of `bun install`, pins `@playwright/test` 1.63.0 exactly as `package.json`; harmless, arguably an improvement (hermetic install). Not a finding.
- `upload-serve.mjs` fakes R2/rate-limit bindings; success + mixed paths traverse the real `kit/upload-worker.mjs`. Failure paths stub at `page.route` — explicitly recorded as a limitation in report.md; per the committed contract, no finding.
