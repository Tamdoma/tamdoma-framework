# Event target proof scope

Date: 2026-10-29. Judgment Nit from consent-script-execution, slot B.

## Case

The implementation report claimed that dispatching a CustomEvent on window reaches document listeners through capture. The product correctly implements the locked window-listener contract. The existing EmDash fixture instead registers a document listener, but its first-paint provider can pass independently of that listener.

## Evidence

Reviewed head: db9805045a025fe37d9c5f995696af4aeddcee00.

- `issues/open/website-checkers/consent-script-execution/review-B.md`, N1.
- `implementation/report.md`, Known limitations, contains the unsupported propagation claim.
- `.claude/skills/dev-build-emdash/test/fixture/src/layouts/BaseLayout.astro:24` registers the document listener.
- `.claude/skills/dev-build-astro/scripts/fixtures/script-execution-gate/bin/blepsis.mjs` recognizes event-name text rather than executing browser propagation.
- [DOM event dispatch](https://dom.spec.whatwg.org/#concept-event-dispatch) follows parents from the target. Window dispatch has no document parent.

## Learning

When judging browser evidence, distinguish a simulated state transition from actual event delivery. Check the dispatch target and listener target before claiming compatibility. Passing provider checks on a first-paint loader does not prove the consent listener ran. This requires judgment about the claimed outcome and test scope, so no issue is seeded.
Applied 2026-12-01 by .claude/skills/dev-build-astro/scripts/verify-script-execution.js (external_cmp self-verifying dispatch): the gate now proves the dispatch queues a consent update and refuses a bridge that never fires
