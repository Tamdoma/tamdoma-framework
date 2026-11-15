# Signposts missed angles (slot D)

## 1. Missed signposts

M1. No usable SERP data for a page (no key, thin SERP, failed fetch)? a) stop that page, operator gives another query or records a waiver, b) fall back to the old pattern libraries, c) widen the geography automatically. Recommend a. Steers: whether old libraries survive, gate design, script error paths, small-town builds.

M2. Which pages get SERP wireframing? a) every page, b) only pages IA marks with a target query, while about, contact, legal and the support hub use fixed patterns, c) operator picks per run. Recommend b. Steers: paid calls per build, the `page_role` handoff, run-time intake.

M3. Where do GBP categories, the margin filter and primary queries live? a) operator types them each run, b) business records, written once and read by IA and wireframing, c) fetched from DataForSEO business data. Recommend b. Steers: operator stops in both charts, record fields, handoff. Evidence: no skill or integration holds a GBP category field today (grep 2026-11-14).

M4. Projects mid-build on old wireframes? a) new contract only, old projects rerun wireframing, b) readers accept both formats. Recommend a. Steers: every reader leaf under S3, fixtures, gate code.

## 2. Cut or rewrite

- Cut S2. The pipeline settles it: IA output feeds wireframing.- Cut S7. The "framework patterns only" rule and the existing `verify-section-traceability` script settle the split. Leave it to a fork.
- Rewrite S5. Option b deletes most of the brief. Ask instead: a) scripts apply thresholds and gates block on them, b) scripts count, the model decides with thresholds as named defaults, gates check traceability only. Recommend b.
- Rewrite S3. The reader list misses `arch-design-landing-wireframe`, `write-draft-landing-copy`, `arch-template-build-batch` and the `targeted` route. Name them in or out.
- S6: move the budget part to the needs sheet.

## 3. Missing needs rows

- N6. Spend cap per production build (pages times one SERP call plus about 20 page fetches). Separate from N2's test budget.
- N7. For the N5 fixtures: primary and secondary GBP categories, service list, and services the client does not want calls for.
- N8. One national or B2B fixture and one e-commerce fixture (target query, country). S6 promises one live run per site type.
- N9. DataForSEO account with a funded balance and the SERP and on-page APIs enabled. Confirm whether sandbox data can prove thresholds.
