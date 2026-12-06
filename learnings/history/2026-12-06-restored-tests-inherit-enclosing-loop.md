# Restored tests inherit their enclosing loop

## Case

2026-12-06, deploy-trim-area review Nit N1. The restored missing-cap and missing-credential DataForSEO declarations were inserted inside the existing two-entry keyword CLI loop. Their bodies do not use that outer loop’s values, so both declarations register twice. The cases still prove their refusal behavior and pass; the consequence is redundant test execution.

## Evidence

Current source `integrations/tests/dataforseo.test.ts:1061–1111` at `63726084606322ad38fb37efdfec198eaa01f69f`. The original review’s kept `check-b-recheck-dataforseo-1796539977698-1878057.log` prints each restored title twice. The current integrations proof remains green at 542 cases. Full disposition is N1 in `issues/open/lean-tests/test-trim/deploy-trim-area/review-B.md`.

## Learning

When restoring a test declaration, inspect its enclosing registration scope as well as its body. A token-identical body inside another parameter loop can execute more often than its original form. Compare the surrounding describe/loop and observed titles before treating a restoration as unchanged.

This is reusable judgment guidance from a nonblocking extra-case Nit. It requests no permanent census gate, new test or issue. Left uncommitted in the registered checkout for the operator.
