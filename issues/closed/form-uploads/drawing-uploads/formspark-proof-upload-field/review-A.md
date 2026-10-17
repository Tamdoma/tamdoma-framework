# Review A: formspark-proof-upload-field

Base: `28d1f011c` (origin/main). Reviewed head: `efb654cb7`. Commits: `a4937af2e` (test, `Test-Change` trailer), `efb654cb7` (product). Debate was off; no positions to compare.

## Findings

None.

## Evidence

- **Criterion 1** — `FORM_KEYS_YAML_UPLOAD` row carrying `file_upload_field: crtezi` passes `verifyFormKeys`; the test asserts `failures` empty and `pass` true. Green on head.
- **Criterion 2** — Absent row fails with `upload-field-mismatch: site/contact expected crtezi, got undefined`; different row fails with `... expected prilozi, got crtezi`. Both name the key and both values. Green on head.
- **Criterion 3** — All 23 pre-existing tests pass on head (`bun test ./.claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts`: 24 pass, 0 fail). Runner diff is 5 lines: the optional interface member plus one gated check. `CASES`, `caseSpec`, `readFormKeys`, `verdictCase` are untouched, so cases without `file_upload_field` run byte-identical verdicts.
- **Plan conformance** — D1: `file_upload_field?: string` on `FormKeyExpect` (:235). D2: prefix `upload-field-mismatch` following the file's `<kind>-mismatch` convention. D3: check inside the per-entry loop gated on `expect.file_upload_field !== undefined`. D4: test additions only, `Test-Change` trailer on the test commit.
- **Docs** — No `AREA.md` touched; the runner's header comment stays accurate (form-keys entry assertion). No documented behavior changed.
- **Verify** — `akrogon verify` green on `efb654cb7`; `implementation/report.md` records the run.

## Nits

None. The absent-value rendering `got undefined` is slightly raw, but it names the written state unambiguously and matches `String(entry.form_id)` style already in the file; not worth a defect.

Verdict: **ready**
