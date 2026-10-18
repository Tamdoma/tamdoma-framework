# Status pages

## Question
Q-status (#247): generated status pages fail Check 2 and their page data has no producer. Which side changes?

## Findings
The generator emits inline tags when the project has no status component (`generate-status-pages.mjs:30-39`, `:330`), and Check 2 denies them (`scan-helpers.js:4-10`). Page data has no producer (`:268-285`) and is keyed by basename (`:268`). The scanner reads script and comment text (`scan-helpers.js:98`). The 2026-10-06 decision builds status pages from the project's component and page data (`form-status-archetypes/forks/archetype.md` Taken) (A,B).

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) and [B's rebuttal](../slots/forks-rebuttal-B.md).

1. Finalize produces missing page data and, when absent, a project status component before page emission, keyed by full route. Generated page bodies hold only components. Project-authored pages and components are kept (A,B).
2. The tag scanner ignores script and comment text and still finds real tags in markup (B).
3. Check 2 is unchanged (A,B).
4. Rejected: exempting status pages from Check 2 (A,B: retires a check), asking the operator for the component (A,B).
