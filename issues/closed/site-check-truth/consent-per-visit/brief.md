# Brief: consent-per-visit

## What

The finished-site capture treats every captured page at every width as a first visit, and accepts the consent banner whenever its marked button is visible.

## Why

Tamdoma/tamdoma-framework#1082. All captures share one browser's storage, so only the first one sees the banner. A bar that covers no button is never accepted and stays in the screenshots.

## Done-criteria

1. A build has two looked-at pages and one stored choice. On the page captured first, the marked banner covers an action at both widths. The banner is recorded as visible on the first visit for both pages at 360 and at 1440. On the base revision only the first capture's first tile and `first_screen.actions` show the accept button.
2. A visible `[data-consent-accept]` in an in-flow bar that covers no action is clicked, and the record shows it visible before and not visible after.
3. When the first marked button in the document is hidden or fully transparent and a later one is visible, the visible one is clicked.
4. When the button does nothing, the record shows it still visible after the click. The capture does not report the banner as dismissed.
5. After a click the record holds the first-screen action positions again, beside the first-visit ones. With an in-flow bar that pushes the main action down, the two differ.
6. A page with no marked button is captured with no click and no error. An overlay with no marked button is still reported as today.
7. Every capture's browser context is gone after the capture ends, and after a capture that fails once its context is open.
8. `finished-site-review.md` says which evidence is the first visit and which follows the click, and that dismissal is read from the recorded visibility.
