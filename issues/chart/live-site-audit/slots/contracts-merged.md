# Contracts merged notes (A, B, D), 2026-11-21

Sources: slots/contracts-A.md, contracts-B.md, contracts-D.md. Tags name the slots that wrote the line.

## Q1 host
- 1a new thin skill plus seo blueprint (A,D). Reason: the seed asks for a selectable blueprint; the preflight checkpoint is the existing stop before paid calls (D). Cost: one new skill must pass `framework:verify:cheap` (A,D).
- 1b scope on `test-audit-technical-seo` (B). Reason: avoids a second setup/collection/review lifecycle. Cost: no blueprint chooser entry (B). Against: its `findings.json` feeds `technical-seo-fix` deliverable discovery; a second pack shape invites a wrong read (A,D).
- 1c recipe only: rejected (A,B,D).
- Pitfall: promoting the new pack to shared deliverables with no consumer; removed by no promotion until a consumer exists (D U3).

## Q2 organic
- 2a cut organic; pack only, client matched by `cid` (A,B,D). Evidence: page-selection.md P25/P26 and operator E1 (A,B,D); committed `serp-live.json` pack `cid` values equal the Buffalo and Sanborn `business-info` fixture `cid` values, checked with jq 2026-11-21 (D); no `resolve_goto_urls` needed for a `cid` match, about 2 s per task instead of 50 s (D). Cost: the seed's organic "outranks us" group leaves this audit (A,B,D).
- Pitfalls: report header names organic as not measured and the Chrome route that measures it (A,B); distinguish no pack, pack without the office, failed task (B); each pack item names phrase, place, device and answer datetime (B,D); paid pack items labelled `is_paid` (B).

## Q3 phrases
- 3a reuse `phrases.yaml` (A,D). Reason: one phrase owner (`arch-research-keywords`); removes the Ads call and the null-level rule (A,D). Cost: a project without `phrases.yaml` halts at preflight; `arch-research-keywords` sends `en` only, so a non-English project cannot produce it yet, the seed's own Croatian project included (D U2).
- 3b record-derived phrases plus `search-volume` (B). Reason: does not block a live site on a build artifact (B). Against: a second phrase rule beside the owner's, with an unobserved level rule (A,D).
- 3c ideas shortlist: rejected (A,B,D).
- Page join: `page-plan.yaml` `routes[].route`, `keyword`, `services` (arch-create-ia output; shape seen in `.claude/hooks/tests/fixtures/ia-spine/ia/national/run/page-plan.yaml`) maps a phrase to its live URL (D U4 asked; A checked).
- Pitfalls: print the keyword run date beside every volume (A,D); `phrases.yaml` path as a required preflight input (D).

## Q4 own pages
- 4a plain GET plus an installed parser (A,B,D). Observations: A 2026-11-21 GET of buffaloexterminators.com sitemap.xml (200 application/xml) and home (200, 55 KB), `node-html-parser` read title, 1 H1, 6 H2, meta description, 0 JSON-LD; B 2026-11-21 Bun fetch of example.com parsed with parse5.
- Pitfalls: save HTML, status, final URL, content type and capture time in the run folder so the report reads saved files only (B,D); a blocked or JS-shell page is a status row, never empty content (A,B,D); JSON-LD three states present/absent/unparseable (D); sitemap index and redirects as done-criteria (D); the fetch set is the sitemap URLs on the target host, listed at preflight (B).

## Q5 device
- 5a desktop depth 10 (A,B,D). Evidence: committed `serp-live.json` task data. Pitfall: name the device on every pack item (B,D).

## Q6 fix items
- 6b scripts write evidence; the analysis route's model writes each item with reason and source (A,B,D). Record function checks: item references an existing evidence row and source file, reason not blank (A,D). Limits: the model never says which side of a fact difference is true, it states the difference and asks (D); zero fixes is a valid report (B). The model step stays unproven until a run someone makes anyway (D).
- 6a rejected: a per-item operator quality call (A), an unfinished audit (B), false differences from formatting land on the operator (D).

## Q7 country and language
- 7a required `language_code`, no default (A,B,D). D narrows: under 3a no Ads call remains, so the search place is `read_place` from `facts/gbp-profiles.yaml` (already a DataForSEO canonical name) and no location list is required. B wants country SERP and Ads lists required (written under 3b).

## Q8 split
- 8a three leaves: L1 plan and page fetch, L2 evidence report, L3 skill, blueprint and model fix-list step blocked by L1 and L2 (D). Reason: deterministic scripts proven on fixtures apart from the model-facing step (signposts 5a). A checked: `scan-skill-shape.ts` only scans folders holding `SKILL.md`, so scripts can land before the skill file.
- 8b two leaves (B): prepare and report. Against: both write the same `SKILL.md`, so one blocks the other on a file (D).
- A's two-leaf skill-first pick rested on the unchecked scan; the check removes that reason.
- Pitfall: L1 and L2 disagree on run-folder layout; removed by the chart naming the layout once (D). The last landing leaf feeds L1's real output through the normal report entry (B).

## Q9 shared points
- (a), (b), (d) kept (A,B,D).
- (c) amended (B): a resume reuses saved answers at $0, but missing, failed or unanswered tasks can still charge; a new audit uses a new timestamped folder (B,D).

## Not asked, carried
- One search point per office from `read_place`, named on every item (D U1).
- Site URL is a preflight input, not the GBP `website` field, since that field is audited (D U5).
- Pack reads per head term in `phrases.yaml` (A).
- `arch-research-keywords` English-only limit is outside this chart (D U2).

## Where slots differ
- Q1: B 1b vs A,D 1a.
- Q3: B 3b vs A,D 3a.
- Q7: B lists required vs D `read_place` only.
- Q8: B 8b vs D 8a; A moved to 8a after the scan check.
- Q9 (c): B amendment, D and A kept the original wording.
