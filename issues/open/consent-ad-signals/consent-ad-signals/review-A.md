---
phase: check.review
slot: A
base: e092b7f3a5a28d6c0228eac6a676b3bf8b297a0e
head: b7d843f316 (verify receipt on af5f643950117ae5c5e38a9727449a8d2090e5f3; b7d843f316 is a trailer-only empty commit)
verdict: nits
---

# review-A — consent-ad-signals

Diff `e092b7f3a5..b7d843f316`, 129 files. Judged against plan.md D1–D11, brief done-criteria 1–5, design Q2/standing-design, report.md.

## Verification evidence

- `akrogon verify` green on `af5f643950` (leaf report + implementation logs: `check-u1-consent-jurisdiction`, `check-u3-sb-consent`, `check-u4-consent-ad-signals` 13/13, `check-u2-grep-*`, `check-u4-script-gate`, `check-u4-simple-banner`, `check-setup`, `check-cheap` all exit 0).
- Doc surfaces: consent-lifecycle.md owns the contract (key `analytics_consent`, JSON `{scope, choice}`, legacy `'granted'`/`'denied'`, restore rules, `data-consent-reject`, external_cmp forwards as given); the five pointer files carry pointers, not restated rules; `$us_defaults` deleted; `HALT: CONSENT_AD_SIGNAL_UNSUPPORTED` removed.
- AREA.md: none in the diff (`git diff --name-only | grep -i AREA` → none).
- Failed-fixture defects are observable: `accept-fail` under-grants on accept, `reject-fail` drops the stored choice, `accept-scope-fail` promotes a stored accept to full scope, `legacy-fail` reads `'granted'` as full-scope, `adsoff-fail` grants `ad_storage` on accept, `reject-expand-fail` grants on stored-reject scope mismatch (fixed per R1; `Test-Change:` trailer carried).
- `Test-Change:` trailers present for run-fixtures.ts, verify-consent-lifecycle.js, blepsis.mjs stub, retired consent-lifecycle fixtures, expected.json additions, and the reject-expand-fail repair.
- Proof-command correction (C5 grep `--exclude-dir=fixtures`) meets the equivalence guard: the criterion's scope is "outside fixtures and tests" and the residual literal lives in a frozen `hooks/tests/fixtures` transcript.
- Report runs the planned tests through the planned commands; no planned test skipped or filtered; the one mid-run test change (reject-expand-fail) got a current green run afterward (check-u4-consent-ad-signals-1795022820618, 13/13).

## Findings

### N1 — unguarded `babelParser.parse` in `hasDataConsentReject` (verify-script-execution.js:203)

Reproduction: an executable inline script babel can't parse (TS syntax, a proposal syntax, a syntax error) makes the gate throw before writing `.script-execution-report.json`; the sibling `lib/mockup-prefix/script-references.js` wraps the same call in a SyntaxError catch. Deferred: verify-consent-lifecycle.js already parses script bodies unguarded since before this leaf, a page this broken fails the gate anyway (just less cleanly), and no shipped fixture exercises it. Promotion evidence: a real build emitting an inline script babel rejects — the gate then dies mid-run with no report.

### N2 — `banner: 'visible'` assertions are vacuous on the shipped fixtures

Seeded/loaded restore runs in a synchronous head script before `#consent-banner` parses, so the page can never hide it and `visible` passes trivially. Deferred: the fold and stored-choice assertions carry each case, report.md discloses the limitation, and a real contract-honoring page with body-order scripts is still checked. Promotion evidence: reorder a fixture (banner div before the restore script) or add a pass-side assertion a wrong page could fail.

### N3 — `consentReport.cases` records `accept` twice in an ads-on run

The pre-click assertion (denied/visible) and post-click assertion (granted/hidden) both push `'accept'` into the report's case list. Cosmetic report noise; no criterion names the report's case-list shape and the stderr failure tokens are distinct by assertion position.

## Verdict

`nits`. Criteria 1–5 are proven by green runs of the planned commands; the diff implements D1–D11 with no missing behavior and no scope creep found.
