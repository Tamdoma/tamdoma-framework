# Slot B focused final check

Disagreements below concern corrected lines only. Evidence date: 2026-10-28. T3 means source or contract evidence. No fresh runtime measurements were made.

## Accepted files

- `binding-checks/brief.md`: none.
- `binding-checks/design.md`: none.
- `analytics-sink-skip/brief.md`: none.
- `analytics-sink-skip/design.md`: none.

## Remaining disagreements

**F15, Q2 correction and link-paragraph-coverage/design.md, B F10: “same group” does not mean one record.**

`collectValues` resets `group` to each object item's array index. Nested arrays therefore reuse group numbers under the same top-level key. For example, these different records both yield key `slides`, group `0`:

```text
slides[0].links[0] = {label: Alpha, href: /b/}
slides[1].links[0] = {label: Beta,  href: /a/}
```

Matching label and href within that numeric group still certifies the crossed pairs for `[Alpha](/a/) · [Beta](/b/)`. The correction must require actual record identity, not the existing group number. Collected paths or traversal of the actual records can distinguish them without changing shared inventory semantics. Include the nested-record form in the crossed-pair negative.

Evidence: T3, `check-extracted-entries.js:collectValues` (272), read this round. Its array branch assigns `sub = index`, without preserving the ancestor record identity.

**F16, Q2 separator correction and link-paragraph-coverage/{brief.md,design.md}, B F11: limit the exclusion to the new link-record coverage route.**

Corrected criterion 3 says a paragraph containing a non-separator symbol still reports `unbound-unit`, without saying that its data omits that symbol. The correction likewise says any other symbol keeps the paragraph uncovered. A paragraph such as `[Alpha](/a/) = [Beta](/b/)` whose complete text is preserved in a body value already has valid direct coverage.

State that the paragraph remains uncovered when data contains only the link records and omits the non-separator content. Preserve direct or joint coverage when that content is actually present. The separator list itself is accepted.

Evidence: T3, retained `check-extracted-entries.js:synthesize` direct/joint matching and `sourceFitsValue`; the corrected brief criterion 3 and Q2 separator correction. This is a source-derived counterexample, not a runtime result.

**F17, Q4 correction and architecture-gate/{brief.md,design.md}, B F12: false conditions were broadened to all conditional entries.**

F12 requested rejection of a statically false class entry. The correction instead excludes every object entry and conditional expression. It would newly reject a basename-matched container with:

```astro
<div class:list={[{ 'prose prose-lg': true }]} set:html={md(body)} />
```

Those classes apply, and the current map-parity branch accepts this form because its opening tag contains the map string. Rejecting it introduces another false report and conflicts with the correction's promise to preserve already-passing forms. Criterion 6 must distinguish absent classes from classes applied by a statically true entry.

Keep the false-condition negative, but preserve statically true entries rather than treating every conditional form as missing styling. Literal `true`/`false` cases do not require a general JavaScript evaluator.

Evidence: T3, retained `rendering-checks.js:checkContentAreaClasses`, specifically `tagContent.includes(mapProseClasses)`, and the corrected Q4 and criterion 6. The example is source-derived, not a fresh invocation.

## File disposition

- `link-paragraph-coverage/brief.md`: F16.
- `link-paragraph-coverage/design.md`: F15, F16.
- `architecture-gate/brief.md`: F17.
- `architecture-gate/design.md`: F17.
- Fork “Correction after leaf review”: F15–F17. Other corrections: none.
