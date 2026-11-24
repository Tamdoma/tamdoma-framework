# Intake: review-by-template

## Scope

K2: the browser review judges one page per template family plus custom pages, reports findings by cause with route lists, never re-raises an answered decision, re-judges only changed renders, and a walk stops at a stated exit.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#804
- GitHub: Tamdoma/tamdoma-framework#827
- GitHub: Tamdoma/tamdoma-framework#828
- GitHub: Tamdoma/tamdoma-framework#829
- GitHub: Tamdoma/tamdoma-framework#815
- Operator: 2026-11-22 /chart-issues message in door t1xr

## Source: Tamdoma/tamdoma-framework#804

# All 19 build-verify gates passed, then the browser review found 347 defects on built pages, because no step checks template pages against their binding or opens them in a browser

Source: Tamdoma/tamdoma-framework#804
URL: https://github.com/Tamdoma/tamdoma-framework/issues/804

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- Checking in a browser how the built pages look, at least one page per template, is part of the process. The defects in this walk shipped because that step did not exist.

## Observation

Buffalo Exterminators, local-business-website blueprint, client-review mini-blueprint, 2026-11-21. The site has 134 routes. Most are template-family members.

- All 19 gates in `dev-build-astro/verification-gates.json` passed.
- The test-verify browser review then failed with 347 findings (`.spec/workspaces/website/logs/testing/test-verify/site-review-e340a1b9/site-review.json`, `findings` has 347 entries naming 122 of the 134 routes, `result: fail`).
- Defects seen in the built template pages:
  - Card, step and tile sections rendered with no cards or one card.
  - The hero dropped a bound second call-to-action button. The site helper `distinctSecondary` removed it when both buttons pointed at the same phone number.
  - The about-story variant dropped bound props.
  - The Kenmore and Getzville services grid showed all 12 pests twice, as cards and again as link tiles.
- The C1 DOM census in test-verify did not see the double grid, because the second grid is link tiles, not list items (test-verify log `2026-11-21-e340a1b9-…md:76`).
- The operator's words: the mistakes happened because nobody checked how the templates look in a browser, and that must be part of the process.

Second browser review, 2026-11-22 (`.spec/workspaces/website/logs/testing/test-verify/2026-11-21-3758b46d-6eef-43b1-a1e6-4d0acd615cda.md`, findings in `site-review-3758b46d/site-review.json`, 347 findings again, 65 of 134 routes fail):

- No check caught a service hero whose main button sat below the first 360x800 screen (`/bees` y=917, `/fleas` y=790) or a button that ran past the 360 px width (`/commercial-pest-control/schools-public-facilities`, x=-5 to 350). `finished-site-review.md:84` (`product-first-screen`) checks this only for e-commerce product pages.
- The about-us TV section put stills on the wrong cards. The site component paired `images[i]` with `items[i]` by position until site round 3 changed it to read by slot name (dev-build-astro log `2026-11-22-65e60042-…md`, item 2). The build contract says components read images by slot name (`dev-build-astro/kit/contracts.md:293`). No gate caught the positional read.

## Location

- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md:100`: variant parity, the only browser check in build-verify.
- `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts:259-260` (working tree, with the local parity diff from the related variant-parity seed): parity loads one mockup file and the dist root `/`.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md:164-168`: the mockup fidelity gate reads one canonical mockup.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md:305`: the assembly audit reports only sections that resolve to null.
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js:1-22`: checks composition JSON and data keys, not built HTML.
- `.claude/skills/dev-build-astro/verification-gates.json`: the 19 gates.
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md:84`: the 360x800 first-screen action check (`product-first-screen`) applies to e-commerce product pages only.

## Reproduction

1. Build a site with template families where one component accepts a bound prop and does not render it. Example: `website/src/components/cta.ts:50-52` at HEAD (`distinctSecondary`, since removed locally).
2. Run build-verify and its 19 gates. All pass.
3. Open a template member page in a browser. The bound button is missing.

Frequency: every site with template families. Any section that renders less than its binding passes.

## Expected behavior

Before verify-render, a built template page that renders less than its binding or the library design fails a check. At least one page per template family is opened in a browser and reviewed before handoff. On a service or location page, the hero's main action shows inside the first 360x800 screen and stays inside the 360 px width.

## Urgency

High. It is why the defects in the related seeds (thin sections, duplicate lists, dropped buttons) passed every gate. Each one reached the client review.

## Suspected cause

Supported hypothesis: every gate before verify-render proves that copy reaches the page. None proves that a section shows what its binding and the library promise.

- Parity runs on one page pair: the chosen mockup against the built home (`post-build-gate.md:100`, `verify-variant-parity.ts:259-260`).
- The mockup fidelity gate reads one canonical mockup (`page-assembly.md:164-168`).
- The assembly audit catches only a section that resolves to null (`page-assembly.md:305`). A section that renders half its binding passes.
- A component that accepts a prop and drops it at render passes any Props-level check. Example: `cta.ts:50-52` at HEAD.
- The census that missed the double grid is a site-local script (`.spec/workspaces/website/deliverables/testing/render-verify/buffalo-exterminators/c1-dom-census.ts`), not a framework file.

Whose view: agent and both consultants (Claude Fable, AGY Neon). Both rank this group first.

Files read: `post-build-gate.md`, `page-assembly.md`, `verify-variant-parity.ts`, `verify-composition-coverage.js` header, `verification-gates.json`, `cta.ts` (HEAD and working tree), `site-review.json`, test-verify log `e340a1b9`.

Not inspected: test-verify verify-render subroutines in full, `verify-mockup-fidelity.js`, `SectionAboutStory.astro` and `SectionFeatureBlocks.astro` (cited by Neon for dropped props).

Related reports:
- Tamdoma/tamdoma-framework#750 (closed 2026-11-22, completed): rechecks bindings against built Props. That is the component interface, not the rendered page. It does not cover this.
- Tamdoma/tamdoma-framework#797 (open): town pages take the parent stem. It explains why town copy is thin. It does not add a rendered check.
- Tamdoma/tamdoma-framework#748 (closed): a post-build check for a fragment link whose form never renders. Narrower, form links only.
- Searched "template pages browser", "variant parity home", "bound action render", "verify-render template", all states, limit 8.

## Source: Tamdoma/tamdoma-framework#827

# Site capture reused 0 of 134 routes in every repair round, because one shared CSS change voids every route's reuse key, so each round re-opened up to 1,381 images

Source: Tamdoma/tamdoma-framework#827
URL: https://github.com/Tamdoma/tamdoma-framework/issues/827

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check.

## Observation

Buffalo Exterminators, browser reviews 5 and 6, 2026-11-22.

- Review 6: "All 134 routes were captured fresh (0 reused)" (`.spec/workspaces/website/logs/testing/test-verify/2026-11-22-53d91305-2765-4972-a838-acf29b31df57.md`:43). It opened 1,381 images in about 31 minutes to find 2 layout bugs and 12 copy nits.
- The site round before it changed two components. That changed the shared CSS file name on every page, so no route kept its reuse key, though only 6 routes looked different.
- The same happened in every repair round of the walk. Reuse never applied.
- Both consultants flagged it (Claude Fable bv29 F324, F338; AGY Neon bv29 F311, F317).

## Location

- `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts:722-724` and `:760-785`: a route is reused only when its HTML and the shared non-HTML dist outputs are byte-identical to a run that passed it.
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md:67,69`: each capture already stores a `png_sha256`.
- This is the reuse design from #793 (closed). Its key includes a hash of every non-HTML dist file.

## Reproduction

1. Finish a browser review.
2. Change one component and rebuild.
3. The next review captures and opens every route again.

Every repair round.

## Expected behavior

A repair round re-opens only the routes whose rendered result changed. Captures can still run on every route by script.

## Urgency

High for cost. Six full reviews ran in this walk. Workaround: none.

