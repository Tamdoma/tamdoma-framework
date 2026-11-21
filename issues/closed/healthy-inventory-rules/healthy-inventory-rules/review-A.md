# Review A: healthy-inventory-rules

check.review, 2026-11-21. Base `3c82a850ed`, reviewed head `02861390f6` (test commit `305375a721` + product commit `02861390f6`, two files: triage doc + new bound case). Evidence: `akrogon verify` receipt green on `02861390f6` (report.md, this seat observed the run in implement); `check criterion-1-bounds: 0` on head (`implementation/check-criterion-1-bounds-1795274208965-3064725.log`, 25 pass); planned red `check-planned-red-main-1795274100474-2940181.log` and deliberate break `check-break-wrong-bounds-1795274113359-2954802.log` as recorded in plan.md. `Test-Change` trailer present on `305375a721` and accurate (new case only). Report commands match plan.md's named commands.

## Verdict: fix

## Fixes

- **F1 — Process step 5 counts only `info`/`external` rows; the `word_count_change` row escapes every counting instruction.**
  - Source: a real crawl pack. D C3's evidence: on g2b all 57 `javascript-rendering` rows carry exactly `["word_count_change"]`. Under the shipped Process, step 5 enumerates "the `info`/`external` inventory rows" for eight categories; the `javascript-rendering` `facts` holding only `word_count_change` row is `info`/`review-needed`, so it is matched by no counting rule and emits 57 identical plan items.
  - Consequence today: per-row noise the Taken preamble exists to stop — the listed rows are "counted per category in the plan and never one plan item per row," and the `word_count_change` row is one of those listed rows. Hits brief criterion 2 and the Taken preamble the reviewing seat reads against (`forks/healthy-inventory.md`).
  - Where: `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` Process step 5 (and, in substance, the parallel Validation line "Healthy-inventory findings are counted per category"). Repair: extend step 5's enumeration to cover the `word_count_change` row (e.g. name it or count every new row), keeping the `internal-link` 3xx row under its own per-pair collapse rule from step 4, which Taken overrides explicitly.

## Nits

- **N1 — Bound assertion is a substring match.** `expect(text).toContain(shortBound)` accepts a bound like `130` containing `30`, so a wrong bound that happens to embed the guide's digits could pass. Deferred: current rows carry exact "under 30"/"over 60" wording, the deliberate break proved the ordinary divergence, and the guide is the single source the numbers are read from. Promotes to a Fix if the row's bound phrasing ever drops the under/over form or the guide changes to a bound whose digits no longer substring-match.
- **N2 — `content-quality` `info` row overlap.** `facts` empty plus low `word_count` matches both the new inventory row (`info`/`external`) and the existing "low word count … only" `info`/`review-needed` row; the precedence line names only defect rows, so which applies is the model's reading. Deferred: Taken's own "no facts → inventory, with triage still reading the literal values" invites that reading and names no defect; no wrong outcome is reachable today. Promotes if the re-record shows the wrong classification on a low-word-count page.
- **N3 — `javascript-rendering` rows with `facts` empty and no `rendered_html_title`.** A JS row emitting no title cell at all falls to `unclassified-finding`; B F3 wanted "populated equal JS values" distinguished from missing evidence, and the shipped row does that by requiring the title cell — absent evidence stays with the safety rule. Deferred: no current export shape emits that state without other missing data, and the safety-rule landing is the designed one. Promotes if the `triage-inventory-rows` re-record bundle or a real crawl shows it as noise.
- **N4 — `internal-link` 4xx/5xx link targets stay unclassified.** `status_code` in `4xx`/`5xx` on an inlink row matches no row (the `http-status` family is URL-shaped). Taken names only 2xx, 3xx and robots-blocked-0, so this is designed coverage, not a gap; recorded so the re-record's `triage-inventory-rows` bundle does not mistake such rows for missing rows.
- **N5 — `destination_host` vs the robots-blocked condition.** The row keys the off-host test on `destination_address` text; ingest emits `destination_host` only on `links-outlinks`, so matching the host means the model compares the URL itself. Consistent with the emitted shape (no better key exists); noted for the reviewing seat.

## Count and grant audit

`grants: []`, no covered operations this leaf; `run-check` logs in `implementation/` match the report's command list. Nothing to audit.

## Docs

No AREA.md or index pointer touched; the subroutine doc is the deliverable itself. No documented behavior elsewhere changed — `docs/consumer-design-notes.md` severity/fixability enums and shapes are untouched.
