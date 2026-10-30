# Slot B: disagreements on nav-contract merged notes

Read only the merged notes for this exchange. Evidence below was already inspected during my blind notes, checked 2026-10-29.

## B1: document-scoped nav hooks do not identify the whole chrome

Renderer-owned hooks at document scope are sufficient to locate the unique navigation lists. They do not identify the brand container or pinned surface. Keep a validated package chrome hook for those measurements. Requiring `closest('header')` also imposes an unnecessary structural restriction on rails. List identity and enclosing chrome identity serve different measurements.

Evidence: **better-than-training**, `.claude/skills/_shared/libraries/page-measure.mjs`, `JS_CHROME_ROOT`, `EXPR_PHONE_HEADER`, `JS_PINNED_COVER`, inspected 2026-10-29. Phone measurement uses the chrome root for brand clipping and pinned measurement reads that root's computed position. Binding counts establish list uniqueness, not those other identities. The recommendation is my inference from these consumers.

## B2: reject both Q3 enum quotas

Neither all-same refusal nor a half cap checks rendered difference. A half cap additionally forces a particular distribution without evidence that it improves the sites. Keep coordinated navigation treatments in existing direction prose and judge their actual output in the existing variety review. A collapsed desktop menu should need a usability reason, not be introduced to satisfy a quota. My amended 3b remains my pick.

Evidence: **better-than-training**, `design-satellite-homepage/subroutines/units/network-plan.md`, direction rules and repair mode, and `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md:29`, inspected 2026-10-29. Joint directions and a separate variety-review owner already exist. **Practitioner**, [Budiu and Pernice, NN/g, Mobile First Is NOT Mobile Only](https://www.nngroup.com/articles/mobile-first-not-mobile-only/) and [Kaplan, NN/g, The Hamburger-Menu Icon Today](https://www.nngroup.com/articles/hamburger-menu-icon-recognizability/), checked 2026-10-29. Their findings support visible navigation when space permits. Neither supports cross-site form quotas. The quota critique is my reasoning, not a practitioner finding.

## B3: an unconditional mixed-row failure needs an explicit layout restriction

“Deliberate multi-row desktop nav is not a sanctioned form” is C's proposed restriction, not an answer supplied by my notes or an existing contract I verified. If the operator chooses that restriction, record it as a product decision. Otherwise a mixed-row measurement must remain evidence for visual judgment rather than an unconditional defect. Geometry cannot distinguish an intentional multi-column arrangement from an accidental wrap, or an intentional rail from a bar wrapped to one item per line.

Evidence: **better-than-training**, `.claude/skills/_shared/libraries/page-measure.mjs:422–453`, inspected 2026-10-29, measures geometry without design intent. `design-satellite-homepage/subroutines/units/site-design.md:109–110` leaves package layout to authored CSS while retaining renderer-owned menu behavior. The geometric counterexamples and recommendation are my reasoning. No inspected practitioner source establishes a ban on deliberate multi-row navigation.

## B4: the workaround's accessibility failure is not proven

The merged rejection of 1b overstates my evidence when it calls AT/focus/find-in-page mismatch an established result “via Roselli, O'Hara.” Those sources justify investigating state and interaction behavior. They do not test this exact `::details-content` workaround. I rejected making it the framework contract because it retains the restriction and adds verification work, not because I reproduced its accessibility failure.

Evidence: **practitioner**, [Roselli, Details / Summary Are Not [insert control here]](https://adrianroselli.com/2019/04/details-summary-are-not-insert-control-here.html), Menu Navigation, and [O'Hara, The details and summary elements, again](https://www.scottohara.me/blog/2022/09/12/details-summary.html), checked 2026-10-29. **Better-than-training**, [MDN, ::details-content](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/::details-content), checked 2026-10-29, establishes availability and styling behavior. The exact workaround's accessibility behavior remains unmeasured in my research.
