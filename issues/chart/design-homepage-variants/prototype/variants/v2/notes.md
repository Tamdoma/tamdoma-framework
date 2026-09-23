# Variant 2 notes

- Direction: a precise, technical page on an ink teal frame. A short hero leads into a two-level treatment explorer (family, then treatment), with coral marking injectables and sea glass marking lasers everywhere they appear.
- Fonts: Barlow Condensed 500/600 (headings, labels, buttons) and IBM Plex Sans 400/500/600 (body), both from Google Fonts under the SIL OFL.
- Imagery: no photos. Seven inline SVG diagrams drawn in palette tints: a skin-layer hero diagram plus one cross-section per treatment (needle and deposits in coral, beams in sea glass). Grid backgrounds are CSS.
- Motion 1, hero sweep: a vertical light line crosses the whole hero once on load. CSS keyframes, no JS needed. Reduced motion: the line is not shown.
- Motion 2, hero scan: a scan line crosses the hero diagram as the hero scrolls away. It uses a CSS view timeline where `animation-timeline` is supported. Where it is missing (Firefox, older Safari), JS detects that and drives it from one passive, rAF-ticked scroll listener. Reduced motion: the line stays still.
- Motion 3, treatment switch: picking a family or treatment swaps the panel at once, and a laser line in the family colour crosses it in 260 ms while the new content is revealed behind it (Web Animations API, transform and clip-path). Reduced motion: an instant swap with no line.
- Without JS, both families and all six treatments show as stacked sections. JS turns them into ARIA tabs with arrow-key, Home and End support.
- Not followed: Mist is not used as a page background because it reads as off-white, so the page stays ink teal. Coral is not used for buttons, so it keeps its single meaning (injectables). Buttons are Mist on ink.
