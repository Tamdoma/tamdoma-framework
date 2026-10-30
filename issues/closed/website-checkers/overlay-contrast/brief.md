# Brief: overlay-contrast

## What

`test-verify/scripts/measure-text-contrast.ts` stops scoring text against an ancestor background the text does not sit on. Text inside an `absolute`, `fixed` or `sticky` box with no opaque backing inside that box, and text marked `aria-hidden="true"`, becomes `unresolved` with a named reason. Text with a solid backing, including a positioned box's own opaque background, still scores and fails. The render-verify subroutine says how those unresolved results are reviewed.

## Why

#490: a site with a transparent `position: absolute` header over dark sections got 203 false fails at about 1:1, scored against the light body, while its painted header measures 16.29:1. Two more fails are an `aria-hidden` decorative hero word from the approved mockup. False fails bury real ones and feed the accepted-residue loop. The collector walks `parentElement` and has no branch for out-of-flow boxes.

## Done-criteria

1. On a fixture page with light text in a transparent `position: absolute` header over a dark sibling section on a light `body`, the text is `unresolved` with reason "out-of-flow overlay" at 360 px and 1440 px and the run exits 0; on the base commit it is `fail`.
2. The same holds for `fixed` and `sticky` headers; an `absolute` header with its own opaque background is scored, and a low-contrast pair on that background fails; visible `aria-hidden="true"` text is `unresolved` with its aria-hidden reason; these elements still count in `measured_elements`.
3. The existing `measure-text-contrast.ts --self-test` cases keep their states and verdicts.
4. `subroutines/verify/text-contrast-measurement.md` Unresolved handling names both new reasons and the aria-hidden review outcome (recorded decorative, or measured with pixel evidence and recorded), and states that unresolved is never a measured pass.
