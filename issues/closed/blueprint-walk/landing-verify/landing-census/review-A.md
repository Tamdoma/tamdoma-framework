# Review A: landing-census (check.review, initial)

Base: `bfa6c4fbb5d696d7949f5aa4cef5da0a4332d1d7`
Reviewed head: `5fb0b53dbb96ef4bbb38b7cf68e59ce921e4c7e1`
Diff: 3 files — `landing-census.ts` (new), `landing-census.test.ts` (new, planning-era commit `308f5bb42`), `package.json` (+1 script, rest-a wiring).

## Verification evidence

- `akrogon run-check --name review-a-census -- bun test ./.claude/skills/_shared/libraries/landing-census.test.ts` — exit 0, 6 pass / 0 fail on the reviewed head. `check review-a-census: 0 implementation/check-review-a-census-1792270733491-761278.log`
- `akrogon verify` — `verify cheap: 0` on `5fb0b53db` (implement pass), `implementation/check-cheap-1792270703839-738222.log`.
- `check lint-landing-census: 0` and `check test-landing-census-script: 0` (implement pass).
- `Test-Change:` trailers in range: one, on `308f5bb42`, naming the new test file and its cases; accurate — no existing test file changed.

## Findings against plan/brief/design

- Criterion 1 proven: census returns `basePage` `landing-page.md`, `legalPages` `[disclaimer.md, privacy-policy.md]` each `SECONDARY`, `variantPages` `[]`, `sections` `[Hero, Problem, Solution, Benefits, Mechanism, Social proof, Form (CTA), FAQ, Final CTA]` in file order — matches the recorded deliverable's sequence file.
- Criterion 2 proven: each of `landing-page.md`, `disclaimer.md`, `privacy-policy.md`, `prep/section-sequence.md` missing throws `LandingCensusError` `MISSING_LANDING_FILE` naming the path; empty sequence throws `EMPTY_SECTION_SEQUENCE` naming it (plan D3, system rule 2).
- Placement per plan D1: `_shared/libraries/` flat pair, matching `satellite-review-records` precedent; no sibling-skill import path exists. `scan-skill-shape` skips `_shared` (`scan-skill-shape.ts:203,217`).
- Test registration per plan D7: `test:landing-census` wired in `framework:verify:rest-a` beside `test:file-route`.
- Exclusions respected: no consumer wiring, no route logic, no variant production. `variantPages: []` documents the landing-source correction.
- Docs: plan names no doc; no AREA.md touched; `skills/AREA.md` and reference-index carry no library registry — no documented behavior changed by this diff.
- Synthetic fixtures: tmpdir copies of the real recorded deliverable, outside git — matches design's "Synthetic, labelled: each missing file" and the 2026-09-30 fixture lesson.

## Fixes

None.

## Nits

None recorded.

## Verdict

`ready`
