# Brief: component-loader

## What
One component loader serves the checks that read component Props. It reads by the component map entry's state and resolves from an explicit component root that its caller passes. An entry with no separate file (inline or needs-creation) causes no file read, while a `matched` entry with an empty, directory or missing file is a named finding.

## Why
`check-candidate-bindings.js` joins an empty `astroComponent` to the map folder, `existsSync` passes on the folder, and `readFileSync` crashes with EISDIR, so Gate 12 cannot run on a component map the producer wrote correctly (#276). The same read is copied in the extracted-entries check.

## Done-criteria
1. Gate 12 runs to its verdict on a real producer component map whose unbuilt entries carry `astroComponent: ""`, and reads no file for them.
2. An inline component with no separate file passes.
3. A `matched` entry whose `astroComponent` is empty, names a directory, or names a missing file gives a named finding naming the entry, never a crash.
4. Gate 12 and the extracted-entries check load Props through the same loader. Gate 12 resolves a `matched` entry, flat or category-relative, under the component root its caller binds (`src/components`, or `src/offers/<slug>/components` for an offer build), and a `matched` entry with no bound root is a named finding (A,B).
