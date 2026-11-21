# Review A: reject-literal-removal (check.review, initial)

Base: `165294685ee10ca8284633b580a7e42dcb871a5d`. Reviewed head: `4f6962141990ab61fbb12f788cedbb0da065308f` (3 commits: `e9849a6977` tests-first, `a8fd4d50fe` product + LESSONS.md, `4f6962141` Applied append).

## Diff judgment vs plan, brief, design

Diff is exactly the planned scope: `hasDataConsentReject` + its `simple_banner` print block + the four orphan requires removed; nothing else in `verify-script-execution.js` touched. `listHtmlFiles`, `CONSENT_REJECT_EXPRESSION`, `SCRIPT_EXECUTION_CONSENT_REJECT_MISSING` and all ordered browser consent cases kept, matching brief "Kept". Live grep (post-leaf head): `data-consent-reject` survives only at :66 and :665 as designed; `lacks data-consent-reject` remains only inside the new test's own assertion literals — the print path is gone on every reachable path, so the lesson's mechanism is stopped by removal (lesson-rule Retire, exit 1). The `Applied` append names a real prior commit (`a8fd4d50fe`) carrying the stop; plan's D4 two-commit correction is recorded in `## Implementation notes` and matches repo precedent. `Test-Change:` trailer present on the test commit naming the file and reason; no other test-file change. No AREA.md in the diff. Exclusions hold: no consent-lifecycle.md, post-build-gate.md or kit file edited.

## Criterion-by-criterion

1. accept-pass gate passes, no marker stderr — `check c123-consent-ad-signals: 0` (18/18) includes `accept-pass: no reject-marker advisory on stderr`; red-first recorded at `check c1-accept-pass-no-marker-red: 1` on the pre-product head with the marker line in stderr. Holds.
2. *-fail fixtures still fail named case; self-test and emdash green — same suite: every `*-fail` case green under its token; `check c2-script-execution-gate-selftest: 0`; `check c2-emdash-simple-banner: 0` (67.8s wall). Holds.
3. adsoff-pass passes, no marker line — `adsoff-pass: no reject-marker advisory on stderr` pass in `c123-consent-ad-signals`; red-first `check c3-adsoff-pass-no-marker-red: 1`. Holds.
4. no Babel parse, no orphan requires — `check c4-grep-no-babel-pin: 0`; self-test green proves the file loads and runs without the requires. Holds.
5. LESSONS.md line gone + history `Applied` + same diff — `check c5-lessons-retired: 0`; the stop, line removal and Applied append all sit inside the leaf diff. Holds.

`akrogon verify` receipt on the reviewed head: green (all `checks`, incl. `cheap`/`setup`).

## Docs affected by the changed behavior

Gate stderr loses one nonblocking advisory. Checked every doc page describing the gate: `verification-gates.json` script-execution entry (describes runtime pass/fail only), `consent-lifecycle.md` (HALT list belongs to `verify-consent-lifecycle.js`, kept; gate description accurate), `gtm.md`, `build-verify.md`, `page-assembly-finalize.md`, `whole-skill-default.md` — no page claimed the advisory. One line: no documented behavior changed.

## Findings

None.

- Fixes: none.
- Nits: none.
- Operator actions: none.

## Verdict

`ready` — all five done-criteria proven by kept receipts, diff minimal, lesson retired per rule.
