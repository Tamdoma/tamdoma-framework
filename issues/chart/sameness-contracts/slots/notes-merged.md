# Merged notes — sameness-contracts (A merge of A, B, C, D, 2026-11-02)

Tags name the seats holding a line. Peer tags cite notes-B.md, notes-C.md, notes-D.md in this folder. A's own facts come from Explore reads and direct greps on 2026-11-02 at HEAD 77d0836490.

## Corrections found while merging

- X1 D's footer evidence quotes labels "Sponsored:"/"Partner:" on site-01/site-05 and a `site-design.md:65` line; #527 reports only "Greenwich location:" on site-4. D's Q-numbering also differs from the fork files (D answers its own questions, e.g. "topic-hub child link placement"). Merged by topic. (A)
- X2 D cites `prep.md:62` "place the author in the work" as a home intent example. Not present: `write-satellite-content/subroutines/phases/prep.md` Editorial direction has one paragraph (line 38) with no example intents (A grep 2026-11-02).
- X3 The consumer repo MDConsultingNY/dr-v-wellness default branch holds no `seo/satellite-network/dr-v-wellness-2026-q4` folder (gh api tree, 2026-11-02). The ledger, copy-evidence and run dates needed to explain #530's miss are not reachable read-only. (A)

## writer-skeleton

### Q1 outline authority and scope
- Code depends on part names only through `page-kind-parts.ts` `PART_LABELS` → `assemble-page.ts` `part_label_heading` (a banned-heading refusal), and the agreement test `direction-instructions.test.ts` (labels backticked in each template; `required_sections` token required). No code checks that parts are present; no code reads `body_link_host`. (A,B,C,D)
- `write-review-copy/subroutines/lanes/satellite.md` Input: "A `required_sections` entry the body lacks is a brief miss: restore it as its own section." The review lane re-creates the skeleton after content-verify. (B,D; A confirmed)
- Option a: delete `required_sections`/`optional_sections`/`body_link_host` lines and "Cover these parts" part lists from all 15 page-kind templates; keep each kind's real duties (ranked list under heading ending "ranked list", methodology note, comparison table, children linked once, contact/thank-you rules, no self-describing opening, disclaimer pointer) stated as duties, not parts; `direction.section_intents` is the only outline. (B,D; A)
- Option b: same, home/about/topic_hub only. (C) Cost: the same mandate stays on 12 kinds.
- PART_LABELS: delete it and `part_label_heading` (B; A); keep as a banned-heading list (C,D) so stale labels still refuse, and spine test `(e-untouched)` keeps its expected refusal.
- Delete the review-lane restore sentence. (A,B,D)

### Q2 client link host
- No fixed host; the sentinel stays anywhere a natural host exists (count 0 or 1 unchanged). (A,B,C,D)
- Rule: never in a paragraph where the publisher describes itself or its method; the client is never presented as the one provider the site reads or recommends. Enforcement: writer instruction only (C,D); writer plus the existing review lane (B). A: state it once in the shared writing brief `write-satellite-content/kit/quickref.md` `## Writing brief`, which both the writer and the review lane read (`satellite.md` Input "Rule: writer_brief_path"), so one definition reaches both with no new check.
- Rejected: deterministic paragraph classifier (A,B,C,D); repointed fixed host (B,C).

### Q3 required facts
- `required_facts` is not compared across sites (`check-editorial-direction.ts` `main` compares `section_intents` only); "general education" is in no source file. (A,B,C,D)
- B, A: prep guidance only: required facts are facts, never wording; a disclaimer or scope statement is not a required fact because `shared/disclaimer-instruction.md` is its single source. No new check.
- C: also extend the pairwise equality check to `required_facts`. A rejects: a new comparison on an input whose cause is removed by the prep rule (R3).

### Q4 heading floor
- The floor existed in release 521ffe4a (commit 0c971d4f98 is an ancestor). It runs in content-verify only, on every page of affected sites, when `sites.length > 0`. (A,B,C,D)
- content-verify precedes network-rendered-review, where the review lane edits bodies (and restores missing required parts as sections) without rerunning `verify-network.ts`. (D; A confirmed in blueprint order and `satellite.md` Process)
- Cause for dr-v-wellness unproven: pre-upgrade content-verify (C,D), closed affected set (C), exempt section-root titles (B), post-verify review edits (D). Consumer artifacts unreachable (X3).
- Pick: no paraphrase detector, floor unchanged (A,B,C,D, lock). D adds: run the floor again after the review lane. A: Off route; the restore rule is removed in Q1 and no report shows other review edits adding repeats.

