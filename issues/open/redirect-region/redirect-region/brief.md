# Brief: redirect-region

## What

`emit-map.ts` `emitRedirects` writes the approved rules into a marked region of `public/_redirects` (`# tamdoma:redirects:begin` to `# tamdoma:redirects:end`, placed above the first non-comment rule) and keeps every other line byte-exact. `verify-redirect-continuity.ts` judges map parity and 301-only on region lines, judges duplicates, chains and loops on paths that contain a region line using Cloudflare first-match, and counts the whole file against the rule budget.

## Why

Seed #675. `emitRedirects` overwrites the whole file with the map's rules, so a fix pass on an existing site would delete every hand-written redirect, including backlink targets and splats. The verifier also claims the whole file (`verify-redirect-continuity.ts` fails any rule the map did not emit and any non-301), so keeping the client's lines today fails verification.

## Done-criteria

1. Emitting into a `_redirects` that holds comments, a `200` rewrite, a splat, a `302` and a conditional four-field rule leaves each of those lines byte-identical, and the region sits above the first non-comment rule (#675).
2. A second emission of the same approved map changes no byte of the file.
3. A file with no `_redirects` or an empty one ends up holding the region only.
4. A foreign line equal in source, target and status `301` to a region rule passes the verifier and is not reported as a duplicate, as in #675's file (lines 138-139).
5. A foreign line with the same exact source as a region rule and a different target or status makes emission exit non-zero before writing, naming both lines and `redirect-map-review`, and the file is unchanged.
6. The verifier passes a file whose foreign lines hold a `302`, a `200` rewrite, a line that does not parse as a three-field rule, a non-canonical source, and a chain or duplicate between foreign lines only. (A,D,E)
7. The verifier reports a chain or loop that runs through a region line in either direction, including a region target matched by a foreign splat or placeholder rule, and does not report a region rule followed by a foreign `200` rewrite of its target.
8. A file whose total static rules exceed 2,000 or dynamic rules exceed 100 fails the verifier even when the region alone is within both bounds.
9. The emitter and the verifier refuse a file with an unclosed or repeated region marker, naming the line. (C)
