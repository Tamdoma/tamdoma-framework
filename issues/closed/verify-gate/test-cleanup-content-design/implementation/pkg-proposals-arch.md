# W1-U3 package.json proposals (I3)

Owned script lines (already correct, no edits made): test:gtm-import-gate, test:analytics-apply-gate, test:consent-jurisdiction, test:section-traceability, test:cast-draft-changelog.

## Proposals

- add test:offer-import-gate — `node .claude/skills/arch-create-analytics-config/scripts/verify-offer-import.js --self-test`
  - Reason: blocking runtime gate (verification-gates.json, analytics-apply-verify) with a complete self-test and fixtures already in-tree; currently unwired. Verdict rows O1-O16 keep. Collect-all per D7 conversion. Runs in ~1 s.
- add test:offer-tracking — `bun .claude/skills/arch-create-analytics-config/scripts/verify-offer-tracking.ts --self-test`
  - Reason: live-site GA4 tracking checker (subroutines/apply/offer-import-verify.md, landing-pages blueprint) with a complete browser self-test using in-tree fixtures and a local HTTP server; currently unwired. Verdict rows T1-T12 keep. Already collect-all. Heavier than other unit scripts (Playwright chromium, ~40-80 s); wiring unit decides chain membership.
- add test:analytics-selftest-aggregation — `bun test ./.claude/skills/arch-create-analytics-config/test/selftest-aggregation.test.ts`
  - Reason: criterion-3 proof for the four converted self-test runners; runnable via `bun test` today but not named in scripts.
