# Review A: mockup-dependency-kinds

Base `96edc7a12`, reviewed head `477f170aa` (2 commits: `50c464c02` tests,
`477f170aa` fix). Debate off (`debate: no`), so no position artifacts.

## Scope checked

Diff `96edc7a12..HEAD`: `mockup-dependencies.ts` (classification),
`mockup-import.ts` (comment), `selection-import.test.ts` (planned cases).
Consumers re-inspected: `select-mockup.ts:405`, `mockup-import.ts:46,53`,
`active-set.ts:170`, `check-refine-freshness.ts:102`,
`check-review-evidence.ts:157`, `stage-publish-set.ts:117` — all consume the
resource closure only; navigation exclusion is the intended semantics.

Classification verified by probe (`mapMockupReferences` on `.html` strings):
`<a>`/`<base>` href, `form` action, `link` with pure page-relation rel
(`canonical`, `next`) skipped; bare `<link href>`, `rel="stylesheet"`,
`rel="icon"`, `rel="me"` collected; `src`/`srcset`/`poster`/`url()` collected;
commented-out and script-string `<a href>` skipped (same directions as pre-fix
or the spec intent).

## Evidence

- `check selection-import: 0` — log
  `implementation/check-selection-import-1792269623336-4001709.log` (9 pass, on
  `477f170aa`, current run after the latest test change).
- `akrogon verify`: `verify leaf 477f170aa…: green`
  (`check-cheap-1792269657517-4003484.log`).
- `tsc -p tsconfig.hooks.json`: 0 errors.
- `Test-Change:` trailer present on `50c464c02`, accurate (added cases; no
  existing expectation changed).
- Criterion tests shown red pre-fix as planned (log
  `check-selection-import-1792269528987-3943298.log`).

## Doc check

`mockup-import.ts` header and `mockup-dependencies.ts` comments updated.
No `AREA.md` in the diff. Skill/docs pages name no dependency-set contract:
no documented behavior changed.

## Findings

No Fix.

- N1 — `<` inside a quoted attribute value preceding the reference forges the
  enclosing-tag name: `<link title="<a" rel="stylesheet" href="x.css">` drops
  the stylesheet from the dependency set (probe above), so import would ship a
  snapshot missing `x.css` instead of refusing. Deferred: needs a contrived
  attribute value (`<` inside quotes is legal but rare in real mockup HTML) and
  the failure is a dropped dep of an ill-formed file, not a wrong pass of a
  real one. Promote to Fix if a real generator/template is shown emitting it.
  Hardening path: tag-aware scan from the tag start (quote-aware), or use the
  already-installed `node-html-parser` for attribute positions.

- N2 — `link` rels outside `PAGE_RELATIONS` that are still page relations in
  HTML (`me`, `privacy-policy`, `shortlink`, `glossary`, `section`, …) stay
  dependencies and would be demanded as files. Deferred: matches pre-fix
  behavior (no regression), brief names only canonical/alternate/page links,
  and refusing on an unknown rel is the safe direction. Promote to Fix if a
  real mockup carries one.

## Verdict

nits
