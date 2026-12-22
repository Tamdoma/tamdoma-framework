# Offers, merged notes, 2026-12-18, batch `offers-notes-1`, labels a1, g4, r8

Sources: `sources/cold-outreach/best-first-offers.md` (report A) and `AI_First_Offer_Playbook.md` (report B).

## Evidence checked
- Neither report has reply, request, meeting or client counts for any item sent to manufacturers; manufacturer rows say "no evidence found" [a1 g4 r8].
- Confirmed: offering to send something 0.27% interested vs 0.11% for a meeting ask (Sales.co, keyword rule, observational) [a1 g4 r8]; Leadodo 3,570 emails: companies picked by site signs 1.60% positive vs 0.50% unpicked, naming the problem 2.35% vs 1.60% "not statistically significant (p = 0.238)" [a1 g4 r8]; Sales.co manufacturing 20,126 contacts, executives 21/9,966 positive, operations 1/2,687, engineering 0/640 [a1 g4 r8]; buyers want selection help, 66% of 1,009 technical buyers (online tools, not email) [a1 g4 r8]; customer words on own sites: about 1 in 5 manufacturers (19.6% testimonials of 420+, 22 of 100) [a1 g4 r8].
- Wrong or overstated in report A: B2BRepurpose called a controlled test, no arm counts [a1 g4]; GlobalSpec denominator 708 not 783 [g4 r8]; BrightLocal 85% means having a profile [g4 r8]; "7 or more required fields" has no source [a1]; RevSculpt counts partly derived or unreachable [a1 g4 r8].
- AI asked to "find problems" on false premises hallucinated 45.5% vs 4.0% summarizing given documents (First Page Sage) [r8]; supports script checks.
- Report B had no numerical errors on reachable links [r8].

## Chart-changing findings
- Terms confirmed: Trustpilot, Reddit, Thomasnet ban software reading or AI retrieval; G2 bans manual copying too; Meta and Google ad libraries give no US commercial ads by API; Thumbtack, BBB unreachable, stay closed [a1 g4 r8]. Add to `list-method.md` Out: Thomasnet, Trustpilot, Reddit [a1 g4 r8], plus Amazon, BBB, Thumbtack, Capterra [r8].
- VOC (6a): competitor reviews and forums are out for software; group and per-company VOC come from companies' own pages and permitted sources; `write-research-voc` needs a source allowlist [a1 r8 g4].
- Competitor-review and ad-mismatch offers are dead [a1 r8 g4].
- Roles: operations and engineering almost never reply; send to owner, executive, sales or marketing [a1 r8]; g4: direction confirmed, not a rule.
- 2b holds for addresses the company publishes; info@ from vendors is mostly guessed [a1 g4 r8].

## Offer set for manufacturers
All three: script-checked on the company's own site, no model, no match no email; items made after a yes.
- Quote request helper: forwardable RFQ with blanks, or a form-field fix. Trigger: the form lacks fields or guidance its own instructions ask for [a1 T1, g4 M1/M2]; 7 or more mandatory fields or a mailto-only RFQ [r8 M2].
- Choose A or B: three lines for two products in one family with published specs and no comparison [a1 T3, g4 M3, r8 M3]. Breaks on PDF unit swaps and safety parts.
- Broken main step: fails twice on two days, named in the email itself [a1 T4]; reproducible clean-session fault, marked screenshot and fix [r8 M1].
- Customer words: only where the company's own site has 2 or more quoted testimonials, about 1 in 5 [a1 T2; r8 as optional 4th]; g4 keeps VOC to after yes.
- Recommended sets: four offers [a1]; three without customer words up front [r8]; quote helper first on custom shops only [g4].

## Local later
Book versus request button [a1 g4 r8], broken mobile step [a1 r8], own-site customer words, no health [a1 r8], before-the-visit note [a1 g4].

## Choosing and testing
- Broken step first when it fits [a1 r8]; otherwise by reader role, owner/sales to quote helper, marketing to choose A or B [r8 g4]; or a seeded random pick, logged [a1].
- No statistical winner is possible in the manufacturer pool (7,813 to 16,000 per arm against 30,533 to 42,328 companies) [a1 g4 r8]. Judge each offer on the 15a scorecard per 1,000 and person minutes per item [a1]; drop an offer with zero requests in 1,000 [a1]. After-yes test of a short diagnosis vs a finished item needs 163 yeses per arm [r8]; g4's 199 per arm varies the paid next step.

## Operator only
Approve the offers, groups and script checks; one approved sample per offer; paid next-step scopes and client proof (N8); lawyer on quoting a company's own testimonial and screenshot back to it (N7); reviewer, backup and same-day capacity, about 15 items an hour (N9); whether a person may read barred sites by hand for group VOC [a1].

## Rebuttal and check, 2026-12-18, batch `offers-rebuttal-1`, labels a9, f8, w3, and helper qa-round4
- Customer words up front cannot be script-checked: deduplication, distinct buyers, relevance and legal checks need judgment; "1 in 5" counts any testimonial, so sites with 2 or more usable quotes are fewer and unmeasured; recommend customer words after the yes [a9 f8 w3].
- Quote helper trigger: missing guidance, not missing fields [f8].
- Role routing has no evidence and confounds offer and reader; the offer follows the script check; broken step first, then a logged random pick [w3 f8]; a9 prefers role fit.
- Operations 1 positive of 2,687 and engineering 0 of 640 count positives, not replies (13 and 3 human replies); pick by buying authority, not title [f8].
- Hand reading barred sites breaks list-method step 4 ("by hand included"); Reddit and G2 bar manual collection too; not an operator option [a9 f8 w3].
- Sample sizes: 7,011 per arm (report A) and 10,421 (report B), not 7,813 to 16,000 [w3]; a fair test needs that many companies fitting both offers, likely beyond the pool; zero requests in 1,000 warrants review, not automatic drop [f8 w3]. The after-yes test needs 326 yeses, about 65,000 people at 0.5% [w3].
- Thumbtack was reachable: automation needs prior written consent [f8]. US commercial ad coverage by API unproven rather than absent [f8 w3]. First Page Sage tested false premises [f8]. 15 items an hour assumes uninterrupted four-minute reviews [f8].
- Helper: four attributions corrected above.

## Rebuttal on the reshaped question, 2026-12-18, batch `offers-rebuttal-2`, labels c0, g7, u8
- A script check is code under `.claude/`, which a project cannot edit (`admin-factory-update`); entries pick a shipped check kind with settings; project browser steps may live as recipes under `.spec/workspaces/<ws>/browser-automation/recipes/` (`.claude/docs/browser-packs.md`); a new check kind is a framework change [c0 g7 u8].
- Extensions are chosen once per run from an allowlist and add no conditionals (`.claude/docs/extensions.md`); they cannot deliver a per-reply free item; one delivery skill reads the entry; extensions fit paid work [c0 g7 u8].
- Seed default offers from the package into `.spec/` on first use [u8]; key approvals by sender and group, freeze the promise per batch [g7].
- Before-the-visit note checks presence, not a fault; dropped from local starters [u8]. Roles default to control of the relevant page or spend; shared inboxes need an entry that allows them [g7 u8].
