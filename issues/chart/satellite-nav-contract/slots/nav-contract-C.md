# Fork notes, slot C: nav-contract

My own position per question. Evidence tiers follow the chart Research tiers. Code was inspected at HEAD `654f303d` on 2026-10-29.

## Q1 · How does a package ship a desktop nav that is not the collapsed "Menu" box?

### Pick

1a, with two contract details. A new optional chrome-only binding `{{{nav_links}}}` renders a renderer-owned plain list (`<nav class="site-nav"><ul>…</ul></nav>`) built from the same nav entries as `{{{nav}}}`. `{{{nav}}}` stays required exactly once and `{{{nav_links}}}` is allowed at most once, in chrome only. The package shows exactly one form at any width, switched with `display: none`, so the hidden copy leaves the tab order and accessibility tree. Reason: this is the only option that removes the shared desktop form at the DOM level while keeping menu behavior, labels, and link selection renderer-owned and keyable by measures through fixed hooks (`.site-nav`, `details.site-menu`). It also lets the package place the binding where the form lives, including a rail outside the `<header>`. Cost: one new frozen renderer version, one binding-set and count change in `site-design.ts`, one renderer context field, Q2 measure work, design-lane instruction text, and a duplicated link list in the DOM on sites that use both forms.

### Rejected

- 1b (`::details-content` forced visible): keeps the identical `details.site-menu` DOM on every site, so the cross-site pattern #500 names stays in the markup. It also depends on a feature that is Baseline 2025, newly available only since September 2025, so older browsers keep the box. A closed disclosure whose summary is hidden and whose content is forced visible is a state mismatch for assistive tech, focus, and find-in-page.
- 1c (package writes its own disclosure around `{{{nav_links}}}`): packages cannot ship scripts and menu behavior is renderer-owned, so the package cannot reproduce the Escape and focus-leave behavior the rendered review measures. It also forces measures back to structural guessing over package-invented classes, which is the #497 failure and is excluded by the carries. Cheapest for the renderer, most expensive for every later measure and repair.

### Evidence

- better-than-training, repo code, 2026-10-29: `site-package-render.ts` `HTML_BINDING_RE` expands only `body|items|nav|logo|client_link`, and `packageMenuHtml` is the single nav form, including the Escape/focus-leave script. `site-design.ts` `PAGE_KIND_BINDINGS.chrome` allows `nav` and `checkPackageRender` requires exactly one `{{{nav}}}` (at-most-one counting already exists for `{{{logo}}}`). `design-satellite-homepage` site-design instructions state no `<script>` anywhere and menu behavior is renderer-owned.
- practitioner, Nielsen Norman Group, Pernice and Budiu, "Hamburger Menus and Hidden Navigation Hurt UX Metrics", 2016-06-26: hiding main navigation cuts discoverability almost in half, and on desktop hiding degrades discoverability more than on phones. A visible desktop form is a user-facing gain, not only a variety gain.
- practitioner, Adrian Roselli, "Details / Summary Are Not [insert control here]", 2019-04-30, updated 2022-03-02, and Scott O'Hara, "The details and summary elements", 2018-09-03: `details`/`summary` is a disclosure widget with inconsistent assistive-tech announcement. It is a sound phone toggle and a poor container to force into a permanent desktop nav.
- better-than-training, MDN, `::details-content`, fetched 2026-10-29: Baseline 2025, newly available since September 2025, may not work in older browsers. This caps 1b at recent browsers only.
- operator, intake #500: the `::details-content` workaround was applied per package after the operator held network approval, and older browsers keep the box.

### Pitfalls

- R1: Two emitters building link items separately can diverge in labels or order. Removed by one shared items builder fed by the existing `packageNav` entries, used by both forms.
- R2: A package hides the wrong form, or both, or neither, at some width. Removed by Q2 reporting which forms are visible at each measured desktop width and failing any count other than one.
- R3: Hiding by `visibility`, opacity, or off-screen placement leaves duplicate focusable links. Removed by stating `display: none` as the contract switch in the site-design instructions, with Q2 visibility checks as the backstop.
- R4: Frozen sites keep only `details.site-menu` while upgraded sites gain `.site-nav`, in one network. Removed by Q2 keying on both hooks and treating a visible collapsed toggle as a valid form, so mixed versions measure correctly with no forced upgrade.
- R5: The duplicated link list adds a second set of identical links per page. Accepted cost, bounded to sites that opt in. The visual fingerprint is removed. The remaining shared class names are renderer signatures, which belong to the renderer-output-signatures chart, not this one.

