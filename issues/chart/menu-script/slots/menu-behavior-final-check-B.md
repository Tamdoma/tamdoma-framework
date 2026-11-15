# menu-behavior final-shape check B

2026-11-14. Defects only. The Q1b/Q2a pick is not reopened.

1. **C2/C4/C5: the root-overlay exception contradicts the binding property and misstates the degradation.** C2 requires the focused page element to be topmost after Tab-out. C4 knowingly exempts root-painted overlays, but says they receive option a's behavior, “never worse”; C5 requires proof of that a-behavior degradation without breakage. The new CSS still matches a root-overlay package with the current `details > ul` markup. It hides the links while leaving the covering container visible. That is different from option a and still fails C2.

   **Recorded real proof:** Chromium `153.0.8010.12`, repo Playwright `launchTestBrowser`, scratch page at 390×844, real `packageMenuHtml` output with its script stripped. Root style `.site-menu[open]{position:fixed;inset:0;background:white;z-index:10}`, two menu links, a page-content button behind the overlay. Tested C2-shaped rule:

   ```css
   html:has(:focus-visible) :is(details.site-menu, details.site-nav-group)[open]:not(:focus-within) > ul {
     visibility: hidden;
   }
   ```

   | State | Native a | New rule b |
   | --- | --- | --- |
   | Tab past last link | `open=true`, list visible, page button focused and covered | `open=true`, list hidden, same page button focused and covered |
   | Shift+Tab back | Focus returns to last link | Focus skips hidden links and lands on summary; list reappears |

   Visibility used `checkVisibility({checkVisibilityCSS:true})`; covering used `elementFromPoint` at the page button's center. Both variants ran in the same browser; exit 0. Scratch files deleted after recording.

   **Correction needed:** scope the C2 guarantee explicitly to the supported panel topology and state the actual root-overlay behavior. If option-a fallback is required on root overlays, name how the rule avoids applying there; the current shape supplies no such mechanism. A design-brief sentence does not alter existing package styles. The four cited fixture-network `sites/site-1..4` artifacts cannot prove this case: their saved HTML uses direct children `summary + nav`, not `summary + ul`, and those site roots have no `05-design-system/site-design/manifest.json`. Their built CSS does paint `.site-menu[open]` across the viewport, but a `> ul` rule does not match that older markup. Use a current-package root-overlay fixture for C5.

2. **C5: the asserted failure direction in untested browsers is unsupported.** “Safari, Firefox and AT are not run” cannot establish “the rule's failure direction there is option a.” A browser that rejects the selector can ignore it and give option a. A browser that supports it but gives pointer/keyboard focus different behavior can apply the hide rule at a different time. The rule depends on both external `:focus-visible` and the disclosure's `:focus-within`, not only selector support. Our Chromium observations establish neither Safari tap-focus behavior nor AT interpretation of hidden-but-open content. **Correction needed:** limit the option-a statement to unsupported-selector behavior; describe supported-but-unmeasured focus/AT outcomes as unknown. This does not require changing the decision to omit those browser runs, but it removes an unproved safety guarantee.
