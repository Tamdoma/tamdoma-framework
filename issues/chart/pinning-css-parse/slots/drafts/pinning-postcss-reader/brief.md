# Brief: pinning-postcss-reader

## What

The satellite site-package pinning check reads CSS with the installed postcss parser instead of a regex. Comments and strings no longer leak into selectors or declarations. Selector lists split correctly, including commas inside `:is()`. Rules inside `@media` are read. CSS that cannot be parsed fails the check with a violation naming its source. What counts as pinned does not change.

## Why

On network apollo-house-nyc-2026-q4, the site-3 homepage design failed `SITE_PACKAGE_PINNING` although its header was sticky. A comment containing a comma before the header rule became part of the selector (Tamdoma/tamdoma-framework#552). The same regex also lets a comment flip a static or sticky verdict the other way.

## Done-criteria

1. A sticky header rule preceded by a comment, with or without a comma, passes a sticky spec, and the same stylesheet fails a static spec.
2. A header whose only sticky declaration is commented out fails a sticky spec and passes a static spec.
3. Selector lists with comments, including comments with no surrounding space, and commas inside `:is()` are split correctly. Rules inside `@media` are inspected, and `POSITION: STICKY` counts. Selectors the existing matcher accepts are matched against the header, and a header with no matching sticky or fixed declaration fails a sticky spec.
4. When pinning is declared and the check is reached, an unparseable stylesheet or chrome style block fails with one `SITE_PACKAGE_PINNING` violation per failed source, naming it and the parse error position, and no sticky or static verdict is given.
5. The framework site-package fixtures that pass check-site-design on the base still pass, and no file in the frozen renderer prepare path or any frozen bundle is edited.
