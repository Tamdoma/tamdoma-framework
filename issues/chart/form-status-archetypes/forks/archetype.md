# Status page archetype

## Question
Q1: Generate the page as an archetype bound to the project layout, or impose a fixed layout adapter every project implements?

### Carries
- Standing lens (operator 2026-10-06, issues/chart/composition-contract/forks/shape-acceptance.md Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.

## Findings
- B C21-Q1 recommends archetype; A: archetype from project layout contract vs kit copy.
- Round 25 exchange (2026-10-06, batched with sibling forks): A view csp-authority/slots/round25-A.md, B blind round csp-authority/slots/round25-B.md, merged csp-authority/slots/round25-merged.md (rebuttal applied), rebuttal csp-authority/slots/round25-rebuttal-B.md. Recommend 1a one pure CSP compiler fed by typed contributions and materialized by the build owner, 2a project-bound status archetype with shared lead script, 3a lexical placeholder blocking retires with required-binding checks and agent review (A,B unless marked).

## Taken
Operator 2026-10-06: Rounds 24-26 "24: | 1a | 2a | 3a | 1a | 25: | 1a | 2a | 3a | 26: | 1a | 2a | 3a", clarified "36: 3a" as a typo for 26: 3a (the extra R24 "1a" is a typo). Round 25 Q2: 2a.

Reason (operator, recommended option): status pages are built from the project itself, so they fit its layout and language.

- Finalize generates success and error pages from the project's layout, required props, locale, main landmark and existing status component, with copy from the page data file. Byte-copy of kit pages ends (page-assembly-finalize.md:199-220).
- One small shared lead script keeps behavior: lead once per form and session, query cleanup, no lead on direct visit, transport from resolved analytics config even when consent defers loading (thank-you.astro:31,45, LESSONS:70). Attribution comes from the actual submission, with no first-form default on shared status paths (:211). The formKey write on main-content (:48) has no reader and goes.
- The layout owns robots meta. Status pages request noindex through it.
- A project-owned page is not overwritten. It is checked for required behavior and repaired through its owner.
- Look and wording go to the rendered review (composition-contract surfaces 2a). thank-you.astro:31 stays a #170.1 negative fixture.
- Done criteria run generated output, not the kit (run.js:98): extra required layout prop, different main id, localized copy, shared and distinct status paths, GTM, GA4 direct, no analytics, delayed consent, reload.

Foreclosed: fixed per-project adapter (2b); string substitution on the kit.
