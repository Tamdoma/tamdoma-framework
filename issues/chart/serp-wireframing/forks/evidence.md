# Evidence: from saved reads to section evidence

## Question

### Q1. Which competitor pages does wireframing parse for a page, and who filters them?

competition-read-skill saves one Google read per read page (positions 1-20, hostname and pathname only, S9, S17). IA's `detection/competitors` (ia-skill-revamp) marks real competitors in each read, with its output shape left "Open for the plan" (`issues/open/ia-revamp/ia-skill-revamp/design.md`, Leaf architecture). The intake wants consensus from the top 10, "information gain" from low-authority or forum pages that rank, and a page-1 vs page-2 differential. Options: reuse IA's competitor marks (one classification per read); wireframing classifies page type again (directory, article, service, product) for its own denominator; parse every result 1-20 and let digests carry the type.

### Q2. What does the parse give the model, and how are UI elements and depth decided without media counts?

S10: DataForSEO `content-parsing` per competitor page, scripts write capped digests, the model reads digests only. P-W1 (forks/wireframe-unit.md Findings): content parsing returns headings, text and occasional `table_content`, no image, video, list or accordion counts; `instant_pages` gives only page-level `images_count` and word count. Options: digests of headings + short excerpts + word counts per heading, UI elements decided by the model from what the section must resolve (tables for multi-option comparisons named in the text); add `instant_pages` for image counts; add `on_page/raw_html` for element counts; extend the Haiku browser reader to count elements (changes a handed-off skill).

### Q3. How is S1's page-2 punish test counted, and what does a drop or a banned topic leave behind?

S1: a GBP-locked topic drops from the landing page only when it is consistently present on page 2 (positions 11-20) and absent from the winners. The intake also wants a page-wide banned-topics list from the same differential. Open from ia-revamp (CHART.md Fog): the counted input and the record a drop leaves are unnamed; the Omission Waiver Contract accepts only `consensus` today (`arch-create-wireframe/kit/contracts.md`). Defaults (who counts as a winner, how many page-2 hits make "consistent") are S5 named defaults in one settings file; which file (the keyword skill's settings file named by ia-revamp as rule owner for merge bands and search limits, or one in the wireframe skill) is part of this question.

### Q4. Do SERP features (People Also Ask, AI Overview, image and video packs) enter the wireframe?

The saved reads hold organic results only (competition-read-skill brief). S8 removed DataForSEO SERP from wireframing. Options: leave features out; extend the reader to note feature presence and PAA questions (a change to a handed-off skill, new leaf blocked-by competition-read-skill); one DataForSEO SERP call per read page for features only (conflicts with S8).

### Carries

- Same carries as forks/wireframe-unit.md, plus its Findings P-W1 and reader map (facts only).
- Merged map: W1-W5, W9-W11 in `issues/chart/serp-wireframing/slots/map-merged.md`. Claims corrected there: DA unavailable; 60%, 3x2 and page-2 test have no primary source; word count not a Google factor.
- P28 (ia-revamp page-selection Findings): content parsing returned full markdown for 7 of 8 competitor pages; a Cloudflare-protected page returned nothing.

## Findings

Exchange 2026-11-15: blind notes slots/forks-{A,B,C,D}.md, merged slots/forks-merged.md, rebuttals slots/forks-rebuttal-{B,C,D}.md. P28 and P-W1 are the content-parsing proofs (cost, output shape, no media counts, Cloudflare page empty). `integrations/dataforseo/shared.ts` marks a task `answered` on status 20000 without checking content (D).

## Taken

A's pick 2026-11-15 (autopilot; S1, S5, S8, S10, S15):

- Q1 reuse IA's competitor marks, one classification (A,B,C,D). Parse list = IA-marked real competitors in positions 1-20 of each read, capped per read by a named default, deduped by the integration's fingerprint reuse (C,D). The digest script decides `usable` from content, and every count shows its denominator (C,D). Information-gain triggers come from `write-research-voc` (already gathers forums, Q&A and People-Also-Ask before IA) and from topics rare among winners (D). The marks file shape is set by ia-skill-revamp's plan ("Open for the plan"), so the evidence leaf is blocked-by ia-skill-revamp and reads the landed shape. Rejected: all 1-20 (directories in the denominator, double calls against N3's 500); a second classification (B; two answers to one question). Standing dissent: B wants forum and article results from the read itself parsed and shown separately.
- Q2 script digest per usable page: position, mark, ordered headings, words per heading, capped excerpt, flags countable from text (question heading, step heading, `table_content`, price pattern). The model reads digests only (S10). `blocks` are chosen from what each section must resolve, with the table/steps/FAQ rules in the pattern library. Image slots stay design's (`design-bootstrap-image-slots`, `_shared/scripts/image-slot-assignment.ts`). A script refuses a brief holding a long excerpt match (no copied competitor text). Caps in the defaults file; oversize units refused by the existing `batch-lane.ts fit`. Rejected: `instant_pages`, `on_page/raw_html`, extending the browser reader (A,B,C,D).
- Q3 defaults file `arch-create-wireframe/data/wireframe-defaults.json`, value plus source per key (pattern `test-audit-technical-seo/data/cwv-thresholds.yaml`) (A,B,C,D). The model maps digest headings to topics with rank hidden; a script joins rank and counts (D). Lock and alias matching uses `facts/services.yaml` aliases (C). Punished = at least 5 usable pages on each side, 0 of the usable winners (1-10) and at least 60% of usable page-2 pages (11-20) (B; C,D rebuttals). Fewer than 5 usable on either side = `inconclusive`, lock kept (B,C,D). A drop writes an `omission_waivers` entry with `source_tier: lock`, the lock key, the read and the four counts; the traceability gate recomputes it and refuses an unbacked drop as `UNADDRESSED_LOCK` (D). Banned topics use the same counts; `not_offered` covers a competitor topic for a service absent from the record service list (D). Rejected: keyword settings file (other owner); top-5 winners (2-3 usable pages, D W2); one-winner tolerance (S1 wording).
- Q4 SERP features stay out (A,B,C,D). Question topics come from winner question headings and VoC. Recorded in Off route.

