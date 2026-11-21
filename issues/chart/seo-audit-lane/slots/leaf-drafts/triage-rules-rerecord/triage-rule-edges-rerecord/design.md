# Design: triage-rule-edges-rerecord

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

### csp-report-only (forks/csp-report-only.md `## Taken`; A's pick under full autopilot, not operator words)

A's pick under full autopilot (signposts: A), 2026-11-21, not operator words: 1a.

The missing-CSP row in `spider-findings-triage.md` says the crawl sees only the enforcing `Content-Security-Policy` header, that a `Content-Security-Policy-Report-Only` stage is not confirmed by a re-crawl and does not clear the finding, and that the plan names a direct response-header check for that stage; the finding clears when the enforcing header ships. #791 is a partial match (B F4): the leaf does not carry it in `sources`; it stays open on GitHub with its uncovered part (a crawl crediting a Report-Only stage) under Off route. Needs row N9 is no longer consumed.

Reason: signposts 4a and 7a; the false thing on main is the plan step the crawl cannot confirm (D P5); capture needs a person's GUI profile change on the crawl host, a new digest that unmatches every recording, new columns in `internal_all.csv`, and still leaves the warning count unchanged. Rejected: 1b capture; custom extraction (HTML only); suppressing CSP rows (no signal). Standing dissent: B prefers capture, the only option that lets the crawl credit rollout.

Drawing kept: none.

Correction 2026-11-21, A (leaf review B F5, D G7): no keyword grep over the skill folder (committed recordings mention Report-Only and stay as recorded); the row is read by the seat, and the model's wording is recorded on the held re-record's `triage-inventory-rows` case.

### sitemap-child (forks/sitemap-child.md `## Taken`; A's pick under full autopilot, not operator words)

A's pick under full autopilot (signposts: A), 2026-11-21, not operator words: 1b, sourced and narrowed after two final-shape checks.

A sitemap member is dropped from members, bad members and orphans when either holds:
1. it is the `Source` of `XML Sitemap` rows (a listing sitemap file, no internal row needed; D E5.2);
2. its Internal:All row has status 200 and a media type, trimmed and lowercased before `;`, of `application/xml` or `text/xml`, the XML media types of RFC 7303 (https://www.rfc-editor.org/rfc/rfc7303, read 2026-11-21) (B F1, D E5.1, E6).

Binding done-criteria (one right answer each): index→child→pages gives the same members as the flat sitemap; index→index→child drops both files; a non-200 child with an XML or HTML error body stays `non_200_member`; flat g2b keeps 57 members; an index whose children list no pages writes no missing-page findings and its coverage gap says only sitemap files were listed, through `appendGap`'s extra field, not that `XML Sitemap` rows are missing (B F1, D E5.3). Stated limits: a child with no Internal:All row that lists nothing stays `member_without_internal_row`; a non-XML-typed child that lists nothing stays a member. The index fixture is hand-written (no index crawl on this machine).

Reason: the source rule alone cannot see an empty or unread child (B F1, D C1); the media type alone misses a gzip or oddly typed child that lists pages (D E5.2); both are one-right-answer signals with a source. Signpost 4a: fix at the producer. Rejected: 1a alone (leaves the empty-child false orphan); routing children to `bad_members` (renames the false finding); `.xml` suffix; `sitemaps_all.csv` (closed #538). Dissent: none standing.

Drawing kept: none (no visual choice).

Correction 2026-11-21, A (leaf review slots/leaf-review-B.md F11, slots/leaf-review-D.md G10, G11): the leaf also owns the member-rule sentences in `spider-findings-ingest.md` "Sitemap membership" and `docs/consumer-design-notes.md`; the gap is written with `missing: ["XML Sitemap page rows"]` and `recovery: "the sitemap lists only sitemap files; check that each child sitemap lists pages"`; criteria speak of mapper output only, since `links-inlinks` keeps raw `XML Sitemap` edges; a file that is the `Source` of `XML Sitemap` rows is excluded whatever its status.

/home/ivan/.akrogon/releases/63efc2d70ff02bd2d3229005cb103aee5741a459/skills/chart-issues/assets/standing-design.md

Interpretation: a fresh model call because model-facing inputs changed, under the covering N1 grant only; recordings are re-recorded, never hand-patched; the plans are the model's choice, read by the seat, and mechanical checks cover provenance and fact integrity only.

## Leaf architecture

- Owned: the new bundle `.claude/skills/test-audit-technical-seo/kit/fixtures/triage-inventory-rows/` (manifest and `raw/`, hand-written, labelled), `.claude/skills/test-audit-technical-seo/kit/fixtures/recordings/triage-rule-edges/` and `.../triage-inventory-rows/` (re-recorded, never hand-patched), and the triage-rule-edges and new cases in `.claude/skills/test-audit-technical-seo/test/ingest-recording.test.ts` (D G3).
- Existing triage-rule-edges plan-wording assertions (`unclassified-finding` count, `too long` / `too short`, `review-needed` in item text) are expected values on the model's choice: each is deleted with its reason or kept as a fact-side check on `findings.json` (D G2, G3). The committed plan's `U1` item sits outside every `###` block, so the current count check reads 0 on a plan that has one (D G2).
- The edges bundle `.claude/skills/test-audit-technical-seo/kit/fixtures/triage-rule-edges/` is not edited: other deterministic tests read it.
- The driver (`.claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts` `main`) removes its `--dest` before `createReplayConsumer` checks a clean worktree, so `--dest` is always a scratch directory outside the repo (B F1). The driver stages only `manifest.json` and `raw/`, so neither case carries pagespeed data. The leaf owns neither driver's implementation.
- Not blocked by `pagespeed-doctor-setup` (no recording covers setup) or `pagespeed-lab-samples` (no pagespeed data staged).
- The modernmedicalfl and technical-page-inventory recordings owe no re-record from this chart: their replays assert ingest output, not the triage plan.
- Last run: 254 s wall for one session (triage-rule-edges meta.json 2026-11-05).
