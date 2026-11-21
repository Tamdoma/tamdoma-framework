# Implementation report: shown-rule-one-definition

Base: `15cadc6011d0701328641e2eaed69ef6b68426ec` (refreshed from `3949cb7d30` after the opening rebase; no conflicts, none of the changed surfaces moved).
Committed head: `d9ac400a75` — `verify leaf d9ac400a75eac415acaec65260233ae302dcc840: green`.

## Changes

- `46e16776d2` (planning pass, carried in) — test commit: `ref-list-or-prose{,-wrong-source,-literal,-outside}` fixtures, 5 `section-required-fields` renames to `pass-*-blank-exempt`, `fail-custom-shown-heading-only`, 5 `extract-template-family` fixtures, two new describes in `heading-only-extraction.test.ts`.
- `49cd951cf0` (U1) — `blankShownCovered` + `normText`/`scalarLeaves` in `_shared/libraries/binding-resolution/index.js`; one exported predicate, gate (render-claim) and evidence (`propTexts ∩ bodyTexts`) forms.
- `cd049a737d` (U2) — `synthesize` returns `claimedByProp` (inverted `matched`); findings loop drops `blank-shown` when `blankShownCovered` holds with `props` from the composition binding and `sourceHeadings: null` (derived from writer units).
- `61b52ee2a9` (U3) — `shownFieldErrors`/`requiredSectionFieldErrors`/`propsOnlyFieldErrors` take optional `evidence`; `extract-template-family` builds `sourceHeadings`/`bodyTexts` from `parsed` and threads evidence into `checkRequiredFields`; Step 3c and kit §G state the rule.
- `d9ac400a75` — test-declared `requiredSectionFieldErrors` signature widened for the optional evidence arg (typecheck fix; `Test-Change:` trailer).

## Worker returns (folded in)

- U1 `8ab087cd0` — `check u1-smoke: 0`; predicate exported; render accepts Map or object, units inventory or array.
- U2 `e5bba0468f` — `check u2-entries: 0` (41/41 fixtures); import path corrected to `../../_shared/...` (brief typo).
- U3 `63bd33746d` — `check u3-section: 0`, `check u3-extract: 0`, `check u3-heading-only: 0` (11/11).

## Commands and proofs

- `check pick-u2: 0` — `bun run test:check-extracted-entries` on `cd049a737d` (after U2 pick). Log: `implementation/check-pick-u2-1795244069083-71822.log`. [DC1]
- `check pick-u3: 0` — `test:section-required-fields` + `test:extract-template-family` + `heading-only-extraction.test.ts` on `61b52ee2a9`. Log: `implementation/check-pick-u3-1795244083138-76842.log`. [DC1, DC2]
- `check replays: 0` — `writer-proof.test.ts`, `composition-spine.test.ts`, `internal-gate-function.test.ts` on `61b52ee2a9` (147 pass). Log: `implementation/check-replays-1795244094300-84631.log`. [DC3]
- `verify leaf ...: red` on `61b52ee2a9` — `hooks:typecheck` failed: declared test signature missed the evidence param. Cause in leaf diff (test commit's declared type); repaired by `d9ac400a75`. Log: `implementation/check-cheap-1795244126552-87429.log`.
- `verify leaf d9ac400a75: green` — final receipt. [DC1–DC4]
- DC4 — doc rule statements in `content-extraction.md` Step 3c and `kit/contracts.md` §G, verified by `git diff` and the green verify.

## Known limitations

- `bodyTexts` excludes only `#{1,6}` headings and `---` rules; other markdown structure lines (e.g. raw HTML comments) can join the body string — the includes-match absorbs this; flagged if a fixture ever trips on it.
- The evidence-heading list for the gate's `sourceHeadings:null` derive path uses `level<=2`; entry-inventory units carry no `level`, so callers must pass real writer units (the entry checker does).
- The `wrong-source`/`wrong-heading` writer-evidence tests held their expected fail on main for the wrong reason (no exemption yet); deliberate-break notes live in plan.md `## Red evidence`.

## Unverified criteria

None.

## check.fix pass (2026-11-21)

- Refresh: prior base `15cadc6011d0701328641e2eaed69ef6b68426ec`, new base `1fb08dce994cbf0ca4dfcd1589a7a1f17b06883e`; prior head `2f172a633e`, rebased head `f01426d5a1bd501f52c99c28e28e9738504e5b28`; no conflicts (new main's changed files do not intersect the leaf's).
- B `Handed to A` item F4 repaired: new fixture dir `ref-list-or-prose-body` (commit `f01426d5a1`) adds the DC1 list-member case (`page-list.json`: blank shown `body`, `items` claiming the source's list units → pass) and the all-blank entry (`page-all-blank.json` → `blank-shown heading`/`body`/`items`, `expectCount:3`).
- Red-before evidence: `check fix-bf4-base-red: 1` — `env CHECK_EXTRACTED_FIXTURE_ROOT=/tmp/only-body bun .claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts` on base `15cadc6011` fails `ref-list-or-prose-body` run 1 with `plumbing types blank-shown body dev-extract-batch`. Log: `implementation/check-fix-bf4-base-red-1795245148577-589257.log`.
- Green-after: `check fix-bf4-head: 0` — full `bun run test:check-extracted-entries` on `f01426d5a1` (42 fixture dirs). Log: `implementation/check-fix-bf4-head-1795245165520-591496.log`.
- `verify leaf f01426d5a1: green`.
- B-side repairs (slots B F1–F3 and A F1 fix) are recorded in `review-B.md`; no other `Handed to A` items, no operator actions.

## check.fix pass 2 (2026-11-21)

- Refresh: prior base `1fb08dce99`, new base `008cc396383522df9389de72bd87e676183e1326`; prior head `f731a4a2c0`, rebased head `4900ee6c47dd746e00474adb7b929ee3d3652ee8`; clean rebase, no overlap with leaf surfaces.
- B F4 paired proof repaired (`4900ee6c47`): `ref-list-or-prose-body` now holds one `types` binding exercised by three runs — `page-prose.json` (prose member: blank shown `items` exempted by the rendered `body`, expects `unbound-unit types#list-1`/`list-2`), `page-list.json` (split-list member: blank shown `body` exempted by `items` claiming the source list units, extractor-real `{title, description}` splits and `blocks`), `page-all-blank.json` (3 named `blank-shown` findings).
- Red-before evidence: `check fix-bf4b-base-red: 1` on base `1fb08dce99` — prose member fails `plumbing types blank-shown items dev-extract-batch` (list member base-red recorded earlier at `check-fix-bf4-base-red-1795245148577-589257.log`). Log: `implementation/check-fix-bf4b-base-red-1795245680927-1073815.log`.
- Green-after: `check fix-bf4b-head: 0` — full `bun run test:check-extracted-entries` on `4900ee6c47` (42 dirs). Log: `implementation/check-fix-bf4b-head-1795245706661-1112925.log`.
- `verify leaf 4900ee6c47: green`.
