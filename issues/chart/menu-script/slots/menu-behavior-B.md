# Blind fork notes B: menu-behavior

2026-11-14. Read only the fork's Question/Carries, the permitted merged map and named live consumers. No peer behavior notes or fork Findings/Taken read. Repository code unchanged. Paid spend USD 0. Scratch probes were run through the repo's Playwright Chromium and `launchTestBrowser`; their results are recorded below and scratch files deleted after recording.

## Q1

### 1. Pick, reason and cost

**Pick Q1e: native auto popovers, as an explicit new interaction contract.** Preserve the useful jobs: native mouse/keyboard opening, a reachable list of links, toggle-close, Escape dismissal, pointer light-dismiss and desktop exclusivity. Remove both renderer programs rather than relocate their signature. Q1a/b lose working dismissal routes on layouts already allowed to overlay page content. The CSS observation below does not make that loss harmless.

This is the largest implementation cost among the script-removing options. It needs new renderer markup, package styling instructions, capture selectors/state measurements and compatible design fixtures. Existing packages cannot safely receive it by a renderer pin alone. This is a forward change, with a deliberate package redesign before an existing site opts into the new renderer. Old frozen renderers remain unchanged.

**Name the behavior change:** Tab-out no longer closes. Escape after focus has already left closes without stealing focus back to the invoker, whereas Escape from inside returns focus to it. This is not exact event-for-event equivalence. I accept replacing automatic focus-leave dismissal with a native dismissal command that can reveal an obscured focused item without moving focus. I do not classify all existing script behavior as redundant. If the operator's lock is interpreted as retaining every current dismissal trigger, no script-removing option offered here satisfies it. That interpretation must be settled, not concealed by calling deletion native parity.

### 2. Rejected options

- **Q1a:** Least code, but removes Escape, focus-leave and outside-click dismissal from model-owned overlay/flyout layouts. Native `name` restores exclusivity only. Existing summary activation is not an equivalent way to dismiss when keyboard focus is already behind the panel.
- **Q1b:** Removes executable bytes and the tested rule keeps the external keyboard control visible in the simple panel layout. It does not close state, restores the panel on backward navigation, and fails a root-painted overlay counterexample. It still removes Escape and pointer dismissal. More selectors are not evidence that all model-owned layouts are covered.
- **Q1c:** Preserves behavior and costs no implementation, but accepts the exact reported producer signature. I would not close #623 as solved or accepted under the standing request to remove it.
- **Q1d:** Preserves the most existing behavior and package compatibility, but external bytes remain discoverable and identical, often with the same content-derived URL. It changes delivery rather than removing this failure class. My opening map retained this only for a narrower “not inline” interpretation; I reject it for the cross-site signature objective in the intake and merged map.

### 3. Evidence: tier, source, date

