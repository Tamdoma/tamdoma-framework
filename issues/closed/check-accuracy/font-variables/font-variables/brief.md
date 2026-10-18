# Brief: font-variables

## What
The font delivery check resolves `font-family: var(--x)` through the custom property declarations in the same file, checking the union of every declaration's families, with nested fallbacks resolved. A `var()` whose property the file never declares uses its fallback, and halts by name only when no usable family remains (A,B). The note, file, license and provider checks stay as they are.

## Why
`check-font-delivery.ts` captures `var(--font-body)` as a family name and splits declarations on commas without reading functions, so a correct mockup that sets fonts through custom properties halts with `FONT_NOTE_STALE` (#265).

## Done-criteria
1. Each recorded generated variant that sets fonts through custom properties passes with its delivery note.
2. A family reached through `var()` with a nested fallback, and one set by an inline style override, pass when delivered.
3. A non-generic family in any declaration of a custom property in the file, absent from the delivery note, halts with `FONT_NOTE_STALE` naming it, even when another declaration of the same property is the one in effect.
4. A `var()` naming an undeclared custom property with a delivered fallback passes. The same reference with no fallback halts with its own code naming the property, and that code reaches the finalize and publish halt instructions with its diagnostic intact (A,B).
5. A file with only generic families, or no font declarations, still passes, and a missing local font file still fails as today.
