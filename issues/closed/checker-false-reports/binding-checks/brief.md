# Brief: binding-checks

## What

Two false reports from the shared binding checker stop. A literal prop holding prose with a colon after a word ("Dvojnica: muhara", "Essential: $9/mo") is no longer treated as a link target, and the scheme rule exists once: candidate-binding.js exports it and check-extracted-entries.js uses that export instead of its own copy. A ref binding feeding an object-shaped prop, or an array prop with object item fields, no longer reports `props-misfit` at composition time, because shape is judged only for literal bindings; the extraction stage keeps judging the real values.

## Why

Tamdoma/tamdoma-framework#448: finalize coverage reports `unresolved-ref heading=Dvojnica: muhara` because the library regex `^[a-z][a-z0-9+.-]*:` reads any "word:" as a scheme; #288's fix changed only the checker's copy. Tamdoma/tamdoma-framework#455: `resolvePropValue` turns a ref into text, so `propsMisfit` flags every ref bound to an object prop (and to an array of inline object items) and those compositions never reach zero findings.

## Done-criteria

1. A literal heading or label value of the form "Word: text" produces no `unresolved-ref` in check-candidate-bindings or in check-extracted-entries finalize coverage.
2. A real link target that is wrong still fails: a non-route href value, `javascript:`/`data:` values and an unsupported scheme token such as `ftp:files` still produce `unresolved-ref`; https, `tel:` and `mailto:` targets still pass.
3. check-extracted-entries.js classifies schemes through the rule candidate-binding.js exports and holds no scheme regex of its own.
4. A composition binding `{ref}` to an object-shaped prop (e.g. `season: Fact`), to an array prop with inline object `itemFields`, or to a scalar prop typed `number` or `boolean` produces no `props-misfit` (C); a ref to an undeclared prop name still reports `props-misfit`, and a dangling ref still reports.
5. A literal value of the wrong shape, including the wrong scalar type, still reports `props-misfit` at composition (C), and in check-extracted-entries a string where the component declares an object still reports `props-misfit` while a real object passes.
