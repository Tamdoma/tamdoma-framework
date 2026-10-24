# Rebuttal C: phone-chrome

Disagreements only. Main 042d4644d, 2026-10-21. The merged file has no "Where slots differ" section, so only open questions get answers.

## Misstated

- Close mechanism: the merge renders my options as "summary painted above the panel as the JS-off close, or the summary itself becomes the open-state close". My first option was the script gaining a button handler with the reachable summary as JS-off fallback. The JS-button half was dropped, which matters because it is the option I now reject (below).

## Disagreement with B: two controls for close

Against B's in-panel button hidden until its handler installs. Pick one control: the summary itself, kept painted above the panel while open, showing the close affordance in the open state.

- B's shape ships two different UIs by JS state (button with JS, summary-only without) and two close paths to test in `captureMenuOpen`. A hidden-until-JS button also pops into a fixed panel after script load, moving the layout the user is looking at.
- The extra button creates B's own pitfall, "desktop must not show panel-only controls": at 70rem and up the panel becomes the inline desktop nav (`styles.ts:133-140`), so an in-panel close button needs its own hiding rule forever. The summary is already hidden on desktop by the existing media query.
- One always-on-top toggle keeps the JS-off path and the JS path identical, which is the property 1a was picked for. Escape handling in the existing script stays as the keyboard path and already refocuses the summary (`render-page.ts:211-214`).

## Open questions raised: my answers

- Overlay kind under non-modal: retire `overlay` in the new renderer version and reallocate its chrome-plan quota to drawer and sheet; pinned sites keep overlay under their recorded version only.
- Brand line cap: two lines maximum, then one brand font-size step down; three lines fails the phone header rule, so a pinned phone header cannot eat the first screen.
- Home-only header capture with pinned-bar: home-only stays, but the phone header measurement must target the topbar brand and toggle when pinned-bar makes that the visible chrome, since chrome is identical on every page of a site.
- Longest menu label at 320: no menu_label length bound exists in the renderer or arch inputs I searched (2026-10-21), so the leaf sets the fixture label to the longest the chrome-copy stage can emit today and treats adding a stated bound as part of its work if none is found upstream.
