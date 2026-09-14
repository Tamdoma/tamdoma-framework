# Spec-root resolution scope

## Question
Q3 Is B2 a .spec routing correction or a general path-policy migration?

### Carries
S1 is a separate exact-copy extraction of the context-embed/manifest-enforcement policy. S23 and C4 dropped.

## Findings
(both) deliverable-verification.ts:28 joins .spec onto the repo root, bypassing TAMDOMA_TEST_SPEC_ROOT which bunfig preload sets for every test. (A) resolveRepoPathField also changes absolute non-marker paths (/home/x stays /home/x) and trims/unquotes; log deliverable lists are reachable input.

## Taken
Operator 2026-09-14: "3a". Only the .spec branch routes through resolveRepoPathField; every other input resolves exactly as today. Foreclosed: wholesale adoption of the shared resolver.