### Question the fork does not ask

At which width does a package switch forms, and who owns that breakpoint? If the switch sits between the measured 1024 and 1440 widths, one site legitimately measures collapsed at 1024 and inline at 1440. Q2 as picked judges the shipped form at each width, so this needs no extra rule, but the Q3 assignment check must compare at a stated width. I would also ask whether consumer-local renderers such as `1.12.1-local` (#497) are a supported surface. If they are not, their custom disclosures convert to `{{{nav}}}` plus `{{{nav_links}}}` on upgrade and nothing in this fork owes them a measure path.

## Q2 · What desktop rule tells a wrapped top bar from a deliberate side rail, without empty passes?

### Pick

2a, with three definitions tightened. The measure locates nav lists by renderer hooks only (`.site-nav`, `details.site-menu`, and the shipped `.site-topbar`/`.site-header` nav list) at document scope, because a rail can sit outside the header element. It reports the visible form (`inline`, `collapsed`, `none`, or both forms visible), and for an inline list it reports `wrapped`, `broken_labels`, and `overflow_px`, keeping `rows` as a diagnostic field the verifier no longer interprets raw. Fail on `wrapped`, broken labels, overflow over 0, `none`, or both forms visible. Pass a single row, a single-column rail, or a visible collapsed toggle. `wrapped` means more than one row with some row holding two or more links, with rows grouped by link rect tops within a small tolerance, not raw `offsetTop`. `broken_labels` means a single word split across lines, tested per word with a Range, not a label that wraps between words. Reason: this removes all three named defects (rail false-fail in #498, `rows: 0` empty pass and mid-word wrap passing in #497) in one measure shape that the rubric and `verify-rendered-review.ts` read identically. Cost: a larger `EXPR_HEADER_FIT`, a new measured field set that forces recapture of old captures through the existing missing-field route, and matching rubric text.

### Rejected

- 2b (keep `rows`, add `columns`): leaves the `rows: 0` empty pass and the mid-word label pass in place, so two of the three defects that opened this fork survive. A column count is also brittle for centered or staggered top bars. It saves a small amount of measure code and keeps a known false-pass class.
- 2c (screenshot only): removes the one deterministic catch for wrapped and overflowing bars and makes the result depend on reviewer attention on one screenshot per width. #497 site-2 was caught by screenshot only by luck. The verifier cross-check then has no measured rule to run, which is the gap that let rubric and verifier disagree in #498.

### Evidence

- better-than-training, repo code, 2026-10-29: `page-measure.mjs` `EXPR_HEADER_FIT` counts distinct `offsetTop` over rendered `li` items, returns `rows: 0, overflow_px: 0` when a chrome root is found but no rendered list exists, and resolves chrome through `JS_CHROME_ROOT` (`.site-topbar`, `.site-header`, or the header owning `details.site-menu`). `verify-rendered-review.ts` `measuredStateFailures` fails desktop `rows > 1` in code, and `rendered-satellite-review.md` line 74 states the same rule, so any fix must move code and rubric together. The same file already uses `checkVisibility({checkVisibilityCSS: true})` to tell shown from hidden menu content, which is the primitive the visible-form report needs.
- operator, intake #498: two deliberate rail sites failed at 1024 and 1440 with every link visible and no overflow, and the failures route to design repair, which would push rails back to top bars.
- operator, intake #497 items 3 and site-2: a list that matched nothing read `rows: 0` as a pass, and labels wrapping mid-word at 1024 read `rows: 1`. Both are defects 2b keeps.
- better-than-training, carries from the opening map: `measurementIdentity` already hashes `page-measure.mjs` into capture freshness, so a measure change invalidates prior captures without new machinery.

### Pitfalls

- R1: A rail label that wraps between words is readable and deliberate, while a mid-word break is the defect. Removed by the per-word Range test above. A plain line-count test would false-fail narrow rails and repeat #498 in a new field.
- R2: `offsetTop` is relative to an offset parent, so items in different containers or under transforms group wrongly. Removed by grouping on `getBoundingClientRect` tops with a tolerance.
- R3: A list where only some links render can still report a tidy single row. Removed by requiring every link in the visible list to pass the same visibility check, with the count of visible links reported.
- R4: Overflow needs a bound that exists for a rail outside the header. Removed by measuring link rects against the nav container the binding sits in (`.site-nav` or the rail container) and the viewport, not only the header root.
- R5: A deliberate two-row top bar with a secondary row reads as wrapped under this rule. Accepted for now, since Q3 offers only top-bar, side-rail, and collapsed forms. If a two-row bar becomes a sanctioned form, it needs its own form value rather than a weaker wrap rule.

### Question the fork does not ask

Should the desktop pass also require the nav links to be focusable and hit-testable at their centers, the way the phone shape already checks the toggle is topmost paint? A visible list painted under a sticky overlay passes every field in 2a while being unusable. One hit test per link would close it at low cost.

## Q3 · How does each site end up with a different desktop nav, not the same new default?

### Pick

3a, with the checker rule strengthened. Each directions entry gains a required desktop nav form field with values `top-bar`, `side-rail`, `collapsed`. The directions checker refuses a network of two or more sites where one form holds more than half the sites, rounded up, which also covers the all-same case. Site-design builds the assigned form, using `{{{nav_links}}}` for `top-bar` and `side-rail` and `{{{nav}}}` alone for `collapsed`. Reason: an all-same refusal alone allows nine top bars and one token rail, which repeats #500 at 90 percent. A half cap is one comparison in the same checker, needs no draw machinery, and still lets the directions writer match forms to each site's direction. Cost: some sites get a form that fits their direction less well, a side rail is a heavier layout commitment than a bar, and a required field makes existing directions files invalid until repaired.

### Rejected

- 3b (instructions list the forms, each site's model chooses): whatever is not assigned per site converges on the safest default. In #500 ten packages with a CSS route available all shipped the collapsed box, and nothing checked the outcome. An instruction with no assignment and no check is the same loop with better options on paper.
- 3c (no lane change): capability without assignment stays unused until an operator holds a network again. This spends the Q1 renderer cost and collects none of the variety it was for.

### Evidence

- better-than-training, repo code, 2026-10-29: `network-plan.md` writes directions as `{site_id, direction, kinds}` with a rule that no two sites share a direction or a per-kind idea, and `check-homepage-directions.ts` already enforces set-exact coverage and distinct normalized directions and ideas. A nav form field with a share cap is the same shape of check in the same file. The repair mode in `network-plan.md` already rewrites only violating entries, which is the route for directions files that predate the field.
- better-than-training, repo code, 2026-10-29: site-design instructions today name only `details.site-menu` and its summary as the styleable nav hooks, so no lane asks for a desktop form at all.
- operator, intake #500: all ten packages in one network shipped the same collapsed desktop toggle and the operator held approval. Operator, intake #498: side rails existed in that network because the operator required some sites to put the menu on the left, which shows spread currently happens only when a person assigns it.
- practitioner, Nielsen Norman Group, 2016-06-26, as cited in Q1: hidden desktop navigation measurably hurts discoverability, so `collapsed` is the weakest form to assign on user evidence. The cap keeps it a minority by construction rather than the path of least effort.

### Pitfalls

- R1: The directions checker validates a plan, not the shipped package. A site can be assigned `side-rail` and still build a top bar. Removed only by a shipped-form check: the Q2 measured form and row shape at the stated desktop width distinguish top-bar (inline, one row), side-rail (inline, single column), and collapsed, so rendered review can compare shipped against assigned. Without that comparison somewhere, 3a degrades to 3b on paper.
- R2: Existing networks have directions without the field and packages already built as collapsed. Applying the cap to them on a repair pass would assign forms their built sites do not ship and could force redesigns nobody asked for. Removed by stating the field and cap bind networks whose site-design has not run yet. Existing files gain the field only when their design lane next runs.
- R3: Form is a coarse signal. Five top bars with different directions, typography, and alignment differ less in a screenshot grid than the field suggests, and the checker cannot see styling sameness. Accepted: the field removes the identical-layout fingerprint #500 named. Finer sameness stays with the existing distinct-direction rule and rendered review, not a new census.
- R4: A two-site network under the half cap must split forms, which can force a rail onto a site whose direction suits a bar. Accepted cost of the rule, and the writer still chooses which site takes which form.

### Question the fork does not ask

Who owns the shipped-versus-assigned comparison in R1, and at which gate does it run? The candidates name the directions checker and the site-design build, but no step that verifies the built form. I would also ask whether `collapsed` should be assignable at all as a desktop form, given the NN/g result, or whether it stays only as the frozen-version default. Keeping it assignable is what makes the cap cheap to satisfy, since a collapsed site needs no new layout work.
