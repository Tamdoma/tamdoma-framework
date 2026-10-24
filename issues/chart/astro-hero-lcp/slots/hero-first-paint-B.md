# Slot B: hero-first-paint

Independent blind notes. Inspected main `042d4644d`, 2026-10-21. No other slot's notes read. Only this return file written. Research used public documentation, with no consumer-site test, paid call, deployment, or outside mutation. The intake's consumer measurements remain reported observations.

## Q1. Guidance and kit, check, or both?

### Pick, reason, cost

D1. Both. Make initial hero and first-viewport content visible in the produced HTML/CSS and keep it visible when motion initializes. Update the mockup examples, the component handoff rule, and the Astro motion runtime together. Then enforce the result against built pages. Cost: a focused browser gate and fixtures, plus changing any hero choreography that relies on disappearing content.

The runtime should never arm an initially in-viewport element into a hidden state. Determine that before applying reveal transforms, not after observing the transformed box. Below-fold opt-in reveals remain supported. Above-fold motion may keep opacity 1 with a modest transform that leaves content visible. Merely adding a visible default does not solve the current mechanism: it already exists, and initialization subsequently adds the hiding attribute.

### Rejected options

O1. Guidance/kit alone: prevents the standard pattern but cannot catch carried custom `.reveal` CSS, keyframes, or hidden ancestors.

O2. Check alone: repeatedly rejects the output that the framework itself teaches authors to create. Remove that contradiction at its source.

O3. A first-section-only exemption: useful authoring default, insufficient definition of the outcome. A short hero can put the next section above the fold, while mobile and desktop show different amounts of content.

### Evidence, tier, source, date

F1. Operator material, intake #336, read 2026-10-21: reported hidden headline, paragraphs, and first video slide across six routes. The scope explicitly requests both immediate visibility and build verification.

F2. Better-than-training, repository inspected 2026-10-21: `performance-checklist.md:183` prohibits hidden LCP starts and `:248` prohibits above-fold delays. `motion-reference.md:107` teaches an unqualified opacity-zero reveal. `kit/pattern-motion-styles.css:13` hides armed elements, and `kit/pattern-motion-observer.js:54` arms every selected element without an initial-viewport exemption. These are concrete producer mechanisms to change.

F3. Better-than-training, repository inspected 2026-10-21: `design-create-components/subroutines/build/component-construction.md:172` carries extracted code verbatim and preserves motion attributes. A downstream silent rewrite would conflict with that fidelity contract. State the visibility constraint upstream and let build verification reject incompatible carried code.

### Pitfalls and removals

R1. A content flash followed by hiding survives a no-JS fix. Remove it by skipping hidden arming for the initial viewport.

R2. A new attribute spelling would create another motion contract. Keep existing vocabulary and place runtime behavior in the consuming kit. `_shared/libraries/motion-vocabulary/README.md:36` assigns that ownership.

R3. Fixing only `.reveal` misses opacity-zero ancestors and CSS keyframes. Pair production changes with rendered checks that are independent of animation class names.

### Missing question

Q4. Must hero content remain visible through initialization as well as at the first content frame? My answer is yes. Otherwise a first-frame pass can still permit a visible-then-hidden hero.

## Q2. How should a check select content and detect hidden starts?

### Pick, reason, cost

D2. Use the rendered production page at a fixed mobile viewport, normal motion preference, and scroll position zero. Treat it as a visibility-contract check, not a measurement that certifies LCP speed. Cost: browser execution, per-route inspection, and fixtures proving that the observation occurs before reveal completion.

Use the existing explicit `[data-lcp]` convention where supplied, plus primary hero text/media and content boxes intersecting the initial viewport. Do not select only the H1, only the largest box, or only elements already judged visible. The intake includes a hero paragraph and video poster. Use layout geometry before reveal transforms when classifying intended initial content. Include the active first carousel slide, not inactive slides, closed menus, or closed accordions. Do not exclude a candidate merely because its computed opacity is zero.

Inspect each target and its ancestor chain for hiding opacity/visibility, together with applicable animation start keyframes and delays. For the existing contract, opacity must remain 1 for primary content, rather than accepting 0.001 as a metric workaround. Check normal script execution through motion initialization as well as a script-blocked baseline. Install observation before navigation scripts execute. A single `goto(..., waitUntil: 'load')` followed by computed-style reads is too late. A screenshot taken after load is not a first-frame test.

The baseline catches static hidden CSS and CSS animation starts. It does not catch JS-only arming. A normal-load observation catches that second case, while keyframe inspection catches a hidden animation start that has advanced by the time styles are sampled. Do not call a sampled DOM state proof of the literal first painted frame. If that claim is required, retain a load trace/filmstrip and validate the capture method on the failure fixtures before locking the implementation.

### Rejected options

O4. Static source scan as the sole blocker: cannot resolve Astro composition, cascade, responsive styles, imported selectors, or ancestor state reliably. Keep the existing vocabulary analyzer for its declared scope.

O5. JavaScript-disabled render alone: the current kit passes that check while normal initialization arms all reveals. `<noscript>` and scripting-dependent CSS can also change the tested page.

O6. Reported LCP element alone: an opacity-zero element may never enter the candidate set. A smaller visible element can make the metric look acceptable while the hero remains hidden.

O7. A single arbitrary first requestAnimationFrame: it can precede stylesheet readiness or miss content hidden later by initialization. Define and validate the observation window, rather than giving the callback a stronger guarantee than it has.

