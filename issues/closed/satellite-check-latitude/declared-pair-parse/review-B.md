# Review B: declared-pair-parse

Date: 2026-10-24. Phase: check.review. Verdict: **ready**.

Base: `9586d0127b55be1265cdbf773f6be505c2474ed0`.
Reviewed head: `ee00a9f5246f8ce9087777b596ca860d3f22dfa7`.

Reviewed the brief, design, plan, implementation report, complete initial diff, live callers, audit documentation and proof logs. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read. No code changed or commits made.

## Findings

No Fixes or Nits.

- F1: Criterion 1 holds at the boundary the design names. The deleted inner loop was the only declared-ratio rejection in parseScheme. Both light and dark cases return the exact declared RGBA channels, and runPerSite proceeds past readContrastTokenModel to the retained pair-table halt. Its finding reports the expected ratio. The pair table reparses the YAML independently, so this is parse-boundary and unchanged-input evidence, not proof of a whole rendered audit passing an unused low pair. That limitation is explicitly accepted in the design.
- F2: Criterion 2 remains intact. Exact role keys, reference resolution, colour parsing and the surface opacity check are unchanged. The current kept-failures case passes, including the audit-path translucent-surface halt and parse-level missing role, unknown reference and invalid-colour failures. The malformed-dark case also passes. readContrastTokenModel still wraps all parse failures with CONTRAST_BACKGROUND_UNRESOLVED.
- F3: Criterion 3 remains intact. The rendered evaluator and halt routing are unchanged. The strengthened desync case proves CONTRAST_BELOW_AA names selector p and carries a measured ratio below 4.5. The link-on-dark and evaluator-boundary cases pass, including the different normal/large-text thresholds.

The other live parseContrastTokens caller is the token generator's self-test, which checks its own valid generated output. verify-token-contrast imports only parseColor and the YAML type and retains its own shape/opacity validation. No caller loses a required ratio guarantee. C1/C2/C3 removal, C4 and generator pair enforcement remain outside this diff as required.

No documented behavior changed: the audit SKILL.md and validation/check-rendered-contrast.md describe semantic carriers and rendered AA measurement, and site-design.md states no declared-pair ratio requirement. No AREA.md or index changed. No lesson removal or reusable Nit requires a learning entry.

## Verification evidence

All paths below are relative to this leaf. Each cited log was read with akrogon log. Existing green evidence was reused because the head and proof inputs have not changed. No planned test, runner or configuration was skipped or disabled by the diff.

| Evidence | Kept result |
|---|---|
| Criterion 1 before product change | `check token-parse-accepts-low-pair: 1 implementation/check-token-parse-accepts-low-pair-1792836826060-1769625.log` |
| Criterion 1, current light and dark variants | `check token-parse-accepts-low-pair: 0 implementation/check-token-parse-accepts-low-pair-1792836997413-1817861.log` |
| Re-pinned 1:1 companion | `check one-to-one-token-pair: 0 implementation/check-one-to-one-token-pair-1792837003060-1824223.log` |
| Criterion 2 | `check token-parse-keeps-throws: 0 implementation/check-token-parse-keeps-throws-1792837003820-1824851.log` |
| Malformed dark tokens | `check malformed-dark: 0 implementation/check-malformed-dark-1792837007703-1829810.log` |
| Criterion 3, named element | `check desync-names-element: 0 implementation/check-desync-names-element-1792837004956-1825752.log` |
| Normal/large-text evaluation | `check evaluator-boundaries: 0 implementation/check-evaluator-boundaries-1792837005752-1827327.log` |
| Rendered link contrast | `check link-on-dark: 0 implementation/check-link-on-dark-1792837006793-1828344.log` |
| Full audit suite, additional existing evidence | `check audit-satellite-full: 0 implementation/check-audit-satellite-full-1792837099276-1832915.log` |
| Required checks through implementation's akrogon verify on reviewed head | `check cheap: 0 implementation/check-cheap-1792837144397-1963138.log` |
| Review diff and commit trailers | `check review-b-diff: 0 implementation/check-review-b-diff-1792837189299-2054132.log` |
| Live contracts, callers and test-file rule | `check review-b-source: 0 implementation/check-review-b-source-1792837222966-2076999.log` |

