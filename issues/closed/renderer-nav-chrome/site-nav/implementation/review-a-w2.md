# Review A W2: D9 menu-open evidence gate and state-capture docs

Scope: `verify-rendered-review.ts`, `verify-rendered-review.test.ts`, `run-fixtures.ts`, rendered-review-prep.md, rendered-review-verify.md, rendered-satellite-review.md, rendered-pairs-test.ts at base e159f17...HEAD.

## Verdict

Gate logic, fixtures, tests and docs all implement spec D9 correctly. One low-severity doc imprecision. Unit tests: 5/5 pass.

## Verified

### Gate (verify-rendered-review.ts:172-181, 356-360)

- `requireMenuOpenEvidence` checks `review.p1.some(e => e.state === "menu-open")` and throws `GateHalt("REVIEW_MENU_EVIDENCE_MISSING", "site=<id>: no menu-open P1 entry")`. Message names the site.
- Call site sits in the `else` of the affected-site freshness branch (line 356-360): affected reviews reaching it are `"fresh"` or `"failed"` (freshness returns fresh|missing|stale|failed; missing/stale already halted). Peers take the `!affected` branch and never face the check. Affected-site scoping correct.
- A menu-open fail entry passes the gate; evidence on fail is enforced earlier by `requireEvidenceOnFail` inside `parseP1` (satellite-review-records.ts:255), which raises SITE_REVIEW_INVALID during parse. Order is sound.
- Halt fires per-site inside the loop in config order; first failing site names itself.

### Types and parser (satellite-review-records.ts, satellite-site-capture.ts — supporting reads)

- `P1Result.state: CaptureState`; `width: 360|390|1024|1440` (lines 32-37). `CaptureState` = default|menu-open|scrolled|anchor|header (satellite-site-capture.ts:50-55).
- `parseP1` line 293: `entry.state === undefined ? "default" : entry.state` — old records without `state` parse as default and pass SITE_REVIEW validation. They then halt REVIEW_MENU_EVIDENCE_MISSING at the gate if affected, which is the intended D9 forcing function; peer reviews without menu-open still verify.
- `site-review.schema.json` p1 item: `state` enum present and not in `required`, so old bytes remain schema-valid.

### Fixtures

- `writeFreshSiteReview` (run-fixtures.ts:1810-1816): p1 built from `manifest.pages[].captures[]`, mapping `state: capture.state` and widened width cast. `CaptureManifest` interface (line 1768) declares `state: CaptureState`. Since `captureSite(..., null)` emits home-390-menu-open plus scrolled/anchor/header jobs (satellite-site-capture.ts:307-323), every staged review carries a menu-open entry — the gate does not false-positive on staged fixtures.
- `stageReviewGapNetwork` (line 1581): p1 gains `{ width: 390, state: 'menu-open' }` alongside the 360 default. Both sites affected (no update cycle), so both need it — correct.
- `rendered-pairs-test.ts` writePairReview: same `state: capture.state` pass-through; manifests are generated per run by `captureSite(roots[i], null)` so `state` is always defined.

### Tests (verify-rendered-review.test.ts:66-93, run-fixtures.ts:3132-3169)

- Unit: halt asserts `code === "REVIEW_MENU_EVIDENCE_MISSING"` plus the message including `site=site-9` — names the site. Message pinning mirrors the pre-existing PHOTO test style (behavior-relevant since the spec requires naming the site).
- Unit: menu-open fail entry with evidence does not throw — verifies entry-state lookup, not result.
- Fixture: `gate-menu-2026-q2` strips menu-open entries from site-1's written review, expects halt tokens [REVIEW_MENU_EVIDENCE_MISSING, site-1] and absent envelope. Asserts behavior.
- Fixture: `gate-menu-peer-2026-q2` opens an update cycle with only site-1 open, strips menu-open from peer site-2, expects a clean envelope with all-pass results. Asserts the peer exemption end-to-end.
- The line-2680 p1 entry without `state` is an untouched SITE_REVIEW_INVALID fixture (fail with empty evidence) — not a gate path; fine.

### Docs

- rendered-review-verify.md step 3: documents P1 state/width sets, missing-state→default, the menu-open gate on fresh-or-failed affected reviews, peer exemption, fail-entry evidence rule. Halts list gains the exact message shape. All accurate.
- rendered-satellite-review.md: step 2 gains per-state fail checks matching the capture library's measured field names (menu_open, scrolled, anchor, header_fit); step 3 requires menu-open comparison for the chrome region of shared home and citing the menu-open PNG in evidence; example JSON gains `state: "default"`. Matches spec.
- rendered-review-prep.md: output description gains `[-<state>]` naming and the four states; step 2 lists the new captures; one-browser-per-run claim verified in prepare-rendered-review.ts:88-97.

## Findings

F1 (low, doc only): rendered-review-prep.md step 2 states "an anchor arrival at 1440" unconditionally. The code skips the anchor job when the longest page's dist HTML has no `<h2 id>` (satellite-site-capture.ts:310-317) and skips scrolled/anchor entirely when no content pages exist (longestSitemapPage returns null on ENOENT). The doc slightly overstates guarantees. Menu-open and header captures, the ones the gate depends on, are unconditional in both doc and code.

## Test results

`bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` — 5 pass, 0 fail, 7 expect() calls (bun v1.4.2). node_modules present, no install needed.

Standalone `tsc --noEmit --strict` over verify-rendered-review.ts + the test file: clean. rendered-pairs-test.ts and run-fixtures.ts are covered by no repo tsconfig (checked all tsconfig.*.json); they run under Bun and their edits are type-consistent.
