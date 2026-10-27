# G3 leaf review C: disagreements only

Evidence key: T1 is operator binding text. T2 is fork Taken, shapes, or standing design. T3 is a draft leaf dated 2026-10-25 in its state.yaml. Installed assets are undated and were read 2026-10-25.

## click-selector-expansion

### F1 Criterion 2 conflicts with the stated per branch rule
- Evidence: T2, forks/click-fix-shape.md section Taken, A pick 2026-10-25 adds a partner unless that branch already has it. T3, brief.md criterion 2 requires a selector already holding `X, X *` to stay unchanged.
- Exact change: define detection on the whole list. A branch gains no partner when its partner is already a branch, a branch that is another branch partner gains none either, and an already expanded input returns as the original string.

### F2 The two template edits have no done criterion
- Evidence: T3, brief.md section What and design.md owned surfaces require both mapping templates to state false flags and serializer expansion. Criteria 1 to 5 test only serializer and verifier behavior.
- Exact change: add one criterion covering both templates, or remove the template edits from What and owned surfaces.

### F3 The design drops the live selector reader rule
- Evidence: T2, forks/click-fix-shape.md section Taken, A pick 2026-10-25 says any reader of the live selector reads the import or the GTM export. T3, design.md copies only the intent and import split, then leaves `verify-analytics-apply.js` and `prepare-offer-import.js` open.
- Exact change: copy that reader rule into design.md and class each named consumer as an intent reader needing no change or a live reader that must read the import. Leave only the check of that classing to the plan.

## ga4-direct-click-binding

### F4 Criterion 1 names a test instead of only the observable result
- Evidence: T2, shapes.md section Leaf files, read 2026-10-25 says a done criterion is never a test file. T3, brief.md criterion 1 names `dev-build-astro/test/<name>/run.js` inside the criterion.
- Exact change: rewrite criterion 1 as handler behavior on a page with two configured events. Move the test folder pattern to design.md only.

### F5 Criteria 1 and 2 have no literal config interface to implement against
- Evidence: T2, shapes.md section Leaf files, read 2026-10-25 requires literal interfaces in leaf architecture. T3, design.md leaves params mapping open and neither file names the config fields for click type, event name, selector, or params.
- Exact change: add the exact `tracking.custom_events` entry shape to design.md. Add criterion cases for a non click custom event not firing from the click handler and for two overlapping click goals each firing once, since design.md copies that overlap rule from forks/click-fix-shape.md section Taken dated 2026-10-25.

### F6 Criterion 2 names no owned validation surface
- Evidence: T3, brief.md criterion 2 says only the existing config validation point. T3, design.md lists that point as open, lists three unlike candidates, and leaves whether it can import `click-selector.js` open.
- Exact change: name the file and function in design.md, put it in owned surfaces, and state its import path to `click-selector.js`. Do not hand off criterion 2 until that surface is named.

### F7 The label forwarded case can double count under the stated handler
- Evidence: T1, click-targets.md section Taken as copied in design.md, operator 2026-10-06 requires label forwarded clicks counted once. T2, forks/click-fix-shape.md section Taken, A pick 2026-10-25 defines only per click `closest` emission with no rule for the second forwarded click event.
- Exact change: state that the label and its control both sit inside the matched target, and add the handler rule that makes that activation emit once. If no such rule is intended, narrow the case to a label outside the target.

## Both leaves

### F8 Red first evidence is written as a product criterion
- Evidence: T2, shapes.md section Leaf files, read 2026-10-25 defines a done criterion as an observable result in leaf ownership. T3, click-selector-expansion criterion 5 and ga4-direct-click-binding criterion 3 state only that a test fails before and passes after.
- Exact change: delete both criteria. Keep red first proof in each design standing design paragraph, where standing-design.md read 2026-10-25 already requires it.

### F9 The shared function handoff is claimed by one leaf and not accepted by its owner
- Evidence: T2, shapes.md section Leaf files, read 2026-10-25 says cross leaf claims name an owner whose own brief or design accepts the responsibility. T3, ga4-direct-click-binding design.md depends on `click-selector.js` for criterion 2. T3, click-selector-expansion brief.md and design.md name only serializer and verifier as users, and its readiness.yaml has empty produces.
- Exact change: in click-selector-expansion design.md, name ga4-direct-click-binding as a consumer of the exported function and state the import contract it can rely on. Record that handoff in readiness, or state in both designs that state.yaml blocked-by is the only handoff record.
