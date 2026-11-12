# Final-shape check: review-capture (slot C)

Evidence tier is this repo at HEAD, read 2026-11-12, unless named.

## capture-settle (forks/capture-settle.md Taken)
- Wrong breadth: "calls `finish()` on each animation whose effect end time is finite" does not exclude scroll-driven animations (`animation-timeline: scroll` or `view`), which `getAnimations()` also returns, need no script so are legal in a package, and whose end state is a function of scroll position, so finishing one forces a state the visitor at that scroll point does not see (or throws). Sources: MDN `Document.getAnimations` and `Animation.finish`, https://developer.mozilla.org/en-US/docs/Web/API/Document/getAnimations, read 2026-11-12 (spec). Change: add one binding line, only animations on `document.timeline` are finished, and one fixture case proving a scroll-driven animation is untouched.

## label-lines (forks/label-lines.md Taken)
- Unprovable as written: Q3 says no presence check is needed because fresh captures carry `label_lines`, but the stub path writes header shapes without it (`.claude/skills/_shared/libraries/satellite-site-capture.ts`, `PHONE_HEADER_STUB` and `STUB_STATE_MEASURE.header`, read 2026-11-12). The binding decisions never name the stubs. Change: add a binding line that both stubs gain `label_lines: []`, or the field's presence claim covers only real captures and says so.
- Conflict with the split: the Pitfalls line removes late fonts "by capture-settle's font wait", but the split records no blocked-by between the leaves. As written, label-lines can land first and report line counts measured in a fallback font. Change: either record capture-settle as blocking label-lines' measure proof, or bind the label-lines measure itself to await `document.fonts.ready` when the settle helper is not yet present.

## Split
- None beyond the label-lines font dependency above. The two leaf folders named in the brief do not exist yet at HEAD (`ls issues/open/`, 2026-11-12), so the split is checked as stated, not as drafted.

## Implementer guesses
- "Minus the brand" has no binding identification rule: `EXPR_HEADER_FIT` identifies no brand today and `EXPR_PHONE_HEADER` carries two different brand rules (pooled first anchor against package text outside the menu), and neither Taken section names the `label_lines` value when the chrome root is null.
