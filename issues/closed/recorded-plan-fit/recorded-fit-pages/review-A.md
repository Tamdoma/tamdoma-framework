# Review A — recorded-fit-pages

Base `eaa9450f89`, reviewed head `5b359aa7a` (2 commits:
`85ac9bd10` red tests, `5b359aa7a` implementation + restages).

## Scope checked

Whole initial diff: `site-draws.ts` new exports
(`dilutorDigestCount`, `isPlanRecorded`, `recordedFitSites`,
`fitPageSelection`), `dilutor-fit.ts` boundFitInput swap, `topic-facts.ts` and
`dilutor-contract.ts` header lines, `network-plan.ts` gate, `build-pools.ts`
parityGate swap, `dilutor-opener.ts` loadSwapContext rewiring, the new
criterion file, and all six restaged test/harness files.

## Judgments

- Design verbatim bindings hold: marker = any `network-plan`+`completed`
  entry (not last — 3c covers the failed-replan tail); recorded pages are
  exactly `sitemap.pages` in config order, `appended: []`; counts digest
  `sitemap.seed` over the config range through the same formula
  `dilutorDigestCount` the draw path now shares (byte-identical draw counts).
- HALT wraps `ArtifactLoadStop` naming site + file (3a/3a2 red-verified by
  sabotage at planning); non-stop errors propagate.
- `network-plan` gate: no second draw on the fresh path
  (`preview.sites` when unplanned); `checkDrift` untouched; `pagesHash`
  fields unchanged.
- `loadSwapContext` now asserts `pagesHash(selection.sites)` — extra
  `SiteDrawResult` fields are inert under `pagesHash`'s
  `{site_id, slug, display_title, page_kind}` projection.
- Consumers: the five named surfaces are the complete call surface
  (grep-verified: `boundFitInput`, `parityGate`, `loadSwapContext`,
  `network-plan` gate; `live-replay` seeds pre-plan only; update-replay's
  second `network-plan` is an update run and skips the gate).
- Proof mapping matches plan.md: criterion file ran through run-check red
  (`check recorded-fit-pages-tests: 1 …-1793655466572`) and green
  (`check recorded-fit-pages-tests: 0 …-1793655854298`), 9/9; restaged suites
  276/276 green; `akrogon verify` green on head; fixture chain PASS
  including RUN 2 determinism (327 files, 0 mismatches) — the strongest
  evidence the recorded branch reproduces exactly the written sitemaps.
- Test-Change trailers present for every changed test-path file
  (predeploy, rebalance, network-plan.test, run-fixture-network.test in the
  test commit; verify-network, e2e-runner, run-fixture-network in the impl
  commit), each citing plan D9.
- Three restage surfaces beyond plan's D9 list are recorded in
  `## Implementation notes` with the mechanism and the decision they refine —
  the allowed channel; no locked decision changed.
- Docs: no `AREA.md`/doc page describes the fit binding; script headers were
  updated in the diff. No documented behavior left stale.

## Nits

- N1 `implementation/report.md` names head `696a95a20`; the committed head
  is `5b359aa7a` — a trailer-only amend, identical tree, so the verify
  receipt stands. Cosmetic staleness; deferred.
- N2 The recorded-sitemap halt string duplicates the stop code and file
  path (`HALT: SITEMAP_MISSING: site-2 <path>: SITEMAP_MISSING: file=<path>
  field=: file is absent`) because `stop.message` already carries
  `code: file=…`. Names site + file as required; the doubled tokens are
  cosmetic. Deferred — a cleaner `stop.field`/`detail` join would drop the
  duplication but no consumer parses it.

## Verdict

nits — no Fixes: every binding checks against the design's verbatim rules,
all criteria have green evidence on head, and no defect with a concrete
consequence today was found.
