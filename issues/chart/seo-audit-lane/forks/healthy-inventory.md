# Healthy inventory rows have no triage rule (#790)

## Question

This round settles how triage classifies the ordinary, healthy rows that ingest emits for every page, because today they fall to the "unclassified" safety rule as errors and the error count depends on how the worker reads them.

### 1 · Where does the fix sit?

Ingest (`ingest-spider-findings.ts`) emits one literal row per inventory item and never judges ("Handlers emit literal facts only"). Triage, a model reading the Rule Table in `spider-findings-triage.md`, has rows only for defect states of eight categories (`internal-link`, `canonical`, `h1`, `page-title`, `pagination`, `javascript-rendering`, `content-quality`, `image-asset`). Example: 9,108 plain internal link rows became `error` markers on sunaesthetic.com.

Research: better-than-training · Rule Table and ingest emitters, read 2026-11-21 · the table already carries inventory rows for other categories (`meta-description` in range, `h2`, `hreflang`, `external-link`, `redirect`) · made a rule fix the recommendation. operator · signpost 4a.

- **1a (recommended)** Add one inventory row per category to the Rule Table, `info` / `external`, context only, counted per category in the plan and never one plan item per row. Ingest unchanged. Cost: the Rule Table is a model input, so the triage recording family needs one paid re-record (held on needs row N1).
- **1b** Ingest drops or tags healthy rows. Cost: a second classifier in a script, copies of length bounds in two places, and the titles and H1 text triage reads to spot placeholder copy disappear.

Pitfalls avoided: a catch-all "no defect means info" row would silently swallow real gaps the safety rule exists for (rejected; each row names its own condition).

### 2 · What does each row match?

- **2a (recommended)** Each row names literal values and applies only when no defect row of its category matches: `canonical` facts only `self` with no directive conflict; `pagination` all four rel cells empty; `internal-link` a followed `Hyperlink` row to a 200 target; `javascript-rendering` no facts (identical source and render, no JS error); `page-title`, `h1`, `content-quality`, `image-asset` no facts, with `page-title` length judged against `libraries/on-page-elements-guide.md` Title Tags "Character Limits" (30 and 60) named in both the healthy and the too-short/too-long row. Anything else stays with the defect rows or the safety rule.
- **2b** Rows keyed on the absence of a `facts` key or an empty list alone. Cost: `pagination` and `internal-link` never write `facts`, so this matches broken pagination and 302 links too (D P1).

Pitfalls avoided: a row whose only fact is `word_count_change` is not declared healthy; triage judges it on its evidence (B R4). Image bytes and word count have no sourced bound, so they stay triage's reading (model's choice recorded in the plan it already writes). The three existing `review-needed` inventory rows stay as they are, outside this seed (D P2, recorded only).

Reply `1a 2a`, or numbered free text.

Challenge check: D raised dropping per-link rows from the pack (95.3% of unmatched rows on the seed site); that reverses merged plan D6 in `issues/closed/ingest-runner/` and is not needed for this outcome, so it is recorded only. B warns a healthy row could hide a defect; 2a's precedence line removes that.

### Carries

Signposts 4a, 5a. Map F3; rebuttals B R3, R4, R11; D P1, P2, P3.

## Findings

Merged notes: slots/map-merged.md F3. Final-shape check: slots/final-shape-B.md, slots/final-shape-D.md.

## Taken

A's pick under full autopilot (signposts: A), 2026-11-21, not operator words: 1a 2a, with the conditions corrected by both final-shape checks.

Rule Table rows (`spider-findings-triage.md`), each applying only when no defect row of its category matches, counted per category in the plan and never one plan item per row; ingest and the Runtime Safety Rule unchanged:
- `internal-link`: any link `Type` to a 2xx target, or a `Blocked by robots.txt` status-0 link to a host outside the audited host → `info` / `external` inventory (D C2, E4.2). A link to a 3xx target → `warning` / `auto-fixable`, the `redirected-inlink` guidance, collapsed into one plan item with a `redirected-inlink` finding for the same pair when the pack holds one (the `extended` tier has no 3xx inlinks export) (B F3, D E4.1).
- `canonical`: facts `self`, or `self` plus `pagination_member` → inventory (D C4).
- `pagination`: all four rel cells empty → inventory (D P1).
- `javascript-rendering`: no facts and the rendered title cell present → inventory (B F3); only fact `word_count_change` → `info` / `review-needed`, "rendering changes body text; check whether indexable content depends on JavaScript" (D C3).
- `page-title`, `h1`, `content-quality`, `image-asset`: no facts → inventory, with triage still reading the literal values for placeholder copy. `page-title` length bounds 30 and 60 come from `libraries/on-page-elements-guide.md` Title Tags "Character Limits", named in both the inventory and the too-short/too-long rows (D R6).

Reason: signpost 4a; ingest's "literal facts only" contract and the table's existing inventory-row style; named conditions keep a new fact reaching the safety rule. Rejected: 1b (second classifier in a script, loses text triage reads); 2b (`facts` absence matches broken rows); a generic "no defect means info" row (silent downgrade). The model applying the rows is proven only by the held triage re-record (needs row N1). Recorded only: dropping per-link rows (reverses merged plan D6); the three existing `review-needed` inventory rows (D P2). Dissent: none standing.

Drawing kept: none.

Correction 2026-11-21, A (leaf review B F2, F4; D G1, G5, G6): no category-coverage check is added (main already has one and a new row cannot turn it red); the one mechanical check is the page-title bounds agreeing with the guide, beside the existing meta-description bound case. The leaf also owns `## Process` steps 4 and 5 and the Validation section. The model's use of the rows is recorded by the held re-record on a new hand-written bundle `triage-inventory-rows` (one ordinary row per category, one missing-CSP row), since the edges bundle holds only `internal-link`; the plan is read by the seat with no expected value.
