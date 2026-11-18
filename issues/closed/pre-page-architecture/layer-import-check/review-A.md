# review-A: layer-import-check

Base: `def6a2465a33cdb69451fb8209fbc2a269073b07` · Reviewed head: `00e3e8fbaf0cc1f63bd26988c6f4f5267413172b`

Diff: `css-checks.js` (+60/−4) and new `test/css-layer-imports.test.ts` (+83).

## Verdict: nits

## Criterion judgment

- C1 (layered-only sheets pass, nesting included): T1 asserts `ok===true` for a
  `layer(components)`-imported sheet plus its plain `@import "./deep.css"` child —
  the exact #647 shape. Green on head (`check-css-layer-imports-green` log).
- C2 (also-reached-unlayered fails naming the file): T2 asserts `ok===false` and a
  `files` entry on `src/styles/variant.css`. Deliberate-break red recorded
  (`check-css-layer-imports-red-T23`); the upgrade + subtree propagation is present.
- C3 (unlayered rule in entry still fails): T3 asserts `ok===false` on `app.css`.
  Same recorded break run.

All proofs ran through the `plan.md`-named command; test file committed (77c1e761f4)
before product code and unchanged since — the green run on 00e3e8fbaf is current.
`akrogon verify` on the committed head: green.

## Findings

### Nits

- **N1 — O(n) membership check per import edge.** `cssFiles.includes(target)` scans
  the walked array once per `@import`; a `new Set(cssFiles)` would make it O(1).
  Deferred: real projects have a handful of stylesheets; no measurable consequence
  today. Promotes to a Fix only if a real project profile shows the walk dominant.
- **N2 — T1's fixture orders `@import` after a selector inside variant.css.**
  Real CSS requires `@import` before other rules; the checker does not care and the
  criterion still proves nesting. Reordering the fixture lines would read more
  honestly; no behavioral consequence today.

### Fixes

None.

## Notes

- No `AREA.md` in the diff. One documented-behavior check:
  `libraries/tailwind-integration.md:9` + `CSS Safety` section already teach the
  layered-import contract this check now enforces; no claim in the diff or docs is
  stale. No documented behavior otherwise changed.
- Plan decisions D1–D5 reviewed against the diff: entry-set semantics, edge
  marking, skip-layered scan, `.css`-only specifier filter, no package.json script
  — all match. Report accurately records runs, counts (no grants used), and the
  deliberate breaks.
