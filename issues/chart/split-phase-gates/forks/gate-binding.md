# Gate phase binding

## Question
Q1: Bind each gate to the exact split phase where its inputs exist, or to a phase-family / artifact-based applicability rule?

### Carries
- Standing lens (operator 2026-10-06, issues/chart/composition-contract/forks/shape-acceptance.md Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.
- L03.

## Findings
- B C22-Q1 recommends exact split-phase ownership; A noted family match. Dependency: the four affected gates enable only with their matching verifier-boundaries fixes.
- Round 26 exchange (2026-10-06, batched with sibling forks): A view repair-owners/slots/round26-A.md, B blind round repair-owners/slots/round26-B.md, merged repair-owners/slots/round26-merged.md (rebuttal applied), rebuttal repair-owners/slots/round26-rebuttal-B.md. Recommend 1a split foundation into data and component checks with a focused component repair contract, 2a gates bound to the skill route names, 3a inline on the L04 sample with the unused batch path retired (A) (A,B unless marked).

## Taken
Operator 2026-10-06: Rounds 24-26 "24: | 1a | 2a | 3a | 1a | 25: | 1a | 2a | 3a | 26: | 1a | 2a | 3a", clarified "36: 3a" as a typo for 26: 3a (the extra R24 "1a" is a typo). Round 26 Q2: 2a.

Reason (operator, recommended option): gates follow the skill's own steps, so they run in every blueprint and in direct mode with nothing hardcoded.

- verification-gates.json binds each gate to dev-build-astro route names instead of phases ["development"] (skill-completion.ts:556-557). The route is resolved through existing handoff and phase resolution (context-build.ts:138-149).
- Every build-producing route is covered: default, build-verify, page-assembly-finalize and resume. Source-only routes (apply-change and repairs) do not match post-build gates, and their following build runs them.
- Each gate's input contract is validated before launch, with no empty arguments (skill-completion.ts:505,719). Composition coverage stays ordered before architecture (verify-astro-architecture.js:708-732).
- One gate list feeds the hook and post-build-gate.md:159-196.
- Architecture, sitemap, consent and schema gates turn on together with their verifier-boundaries Round 23 fixes. Other gates need only their own inputs. mockup-prefix is a self-test, not a consumer check.
- Internal fidelity and pre-page form HALTs (fidelity-gate.md:55,60, pre-page-gate.md:69) become functional checks plus review findings.
- Done criteria: real split build, direct mode, targeted repair, resumed build, two populated builds, renamed route.

Foreclosed: exact blueprint phase names (2b); artifact or stage readiness (2c); development-* family match.
