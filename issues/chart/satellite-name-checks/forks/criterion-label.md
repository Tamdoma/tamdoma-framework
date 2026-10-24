# Criterion label

## Question

Q1. Where does the reader wording of the ranking basis come from: a stored `label` beside `ranking.criterion` in providers.json (filled at parse time for older dossiers), or a code-only derivation?

Q2. How strict is the methodology check: exact label (case-sensitive) or case-insensitive, and does link handling change?

### Carries

- `ranking.criterion` keeps its machine roles (evidence selector in build-providers.ts `expectedEvidenceProviders` and generate-sitemap.ts, binding key in content-weaver-contract.ts `resolveBinding`); never repurposed into prose (A,B,C).
- Renderer untouched (B,C). Autopilot: no human inside a leaf.

## Findings

- better-than-training · build-providers.ts `rankGeography` always emits `google_rating`; `rankWithOverride` copies any operator string; read 2026-10-21 · every default ranked page must print `google_rating` today (narrowed per B rebuttal F1: the check demands it; observed output not sampled).
- better-than-training · page-brief.schema.json `provider_context` is `{"type": ["object","null"]}`; prepare-briefs.ts sets `provider_context: inputs.geography`; assemble-page.ts uses `brief.provider_context` as `DossierGeography` without parsing; read 2026-10-21 · a stored label reaches the writer through the ranking it already receives, with no brief-schema change.
- better-than-training · ranking shape lives in arch-discover-providers/schemas/providers.schema.json `$defs/ranking` (additionalProperties false), arch-differentiate-satellite-anatomy/data/providers.schema.json, content-weaver-contract.ts `validateDossierRanking`/`DossierRanking`, generate-sitemap.ts Ranking type (C R3).
- Positions: derive in code (A,B); stored optional label plus derivation for label-less dossiers (C). C rebuttal X1/X2/X9: derivation still has to teach the phrase to the writer (a second copy, the drift class in LESSONS 2026-09-29), and #318's `treatment_menu_breadth: ...` prefix only goes away with a label. X3: refuse a missing label for new operator rankings at build, never at assembly or verify. X6: exact match keeps one string. B rebuttal F2: visible text versus link hole are separate; neither changes here. X5: closing the link hole re-breaks #318 workaround bodies.
- Merged notes: [slots/map-merged.md](../slots/map-merged.md); rebuttals [B](../slots/map-rebuttal-B.md), [C](../slots/map-rebuttal-C.md).

## Taken

A's pick (autopilot, 2026-10-21): Q1 stored label, Q2 exact label.

- Q1: `ranking.label` (reader wording) beside `ranking.criterion`. build-providers writes `label: "Google rating"` on the default path; an `operator_ranking` must carry a nonblank `label` and build-providers refuses it otherwise with an actionable halt. Both providers.schema.json copies, `validateDossierRanking` and every ranking type accept `label`. One parse function returns a ranking with a required label for any input: the stored label, else for a label-less (pre-fix) ranking `google_rating` → "Google rating", `google_review_count` → "number of Google reviews", any other criterion as written. Prep, assembly (reading `brief.provider_context`) and verify read the label only through that function. Reason: operator criteria are unbounded, so a stored label is the only non-guessing way custom criteria read well; it rides the channel that already reaches the writer. Rejected: code-only derivation (leaves #318's key prefix, needs a second writer-facing copy of the map); required label with a version bump (breaks every built network); humanizing underscores (guessing).
- Q2: methodology check requires the word methodology plus the exact label, case-sensitive; link handling unchanged. Reason: one canonical string for writer, allowlist and checker; published #318 workaround bodies keep passing. Rejected: case-insensitive (forms nobody taught); closing the link-text hole (a tightening outside this destination).
- Binding consequences: writer and repair text (page-kind-topn_list.md, page-kind-comparison.md, page-kind-provider_review.md, repair-links.md, repair-paragraphs.md, repair-review.md) name `ranking.label`, never the criterion; a published body printing only a raw known key fails verify after the fix and goes through the normal repair path (C); fixtures printing `ranked by google_rating` are re-recorded.
- Standing dissent: A and B first preferred code-only derivation; B did not endorse either writer-delivery mechanism.