The initial red shows the removed product failure: `surface_foreground.elevated.muted contrast 2.425 is below 4.5`. The later assertion correction changes only finding lookup, after that parse call. It therefore cannot bypass the before-change failure. Current green proof ran after the final test edit. The proof commands themselves did not change, so no proof-command equivalence correction is needed.

The extra full-suite log contains 220 passing fixture cases and 72 passing Bun tests with zero failures. The cheap log contains completed configured checks with no failing test. The implementation report records the green verify receipt for this exact head. No check rerun was needed.

Two inspection commands exited 1 because rg found no matching inventory paths, not because a test/check failed. An attempted log read used an incorrect review-inspection filename and returned nomatch. None is cited as correctness evidence.

## Test-Change trailers

The changed-file rule in akrogon's src/test-files.ts matches the existing test/run-fixtures.ts path. Both commits changing that file carry a trailer:

1. `e7ca72c2b2967a2daa110045deb1b71f651204ac`:
   `Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts brief declared-pair-parse criteria 1-3: the declared-pair ratio throw moves to the pair table, so the 1:1 case re-pins its code and new cases cover the kept and removed behaviour`
   Accepted. Criterion 1 removes the old parse halt, while the still-live pair table explains CONTRAST_BELOW_AA. The retained case still rejects the real 1:1 palette. The desync change adds element/ratio checks without removing its halt expectation.
2. `ee00a9f5246f8ce9087777b596ca860d3f22dfa7`:
   `Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts real halt output (implementation/check-token-parse-accepts-low-pair-1792836946628-1803670.log): findings fields are selector/foreground/excerpt, no background field`
   Accepted against assertSatellitePairs' actual finding construction. The cited red log proves the old lookup failed but does not dump the finding object. The live producer independently confirms it emits selector/foreground/excerpt without background. The correction retains the measured-ratio assertion, both schemes and the parse rejection detector.

No operator actions remain. Requested destination: merge.

## Merge attempt 2026-10-24

Attempt: `35dbc1ca-d3e5-435b-bc00-517623a564c6`. Rebase target: `d57fabf6df4e4d0f392592176ac31e69b282e465`. Prior reviewed head: `ee00a9f5246f8ce9087777b596ca860d3f22dfa7`. Applied/tested top: `3eb24abf6be57abce434494d3394d8e3d02e0ece`.

The command applied the rebase. The worktree is clean, and range-diff from the original base/head to the target/top marks all three commits unchanged. Evidence: `check merge-b-inspect: 0 implementation/check-merge-b-inspect-1792838319166-2741293.log` (read with akrogon log). No fetch, rebase or product repair performed by B.

The command's land verify run `d7c9d8ae-67b3-41c7-8b5b-e40104765d3c` failed. Failing configured merge command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Kept log: `implementation/check-verify-1792838291206-2453060.log`, read with akrogon log. Its actual blocking test is `hooks:selftest` → `a failing second prepareRun still removes the first scratch root` in `.claude/hooks/tests/capture-failure-mode.test.ts`. Short excerpt:

```text
Expected substring: "forced second-setup failure"
Received message: "Command failed: git status --porcelain --ignored"
(fail) a failing second prepareRun still removes the first scratch root [140196.80ms]
^ this test timed out after 120000ms.
```

Judgment: no cause in this leaf's diff. Only the contrast parser and its fixture file changed. The hook test's status/scratch-root setup is independent of those files, and failure happened in git status rather than the contrast behavior. Evidence: `check merge-b-red-cause: 0 implementation/check-merge-b-red-cause-1792838341108-2744087.log` (read with akrogon log).

One unchanged-head retry, `akrogon verify --attempt 35dbc1ca-d3e5-435b-bc00-517623a564c6`, run `4eb2eeaa-490b-4ad4-aea8-3cee3ad2fac2`, exited 0: `verify merge 3eb24abf6be57abce434494d3394d8e3d02e0ece: green`. Kept result: `check verify: 0 implementation/check-verify-1792838741336-2743968.log`, read with akrogon log. The formerly failing hook test passes in 85337.35ms, with 4577 hook tests passing and zero failing. Both new token cases and the desync case also pass in the full merge run. The original timeout is **inconsistent**, supported by both kept logs above. No known-red comparison or repair was needed.

`akrogon phase declared-pair-parse merged --slot B --check --attempt 35dbc1ca-d3e5-435b-bc00-517623a564c6` returned `ok` on that tested head. Gathered the completion owner's leaf briefs before the landing call. No advisory failures or operator actions.
