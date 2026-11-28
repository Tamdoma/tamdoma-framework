# Review A — custom-and-status-page-data

Base `8333709851` (AKROGON_BASE); reviewed head `df7defe67`
(tree `808214ea`, byte-identical to verified head `bb186d5873` — the two
later commits are empty citation carriers).

## Evidence

- `akrogon verify` green: run `b1b11165-65ec-4113-a3a1-27552a55f86d` on
  `bb186d5873`; earlier run `186dbaf4` red on `skills:typecheck`
  (`linkText` literal) — repaired in `bb186d5873`, verify re-run green.
- Criterion proofs (all through `akrogon run-check`, logs under
  `implementation/`): `page-snapshot` 25/25 green
  (`check-page-snapshot-1795552083793-2010691.log`), `status-selftest`
  green, `family-suite` 60 fixture PASS + 28 unit tests green.
- Test-Change trailers cover every changed test path (10 of 16 listed
  paths; the 8 writer `.md` files and `buffalo-pages.test.ts` itself are
  additions, which need no citation).
- No `AREA.md` in the diff.

## Verdict: nits

No finding meets the Fix bar. Every criterion maps to a passing test:
custom derived pages write `data.sections[<consumer id>]` with per-line
parity + `normalizePage` identity; locked misfits at `contact.md:32` /
`homepage.md:33` reproduce with file/line/section; N:1 slice +
`N1_SOURCE_UNRESOLVED`; secondary `{meta, content}` verbatim; status
fixed binding `{meta, hero, block, home, homeHref}` incl. `/contact` on
form-error, `STATUS_META_MISSING`/`STATUS_ROUTE_UNMAPPED`/`ORPHAN_CONTENT`;
shared `status-kind.js` imported by both the generator (self-test green)
and the extractor; `generate-status-pages.mjs` still seeds `STATUS_COPY`
for `/404` and offer `thank_you_path` routes. `harrison.json` golden
regeneration is justified by the contract
(`section-shape-contract.ts` client-gallery `photos[].src/alt/width/
height/candidates`, L369–389) and brief K2 — the old golden contradicted
the declared fields. Docs review: no doc page describes the scripted
derivation; `content-extraction.md` covers the agent path and stays
consistent; script docstrings updated.

## Nits

- N1 — `deriveSecondaryPage` writes `{content: ''}` for an empty writer
  body: no blank check (template path has `isBlank` halts). Deferred:
  only a body-less legal page triggers it; real writer pages carry copy.
  Promotes to Fix if a legal unit lands content in no field by design.
- N2 — `deriveStatusPage` writes `block {body}` without `heading` when a
  second section has none; live `StatusPanel` renders `data.block?.heading`
  empty. Design halts only for hero heading + onward link, so tolerant by
  the letter; promotes to Fix if a status writer page ships a headingless
  second section.
- N3 — `claimableText` folds unbound H3+ into scalar props for templates
  too (page-kind-blind). Needed for about-story's `blocks` structure;
  changes a template page with an unbound H3 in a scalar-bound section
  from `ORPHAN_CONTENT` halt to silent fold. Goldens confirm no Buffalo
  template page hits it; a future one would fold instead of halting.
- N4 — `buffalo-snapshot/README.md` lists the two new custom misfits
  under the sibling's "Locked misfits (plan D6)" heading — pointer
  drift, no behavioral consequence.

## Open questions (none blocking)

- Secondary `pageType: 'CUSTOM'` matches live `privacy.json`; live
  `terms.json` lacks the key. Consistent-with-most-live choice recorded
  in `report.md` deviation 6; the spine leaf (`page-data-spine-rerecord`)
  owns the reader contract.
