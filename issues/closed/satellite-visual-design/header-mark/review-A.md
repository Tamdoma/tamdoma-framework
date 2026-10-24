# Review A: header-mark

Base: `a66a2ff9ec711419565eec9f9e3231fe7c995a12`
Reviewed head: `364f95b4a` (leaf commits `c7a3be865` tests, `8ca2d9d62` U1,
`05b98bdf1` U2 freeze, `89824c1af` U3, `364f95b4a` citation-only).

## Scope reviewed

Whole initial diff `a66a2ff9e..364f95b4a` against plan.md decisions D1–D11,
design done-criteria 1–5, report.md evidence, and live contracts
(`favicon-assign.ts` signatures, `commitFavicon.distDir`, `prepareSite`
ordering, frozen-bundle boundaries).

## Decision-by-decision check

- D1 (brand = mark + name once, no logo img): `render-page.ts:221-223` emits
  `<img class="site-mark" src={ctx.assets.favicon}>` in the shared `brand`
  string used by all three header branches; 404 path uses the same module.
  Matches.
- D2 (`SiteAssets` minus `logo`, `favicon: string`, unconditional icon
  link): context.ts and head emission match; `assets.logo` gone from all
  producers (`site-dist.ts` both branches, check-colour-allowlist, test
  literals).
- D3 (`../favicon.png` prepare path): site-dist.ts prepare branch sets it;
  PNG lands one level up in `06-images/` via `commitFavicon` with
  `distDir: 06-images`, so the relative reference resolves from
  `preview/<slug>.html`. Matches; survives `preview/` rm+mkdir.
- D4 (host-side commit by prepare caller, bundle contract unchanged):
  `render-bundle-entry` untouched; no sharp/fontkitten import in the
  bundle path; `closure.json` sealed with no favicon drawing deps. Matches.
- D5 (gate ordering): `planFavicons` runs after `ensureNetworkAssignments`,
  before folder/request writes, `favicon_reassign: []`; per-site
  verify-before-prepare (drift halt precedes writes), commit-after-prepare
  (tokens.yaml exists by then; `07-build/` exists from `prepareSite`'s own
  mkdir); verify+commit gated on `plan.rendererVersion === RENDERER_VERSION`
  so old pinned bundles get no PNG for an unreferenced file. `written`
  gains the PNG plus first-time record path. Matches.
- D6 (dist `logo.<hash>.svg` dropped, `06-images/logo.svg` kept): diff
  removes only the `copyHashedAsset("logo")` call; BOOTSTRAP_SVGS untouched;
  run-render-sites asserts no `logo.*.svg` in dist/assets. Matches.
- D7 (`.site-logo`→`.site-mark`, same rules): styles.ts identical values.
- D8 (1.9.2 freeze, upgrade-note sealed): `RENDERER_VERSION` +
  `modules.json` = 1.9.2; `upgrade-note.md` present in the sealed version
  dir and listed in `closure.json` (sha `4739d5ce…`) — freeze seals all
  files the dir holds. Matches.
- D9 (serial-solo, wave order): single commits per wave in order U1→U2→U3.
- D10/D11 (inventory + captures in report): both present in
  `implementation/report.md`; captures under `implementation/c4-captures/`
  show mark+name on light (site-1, `theme_mode: both` renders light surface)
  and dark (sites 2-4) surfaces at 360 and 1440.

## Criterion vs test coverage

- C1: favicon-e2e asserts `site-mark` + no `site-logo` on every dist page,
  PNG bytes == record redraw; preview block asserts icon link +
  `src="../favicon.png"` + `06-images/favicon.png` sha == record. Real
  boundary (frozen bundle in a child process). Covers.
- C2: `expectPrepared` asserts record + PNG sha after gate; fav-e2e
  fav-photo asserts sha equality before and after render. Covers.
- C3: inventory in report + run-render-sites file-absence assertion.
  Covers.
- C4: viewport-fit `.site-mark` heights at both widths per header variant +
  real captures. Covers (one limitation noted below).
- C5: `test:renderer-expectations` PASS on all shipped versions incl. 1.9.2
  and "current source reproduces frozen 1.9.2" on the head. Covers.

## Checks / evidence

- `akrogon verify` on head: `verify leaf 89824c1af…: green`
  (`check-cheap-1792617957606-2962177.log`). The citation-only commit after
  it changes no code.
- Every `Test-Change:` trailer required by `src/test-files.ts` paths is
  present on the last commit touching each path, verified via
  `git log --format=%(trailers)` — including the trailer-only commit for
  the new expectations fixture.
- Re-read `verifyFaviconRecord`/`commitFavicon`: fresh-plan sites return
  `verified=null` then write record+PNG; recorded sites redraw-and-verify
  then rewrite identical bytes; recordless sites with no entry return null.
  All three states reachable in the gate are handled.
- AREA.md: none in the diff. Doc surfaces changed (`photo-gate.md`,
  `upgrade-note.md`) match the shipped behavior; SKILL.md statements about
  header chrome and favicon record authority remain accurate.

## Findings

### Nits

- N1: `subroutines/phases/photo-gate.md` says the gate "plans the network's
  favicon marks before any write" — literally the variant-assignment
  pre-pass writes first; the same bullet means before the gate's own
  folder/preview writes, and the code comment says that explicitly.
  Deferred: no consumer reads the doc as an ordering contract and no
  correctness consequence exists today. Promotes to a Fix if a later change
  makes `planFavicons` depend on pre-pass output while the doc still
  implies the opposite order.

## Verdict

nits — no Fix found; every done-criterion has green planned proof on the
reviewed head.
