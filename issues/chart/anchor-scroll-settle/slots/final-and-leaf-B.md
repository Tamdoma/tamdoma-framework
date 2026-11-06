Part 1: none.

Part 2: `brief.md` criterion 1 requires a full 1.5-viewport scroll even on a page too short to reach it. Replace its second sentence with: “On a page tall enough to scroll 1.5 viewports, the scrolled capture reports the full 1.5-viewport `scroll_y`; on a shorter page it reports the browser-clamped destination.”

`brief.md` criterion 4 asserts existing networks recapture but `design.md` excludes client networks, so that assertion cannot be proven within ownership. Replace criterion 4 with: “The measurement identity changes when page-measure changes, so existing networks recapture on rerun; no package, renderer bundle or blepsis file changes.” The signpost that existing sites pass on rerun still needs a separately owned verification.
