# Review A — network-text-gates

- Base: `46f03ccc3ad2c6d556fe2b1f0ff8042ff0162b57` (origin/main at refresh; origin has since moved one commit to `be288f4cdf`)
- Reviewed head: `316c48f8f1409c9df709de530255ae312ba9b6d1`
- Diff: `46f03ccc3a..316c48f8f1`, 47 files, +1917/−595
- Author seat: A implemented this leaf; this is the blind initial review of the whole diff against plan D1–D12, the brief's done-criteria and the design's exclusions. B's review is read nowhere.

## What was checked

- `gate.ts` (new): `builtSiteIds` (never-built skip; build-record on disk ⇒ built), `gateDossier` (absent → inactive stand-in; invalid → input failure), `gateNetworkText` (required = worked ∪ built; package-manifest clause; `collectNetworkText` with `requiredSiteIds`), `repeatGroups` pass A / `findChromeCollisions` pass B, `gateReport` (repeat/carrier/other/package-violation/input-failure blocks with phase arrows + `cycle-pages` and photo route suffixes), `designReasonsForSite`/`designFindings`/`writeDesignRequests` (the only write, writable sites only, merged via `mergeReviewRequest`).
- `network-text/index.ts`: `requiredSiteIds` extension (`live` + failure emission) — consumed-sibling contract extended, never renamed; `alt:` locator now `alt:<file> p=<page> placement=<p> target=<t>` per C12.
- `render-sites.ts` D1 seat: gate runs after `assertBodyBindings`, before `resolveTargetVersions`/`prepareOutputRoot`; requests only when `inputFailures` empty; `RenderNetworkHalt(NETWORK_TEXT_* , null, gateReport)`.
- `prepare-rendered-review.ts` D2 seat: gate before capture/`08-review`; local `readRendererUpgrade` reading `00-network/renderer-upgrade.json` with `PrepHalt(RENDERER_UPGRADE_INVALID)` on malformed input.
- `check-site-design.ts --network` D8/D10: ledger + raw config read, `workedSiteIds` = writable `siteModes`, input failures print `network-text-input` with no requests, otherwise `designReasonsForSite` per mode + `writeDesignRequests`, exit 1/0. Local request-merge + `checkNetworkPackageSentences`/`packageSentences` deleted; shared `mergeReviewRequest` consumed.
- `site-design.ts` D9: `checkPackageCssContent` inside `validateSitePackage`; sources = stylesheet + `<style>` blocks + style attributes in chrome/templates; glyph-only strings (CSS escapes resolved), counters, quote keywords, non-external `url()`, `none|normal` pass; letters/digits/attr()/var()/other functions refuse; parse failure is a violation.
- `design-prep.ts` G7/D11: lazy once-per-run `gateMemo`; `--root` posture stands in a `building` ledger so every config site compares writable; null gate result or `inputFailures` keeps every reason verbatim; a request left with zero live gate reasons stays `not-repair` — no repair unit, no blocked row, no consumption write.
- Chrome entries carry `lane:'content'` (collector line 796): chrome-pair carriers correctly route to `content-review` with no design request — verified against `designFindings`' `lane === 'design'` filter. `--network` printing only design-lane reasons matches design D8's "design-lane findings only" and net-c's stdout expectation.
- Tests: every changed fixture/test path carries a `Test-Change:` trailer with source and reason (9 paths on `a72d8a5b4a`, 1 on `bec339efac`, 28 on `c614a05548` + `aacde3ab3c`). Frozen-file edits (return_link, sitemap kinds/depth, staged surfaces, build records, directions rows, blocked-row scope) each map to a real mismatch recorded in `implementation/report.md`.
- Docs: `dev-render-satellite` SKILL.md halt list, `design-satellite-homepage` SKILL.md step 5, `rendered-review-prep.md` halt list, runbook Rework row — all describe the changed behavior accurately. No `AREA.md` touched.
- Report: `implementation/report.md` proofs table maps every done-criterion to a `run-check` receipt; all `checks` green at head including `akrogon verify` (`check-head-final`).
- Contracts: `collectNetworkText` interface extended additively; `mergeReviewRequest` schema identical to the deleted local copy (consumed-replacement + merge semantics preserved); `isConsumed` call-site contract unchanged.

## Fixes

None.

## Nits

- N1 — `writeDesignRequests` parses an existing `design-review-request.json` with an unguarded `JSON.parse` (gate.ts:311): a corrupt request propagates `SyntaxError` rather than the halt. Realistically unreachable: the file is only ever written via `writeJsonAtomic` by this module and the old `--network`; no production source produces a corrupt copy. Would be promoted by any real corrupt-request scenario.
- N2 — `readRendererUpgrade` is written twice with identical parse logic (`prepare-rendered-review.ts`, `check-site-design.ts`), differing only in halt type. Follows the repo's per-script prelude convention; a shared helper is a cleanup candidate, not a defect.
- N3 — `mergeReviewRequest` dedupes `pairs` with `new Set`, which does not dedupe arrays by value; identical-pair duplicates are possible across repeated refusals. Harmless today (design-prep reads `reasons`, not `pairs`); same behavior as the deleted local merge.
- N4 — `builtSiteIds` scans `existsSync` per non-never-built ledger row on every gate call; ~O(sites) stat calls, trivial cost, no batched read. Deferred; would matter only at large network scale.

## Evidence

- `check-head-final`: `akrogon verify` green at `316c48f8f1` (all `checks`).
- `check-chain-verify-final`: chain verify-case green at `316c48f8f1`.
- `check-merge-gate-v2-tg2`: `framework:verify:cheap` exit 0.
- `check-u5-chain-tg5` / worker logs `check-u1-*`, `check-u4a-*`, `check-u4b-*`: unit-level greens.
- `implementation/report.md` records every fixture repair and the refresh/recapture details.

## Verdict

`nits` — the diff implements D1–D12 and every done-criterion has green evidence at head; the four Nits are documentation-grade concerns with no realistic defect source today.
