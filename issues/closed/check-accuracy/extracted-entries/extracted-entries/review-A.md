# Review A — extracted-entries (#288)

Base: `9b83da420` (merge-base with origin/main). Reviewed head: `7004dbf19`.

## Evidence

- `check fixtures-r3: 0` — `implementation/check-fixtures-r3-1792282144196-2565811.log` (21/21 cases pass, all 7 `landing-full` runs).
- `check regressions: 0` — `implementation/check-regressions-1792282101607-2556107.log` (3/3 on the stage-6 recording).
- `verify leaf 7004dbf19eea11599b96a7b4fb2123415a50f880: green` — `implementation/check-cheap-1792282181755-2570351.log`.
- Spot-verified live against the fixture root: happy run exit 0 empty stdout; each defect run emits only its own finding (`unbound-unit problem#paragraph-6`, `unresolved-ref links[1].href=/privcy-policy/` + link-2 unbound, `blank-shown consentLabel`, `props-misfit ctaHref` + `unresolved-ref ctaHref=[object Object]`, `unresolved-ref images[0].url=…missing.png`, `missing-unit data/privacy-policy.json`); without `--secondary` the INVALID_INPUT halt still fires.
- Docs: `coverage.md` Step 4's new `--secondary` line matches live usage (`page-assembly.md:134`, `whole-skill-default.md:379`, `compute-batch-assignments.md:60` all pass a `secondary_pages.pages` unit-ID list; `check-extracted-entries.js` header documents the same). No AREA.md in the diff; no other doc names the check's flags.
- Trailer check: `f42727117` carries a valid `Test-Change:` line; `7004dbf19` changes no path-ruled test file.

## Findings

### Fix F1 — `checkLeafTargets` gives the media verdict to undeclared non-media leaves

`check-extracted-entries.js` `checkLeafTargets` (head ~:593-620) diverges from the mirrored `checkBinding` literal-target rule (candidate-binding.js:898-920):

1. `MEDIA_LEAF` includes `url`; `checkBinding`'s `MEDIA_PROP` (candidate-binding.js:145) does not. A route-valued `url` leaf under an array item is therefore judged by media semantics (`/.spec/` or `/public/` + existence) instead of the route verdict.
2. The catchall branch checks any `/`-prefixed undeclared leaf with `leafMediaResolves`; `checkBinding` checks non-media literal values with `targetVerdict` after a `looksLikeRef` gate (route semantics).

Realistic source: a custom section's data file with a route in a `url`-named leaf under an array — `component-build.md:110` documents props/fields named `url` carrying routes. Live reproduction on the reviewed head: adding `cards: [{title: 'Go', url: '/landing/'}]` to the fixture's `hero` entry makes the happy run emit `landing hero unresolved-ref cards[0].url=/landing/` (route exists in `pageArg.routes`; the data is correct). Consequence today: a correct extraction fails coverage and `src/data/_approved/` is never saved — the system rule "correct producer output passes" and criterion 4's no-false-`unresolved-ref` intent.

Direction (not prescriptive): mirror checkBinding — media-prefix values (`/.spec/`, `/public/`) get the media verdict; other `looksLikeRef` values get the target verdict — so `/landing/` passes under `url` while `/public/photos/missing.png` still fails there.

### Nits

- N1: `routeForWriterFile` maps `.md` hrefs by basename only; two writer files with the same basename in different folders collide (first wins). Deferred: no writer manifest in the corpus has same-basename pages; promotion evidence is a real writer manifest with colliding basenames.
- N2: `checkSecondaryUnit` never checks `meta` (contract carries `meta.title`; only `content` is verified). Deferred: `md()` rendering needs only `content`; promotion evidence is a page-assembly path that consumes `meta` beyond the title lookup.
- N3: `--data` single-file mode makes every secondary unit read the same file. Deferred: single-file mode is a diagnostic path for one-unit runs; promotion evidence is a real multi-secondary dispatch with `--data <file>`.

## Verdict

`fix` — F1 is a wrong-verdict defect against the mirrored contract with a live false-positive reproduction.
