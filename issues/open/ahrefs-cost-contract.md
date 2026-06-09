# Seeded Issue

## User Intent Snapshot

The operator wants the `backlink-portfolio-audit` blueprint to be **economically viable to run repeatedly across many client sites** without silently consuming hundreds of thousands of Ahrefs API units per run. A backlink audit should pull *enough* data to grade the target and benchmark a few competitors — not exhaustively download every individual backlink row for the target and a five-competitor fan-out. After running the blueprint against two projects in one day, roughly 800,000 of a 1,000,000-unit monthly Ahrefs quota was consumed, which the operator considers non-viable.

## Observed Symptom

Running the API-mode pull phase drives Ahrefs API unit consumption into the hundreds of thousands of units per run. The dominant draw is the per-link backlinks pull, configured to return the **entire** backlink set with no row cap, and then **repeated for the target plus up to five discovered competitors**. Competitors are frequently larger, higher-authority domains whose full backlink sets dwarf a local service business's, so the competitor pulls are typically the largest line items. The preflight credentials/quota check passes against a fixed floor threshold that does not model the actual row-driven cost, so the operator receives no advance warning of the real spend.

## Expected Behavior

A backlink audit should resolve competitor understanding from a **bounded, authority-ranked slice** of each competitor's profile, not the full link graph. Ahrefs API v3 cost is charged per **row returned** multiplied by the **fields selected** (50-unit minimum per request; some fields such as `traffic` cost 10 units/row). The endpoints natively support `limit`, `order_by`, `where`, `select`, and (for backlinks) `aggregation`. A viable audit should:

- pull the **top N referring sources by domain rating** per competitor, deduplicated per domain and capped (e.g. `aggregation=1_per_domain`, `order_by=domain_rating_source:desc`, `limit=100`);
- request only the fields the analysis consumes (omit expensive unused fields like `traffic`);
- cap the competitor set (e.g. 3, configurable);
- surface a **projected unit cost** at the preflight checkpoint, estimated cheaply (Ahrefs returns `x-api-units-cost-total` against a free test target, and the live `x-api-units-cost-total-actual` per call).

The target's own pull may remain deeper than competitors' because toxicity/disavow analysis depends on the low-authority long tail — but even there, expensive unused fields and an unbounded row set should not be the default.

## Violated Intent

External-API cost is meant to be bounded and predictable for a tool that runs across many client sites. The blueprint instead encodes the most expensive possible shape — every row, widest field set, broadest mode, repeated across the target and a five-competitor fan-out — with no `limit`, no authority filter, no field trimming, and no real cost estimate. The preflight quota gate gives false comfort: it checks a fixed floor (`target_pull_cost + 15 × 3 × per_endpoint_cost`) that is unrelated to the row-driven cost actually incurred.

## Why This Is Systemic

This is not a single bad parameter on one leaf. It is a cost-discipline gap across the whole API-mode pull surface and the preflight estimate:

- The per-link backlinks leaf uses `aggregation=all` (every link), no `limit`, `mode=subdomains` (broadest), and a wide `select` including `traffic` (10 units/row).
- The competitor-pull leaf re-runs all three endpoint leaves — including the uncapped backlinks pull — inline for each discovered competitor.
- The competitor-discovery cap is fixed at five (15 pre-dedupe).
- The credentials doctor threshold is a fixed floor that does not estimate row-driven cost, so nothing projects or caps spend.

The same uncapped pattern overspends on every site the blueprint touches, and worse on sites/competitors with large profiles. The contract for *how much data an audit pulls and at what projected cost* is what must change, not one call site.

## Broken Systemic Contract

The implicit contract "an audit pulls the complete backlink graph for the target and every competitor" is economically wrong for a per-row-billed API. The correct contract is: **competitor understanding is sourced from a bounded, domain-rating-ranked, per-domain-deduplicated, field-trimmed slice with an explicit row cap and competitor cap; the target pull is deeper but still field-trimmed and bounded; and preflight projects the unit cost (via a free-target estimate) and surfaces it at the checkpoint before any paid pull runs.**

## Scope Of The Problem

In scope (systemic):

- The API-mode pull cost contract for `data/ahrefs-backlinks-pull`, `data/ahrefs-anchors-pull`, `data/ahrefs-referring-domains-pull`, and their competitor fan-out via `data/ahrefs-competitor-pull`.
- Adding authority-ranked row caps (`limit`, `order_by`, `aggregation=1_per_domain`), field trimming (`select`), and a configurable competitor cap.
- Turning the preflight quota gate (`prep/ahrefs-credentials-doctor` plus the `phases/whole-skill-setup` threshold formula) into a projected-cost estimate surfaced at the user checkpoint.
- Preserving a deeper-but-bounded target pull so toxicity/disavow coverage is not lost.

Out of scope (local cleanup, explicitly excluded):

- The specific callbullseye.com run that surfaced this, or re-running its pull.
- Any one-off operator workaround for a single run.

## Recommended Direction

