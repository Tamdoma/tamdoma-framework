# Review A: withdrawn-link-halt

- Base: `654ed8b6a2` (AKROGON_BASE); reviewed head: `5b1bfc3c7` on branch `withdrawn-link-halt`.
- Diff reviewed: `git diff 654ed8b6a2..HEAD` — `verify-network.ts` (+114/-5), `verify-network.test.ts` (+375), `runbook.md` (+2). One `Test-Change:` trailer on the test commit `e4de11491`, cites the planning describe (source: this leaf's planned criteria), valid format and content.
- Evidence: `check withdrawn-tests: 0` (6 new tests green on head), `check verify-network-suite: 0` (150 pass) — logs under `implementation/check-verify-network-suite-*.log`; `akrogon verify` green on `5b1bfc3c7` per implementation/report.md.

## Judgment against the brief

- **c1**: `WITHDRAWN_DILUTOR_LINK` halts when `buckets.size === 0` after `applyDilutorResolutions`+`updateFindings`, names URL/site/pages/remedy; `deployed` from `deployedSiteIds` picks `publish cadence` vs `run predeploy-dilutor-swap.ts <network_id> <url>`. Peers read via manifest+`readBodyFile` only; peer hit halts even with `sites.length === 0` (no `sites.length` gate, unlike overlap — matches the brief's "every configured site"). Manifest-row-only citation is not a hit (T1 asserts). Peer artifacts untouched (T1 asserts bytes + absent `briefs/`). ✓
- **c2**: coverage set is populated only at emitted-item sites: stale covers `idea.slugs ?? swapSources` for clean non-empty lists; swap_pending covers emitted (slug, replace_url) rows for non-withdrawn replacements. Group-level for stale, emitted-row for swap, per design. ✓
- **c3**: rejected outcome skips the pending loop entirely — no emission, no coverage. Traced; T4 proves the halt. ✓
- **c4**: empty list, any-withdrawn candidate, and withdrawn selected replacement (pending valid choice and applied outcome) all suppressed; unrelated repairs unaffected; residual hits halt after settlement (T5 two-run). ✓
- **c5**: coverage keys are (site, slug, url), never URL-level. Sibling outside `slugs` stays uncovered → halt (T6 two-run; deliberate break at planning proved the site-level exemption turns T6 red). ✓
- **c6**: `dilutor_withdrawn:` rows written to verify.log every run (mirrors `dilutor_overlap:`); halt only after `addCopyRepairs`/`buckets.size === 0`, same order as `DILUTOR_SITE_OVERLAP`; empty withdrawn set → no rows, no behavior change (AC7.1 untouched, suite green). ✓
- Design exclusions respected: no swap-selector change, no peer writes, no new files; `applyDilutorResolutions` untouched per D8.

## Docs

`write-satellite-content` SKILL.md/quickref/repair-links/dilutor-choice docs enumerate repair shapes and consumer semantics — suppression emits fewer units of an unchanged shape, so nothing doc-coupled went stale. `runbook.md` gained the correct halt line. No `AREA.md` touched; index pointers unaffected.

## Findings

None blocking. One Nit, informational only:

- **Nit** — a ledger peer absent from `config.sites` never joins `deployed` (deployedSiteIds iterates config), so its halt remedy reads `predeploy-dilutor-swap.ts` rather than cadence. Consequence today: wording on a row for a site the network no longer operates; the opener is network-scoped so the named remedy remains the right lane. Evidence to promote: a real network ledger holding a deployed site removed from config.

Verdict: `ready`.
