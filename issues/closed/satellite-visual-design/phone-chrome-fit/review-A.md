# Review A — phone-chrome-fit

- Base: a1cad6b63 (origin/main at implement rebase)
- Reviewed head: f1d49d1d12e8bf0cc7cd88d6a2cb876d302d457c (12 commits, clean tree)
- Diff scope reviewed: renderer (`render-page.ts`, `styles.ts`, `render-sites.ts`, `modules.json`, frozen `renderers/1.9.3/`), capture (`page-measure.mjs`/`.d.mts`, `satellite-site-capture.ts`, `prepare-rendered-review.ts`), gate (`verify-rendered-review.ts`), rubric + phase docs + SKILL.md, proof-driver fix (`run-unit-outcome-proof.ts`), all test changes, stub case + recording fixtures, `skill-dependencies.yaml` regeneration.
- Verdict: **fix** — one report-level Fix; four Nits.

## Evidence

- Plan D1–D12 conformance checked against the diff: every decision's mechanism is present (toggle markup + focusout-close + CSS-only glyph swap, summary z-2 over nav z-1 inside `.site-menu`'s context, brand wrap via `overflow-wrap` + `.brand-text` span + `vertical-align: top` mark, per-width-band `--pinned-offset`, `measurePhoneHeader`, `closes.tap`/`js_off` via `click_xy` and a script-off tab, header jobs at 360/390 with `width < 1024` dispatch, `CAPTURE_CONTRACT_VERSION "2"` fingerprint bump, `measuredStateFailures` + `requireMeasuredJudged` on affected sites only, `RENDERER_VERSION 1.9.3` + expectations file).
- Reported proof runs sampled in `implementation/check-*.log`: phone-chrome 53/0, page-measure 21/0, case-contract 25/0, spine 29/0, run-fixtures full green, site-nav-e2e green, `framework:verify:cheap` green, `akrogon verify` green (`verify leaf ff1be2c38…: green` — tree-identical to reviewed head, receipt holds by `treeOf`).
- This pass: `akrogon run-check --name record-expectations-full -- bun ./.claude/skills/dev-render-satellite/test/record-expectations.ts` → all 25 frozen expectations reproduce on Bun 1.4.3, `current source reproduces frozen 1.9.3`, both scenarios pass. `check record-expectations-full: 0 .../check-record-expectations-full-1792622444880-595404.log`.
- Grant conformance: evidence.json argv wrapper `claude -p --model claude-sonnet-5-5 --effort low` is the recorder's documented shape (previous recording identical); the review child is verified `claude-opus-5-5/medium` by the replay tests. G1 consumed 2 of ≤2 attempts, 2 of ≤5 top-level sessions.

## Fixes

### F1 — report cites the wrong criterion-7 proof command

`implementation/report.md` row 7 cites `check-record-expectations-1792621961136` (`bun test record-expectations.test.ts`), a 10ms aggregation test with 2 assertions — it cannot replay any frozen renderer. The plan's criterion-7 command is `bun ./.claude/skills/dev-render-satellite/test/record-expectations.ts`.
- Source: the implement run logged the test file instead of the planned runner.
- Consequence today: criterion 7's cited evidence proves nothing about byte-identical replay of ≤1.9.2 — verification-material, and B cannot confirm the criterion from the artifact alone.
- Repair: update the report line to cite `check-record-expectations-full-1792622444880-595404` (green run of the planned command on the reviewed head's tree, this pass). No code change.

## Nits

### N1 — `js_off.closes` can read true on a tap that navigated

On old renderers (e2e sites on 1.8.4) the tap hits a brand anchor and navigates; the remounted page's menu is closed, so `js_off.closes: true` and `closes.tap.closed: true` read as successes. The pair still fails via `focus_on_toggle: false`, so no site is wrongly passed today. Promote when a transport exists that distinguishes "closed by toggle" from "closed by reload" — e.g., recording a navigation request during the tap window.

### N2 — `EXPR_PHONE_HEADER` detects no top-edge clipping

The clip union compares bottom/right/left only; a brand clipped at the top of an `overflow: hidden` ancestor would not be named. No realistic source shown: no emitted rule clips from the top, and the pre-leaf defect class was bottom/right ellipsis. Promote with a fixture where an ancestor's padding-top or transform clips the first brand line from above.

### N3 — `.d.mts` comment says "under 70rem", dispatch is `< 1024`

`PhoneHeaderMeasure`'s comment describes the shape as applying "at widths under 70rem"; `satellite-site-capture.ts` and `site-nav-e2e-run.ts` dispatch on `job.width < 1024`, and every `header` capture emitted is either ≤390 or ≥1024, so no ambiguity in practice. Comment-only.

### N4 — e2e `writeReview` fails every staged review; `gate.pass` is self-consistent

`site-nav-e2e-run.ts` calls `gate.measuredStateFailures(entry.state, measured)` with the **whole capture record** (`{url_path, width, state, header_fit, menu_open, …}`) instead of the nested field the function reads (`measured.menu_open` / `measured.header_fit`). `"rows" in record` is false and `record.brand_clipped`/`record.open` are undefined, so every measured tuple returns `missing field: …`; all nine affected sites are staged `result: "fail"` and `expectedRepairs` (derived from the same call) matches the nine chrome repairs the gate emits. `check gate.pass` therefore asserts a tautology and never proves a compliant site yields zero repairs. The strict `cap.menu_close`/`cap.header_*` assertions still catch a compliant-site regression upstream, and run-fixtures covers the gate's accept/refuse semantics, so no done-criterion lacks a catching test today. Repair shape if promoted: judge only `entry.state === "menu-open" || (entry.state === "header" && entry.width < 1024)` and pass `measured[entry.state === "menu-open" ? "menu_open" : "header_fit"]`; then `expectedRepairs` holds only old-renderer sites. Promote if a change lets the gate emit a wrong repair count that only this assertion would catch.

## Notes for B

- `frozen` citations in state.yaml match HEAD; trailer consolidation satisfied `requireTestChangeCitations`/`requireFrozenCitations` (message-only amends; tree unchanged since `ff1be2c38`).
- `akrogon verify` green receipt is tree-keyed, so it covers the post-amend head.
- `requireMeasuredJudged` checks P1 tuples per manifest capture — a review missing a `header@360` P1 entry halts RECAPTURE before the measured-field check (order verified in code).
- AREA.md: none in the diff. `docs/reference-index.md` pointers: no moved files.
