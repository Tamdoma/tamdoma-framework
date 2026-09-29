Paths below are relative to `.claude/skills/` unless stated otherwise.

### F1. Chrome copy is outside build freshness.
`_shared/libraries/build-record.ts:75-86` hashes selected content files and `04-content/pages`, but not `chrome.json`. The comparison at `:149-152` cannot detect a chrome edit. The chrome-copy owned surfaces omit this contract.
Add to chrome-copy design and criteria: “Own `_shared/libraries/build-record.ts` and its schema. Bind `chrome.json` bytes into build freshness for the new renderer. Preserve validation of existing recorded builds. Test that changing only chrome copy makes the new build stale.”

### F2. Chrome and photo findings have no usable review destination.
`_shared/libraries/satellite-review-records.ts:60-73,355-422` accepts only assignment, module defect and page content. `test-audit-satellite-network/scripts/verify-rendered-review.ts:319-377` repairs module assignments or halts for module and page defects. Editing review instructions alone cannot represent a chrome repair or a photo placement repair.
Add to both designs: “Each leaf owns its finding type in `_shared/libraries/satellite-review-records.ts` and handling in `test-audit-satellite-network/scripts/verify-rendered-review.ts`. Chrome findings name `04-content/chrome.json` and its field. Photo findings name `06-images/photos.json` and the affected entry. The gate halts with that repair destination. The content or placement agent repairs the named input before rebuild, recapture and review. Test each finding through record writing, parsing and gate handling.”

### F3. New capture widths still fail the write schema.
`_shared/libraries/site-review.schema.json:26-36` rejects widths other than 360 and 1440 and rejects additional state fields. `_shared/libraries/satellite-review-records.ts:425-429` uses that schema on writes. The site-nav design owns the TypeScript records but omits this schema. Coverage at `test-audit-satellite-network/scripts/verify-rendered-review.ts:250-305` distinguishes only page kind and region.
Replace the site-nav review ownership bullet with: “Own `_shared/libraries/satellite-site-capture.ts`, `_shared/libraries/satellite-review-records.ts`, `_shared/libraries/site-review.schema.json`, `test-audit-satellite-network/scripts/verify-rendered-review.ts` and `rendered-satellite-review.md`. Admit the new widths and distinguish capture states. Require the new open-menu comparison evidence for affected sites. Test a real review write and gate run, including missing required state evidence.”

### F4. The overlay cannot cover no heading.
The draft `issues/chart/renderer-nav-chrome/slots/leaf-draft/site-nav.brief.md:17-18` requires an overlay and then rejects an open menu that covers any heading. A full-screen overlay necessarily covers the page beneath it.
Replace the P1 sentence in criterion 6 with: “P1 checks that the open menu's controls and last link are reachable. Intentional coverage of underlying page content is allowed while the menu is open. With the menu closed, pinned surfaces cover no anchor target or focused control. Desktop headers fit one row or switch to the menu before overlap.”

### F5. The placement agent runs before the design exists.
`dev-render-satellite/scripts/site-dist.ts:327-331,376-382` generates tokens and resolves the renderer assignment during build. The photo phase runs before that build. On a fresh site, criterion 2 cannot inspect those design artifacts yet.
Add to operator-photos criterion 2: “Before placement judgment, prepare the site's tokens and renderer assignment using the selected frozen renderer's own preparation path. Give the agent those artifacts and a preview of the page with no photos. The final build uses the same design inputs. The leaf owns this preparation path in `dev-render-satellite`.”

### F6. Section and inline placements do not identify a location.
Operator-photos criterion 2 records only a page and placement kind. `dev-render-satellite/scripts/render-page.ts:79-104` emits Markdown without section wrappers or target IDs. Two inline photos or two sections leave the renderer to guess the agent's intended locations.
Replace the entry definition in criterion 2 with: “Each entry records file, page, placement, target, decorative and alt. The renderer exposes a catalog of page, section and block targets from the current content. The agent selects a target from that catalog. Section backgrounds name a section target. Inline photos name a block target and before or after position. An unresolved target halts naming the entry. Content changes that remove a target require placement judgment again.”

### F7. The current contrast check cannot verify a translucent scrim.
`_shared/libraries/page-measure.mjs:62-77` reads an ancestor background colour and ignores image pixels and alpha compositing. A reported passing ratio does not prove the photo-backed text meets AA.
Replace the scrim sentence in operator-photos criterion 3 with: “Text over a photo sits on an opaque surface using an approved token foreground/background pair. Review verifies that the surface covers the text and the pair meets WCAG AA. The fixture checks every photo-backed text region.”

### F8. Running the photo step does not upgrade an old renderer.
`dev-render-satellite/scripts/render-sites.ts:143-155` keeps an existing build's renderer unless an explicit upgrade names the site. The operator-photos scope includes any network running the photo step, but criterion 8 preserves old pins. Such a network can accept photos and still render with a version that ignores them.
Replace operator-photos scope with: “Newly planned networks and existing networks explicitly upgraded to a photo-capable frozen renderer. Before requesting files, the photo step resolves each affected site's renderer. An unsupported version halts naming the site and required upgrade. Running the photo step never changes a renderer pin.”
