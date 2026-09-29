# Chart: redirect crawl input

## Destination
The redirect-continuity extension dispatches every phase on a fresh workspace without any pre-existing output file, and a regression test keeps it that way.

## Forks taken
- [Fix scope](forks/fix-scope.md): every redirect-continuity step whose required input is its own output.
- [Destination mechanism](forks/destination-mechanism.md): new `path_class: write-destination` routes through forward-path validation.
- [Class check](forks/class-check.md): fresh-workspace regression test over all 5 redirect-continuity phase handoffs.
- [Proof level](forks/proof-level.md): real `pretool-skill` run on all 5 fresh handoffs plus a still-refused missing input; no crawl.

## Open forks
None.

## Fog
None.

## Off route
- Missing `target_url` in extension.yaml: operator-supplied by design (`extension.md:5`).

Handed off 2026-09-29