### Q5 stock and proof cost
- New writes only; frozen bodies untouched. (A,B,C,D)
- No paid recording: the spine recording (`hooks/tests/fixtures/client-voice-spine/satellite-write/recording/`) is asserted by subroutine marker, not template text; removing mandates keeps `(e-compat)` green; all criteria deterministic. (A,B,C,D) If PART_LABELS is deleted, `(e-untouched)`'s expected refusal changes to a pass on the old capture without editing captured bytes (B).

## footer-label

### Q1
- `site-package-render.ts` binds `client_link` only; `footer_line` is audited in chrome.json but never bound in package renderers ≥1.12 (B,C,D). The checker (`_shared/scripts/check-site-design.ts` → `evaluateClientLinkPlan`) checks anchor count, position, text and target, not surrounding text. (A,B,C,D)
- Option a: the slot is the only text of its line: the nearest non-inline ancestor of `{{{client_link}}}` in `chrome.html` holds no text but the slot (inline wrappers allowed), checked in the site-design package validation at save, rule text in `SITE_PACKAGE_CLIENT_LINK` (copied verbatim into `site-design.md`, `site-design-repair.md`, enforced by `check-design-instructions.ts`). (B,C; A)
- Option b: regex of attribution words before the anchor in `evaluateClientLinkPlan`. (D) Misses "Greenwich location:".
- Rejected: bind `footer_line` around the link (B,C,D).

### Q2
- No migration; the rule applies whenever the check runs (next design save or repair). (B,C; A)

## ranking

### Q1 label
- `parseRanking`: google_rating → "Google rating", google_review_count → "number of Google reviews", else raw key. Schema label optional; builder default writes a label; operator ranking requires one. (A,B,C,D)
- Pick: delete the raw-key fallthrough so a label-less custom criterion halts naming the dossier path and geography; add `label` to the frozen dossier as a data fix. (A,C) B: also require label in schema and drop the Google derivation (one authority). A: keep the two fixed Google names; dropping them halts working pre-#328 networks with no visible defect.

### Q2 client-first
- Client-first is enforced in `build-providers.ts` (`validateProviders`, `rankGeography`, `rankWithOverride`), `generate-sitemap.ts` `loadProviderOrder` (+ comparison slugs `client = order[0]`, provider_review `order.slice(0,count)`), `content-weaver-contract.ts` `validateDossierGeography` and `assertPageLinks` (item 1), `assemble-page.ts` (`ranked_list_first_item_not_client`), `_shared/libraries/ranked-list.ts` `firstRankedListItem`, `link-payload-core.ts` rank rule, and prose in `page-kind-topn_list.md`, `page-kind-provider_review.md` ("reason for first place"), `repair-links.md`, `check-link-payload.md`. (B,C,D)
- Option a: drop client-first; client at its evidence-earned rank; consumers identify the client by name; rank link sits in the client's own item. (B,D; A) Reason: #529's expected behavior is the reporter's ("Nothing in the framework requires the client to be first"), newer than the 2026-10-29 autopilot pick.
- Option b: keep the lock; vary only what each site prints. (C) C asks the operator for the business call.
- Pitfalls: provider_review prefix no longer guarantees a client page (B,D); comparison slugs must use the client's name (D rebuttal earlier); client with no criterion value stays unrankable (D); ties: the strict-first special case goes, the general monotonic check stays (D).

### Q3 printed list
- Every topn prints the full order; comparison tables every ranked provider (B). Only provider_review is sliced. (A,B,C)
- B, A: drop the full-order mandate; print a contiguous prefix from rank 1 with true numbers, length the writer's choice, covering the client's rank on the planned top-N page; same for comparison tables. C: plan-drawn per-site prefix length K. A rejects C's draw: new plan field for cosmetic variety.

## Points where slots differ
- PART_LABELS delete (A,B) vs keep (C,D).
- Kinds: all 15 (A,B,D) vs 3 (C).
- Required-fact check extension (C) vs guidance only (A,B).
- Floor rerun after review (D) vs Off route (A).
- Footer: structural (A,B,C) vs word regex (D).
- Label: keep Google names (A,C) vs one authority (B).
- Client-first: drop (A,B,D) vs keep (C).
- Printed list length: writer's prefix (A,B) vs plan draw (C).