- **Operator tier, read 2026-11-14:** `forks/menu-behavior.md`, Carries, records the 2026-11-12 preservation lock and the 2026-11-13 future-solution delegation. They support replacing duplicated runtime with native behavior, not silently losing useful dismissal.
- **Practitioner tier, read 2026-11-14:** Accessibility practitioner and popover-specification contributor Scott O'Hara, [Popping preconceived popover ponderings](https://www.scottohara.me/blog/2025/03/14/popovers.html), published 2025-03-14, explains native auto-popover Escape/light-dismiss, context-sensitive focus return and deliberate absence of focus-out dismissal. Alicia Evans at accessibility testing/training organization Knowbility, [Let's Focus on Slide-Out Navigation](https://knowbility.org/blog/2020/accessible-slide-menus), published 2020-03-26, demonstrates the problem of a panel covering controls after focus moves behind it and recommends preserving keyboard dismissal. They agree on protecting keyboard access. Evans discusses a scripted slide-out pattern; O'Hara explains a native primitive supporting several patterns and warns that it does not make every pattern accessible by itself. Synthesis: replace the implementation only when the resulting navigation keeps a usable dismissal route and focus order. Neither source establishes that bare details or a universal CSS hide rule meets this repo's design contract.
- **Better-than-training tier, read 2026-11-14:** W3C Accessibility Guidelines Working Group, [Understanding 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html), updated 2026-06-15. Persistent overlays risk hiding focused controls. Hiding/collapsing on focus loss or a dedicated command such as Escape can prevent the problem. This changes the comparison: popover's surviving Escape route matters even though it lacks Tab-out close. It does not give every popover layout an automatic pass.
- **Better-than-training tier, inspected this session:** `site-package-render.ts`, `packageMenuHtml`/`packageNavLinksHtml`; `site-design.ts`, `sitePackageRules`; `design-satellite-homepage/subroutines/units/site-design.md`, Constraints; `page-measure.mjs`, `captureMenuOpen`/nav-group capture; `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`, Step 2. These bind the current details/summary/open hooks and show why popover is a coordinated contract change. `check-site-design.test.ts` accepts an absolutely positioned group panel. The review floor does not prove Escape/focus-leave behavior.
- **Better-than-training tier, measured 2026-11-14:** B1–B3 below. Chromium is direct evidence for the tested page, not a browser-support survey. No model-knowledge claim is used as proof. Fresh searches: `site.scottohara.me popover 2025 focus tab out safari`, `site.adrianroselli.com popover focus keyboard navigation menu`, `site.knowbility.org slide out navigation focus escape`.

### Local observations

**B1: Exact Q1b candidate tested.** This rule is hypothetical, not repository code:

```css
body:has(:focus-visible):not(:has(.site-menu :focus-visible)) .site-menu[open] > ul,
body:has(:focus-visible):not(:has(.site-nav :focus-visible)) .site-nav-group[open] > ul {
  display: none;
}
```

Real emitter output had only its `<script>` removed. A scratch page contained a Before button, the menu/nav, then a page-content button underneath the open panel. The panel used `position:fixed;top:80px;left:0;width:100%;height:300px;background:white;z-index:10`. Playwright used `launchTestBrowser(chromium)` from `_shared/libraries/browser-owner/index.mjs`. Browser **153.0.8010.12**. Phone width 390 and desktop width 1440, both height 844. Both opening modes were tested independently: mouse click on summary, and Tab to summary then Enter. Results were the same for both surfaces and both modes:

| Observation | Result |
| --- | --- |
| B1a Initial mouse or keyboard opening | Panel remained visible; `open=true`. Mouse summary was not `:focus-visible`, keyboard summary was. |
| B1b Tab through both menu links into page content | Panel had `display:none`, `checkVisibility=false`; page control was topmost at its center; `open` stayed true. |
| B1c Shift+Tab back from that control | Hidden links were skipped. Focus landed on summary and the still-open panel became visible again. It did not return to the last link. |
| B1d Tab out again, then mouse-click summary | First click closed the still-open details, so the panel stayed hidden. A second click reopened it. |

Visibility was measured with `checkVisibility({checkVisibilityCSS:true})` and an `elementFromPoint` hit test, not bounding boxes alone. An initial measurement used bounding boxes, which report geometry even for some closed-details descendants; it was corrected before recording these results.

**B2: Hiding the list does not cover every overlay topology.** On the same page, adding `.site-menu[open] {position:fixed;inset:0;background:white;z-index:10}` (and separately the corresponding `.site-nav-group[open]` rule) left the list hidden after Tab-out but the open container still painted over the focused page control. `elementFromPoint` returned the overlay rather than that control. These were constructed counterexamples, not a claim that an inspected shipped package uses those exact declarations. They disprove a general safety guarantee from this particular list-hiding rule. They do not prove every possible CSS solution impossible.

**B3: Q1e native behavior with JavaScript disabled.** Separate scratch page, same Chromium, `newContext({javaScriptEnabled:false})`, two sibling `button[popovertarget]` controls paired with `ul[popover="auto"]` lists, followed by an outside button:

| Observation | Result |
| --- | --- |
| B3a Click first then second invoker | Open states changed `[true,false]` to `[false,true]`. |
| B3b Tab into second list, then Tab outside | Focus reached its link, then outside button; second popover remained open. |
| B3c Escape with focus outside | Both closed; focus stayed outside. |
| B3d Shift+Tab to second invoker, Enter | Second popover opened natively. |
| B3e Tab inside, Escape | Closed and returned focus to the second invoker. |
| B3f Open first, then click outside button | Both closed; focus stayed on the clicked button. |

B1–B3 do **not** prove Safari tap-focus/light-dismiss behavior, Firefox behavior, screen-reader behavior, compatibility with existing styled packages, or all breakpoint layouts. No real-device Safari claim is made. Both scratch programs exited 0. No paid calls ran.

### 4. Pitfalls and what removes each

- **R6: New markup breaks existing CSS and captures.** Remove the risk by proving a newly styled package plus the updated measurements together before freezing. Do not publish a new pin as a transparent upgrade for old package markup.
- **R7: Chromium-only evidence misses actual browser/AT behavior.** Require real Firefox and Safari/iOS activation/dismissal observations and a named screen-reader/browser observation for the proposed native component before declaring the contract ready. Playwright WebKit alone cannot establish Safari touch-focus behavior.
- **R8: Built sites keep their old pin or upgrade without new styling.** Prove an anonymized built fixture's package-update + explicit `renderer-upgrade.json` + canonical rebuild route. Name republish/deploy as later adoption, with fresh rendered review. No live migration is part of this work.
- **R9: A focus-out regression is presented as identical preservation.** Name the new persistence/focus-return rules in the contract and prove that Escape reveals content after Tab-out. If exact automatic dismissal is required, reject Q1e rather than adding an unasked script back.
- **R10: Native primitives are given application-menu or modal semantics accidentally.** Keep normal navigation lists/links, native invoker relationships and ordinary Tab order. Verify no focus trap or modal claim is introduced. Sibling desktop popovers should be deliberately structured to supply one-open; do not assume arbitrary nested popovers share that behavior.

### 5. Missing questions

- **U1:** Does “functionality preserved” require the exact focus-leave trigger, or is native Escape/light-dismiss with unchanged link reachability an acceptable replacement? Q1e is a useful solution only if that explicit contract is accepted.
- **U2:** How does a built site's package acquire compatible popover styling before opting into the new renderer, and which real Safari/iOS/browser/AT observations are required? Without these answers Q1e is a direction, not a ready small deletion leaf.

## Q2

### 1. Pick, reason and cost

**Pick Q2a: use Q1e for both phone menu and desktop groups.** Both have the same signature class and both may overlay content. Native auto popovers can share the same dismissal semantics while phone keeps one nested list and desktop keeps separate group panels. Cost: both markup/capture consumers move together; phone sizing and desktop panel placement still need separate layout proofs. Equal behavior does not mean identical visual layout.

### 2. Rejected option

**Reject Q2b.** Keeping one script retains the failure class. Giving desktop bare details while phone gets Escape/light-dismiss creates different keyboard behavior without a demonstrated user need and retains the desktop focus-obscuring risk. A layout that happens not to overlay today is not a guarantee imposed by the current package contract.

### 3. Evidence: tier, source, date

**Operator**, Carries, read 2026-11-14: remove whole classes with fewer parts. **Practitioner**, O'Hara and Evans sources above, read 2026-11-14: dismissal and focus must match the resulting navigation, not the viewport label. **Better-than-training**, B1/B2: the same tested CSS state problems occurred on both surfaces. B3 proves sibling auto-popover exclusivity and dismissal in Chromium with JS disabled. `packageMenuItemsHtml` versus `packageNavLinksItemsHtml` establishes the intentional content-shape difference. No evidence here requires different dismissal behavior by surface.

### 4. Pitfalls and what removes each

R6–R10 apply to both. Prove phone tap/toggle/last-link reachability and desktop all-group parent/child links, exclusivity and panel placement separately. Update tests that assert inline script location to assert the chosen native behavior and absence of executable menu scripts; retain old frozen-version tests. Preserve the existing review floor's meaning; any new blocking requirement needs the operator-owned Needs process.

### 5. Missing question

U2 also applies here: are both surfaces being adopted in one compatible new package contract, with built-fixture proof, or is the proposal only for new sites? Do not call a new-sites-only result delivery to existing networks.
