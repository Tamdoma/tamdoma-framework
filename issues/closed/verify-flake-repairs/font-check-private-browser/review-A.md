# check.review — slot A

Base reviewed: `8f33da9f14` · Head reviewed: `ff949b2453`
Verdict: **fix** (one Fix; three Nits).

## What was judged

Whole diff `8f33da9f14..ff949b2453`: `capture-chain-evidence.ts` (private
`launchIsolatedBrowser` in `assertSiteFonts` + `chromeVersion`), the new
`chain-capture-private-browser.test.ts`, the `chain-font-fixture.ts`
extraction, the trimmed `chain-capture-font-gate.test.ts`. Judged against
plan decisions D1–D12 and proofs C1–C6, brief done-criteria, design
exclusions, `implementation/report.md`, and live surfaces.

## Verified

- D1/D3: no `quit`/`launch`/`open_tab` remain; `blepsis(` appears only as
  `['--version']` (grep on head). `closeBrowser(owned)` runs in `finally` on
  every path; `browser.close()` in an inner `finally`; `page.close()` per URL.
- D2: `chromeVersion` exported, launches its own private browser, runs
  `owned.binaryPath --version` while alive, keeps `([\d.]+)` parse, failures
  → `CHAIN_VERSION_DISCOVERY`. Comment documents the resolution order.
- D10 extraction: `fontFixtureSite`/`FONT_GATE_SITE_ID` moved verbatim into
  `chain-font-fixture.ts`; imports trimmed correctly.
- Criterion proofs: `private-browser-rebased` (5 pass), `kept-font-cases-head`
  (10 pass), `chain-evidence-head` (6 pass) and `satellite-network-suite2`
  (198 pass) are green on `ff949b2453`; `check-satellite-network-suite` red on
  `fac4a7f56` was diagnosed (held `goto` hit the 30 s default nav timeout
  under suite load) and repaired by `timeout: 120_000` — wait-policy bound,
  inside the plan's "reasonable wait policy" allowance.
- Count audit: 16 `check_end` entries in `issues/timings.jsonl` = 16
  `check-*.log` files in `implementation/`; no live grants, no covered
  operations (review launches none).
- Doc surface: the only document of the font check's browser mechanics is the
  script's own header comment, updated; no `AREA.md` in the diff.

## Fix (blocks)

### F1 — `newPage()`/context errors escape the `CHAIN_FONT_REFUSED` refusal class

`.claude/workflow/scripts/capture-chain-evidence.ts`, `assertSiteFonts`:

```ts
const page: Page = await browser.contexts()[0].newPage();
```

- **Realistic source**: the private Chromium dies or loses its CDP connection
  mid-loop — the `Target closed` / `Target.createTarget failed` family this
  leaf exists to isolate. `contexts()[0]` or `newPage()` then throws a raw
  Playwright error.
- **Consequence today**: the old `blepsis open_tab` failure on the same step
  was classified `CHAIN_FONT_REFUSED <siteId> <url>: browser navigation
  failed:`; the new path halts the capture with an unclassified error,
  changing the recorded refusal vocabulary the brief requires be kept
  unchanged. `newPage()` is the direct `open_tab` analog in D1's own mapping;
  `goto` is wrapped but its page-open step is not.
- **Criterion hit**: brief done-criterion "kept refusals unchanged" / plan D1
  error classes (launch failures → `browser launch failed`, navigation
  failures → `browser navigation failed`). The page-open step is navigation.
- **Repair**: move `newPage()` (and the `contexts()[0]` access) inside the
  `goto` try, or wrap it with the same `browser navigation failed` class.
  A crash at that point is still a refusal, not a process error.

## Nits (non-blocking)

- **N1**: `Promise.race([watchPort(navCapture, navPromise), sleep(20_000)])`
  returns `undefined` on the sleep branch, which satisfies `.not.toBeNull()`
  — the "private browser port observed before the navigation refusal"
  witness could pass vacuously. Deferred: requires zero minted runtimes for
  20 s while the check pends, and `browserAlive(navPort)`/`assertAllGone`
  still guard the criterion outcome. A `toEqual(expect.any(Number))` (or
  explicit `null/undefined` guard) promotes it to fixed mechanics.
- **N2**: `implementation/report.md`'s command list omits the
  `private-browser-head2` run (`check-private-browser-head2-*.log` +
  timings entry exist). Not material to verification — it is a failed
  intermediate mechanics run and the green proofs on head are cited.
- **N3**: comment above the version-read case in the new test file says
  "CHROME_PATH points at the --version-sleeping shim"; the code sets
  `CDP_BROWSER_BINARY`. Behavior correct; comment wrong.