1. **Competitors:** pull a bounded, authority-ranked slice — `aggregation=1_per_domain`, `order_by=domain_rating_source:desc`, `limit=100`, and a trimmed `select` (e.g. `url_from,url_to,anchor,link_type,domain_rating_source,first_seen_link`; drop `traffic`). Prefer the `refdomains` endpoint where the analysis only needs referring-domain authority distribution.
2. **Competitor cap:** default to 3 (configurable via manifest setup), down from 5.
3. **Target:** keep a deeper pull than competitors for toxicity/disavow, but trim `select` (drop `traffic` and snippets unless used) and apply a sane bound (`limit` and/or `where` on dofollow / DR floor) instead of unconditional `aggregation=all` with no cap.
4. **Preflight cost projection:** estimate units before pulling by issuing the planned queries against a free test target and reading `x-api-units-cost-total`, then record and display the projected spend at the post-preflight checkpoint so the operator approves a number, not a floor.
5. **Field-cost awareness:** document per-field unit costs and select-set minimization as a first-class rule for every Ahrefs leaf.

## Acceptance Criteria

- A full API-mode run against a target with three competitors consumes on the order of low-thousands of units, not hundreds of thousands, with competitor pulls bounded to the top-N-by-DR per-domain slice. (Probe-validated reference: a lean competitor query — `aggregation=1_per_domain`, `order_by=domain_rating_source:desc`, `limit=100`, trimmed `select` — costs ~600 units per competitor.)
- No Ahrefs pull leaf issues an unbounded (no-`limit`) `aggregation=all` request as its default path.
- The `select` set on every Ahrefs leaf contains only fields the downstream analysis consumes; `traffic` and snippets are not selected unless a consumer requires them.
- The competitor count is capped (default 3) and configurable through manifest setup.
- Preflight produces and records a **projected unit cost** (free-target estimate) and the post-preflight checkpoint surfaces it before any paid pull.
- Target-pull depth sufficient for toxicity/disavow is retained while still field-trimmed and bounded.

## Constraints And Exclusions

- Do not lose target-side toxicity/disavow signal in pursuit of cost reduction; the long tail matters for the target only.
- Do not introduce a hidden hard cap that silently truncates the target audit without recording what was dropped.
- Keep the per-run quota line-item accounting (`manifest.quota_cost`, `manifest.pulls[]`) intact and extend it with projected-vs-actual reconciliation.
- Exclude one-off local remediation and the specific run that surfaced the issue.

## Sanitized Evidence Summary

- The per-link backlinks leaf requests `aggregation=all`, `mode=subdomains`, no `limit`, and an 18-field `select` including `traffic` (10 units/row); cost is row-count × field-cost with a 50-unit minimum per request, so an unbounded pull on a large profile costs on the order of hundreds of thousands of units.
- The competitor-pull leaf re-runs all three endpoint pulls, including that uncapped backlinks pull, inline for up to five discovered competitors, multiplying the dominant cost roughly sixfold (target + 5).
- The credentials doctor passes a fixed floor threshold (`target_pull_cost + 15 × 3 × per_endpoint_cost`) that is unrelated to the row-driven cost actually incurred, so no advance spend warning is produced.
- Ahrefs API v3 natively supports `limit`, `order_by`, `where`, `select`, and `aggregation=1_per_domain`, and exposes `x-api-units-cost-total` (free-target estimate) and `x-api-units-cost-total-actual` (live), which together enable bounded pulls and pre-spend cost projection.

## Grounding Anchors

- .claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-backlinks-pull.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-competitor-pull.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/prep/ahrefs-credentials-doctor.md
- .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md
- .claude/docs/reference-index.md
- issues/config.yaml

## Doc/Code Tensions

- `data/ahrefs-backlinks-pull.md` step 6 hardcodes `aggregation=all` with `mode=subdomains`, no `limit`, and an 18-field `select` including `traffic` (10 units/row), while Ahrefs API v3 documents per-row × per-field billing (50-unit minimum) and native `limit`/`order_by`/`aggregation=1_per_domain` support — the leaf's default is the most expensive shape the endpoint allows. (diverged)
- `prep/ahrefs-credentials-doctor.md` validates a fixed floor `min_quota_threshold` (the `phases/whole-skill-setup` formula `target_pull_cost + 15 × 3 × per_endpoint_cost`, confirmed in the `reference-index.md` skill row) that explicitly "does not compute clusters, discover competitors, or call … data-pull endpoints" and does not model row-driven cost, so a passing doctor gives no signal about the real per-run spend. (diverged)
- `data/ahrefs-competitor-pull.md` step 6 executes `data/ahrefs-anchors-pull`, `data/ahrefs-referring-domains-pull`, and `data/ahrefs-backlinks-pull` inline for each discovered competitor through `CompetitorInvocationContext`, inheriting the uncapped target shape with no per-competitor row cap or field trimming. (diverged)
- `analysis/competitor-discovery.md` fixes the discovery cap at `5 × 3 = 15` pre-dedupe (`discovery_cap: 15`, top-five clusters), with no configurable competitor cap. (diverged)

Grounding: .claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-backlinks-pull.md (diverged), .claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-competitor-pull.md (diverged), .claude/skills/test-audit-backlink-portfolio/subroutines/prep/ahrefs-credentials-doctor.md (diverged), .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md (diverged), .claude/docs/reference-index.md (read, partial: lines 138-358 omitted, skill contract row located at line 86), issues/config.yaml (read)
