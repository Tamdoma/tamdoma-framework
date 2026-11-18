# Brief: layer-import-check

## What

Check 19 (`checkCascadeLayerDiscipline`) follows `@import "<file>" layer(<name>)` from the Tailwind entry stylesheet, nested imports included. A stylesheet reached only through layered imports counts as layered. A stylesheet also reached by an unlayered import still fails.

## Why

Seed #647. Check 19 scans each `src/styles/*.css` file alone, so a variant sheet the kit imports with `layer(components)` fails, while Check 23 and `motion-mount-guide.md` require those selectors.

## Done-criteria

1. A stylesheet imported from the entry only as `@import "./variant.css" layer(components);` passes Check 19, and so does a sheet reached only through that layered sheet's own import (B).
2. The same stylesheet also imported once without `layer(...)` fails Check 19 naming the file.
3. An unlayered global rule in the entry stylesheet still fails Check 19.
