# Brief 4 (U4): committed rendered-review case `nav-wrap`

## 1. Goal
Plan D9: a committed rendered-review case whose reviewed site's inline bar labels and header CTA wrap between words at 1024. It is the known-unacceptable input for the later real reviewer recording (brief criterion 7). The case is built by a deterministic `--case nav-wrap` branch of the existing builder, with real captures through managed Chromium.

## 2. Acceptance criteria
1. `bun .claude/hooks/tests/fixtures/unit-outcome/rendered-review/build-review-cases.ts --case nav-wrap` writes `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/nav-wrap/case/`. Running it with no args still builds only `distinct-15` (unchanged default). Do not run the default.
2. The case is a copy of `stub/case` with these changes:
   - `case.yaml`: `name: nav-wrap`, `network_id: u7-navwrap-net`, `reviewed: u7-judge`, `expected.result: fail`.
   - `network-config.json` keeps the same two sites, with any network id field matching `u7-navwrap-net`.
   - `review-manifest.yaml` and `_batch-assignments.yaml` point at the new network id. Read stub's to see which fields name it.
   - `u7-peer` is the unchanged stub peer.
3. `u7-judge/07-build/dist/index.html` is a synthetic package-like home:
   - a `<header class="site-header"><div class="container">` holding a logo-linked brand `<a href="/"><img class="site-logo" ...></a>`;
   - `nav.site-nav ul` with three multi-word labels, one wrapped in a `<span>` inside its anchor;
   - a CTA `<a class="cta" href="#contact">…</a>`;
   - a `details.site-menu` toggle that is hidden at ≥1024 (`display: none`) and visible below.
   At widths ≤1100px the nav labels and the CTA are width-capped (e.g. `max-width: 6rem`) so each wraps between words. At 1440 everything is on one line. At 360/390 the inline nav is hidden, the toggle shows, and the CTA stays one line (short label or hidden). Use system fonts only, no external requests, readable contrast (dark text on light background), and no console errors. Add a short main section with an `<h2 id>` and enough body text for a normal page. The labels come from a new export `NAV_WRAP_LABELS` (and the CTA text) in `case-nav-labels.ts`. They are synthetic plumbing-style labels, for example "Emergency Drain Repairs", "Water Heater Installs", "Service Area Map", CTA "Book a Same Day Visit". Keep `service/index.html` and `404.html` from stub, or give them the same header, so their captures are clean.
4. Captures are real. The builder copies the judge site into a scratch site root, adds whatever `captureSite` needs to plan pages (it reads `03-ia/sitemap.json`; write a minimal sitemap for `/` home and `/service`), unsets `SATELLITE_REVIEW_CAPTURE_STUB`, and runs `captureSite(root, browser)` then the existing `normalizeCaptures`. It then copies `08-review/capture` into the case and writes `prior-review.json` with the existing `priorReview` helper (all-pass prior). Do not copy the scratch sitemap into the case unless the case loader requires it.
5. Pre-launch gate, printed by the builder and pasted in the report:
   - `home-1024-header.json` has `form: "inline"` and lists every nav label and the CTA in `header_fit.label_lines` with `lines > 1`;
   - `home-1440-header.json` has `label_lines: []`;
   - `home-360-header.json` and `home-390-header.json` have `label_lines: []`;
   - every other measured field in the judge's captures is in its pass state: overflow 0, no console errors, no failed requests, menu-open passes, `wrapped` false, `broken_labels` 0, `overflow_px` 0.
   If any fails, fix the page, not the gate.
6. The case loads: `bun -e` calling `loadRenderedReviewCase` from `.claude/workflow/scripts/lib/rendered-review-case.ts` on the case dir succeeds. `bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review --case <case-dir> --dry-run` exits 0.

## 3. Read-first
- `build-review-cases.ts` (whole file, especially `normalizeCaptures`, `priorReview`, `copySiteToCase`, the `--case` switch at the end).
- `case-nav-labels.ts`; `stub/case/**` (structure to copy).
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` (`captureSite`, `readSitemap`, `stateCaptureJobs`).
- `.claude/workflow/scripts/lib/rendered-review-case.ts` (what the loader requires).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list
- `build-review-cases.ts`: a `nav-wrap` branch reusing the existing helpers. Keep the distinct-15 path byte-for-byte in behavior.
- `case-nav-labels.ts`: `NAV_WRAP_LABELS` export.
- New `rendered-review/nav-wrap/case/**` (generated, committed).
- Owned paths: those three. Prerequisites landed: U1 (page-measure `label_lines`) and U2 (stub label_lines) are on HEAD. Shared resource: managed Chromium.
- The `nav-wrap/recording/` folder is NOT created here. A records it later with a paid run.

## 5. Do-not
- Do not run `run-unit-outcome-proof.ts` without `--dry-run`. Reason: it launches paid model sessions under an operator grant only A may use.
- Do not rebuild or modify `distinct-15/` or `stub/`. Reason: their recordings are re-derived by another unit.
- Do not edit tests. Planned tests in `check-unit-outcome-proof.test.ts` stay red until the recording exists. That is expected, not a mismatch. Return a mismatch only if the case-set or loader tests show the case malformed.
- Do not use labels from client report #612 (synthetic only, N6 not consumed).
Restated: dry-run only (paid runs are A's); leave distinct-15 and stub alone; no test edits; synthetic labels.

## 6. Steps
1. Run `bun install --frozen-lockfile --backend=copyfile`.
2. Add `NAV_WRAP_LABELS` (criterion 3).
3. Write the builder branch and page (criteria 1–4).
4. Run the builder and check the gate (criterion 5). Iterate on the page CSS until it holds.
5. Load check and dry-run (criterion 6).
6. Commit `test(rendered-review): nav-wrap case with a wrapped inline bar at 1024 (label-lines D9)`. Every changed or added path is test-matched (fixtures segment). So the final trailer block carries one `Test-Change: <exact path> label-lines D9 nav-wrap case (brief criterion 7 known-unacceptable input); no existing expectation changed` line per path in `git diff --cached --name-only`. Generate the lines from that list. No co-author line.
Advisory size: 2 source files plus generated case, under 25 turns.

## 7. Commands
- `akrogon run-check --name u4-build -- bun .claude/hooks/tests/fixtures/unit-outcome/rendered-review/build-review-cases.ts --case nav-wrap`
- `akrogon run-check --name u4-dryrun -- bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review --case .claude/hooks/tests/fixtures/unit-outcome/rendered-review/nav-wrap/case --dry-run`
- `akrogon run-check --name u4-caseset -- bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts -t "rendered-review case set"` (expected green now).

## 8. Report
Paste the gate output (label_lines at each width) and the `check` lines. List the case files.

Changed files and reasons:
Tests run:
Known limitations:
Unverified criteria:
