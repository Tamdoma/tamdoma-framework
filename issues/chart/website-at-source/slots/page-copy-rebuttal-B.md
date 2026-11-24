# page-copy rebuttal, slot B

Read 2026-11-23. `FW/` = `.claude/skills/`, `SEO/` = `FW/test-audit-technical-seo/`, `BUF/` = the Buffalo walk root, `MAP` = Buffalo's `meta-mapping.md`.

## D1 The merge puts me against the gate. I am for it, and against the parity rows

My K4 and QA1 said the summary line stops nothing. I change my pick: the duplicate fault lives in `SEO/scripts/check-seo-plan.ts` only.

- The summary script exits 0 and `planViolations` is not exported, so C's shape is two implementations of one check.
- The parity rows are redundant. `FW/test-verify/subroutines/verify/meta-content-coverage.md` already fails `META_PLAN_MISMATCH:<route>:h1` when a rendered H1 differs from the plan. A plan with no duplicate cannot render one.

Consequence of C's shape: three places hold one fact.

## D2 The mapping template is the wrong home

`SEO/kit/planning-meta-mapping-template.md` is the output format. Its sections `## Title Tag Guidelines Applied` and `## Meta Description Guidelines Applied` are emitted into every deliverable (`MAP` has both).

- A rule placed there is copied into each `meta-mapping.md` as an "H1 guidelines applied" section. That is the `## H1 Forms Applied` table Buffalo grew, which was stale after two passes (`BUF/.spec/workspaces/website/logs/testing/test-audit-technical-seo/2026-11-22-455f3973-...md:59`).
- The three `### H1 (P4)` sections already differ. Only the local one carries the outcome-page sentence.

Consequence: a second home in every deliverable. If one home is wanted for my K2, it is a library the three P4 sections name, never the output template.

## D3 `h1_by_template` groups on the wrong key

- Template, probe on `MAP`: `/` sits with 16 town pages under HOME, and 12 service hubs sit with 76 geo pages under SERVICE-LOCATION.
- Page plan, probe on `BUF/.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml`: `geo_area` 25, `city_service` 88. Each route carries `services` and `area` (`/bed-bugs/kenmore-ny`: `services: [bed-bugs]`, `area: Kenmore`).
- The operator's axes were pest and town (plan log `2026-11-21-dd2d7d81-...md:79`). Only `services` and `area` express them.
- C's field is optional on a record with nine importers, so every reader gains an absent state.

Consequence: one 88-row list on a key the operator never used. My conditional stands.

## D4 "No dependency" (A, C) does not survive the Buffalo copy

- #721 already does part of this leaf. Buffalo's installed `location-page.md` and `service-page.md` hold no "Add Internal Links" step. HEAD holds both. A HEAD leaf deletes the same text and rewrites the same § 7 line.
- #722 reverses it. Its § 4 line says shared material "points to the parent page for the rest (its link may appear more than once)". Landing later, it instructs pointer copy again. Review round `807d746d` then spread "has its own page" to about 49 routes under that brief.
- The seed lock says the verified fix becomes canonical. Nothing was verified on HEAD's 71-line brief, which has no "place every entry" rule.

Consequence: a HEAD leaf lands unpaid, then #722 undoes part of it. The #722 draft must be reworded in either placement, and a leaf here cannot edit another chart's draft. So fold, or `blocked-by` #722.