## Suspected cause

- Supported hypothesis (agent and both consultants): reuse is keyed on build inputs (shared dist bytes), which change on almost every repair, instead of on the rendered capture the review actually judges.
- Files read: the files above and the review 5 and 6 logs.
- Not inspected: whether first-paint, lighthouse and contrast reuse (#793) has the same weakness.
- Related reports: closed #793 (the reuse design; this is its key choice), #804 (no early per-template check). Searched Tamdoma/tamdoma-framework, all states, queries "site-capture reuse" and "review every route", limit 6.

## Source: Tamdoma/tamdoma-framework#828

# The browser review wrote 92 of 106 findings for 3 known operator decisions, because findings are per route and no file records an answered decision

Source: Tamdoma/tamdoma-framework#828
URL: https://github.com/Tamdoma/tamdoma-framework/issues/828

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check.

## Observation

Buffalo Exterminators, browser review 6, 2026-11-22.

- 106 findings. 92 went to the operator (`.spec/workspaces/website/logs/testing/test-verify/2026-11-22-53d91305-2765-4972-a838-acf29b31df57.md`:125-133). 80 of them were 3 decisions counted once per page: review count 1,400 vs 1,500 (37), two phone numbers on Niagara Falls routes (24), H1 repeating the rating badge (19). The rest were about a dozen one-off items.
- These 3 decisions were first raised in review 3 and listed again in reviews 4, 5 and 6. The operator answered all of them in one message on 2026-11-22.
- Copy findings are also one row per page. Copy round 4 made 254 edits on 115 pages, and most rows were one class.
- Both consultants flagged it (Claude Fable bv29 RC3, RC4, F332-F334; AGY Neon bv29 F311, F317, Q5).

## Location

- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md:75`: one finding per defect per route.
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md:139`: "operator findings stay listed" in every run. No file records an answer.

## Reproduction

1. Run a browser review that raises an operator decision present on many pages.
2. Answer it, or leave it, and run the review again.
3. The decision appears again, once per page.

Every review from review 3 on.

## Expected behavior

The review reports one finding per class with its route list. An open operator decision is asked once with its page count. An answered decision is not reported again.

## Urgency

Medium. It hides the real fixes among repeats and makes the review look worse after each round (58 to 106). Workaround: the orchestrator groups findings by hand.

## Suspected cause

- Supported hypothesis (agent and both consultants): findings are keyed by route, and decisions have no store.
- Files read: the files above and the review 6 log and findings file.
- Not inspected: how repairs.json would group class findings into repair units (#816).
- Related reports: #816 (direct mode writes no repairs), #722 (near-identical town pages, the source of many per-page copy rows), #804. Searched Tamdoma/tamdoma-framework, all states, query "operator decisions review", limit 6.

## Source: Tamdoma/tamdoma-framework#829

# A mini-blueprint walk ran 6 full browser reviews with no stop rule or budget, and kept looping while only nits and operator decisions remained

Source: Tamdoma/tamdoma-framework#829
URL: https://github.com/Tamdoma/tamdoma-framework/issues/829

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check.

## Observation

Buffalo Exterminators, client-review mini-blueprint (15 review items), 2026-11-21 to 2026-11-22.

- The walk looped repair rounds until the browser review passed: 6 reviews with 347, 153, 147, 164, 58 and 106 findings.
- Review 5 left 17 fixable items, review 6 left 14, all small. Each review found new nits of the same size, so "review until zero" did not end.
- The walk used about a quarter of a monthly subscription overnight. Nothing in the plan said when to stop or how much a walk may spend.
- Claude Fable flagged it (bv29 F335, F340).

## Location

- `.claude/skills/admin-design-mini-blueprint/SKILL.md`: a search for budget, cost, cap or round limit finds nothing.
- `.claude/workflow/orchestrator/mini-blueprint-plan.md`: the plan has no exit rule for repeated repair rounds.

## Reproduction

1. Run a mini-blueprint whose last phase is a full browser review.
2. Repair and re-review until it passes.
3. Rounds continue while the review keeps finding small new items.

Seen once, over 6 rounds.

## Expected behavior

A walk has a stated limit on repair rounds or spend, and stops for the operator when a round leaves only low-severity items and operator decisions.

## Urgency

High for cost. Workaround: the operator watches and stops the walk.

## Suspected cause

- Supported hypothesis (agent and Claude Fable): the plan treats a passing review as the only exit, and the review never reaches zero on a large site.
- Files read: the files above.
- Not inspected: the full blueprint (non-mini) repair loop.
- Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, queries "mini-blueprint budget" and "mini-blueprint stop", limit 6.

## Source: Tamdoma/tamdoma-framework#815

# Render coverage reported 6 missing paragraphs on the home page that were in the built HTML, because the matcher keeps inline HTML tags in the data text

Source: Tamdoma/tamdoma-framework#815
URL: https://github.com/Tamdoma/tamdoma-framework/issues/815

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

## Observation

Buffalo Exterminators, test-verify verify-render, 2026-11-21 and again in the second review.

- render-coverage on `/` reported 6 missing paragraphs.
- The text is in `dist/index.html`. The home page data holds it with inline markup: `<a class="tel" ...>` around the phone number and `<span class="num">` around figures, carried from the approved mockup.
- The review logged these 6 as false misses in both rounds (test-verify log `2026-11-21-3758b46d-…md:56`, finding F3).

## Location

- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts:304,330`: data text goes through `stripInlineMarkdown(stripHtmlComments(...))`.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts:380-392`: `stripHtmlComments` removes `<!-- -->` only. `stripInlineMarkdown` removes markdown links, emphasis and backticks. Neither removes inline HTML tags.
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md:45,51`: the runner and the `RENDER_PARAGRAPH_MISSING` finding.

## Reproduction

1. Put a data string with inline HTML, such as `Call <a class="tel" href="tel:+1...">(716) ...</a> today`, in a page JSON file.
2. Build and run render coverage.
3. The paragraph is reported missing, though the rendered text matches.

Frequency: every page whose data carries inline markup from the mockup (the development principles allow it: "Preserve inline HTML markup in content data", `.claude/skills/_principles/principles-dev.md:21`).

## Expected behavior

A paragraph whose text renders on the page is not reported missing because its data string carries inline HTML markup.

## Urgency

Medium. It fails a blocking verify-render check with a false finding, and a reviewer has to rule it out by hand each round.

## Suspected cause

Supported hypothesis: the data text keeps its inline tags while the rendered text has none, so the two never compare equal.

Whose view: agent and Claude Fable (bv25 F201).

Files read: `data-extractor.ts:300-392`, `render-coverage.md:40-60`, test-verify log `3758b46d` lines 50-60.

Not inspected: `coverage-core.ts` and `html-files.ts`, to confirm the rendered side uses text content only.

Related reports:
- Tamdoma/tamdoma-framework#771 (closed): false missing paragraphs from split elements on the rendered side and separators in data. This seed is inline HTML tags kept on the data side, which #771 does not name.
- Searched "render coverage inline", all states, limit 8.

## Source: operator 2026-11-22 /chart-issues

I just pulled a bunch of issues. Right now, we're only going to focus on the ones that are coming from the Buffalo Exterminators repository. These are the systemic framework issues. You need to get all of them, consolidate them, and categorize them, find the actual systemic problems, and then chart them out. You will use two consultants. Slot B will be Claude Code Fable 5.2 High Effort, and Slot C will be AGY Neon High Effort. Your task and the consultant's task is to find systemic problems, simplify the bad parts, and make sure that the framework is as efficient, as cheap, and as fast as possible. Full autopilot mode, even the signposts. After every chart, nudge the w-framework watcher agent to start the process.

## Agent findings

See CHART.md and the opening map under the page-data-by-script chart, slots/map-A.md, map-B.md, map-C.md (2026-11-22).
