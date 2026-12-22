# Merged map: legacy-ledger-drip

Skipped relabelling: one consultant return. Seat B, address t707, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-21T12-46-28-888Z_1431852d-7944-4cb4-bd97-dc518cef352b.jsonl, collected 2026-12-21T12:56Z. Points tagged A (A's note, slots/map-A.md) and B (slots/map-B.md). Evidence at origin/main 6c2704d3f8.

## Points

P1 (A, B) The refusal is the implementation of operator decision QA-A1 (2026-09-28), not a defect in the rule. The report challenges QA-A1's premise "they do not need changes", not its other reasons (days of work, new look).

P2 (A, B) The rule's copies: drip apply run-drip-cadence.ts:427-431; republish republish.ts:38-40; approve resolve-gate.ts:183-185; audit audit-core.ts:359-370; domain purchase purchase-domains.ts:270-280 and domain-ready.ts:92-97; deploy preflight preflight/index.ts:136-156; contract map build-record.ts:36-40; schema ledger.schema.json:223-242; version change refused satellite-ledger.ts:304-332. These are constraints on any route, not guards to delete.

P3 (A, B) Docs contradict the code whichever way the freeze goes: README.md:156 promises a patch-only apply on 0.3.0; admin-satellite-publish-cadence/SKILL.md:43 shows a 0.3.0 success receipt. (B) A patch alone would publish nothing anyway, since the parent enters v2 only for an open cycle (SKILL.md:40-54).

P4 (A, B) runbook.md:117's "content generation refuses" clause has no matching version check in write-satellite-content (prepare-briefs.ts:793-802 validates shape only).

P5 (A, B) The legacy builder is deleted (commit 3c0a2ce8f6). (A) The surviving QC-C1 piece rewrites on-disk 07-build/dist HTML and redeploys it through dev-cf-pages-deploy `mode: link-removal-only` (deploy-link-removed.md:18-24, link-resolution.ts:230-241).

P6 (B) Entry order: the wrapper commissions a proposal before apply, so missing citations can stop first and a proposal may be written before the refusal; a frozen dry run skips the baseline check and proves nothing about deployability (proposal-context.ts:48-67, run-drip-cadence.ts:539-545).

P7 (A, B) Route keep frozen (A R0, B O1): docs aligned with the refusal, #1090 closed on QA-A1. No live exposure. Owed content stays undeliverable through the framework. (B) Confirm who owns the obligation instead of treating hand edits as supported.

P8 (A, B) Route adopt into the current workflow (A R1, B O2): migration plus renderer inputs, citations, build record, snapshots. Strongest long-term property: ordinary networks afterward. (B) Renderer default 1.19.0 requires a site-design package (render-sites.ts:175-199); a copied dist or fabricated record proves nothing; a no-content replay against published output must pass before a site counts. (A, B) The look changes unless the renderer reproduces the legacy design, which nothing shows; that fails signpost 2a.

P9 (A, B) Route content on the published legacy output, no migration (A R2, B O3): keep existing page and asset bytes, add articles and named discovery changes. (A) Shell from an existing page of the same site, ledger records the patch only. (B) It is a second supported publication path, not a use of the shutdown command; whole route and asset set compared, only authorized differences allowed.

P10 (A, B) The standard drip is mostly edits: four of five idea kinds change existing pages or links (run-drip-cadence.ts:218-222). Additions-only route delivers only new_articles.

P11 (A, B) Route rebuild from historical source (A R3, B O4): reverses the retirement decision; legacy-route Taken foreclosed repairing the legacy route. (B) Viable only if original source, assets and tool versions survive and replay matches; needs separate authority. (A) Not a real option.

P12 (A) Trap: a shell page carrying the client link duplicates it on every new page. Removal: strip client links from the shell, place links only by the link plan, compare client-link count, words, destination and placement per site before deploy.

P13 (B) Trap: holding one site out is not omitting its proposal; opening a cycle stamps every full live site and network comparison reads non-cycle sites (run-drip-cadence.ts:499-507,613-614; audit-core.ts:803-878). Removal: a mixed proof with one held site unchanged and one completed.

P14 (B) Trap: a receipt is not a replayable snapshot; deploy derives the project name from config while shutdown uses the receipt (deploy-core.ts:169-192, shutdown-core.ts:160-216). Removal: confirm serving project, account, domain and links against published evidence; run shutdown and abort after a second quarter on copies.

P15 (B) Trap: opening, activating and finishing are separate; crashes between them can double-publish or leave a stale serving version; discard restores local files only (deploy-core.ts:519-607, discard-update.ts:65-138). Removal: interruption tests at both points, the next quarter, no double publication. (A) Record the deployed tree hash per site as link-removal does.

P16 (A, B) Unknown without client records (N1): whether 07-build/dist, persona, sitemap and pages exist in drip-readable forms; 09-deploy entries; one shared layout. (B) Request control roots and artifact roots, network research, historical source, receipts and published-output evidence; status, cadence and teardown read different locations.

P17 (B) Confirm the obligation, its start, the first outstanding quarter and the content owed per network (N2); the report only says one is overdue.

## Leanings

A's current leaning on the freeze question (one position among the rest): the operator decides. If the obligation in N2 is real, the content route on the published output (P9) with named discovery edits; else keep frozen (P7). Adoption (P8) only if a new look is acceptable, which reopens signpost 2a.

B's position: keep the freeze unless the obligation warrants an exception; prefer adoption only with parity and mixed-site proof, otherwise the content route if additions suffice.

## Not carried

- P11 restore or rebuild from historical source, tags A, B: ground, a taken answer (legacy-route Taken foreclosed repairing the legacy route) plus the extra moving part of a second old toolchain. Listed in the round as excluded, not offered.
- B's "prefer adoption only with parity proof" ordering, tag B: ground, signpost 2a (look unchanged) plus P8's unproven renderer parity; A orders the content route first when content is owed.
- A's "ledger records the patch only" detail (P9), tag A: ground, P3, a patch alone publishes nothing; the publication record is a leaf design question, not a map point.

## Open questions

- Q6 freeze: operator only.
- Q7 what is owed per site: additions only, or named edits to existing pages and links.
- Q8 route given the copies (waits on N1).

## Where positions differ

- Route order when content is owed: A content route first, B adoption first if parity is proven.

## Rebuttal map-rebuttal, 2026-12-21 (skipped relabelling: seat B, t707, same session as above, collected 2026-12-21T13:0xZ)

- B defends P8 against A's leaning and the not-carried adoption ordering: unproven parity is not proven incompatibility; prefer the existing workflow if an unchanged replay and a held-site run pass on the copies, else the content route only for what it covers. Outcome: carried. The route is chosen after N1 by that test, not by the operator round; A's earlier order is withdrawn.
- B corrects P12: on footer-plan sites every routed page carries the client anchor (link-payload-core.ts:68-73,98-102; link-resolution.ts:124-133), so a new page raises the site's count under any route. Outcome: carried. Signpost Q2's count limit is corrected (forks/signposts.md) to existing pages unchanged and new pages following the site's link plan.
- B corrects P10: four of five kinds being edits says nothing about the volume owed. Outcome: carried, no route ranked by volume.
- B corrects P5: shutdown checks the tree against the receipt and edits a work copy; restore uses a separate source (shutdown-core.ts:121-142,183-216). Outcome: carried; the content route never overwrites the only published baseline.