### Evidence, tier, source, date

F4. Practitioner and primary first-hand measurement: Matt Zeunert, founder of performance-monitoring service DebugBear, [How CSS Opacity Animations Can Delay The Largest Contentful Paint](https://www.debugbear.com/blog/opacity-animation-poor-lcp), published 2022-03-07, updated 2025-11-10, checked 2026-10-21. His filmstrip and repaint examples show why transparent text can be omitted until a later repaint. This rules out selecting targets solely from reported LCP entries.

F5. Practitioner team and primary documentation: Shopify theme-performance team, [Don't hide the LCP image behind animations](https://shopify.dev/docs/storefronts/themes/best-practices/performance/dont-hide-lcp-image-behind-animations), checked 2026-10-21, publication date not displayed. They diagnose delay by comparing image download with the Performance-panel LCP marker and inspecting the image/container styles. They prefer removing the animation or exempting initial content. Their image-keyframe alternative can become an LCP candidate on the first nonzero frame. That narrower metric optimization does not meet this repository's opacity-1 contract.

F6. Better-than-training: [Chrome DevTools Performance reference](https://developer.chrome.com/docs/devtools/performance/reference#screenshots), checked 2026-10-21, documents load recording and frame screenshots. [Playwright BrowserContext.addInitScript](https://playwright.dev/docs/api/class-browsercontext#browser-context-add-init-script), checked 2026-10-21, documents execution before page scripts. Locally installed `node_modules/playwright-core/types/types.d.ts:293` confirms that timing. Neither API makes a post-load evaluation a first-paint capture.

F7. Better-than-training, repository inspected 2026-10-21: `scripts/motion-runtime-fixtures.js:42` checks no-JS visibility, while its runner navigates with `waitUntil: 'load'`. Those fixtures verify runtime resilience, not initial hero visibility. `_shared/libraries/motion-vocabulary/README.md:23` explicitly leaves undeclared selectors to rendered probes.

Practitioner synthesis: Zeunert's text/repaint findings and Shopify's image guidance agree that hidden starts are unsafe and that inspecting styles and timing is necessary. Their edge cases differ by resource and repaint behavior. Therefore test the site's visible content contract directly, rather than assume one LCP candidate or timing describes every hero.

### Pitfalls and removals

R4. Delayed observation falsely passes the intake pattern. Require fixtures for static `.reveal`, hidden parent, opacity-zero CSS keyframe, and JS-armed initial content, plus passing visible hero and below-fold reveal cases.

R5. Legitimate hidden UI creates false blockers. Define initial active content semantically, independently from opacity. Missing primary content or an empty candidate set must not count as a pass.

R6. Opacity/visibility checks do not prove absence of clipping, occlusion, offscreen placement, font delay, or network delay. State these limits in the gate result. Do not claim a full LCP audit.

### Missing question

Q5. Which initial viewport and active-content selection rules are locked for acceptance? Recommend a named fixed mobile viewport and explicit tests for a short hero, active first slide, and hidden parent. Desktop coverage is useful but should be chosen explicitly rather than silently enlarging this fork.

## Q3. Where should the check run and what should it block?

### Pick, reason, cost

D3. Add a dedicated blocking gate in dev-build-astro's existing verification registry after production build, covering `default`, `build-verify`, and `page-assembly-finalize`. Use the resolved `dist_root` and inspect every built content route. Fail on hidden initial primary content and on inability to inspect it. Report route, viewport, target selector, hiding ancestor/property or keyframe, and observed stage. Cost: local browser verification time and an actionable report.

### Rejected options

O8. Technical SEO as the only enforcement point: its collection/triage occurs after production and can report missing measurements. It should remain the broader measurement layer, not the sole owner of a producer guarantee.

O9. Add this to analytics script-execution: that gate can noop without analytics configuration and intentionally waits for analytics execution. Hero visibility must run independently.

O10. Add it only to motion-coverage self-test: self-tests exercise framework fixtures, not a consumer's built routes. The ordinary motion-coverage path currently analyzes source and returns.

### Evidence, tier, source, date

F8. Better-than-training, repository inspected 2026-10-21: `dev-build-astro/SKILL.md:493` routes completion through post-build verification. `subroutines/phases/post-build-gate.md:84`, section “Gate 3,” makes nonzero registry results block completion and resolves `dist_root` from build publication. `verification-gates.json:60` and `:141` show the existing motion and browser-runtime gates with these three routes.

F9. Better-than-training, repository inspected 2026-10-21: `scripts/verify-script-execution.js:224` supplies a localhost dist-server precedent, but `:277` permits no-analytics noop. `test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md:175` consumes ranked PageSpeed artifacts, while `spider-findings-triage.md:144` leaves poor measurements review-needed. Neither is a universal build-time hero check.

### Pitfalls and removals

R7. A wrapper-only instruction misses resumed builds. Register the gate on all existing final-build routes.

R8. External analytics or PageSpeed calls leak into a local visibility test. Serve built output locally and keep this gate independent from analytics collection and external performance services.

R9. Sampling only the homepage misses the reported internal-route failures. Enumerate built content routes and report coverage. Choose any non-content-route exclusions explicitly.

### Missing question

Q6. Does an unavailable browser block completion? Recommend yes, with a distinct execution error. An unexecuted check cannot establish first-viewport visibility.