Final-shape fill 2026-11-15 (A, autopilot; check slots/forks-final-check-{B,C,D}.md; D weighted). Pending a focused re-check (slots/forks-fill-check-{B,C,D}.md) because K2, K3 and K5 add or move a mechanism.

- K4 (D F4) replaces "position, mark" in the model-read digest: the digest the model reads carries an opaque page id; position and mark stay in the script's index and are joined after mapping. Gate: no position or mark key in a model-read digest.
- K8 (B3) adds to Q1: the parse-list script deduplicates URLs before submission, keeping every read and position reference, because `runIntegration` refuses an input holding the same task twice (`integrations/dataforseo/shared.ts` `fingerprintTask` check); saved responses are reused across calls.
- K11 (D F8) replaces "capped per read": the cap is per side (positions 1-10, 11-20), and the defaults check refuses a cap per side below the 5-page floor. Thin gets its own key (`thin_min_usable_page1`), not the punish floor; the evidence leaf sets its value from the usable-page counts in its Buffalo recordings and records that source in the defaults file.
- K12 (D F9) replaces "absent from the record service list": `not_offered` = the topic's service has no service page in the IA tree or is listed in `facts/services.yaml` `never_page`.
- K13 (D F10): the evidence leaf consumes a mark for every saved position 1-20 per read (ia-skill-revamp What "marks real competitors in each saved read"; competition-read-skill saves positions 1-20). The parse-list script refuses a read with unmarked saved positions, naming the read, so a narrower landed shape fails loudly. ia-revamp contracts are not edited (handed off).

Second fill 2026-11-15 (A, autopilot; re-check slots/forks-fill-check-{B,C,D}.md; D weighted). These replace the named earlier fills. The peer leaf review checks them in the drafted designs, so no further focused round is run.

- K12' (B1, C K12, D G4) replaces K12: `not_offered` = the topic's service matches no record offering in the business folder (the service records IA builds pages from), aliases from `facts/services.yaml` included. `never_page` services count as offered. Absence of a page is never evidence. Client facts win over a GBP lock (S1), so a lock for a service with no record offering is a client-fact conflict shown in the run log, not banned silently.
- K4' (D low): opaque ids come from the URL fingerprint, and model-read digests are sorted by id.
