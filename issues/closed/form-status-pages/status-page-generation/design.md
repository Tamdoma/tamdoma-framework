# Design: status-page-generation

## Binding decisions, verbatim

### Standing lens, from composition-contract chart fork shape-acceptance Taken (3a)

Operator 2026-10-06: Round 13 "... I want the content to be as dynamic as possible ... I'm good with having price lists, photo galleries, feature rows, etc. ... the later phases do not reject this, But rather build around that? | 1a? | 2a | 3a | ... maybe we can simplify the whole thing and still make it work somehow ... see if we can actually remove some some deterministic machinery that makes these things stop and not go on.", Round 13b "1a | 2a | 3a |".

Reason (operator): content should be as varied as it needs to be, and current models no longer need rigid guardrails built for weaker ones.

- Standing rule (3a, lens for every remaining fork in all charts, each fork still asked): scripts check function (inputs exist and parse, nothing written is dropped, data fits the component Props, nothing the approved design shows is blank, links/assets/paths resolve, safety and legal rules, collisions). The agent judges form (structure choice, block choice, mapping, position, surfaces). A form problem is a finding the owning agent fixes or asks about, never a HALT. Removing a form gate never removes the function it protected.

### From form-status-archetypes chart fork archetype (Status page archetype), Taken

Operator 2026-10-06: Rounds 24-26 "24: | 1a | 2a | 3a | 1a | 25: | 1a | 2a | 3a | 26: | 1a | 2a | 3a", clarified "36: 3a" as a typo for 26: 3a (the extra R24 "1a" is a typo). Round 25 Q2: 2a.

Reason (operator, recommended option): status pages are built from the project itself, so they fit its layout and language.

- Finalize generates success and error pages from the project's layout, required props, locale, main landmark and existing status component, with copy from the page data file. Byte-copy of kit pages ends (page-assembly-finalize.md:199-220).
- One small shared lead script keeps behavior: lead once per form and session, query cleanup, no lead on direct visit, transport from resolved analytics config even when consent defers loading (thank-you.astro:31,45, LESSONS:70). Attribution comes from the actual submission, with no first-form default on shared status paths (:211). The formKey write on main-content (:48) has no reader and goes.
- The layout owns robots meta. Status pages request noindex through it.
- A project-owned page is not overwritten. It is checked for required behavior and repaired through its owner.
- Look and wording go to the rendered review (composition-contract surfaces 2a). thank-you.astro:31 stays a #170.1 negative fixture.
- Done criteria run generated output, not the kit (run.js:98): extra required layout prop, different main id, localized copy, shared and distinct status paths, GTM, GA4 direct, no analytics, delayed consent, reload.

Foreclosed: fixed per-project adapter (2b); string substitution on the kit.

### Scope of these decisions in this leaf
- All of archetype Taken is in this leaf, except "Look and wording go to the rendered review (composition-contract surfaces 2a)", which finished-site-review owns.
- thank-you.astro:31 stays a #170.1 negative fixture for verifier-function-repairs. This leaf does not delete it.
- The formKey write on main-content (:48) has no reader and is removed.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- No auth, secrets or outside calls. Analytics requests are captured and aborted locally, and no real lead or ingestion happens.
- Lead, consent and reload behavior is browser behavior. It is proven end to end with Playwright (headless Chromium, trace on, no video) on generated fixture projects. The report records the artifact path. The existing lead-trigger runner stops loading the kit page (run.js:98) and runs generated output.
- Attribution on shared status paths is a bug fix (:211). It shows a failing case before and a passing case after.

## Leaf architecture
Owned surfaces:
- `dev-build-astro/subroutines/finalize/page-assembly-finalize.md` (:199-220) generation step.
- `dev-build-astro/kit/thank-you.astro` and `kit/form-error.astro` (kit copies retired as sources, the #170.1 negative fixture kept), the shared lead script (:31,45,48,211 behavior), LESSONS:70 note.
- `dev-build-astro/test/lead-trigger/` runner.

Interfaces:
- Generator input: layout path and required props, locale, main landmark id, status component, page data copy, form list with status paths.
- Lead script: `initStatusLead({ transport, forms })`, reading the submitted form identity from the submission.

Exclusions: rendered look and wording review, Botpoison and form provider delivery, analytics config generation.

Dependencies: none.
