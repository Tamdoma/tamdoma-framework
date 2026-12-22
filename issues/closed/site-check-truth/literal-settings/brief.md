# Brief: literal-settings

## What

A composition can name which of its own values are settings, such as an icon name or a link target. Render coverage stops looking for those values in the page text.

## Why

Tamdoma/tamdoma-framework#1081. Coverage treats every composed value it does not know as visitor text. Icon names, `_blank` and form field names then fail as missing paragraphs on 25 routes.

## Done-criteria

1. A bound section whose `binding.settings` lists `linkTarget` and `perks[].icon`, with those values absent from the page text, passes render coverage. On the base revision it fails. This holds for values in `binding.props` literals and for values in `section.props`.
2. In the same section, removing a visible `perks[].label` from the page still fails coverage.
3. A value in the page data that differs from the composed value at a listed path gets the class it has today. Plain text there, such as `Book now` where the composition holds `_blank`, is still looked for in the page text.
4. A listed path that the section vocabulary classes as copy is still looked for in the page text.
5. `check-candidate-bindings.js` reports `binding-invalid` for a listed path that is bound by a ref or a projection, that names no composed value, or when `settings` is not a list of non-blank strings. A valid list and an absent one report nothing.
6. `kit/contracts.md` defines `settings`. The custom and the template composer procedures say to list composed values that only set an icon, attribute, style, schema or behaviour, and never a value a visitor reads.
7. The render coverage `INDEX.md` states the rule.
