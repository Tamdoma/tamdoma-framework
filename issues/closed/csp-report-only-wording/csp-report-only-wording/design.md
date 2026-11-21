# Design: csp-report-only-wording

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

### csp-report-only (forks/csp-report-only.md `## Taken`; A's pick under full autopilot, not operator words)

A's pick under full autopilot (signposts: A), 2026-11-21, not operator words: 1a.

The missing-CSP row in `spider-findings-triage.md` says the crawl sees only the enforcing `Content-Security-Policy` header, that a `Content-Security-Policy-Report-Only` stage is not confirmed by a re-crawl and does not clear the finding, and that the plan names a direct response-header check for that stage; the finding clears when the enforcing header ships. #791 is a partial match (B F4): the leaf does not carry it in `sources`; it stays open on GitHub with its uncovered part (a crawl crediting a Report-Only stage) under Off route. Needs row N9 is no longer consumed.

Reason: signposts 4a and 7a; the false thing on main is the plan step the crawl cannot confirm (D P5); capture needs a person's GUI profile change on the crawl host, a new digest that unmatches every recording, new columns in `internal_all.csv`, and still leaves the warning count unchanged. Rejected: 1b capture; custom extraction (HTML only); suppressing CSP rows (no signal). Standing dissent: B prefers capture, the only option that lets the crawl credit rollout.

Drawing kept: none.

Correction 2026-11-21, A (leaf review B F5, D G7): no keyword grep over the skill folder (committed recordings mention Report-Only and stay as recorded); the row is read by the seat, and the model's wording is recorded on the held re-record's `triage-inventory-rows` case.

/home/ivan/.akrogon/releases/63efc2d70ff02bd2d3229005cb103aee5741a459/skills/chart-issues/assets/standing-design.md

Interpretation: a wording change read by the reviewing seat; no keyword match stands in for it, and committed recordings stay tied to their inputs (5a).

## Leaf architecture

- Owned: the missing-CSP row in `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`.
- #791 is a partial match and is not in `sources`; its uncovered part (a crawl crediting a Report-Only stage) is Off route in the chart.
- Excluded: the crawl profile, `EXPORT_TIER_FLAGS`, the `security` and `security-missing-header` emitters, every other Rule Table row.
