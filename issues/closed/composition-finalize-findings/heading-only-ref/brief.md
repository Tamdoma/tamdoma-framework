# Brief: heading-only-ref

## What

Compositions can bind a heading by itself with one explicit heading-only ref form, `<source>#<slug>@heading`. The shared binding resolver parses it and resolves it to the heading text alone, without claiming the heading's contained steps, rows or paragraphs. Plain heading refs keep their current section-slice meaning. Composition checks, value resolution and extraction coverage all read the same result. The composition instructions teach the form for a heading bound beside its own steps or rows.

## Why

On the Korvat walk, eight `broken-relation *#ordered-step-N` findings came from checkout and delivery sections that bind a `heading` prop and a `steps` prop. A heading ref also claims everything under it, so both props claim the steps, and the shipped heading value carries the step text (Tamdoma/tamdoma-framework#557). A checker-only exception would still ship the duplicated text, because extraction uses the same resolver.

## Done-criteria

1. A binding with a heading-only heading prop and a steps prop over the same section passes Gates 12 and 13, and its resolved heading value is the heading text alone.
2. A real extraction of that process-steps section produces the heading alone and the ordered steps in their own fields, coverage reports no missing shown heading or steps field, and the extracted-entry check passes.
3. Existing plain heading refs, label-role headings and single-prop slice bindings resolve to the same values as before.
4. A heading-only ref to a fragment that is not a heading, or that matches more than one heading, fails as an unresolved ref. A heading-only ref to a unique H2 on a shared source passes the N:1 check.
5. The candidate-binding contract and the page and template composition instructions state the exact form and its use for a heading bound beside its own steps or rows.
