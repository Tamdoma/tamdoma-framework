# review-A — chain-evidence-capture

- Base: `40123045e` (origin/main at implement start)
- Reviewed head: `73afc597a`
- Verdict: **nits**

## Scope reviewed

Diff `40123045e..HEAD`: audit-core collectors, `chain-evidence.ts` input/key module, `run-fixture-network.ts` `withChainRunRoot` extraction + exports, `capture-chain-evidence.ts` + `chain-evidence:capture` script entry, the committed `audit-evidence/` set (12 files + manifest), three committed test files, doc lines, and the A-side corrections (site_ids order, v2 mkdir, tsc annotations).

## Judgments

- D1 collectors are verbatim delegations: `collectLighthouseEvidence` → `runLighthouse`, `collectContrastEvidence` → `expectedContrastPages` + `loadContrastPages(..., undefined)`, `collectExiftoolEvidence` → shared `readExifEntries` also used by `exifMetadataKeysForImage`. Live path behavior unchanged; `u1-audit-test` green supports criterion 2's live half.
- `withChainRunRoot` extraction is behavior-identical (same env saves, PATH prepend, lighthouse-pin delete, symlink seeding, reset order in finally); the recorded-replay test exercises it and passes.
- Manifest inspected live: all brief-named fields present; `versions {renderer 1.12.1, lighthouse 12.8.2, blepsis 0.1.0, chrome 156.0.8078.47}`; v2 site-1 `reused_from: 'v1'` with equal key, v2 site-2 key differs; input map covers the full traced read set including the package-pinned `EMPTY_SHA256` slots and `content.chrome_json`.
- `assertSiteFonts` gates before evidence writes per site; `assessFontEvidence` holds both clauses (face status + declared-family usage); the committed fixture cases (corrupt woff2 + updated sha, unused `Unused Sans` face) both refuse at the real browser boundary.
- Deliberate-break record in plan.md matches observed outputs (B1 status-only, B2 family-only, B3 chrome_json omission).
- Proof commands match `plan.md`; all proofs cited on the committed head; `akrogon verify` green on `80c007448` (trailer-only commits after; no code delta).
- Test-change trailers present for every test-tree path; `b586f42d4`'s expectation correction cites a real source (live capture output, hash-for-hash verified by U4).
- Docs: README and reference-index lines name `audit-evidence/` and the capture command; the paths they name exist. No AREA.md touched; no documented behavior changed beyond the documented capture.

## Findings

### Fix

None.

### Nits

- N1 — `evalFontEvidence` parses `stdout + stderr` concatenated as one JSON document (`capture-chain-evidence.ts` ~L128). A blepsis warning line emitted to either stream would make the parse throw `CHAIN_FONT_REFUSED ... unparseable output`. Deferred: blepsis eval prints only the result to stdout on success (observed in capture + all 7 gate tests); a refusal here still fails loudly with the raw output attached, and the retry on `cdp_timeout` already covers the observed flake class. Promoted to a Fix if a blepsis release starts interleaving diagnostics into these streams — evidence would be a green-font capture refusing with a parse error whose `result.text` shows the prepended line.

## Checks rerun

None — no red since the last green runs, no missing evidence, no specific concern. Proof receipts cited in `implementation/report.md`.

## Operator actions

None.
