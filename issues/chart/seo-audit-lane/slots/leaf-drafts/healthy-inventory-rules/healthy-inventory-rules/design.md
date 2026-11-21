# Design: healthy-inventory-rules

## Binding decisions, verbatim

### Signposts (forks/signposts.md; A's picks under full autopilot, not operator words)

Questions:
4. Where fixes sit. 4a fix the producer of the wrong state or the false check itself; no new acceptance path, gate or fallback unless a lock names it or nothing else catches the failure. 4b add an acceptance path per false positive. Steers #772, #762 and every checker leaf.
5. Proof and split. 5a recordings and synthetic fixtures; recorded evidence stays tied to the inputs it captured and changed behavior is proven separately; a paid re-record only when a leaf changes a model-facing input, under an operator-approved grant, one re-record leaf per recording family when several leaves change its inputs; deterministic work split from re-record work; one leaf per independently checkable outcome; blocked-by only on consumed output. 5b fresh live runs, one leaf per seed. Steers grants, the needs sheet and leaf split.
6. Consumers. 6a consumer repos are evidence, never edited; no migration of deployed sites; a producer that changes a field makes its consumer fail loud with no old-shape fallback, and a kit-file change's finding line names the re-copy. 6b leaves carry migrations. Steers every producer and kit leaf.
7. New capability seeds (#782 live-site DataForSEO audit, #745 ecommerce dataLayer events). 7a the smallest useful outcome inside existing machinery, no paid DataForSEO call at charting. 7b a full new blueprint. Steers live-site-audit and analytics-tags.

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

### healthy-inventory (forks/healthy-inventory.md `## Taken`; A's pick under full autopilot, not operator words)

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

/home/ivan/.akrogon/releases/63efc2d70ff02bd2d3229005cb103aee5741a459/skills/chart-issues/assets/standing-design.md

Interpretation: the rows are instructions for a model; the bound agreement with the guide is the one mechanical check (writer and checker share one rule definition); whether the model applies the rows is its choice, read by the seat on the held re-record, never a count or text match here.

## Leaf architecture

- Owned: the Rule Table, its guidance text, and `## Process` steps 4 and 5 and the Validation section (per-category counts, precedence, the 3xx collapse) in `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`, and the page-title bound case in `integrations/tests/seo-spider-subroutines.test.ts` (D G6, B F4).
- Every emitted category already has a Rule Table row (existing case "every documented ingest category is classified in the merged rule table without runtime gaps"); no category-coverage case is added (B F4, D G5).
- The Rule Table is a model-facing input of the `triage-rule-edges` recording; existing replays stay valid as recorded evidence of their old inputs until `triage-rule-edges-rerecord` re-records them (signpost 5a).
- Excluded: ingest emitters, the three existing `review-needed` inventory rows (`h2`, `hreflang`, `external-link`), dropping per-link rows (merged plan D6 in `issues/closed/ingest-runner/`), the missing-CSP row (owned by `csp-report-only-wording`).
