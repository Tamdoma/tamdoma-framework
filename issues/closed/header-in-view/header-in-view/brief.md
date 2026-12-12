# Brief: header-in-view

## What

Saving a satellite site's design is refused when its sticky header covers what an in-page link jumps to, or when its desktop menu is not on the first screen. The design instructions say how to avoid both.

## Why

Both faults pass the save check today and cost a rebuild and a review round, or reach the operator (#1019, #1050). Until 2026-10-26 the renderer made room for a sticky header; a cleanup dropped that.

## Done-criteria

1. The save check refuses a design whose sticky header covers a heading reached by its link, at 390 or 1440 wide, and names the width. The same design with enough `scroll-padding-top` is accepted, and so is one with a header that doesn't stick. When no page has a heading to jump to, it says the cover was not measured and doesn't refuse. (C)
2. The save check refuses a design whose menu, shown as links or as a closed menu button, is not fully on the first screen at 1024 or 1440 wide (800 high), and names the width. The same menu at the top of the screen is accepted.
3. After scrolling a page whose sticky side header let its menu scroll away, the review's capture says `pinned_visible` is false. A sticky header with its menu still on the screen says true.
4. The design instructions tell the designer both rules, and the reviewer's instructions match what is now measured.
