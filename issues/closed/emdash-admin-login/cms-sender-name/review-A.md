# Review A: cms-sender-name

- Base: `c0d1796ddbef8b1ab4a5a68156ad58add408bfec`
- Reviewed head: `e8a89f9bf216af0cae1a52d6696222fa55c35398`
- Diff: 6 files, +32/-10. No `AREA.md` touched; no deleted files.

## Criteria check

1. **Criterion 1 (object `from` + every `[SITE_NAME]` filled, `$&` title):** pattern emits `from: { email: '[EMAIL_FROM]', name: '[SITE_NAME]' }`; the fill chain is `replaceAll` + function replacer, so both `[SITE_NAME]` occurrences fill and `$&` stays literal. Proven green: `check c1-c2-proof: 0 implementation/check-c1-c2-proof-1792655832980-3569524.log` on `1e569adac`, rerun as part of `check write-profile-full: 0 implementation/check-write-profile-full-1792655905300-3570623.log` on `e8a89f9bf`.
2. **Criterion 2 (rerun no drift):** the new test runs `write-profile` twice over the converted project and asserts `name` and `siteName` re-emit identically; the rerun regex (`write-profile.ts:312`) cannot match `name:` inside `from`. Green in the same logs.
3. **Criterion 3 (fixture + docs):** fixture holds the object `from` matching `siteName: 'Fixture Site'`; README:351 and quickref:60 carry the D4 sentences verbatim. Green: `check c3-kit-docs: 0 implementation/check-c3-kit-docs-1792655836461-3570219.log`.

## Diff judgment

- `write-profile.ts` applies the function replacer to all five placeholders per D2; uniform mechanism, `FOOTER_LABEL` is env-sourced so the same `$` hazard applied. No scope creep.
- Test edits: line 143 expectation updated citing criterion 1; the new test covers both criteria including the `$&` edge; the mid-pass correction (`d14de04d0`) is the sanctioned wrong-expectation fix — the test's own `replace` corrupted its input, evidenced by the received config in `check-u1-sender-test-1792655727659-3565494.log`.
- Proof freshness: every green run postdates the final test state; the 62 s full-file run on `e8a89f9bf` covers all 47 tests after the last commit.
- `checks` receipt: `verify cheap: 0 implementation/check-cheap-1792655936663-3574670.log`, `verify leaf e8a89f9bf…: green`.
- Doc check: changed behavior is documented in the two kit docs; no other doc claim describes the `from` shape (grep found no other `cloudflareEmail` reference).
- No `Missing:` env lines; no live/paid actions; no lesson lines touched.

## Findings

None.

## Verdict

`ready`
