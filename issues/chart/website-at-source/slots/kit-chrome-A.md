# kit-chrome: slot A notes (written before reading B or C)

## Q1 site chrome mount and data (#842 second half, #845, #846)

Pick: one home for site-wide chrome, the layout. The kit layout pattern (dev-build-astro/kit/pattern-layout-template.astro) mounts header, footer, mobile drawer, action bar and contact popup once, reading `src/data/shared/site-chrome.json`. Compositions stop naming chrome: delete the composition `chrome` object (design-create-compositions/kit/contracts.md "Chrome Zone Fields", template-composition.md, SKILL.md examples) and give the fragment-anchor resolver (check-candidate-bindings.js, the template member anchor block) the site chrome component ids from the one site list instead. A composition section whose component is a site chrome component is refused by the composition validator (one right answer: the component's chrome role in the component map). shared-data-prepass.md "Contact chrome" emits `contact.offices[]`, one entry per `.spec/shared/business/locations/*/info.md` record (name, address, phone, map), reusing the existing business-record reader; a single-office business gets a one-entry list. The drawer: typed-mobile-nav-template.astro ships the verified drawer (backdrop, transform slide from the right, Escape, focus trap and return, `aria-expanded`, reduced motion) and the `strategy` field is deleted, since the operator asked for the drawer on every site and the drawer already holds the details accordions.

Reason: the layout already mounts header and footer (kit/README.md "pattern-emdash-layout.astro" and pattern-layout-template.astro slots), so the composition chrome object is a second copy read only by the anchor resolver (check-candidate-bindings.js is its only script reader on HEAD). Buffalo's verified fix is exactly this shape: BaseLayout.astro mounts SiteHeader, SiteFooter (offices from data/shared/footer.json), ActionBar and ContactPopup; the walk removed the action bar from five template compositions (composition log 2026-11-21-5d8fa6a5 "Action bar (c)").

Cost: a composition schema change across validators, docs and recorded composition fixtures; a nav spec field removal (shared-data-prepass.md "Mobile strategy match", canonical-data-source fixtures). No paid re-record expected, since the recorded composition fixtures are deterministic files; to be confirmed by grep of fixtures carrying `chrome`.

Rejected: (b) keep per-composition chrome zones and add a check that every composition names the action bar and popup. It guards a copy instead of removing it, and a new chrome piece needs another check. (c) Leave `strategy` with both values: keeps a branch nobody verified (accordion was the default that shipped the defect).

Evidence: better-than-training. check-candidate-bindings.js member anchor block (`composition.chrome` read) 2026-11-23; design-create-compositions/kit/contracts.md "Chrome Zone Fields" 2026-11-23; shared-data-prepass.md "Contact chrome" 2026-11-23; typed-mobile-nav-template.astro `NavigationSpec.mobile.strategy` 2026-11-23; Buffalo website/src/layouts/BaseLayout.astro, components/navigation/MobileNav.astro, components/overlays/ActionBar.astro, data/shared/footer.json 2026-11-23; final audit 2026-11-22-dev-build-astro.md rows 2, 8, 14, 15.

Pitfalls: (1) the anchor resolver loses chrome ids and refuses valid `#frag` links into the footer; removed by a done-criterion: a template member's link to a footer anchor still resolves. (2) Offices drift from records; removed by deriving the list by script from the location records (signpost 1a), never hand-copied, with one done-criterion comparing rendered offices to records. (3) The popup posts a new form name GTM does not know (walk R55); removed by reusing the site quote form name. (4) Buffalo's Tailwind arbitrary classes are site styling; the canonical part is behavior and structure, tokens come from the design system.

Questions the fork does not ask: who decides which components are chrome? I would have design-create-components mark them in the component map (one field), since the mockup is where the action bar is designed.

Leaf: one leaf "site-chrome-in-layout" (layout pattern, prepass offices, composition chrome removal, drawer). Could split the drawer as its own leaf (independently checkable); no dependency between them.

## Q2 section band and writer shapes (#842 first half, #840)

Pick: the section container is the one way a section renders its band. dev-build-astro component-build.md already says each section container root comes from kit/pattern-section-container.astro; make it binding for every `comp-section-*`: the component-build verifier refuses a `Section*.astro` whose root is not the section container (one right answer: the kit pattern). Buffalo's fix was `SectionLocalArea.astro` owning its band wrapper (final audit row 8). For writer shapes: the library must hold a component for every role in `_shared/schemas/section-shape-contract.ts` that the site's writer pages use; the composition step refuses a section whose writer content role has no component declaring it in `consumes_shape` (one right answer: the shape contract and the component map). The Buffalo fix added `comp-section-note` and `comp-section-text-units`; the canonical part is that sub-headed prose and zero-card sections have library components, which belongs in design-create-components gap-analysis reading every writer page's roles, not a sample.

Reason: both defects come from the library being built from the mockup and a sample of writer pages, while writer pages are the real input (seed #840 suspected cause; opening map B: the library reads only sampled writer pages).

Cost: a gap-analysis input change (all writer pages instead of samples) and a refusal at composition. Recorded component-library fixtures may need new components; no paid launch unless a recorded model output must be re-captured.

Rejected: a model-judged "does this look designed" check at final review. That is the late sensor the seed asks to remove.

Evidence: better-than-training. component-build.md "section container root" lines and checklist 2026-11-23; section-shape-contract.ts `SECTION_SHAPE_VOCABULARY` (body-prose, list-items, callout, section-intro, faq, stats, process-steps, cta, related-links, child-listing, client-gallery, service-area-grid, hero) 2026-11-23; gap-analysis.md inputs 2026-11-23; Buffalo final audit rows 5 and 8.

Pitfalls: (1) "sub-headed prose" is not a role in the vocabulary, so a role check alone would pass the Buffalo defect; removed by deciding whether sub-headed prose is a new role or a `body-prose` field role that the consuming component must render as headings; I would ask this. (2) Reading every writer page is heavier; the roles are in the writer manifest, so a script reads roles, not prose.

Leaf: "section-band-and-shape-coverage", or two leaves (band in dev-build-astro, shape coverage in design-create-components); no dependency.

## Q3 link style (#841)

Pick: the mockup template sets one body-copy link rule for every `a` outside buttons, using the design system's `--role-link` and an underline (design-create-mockup/kit/pattern-mockup-template.html has `--role-link` and `.text-role-link` but no `a` rule). WCAG 2 technique G183 is the named source: a link must differ from surrounding text by underline or by 3:1 contrast plus a non-color cue on focus and hover; `wcag-contrast.md` "Links" row already states it. A mechanical check is allowed by that outside standard: link color versus surrounding text under 3:1 with no underline fails. Place it in an existing measured pass (`_shared/libraries/page-measure.mjs` already computes element contrast) at the mockup or component-library audit, not at the final review.

Reason: the template rule removes the problem class for every component built from the mockup; the check keeps components that override color honest at the step that builds them.

Cost: one rule in the template and one measure in an existing pass. I am not sure which existing pass runs on the mockup or component library in a browser; that decides whether the check is cheap.

Rejected: rule only, no check (components override it silently, as the Buffalo card did); a new census script at final review (late sensor).

Evidence: practitioner/standard: W3C WCAG 2.2 technique G183 and SC 1.4.1 (model knowledge of the published standard, not re-read online today). better-than-training: pattern-mockup-template.html root tokens 2026-11-23; wcag-contrast.md "Links" row 2026-11-23; page-measure.mjs contrast block 2026-11-23.

Leaf: "link-style-at-mockup"; no dependency.
