# Merged notes: ia-revamp tail forks (trust factors, support hub, IA speed) + L-b check

2026-11-15. Returns: tail-{A,B,C,D}.md.

## Part 0 (L-b check)
- One `read_place` for read and target; a hidden office whose `read_place` is another office's city joins that city's shared landing page (L3) (A, D). D adds a check: `read_place` must resolve in the saved DataForSEO `locations` output when the operator confirms it, else S10 stops every read for that office.
- Defect (B, C): a search place is not proof two offices are in one city; the shared page drops the hidden office's own city set and its towns (C: Sanborn serves Lockport, Wheatfield). C: two values, `read_place` (evidence) and own town (targets); L3 triggers on same target city only. B: confirm branch identities before merging; keep each GBP's facts and locks.

## Trust factors
- IA carries no trust slots, locks, sections or fact lists; wireframing places record facts by competitor evidence; gaps never invented (A,B,C,D).
- `trust_credentials_page` role: keep on About (B,C) vs remove from the enum, About stays an ordinary page (D).
- Record files today: `business/info.md`, `team/overview.md`, `customers/testimonials.md`, `services/<service>.md`, `locations/<slug>/info.md`; no named file for licences, insurance, guarantees (B,C,D). D: name one record path in the wireframing chart.
- Pitfalls: pricing page while records say "do not publish prices" (C: IA logs conflict, emits no page); invented credentials (S13 gap rule).
- Open: old-site-only claims as verified facts? (C); compliance disclosures competitors omit, where recorded? (B); who prompts for missing trust facts, which phase (D).

## Support hub
- No hub page, route, footer link or reserved row at build; first article arrives via IA `targeted/apply-change`, which adds hub + article + footer link together, then write-content targeted takes `add_unit_ids` (A,B,C,D).
- National `mapping/content-hub` stays for real pillars and spokes (A,B,C,D). Rule: hub row only when the mapping returns at least one article row (D); drop empty spoke placeholders and the B2B/B2C template Resources placeholder branch (C).
- `footer_support_hub` role: stays in the enum unused until the targeted change (C) vs removed (D).
- Pitfall: post-launch add-one-page chain unproven; put one added page in the end-to-end test (D). Open: who starts that chain (B,C,D).

## IA speed
- Four routes kept; no PLB/SAB route split (A,B,C,D). `plb-locations` + `sab-service-areas` become one local mapping step branching on the per-office record fact (A,B,C,D; D names it `mapping/local-pages`).
- Detection subroutines: drop all four, route from blueprint, type/model from records, missing fact halts via Missing Business Records lane (C,D; A for business-type) vs keep `business-model` and `ecommerce-model`, confirm supplied scope at startup (B). B's question: are scope and models guaranteed in every handoff?
- Ask-user steps in detection and PLB-3/SAB-4: drop (A,B,C,D).
- `structure/url-design`: keep (A,B,C) vs drop, URL Rule and slug format live in contracts and the script does the duplicate check (D).
- Kit process files: drop entirely (C) vs keep only their checklists (D) vs keep only what no subroutine says (A).
- Competitor marking step first on every route (A,C,D; D names it `detection/competitors`).
- Output fields (C,D tables; B audit-before-drop): keep tree columns name/URL/TYPE/pageType/keyword, page plan YAML, navigation file (declare in `produces`, D), Business Context type+name, Content Hub Map, Handoff Decisions/Open (D) vs drop Handoff Notes, log has them (C). Page Summary: keep type+count for wireframe extraction (D) vs drop (C). Emoji + Legend: drop (D) vs keep for the operator (C). Drop: phone/HQ in Business Context (C,D), Template Type Registry prose (C,D), per-page sections and Page Details (D, readers move to wireframe output under S6/S16), never-written subroutine outputs (`confidence`, persona map, funnel, gap analysis, breadcrumb and feature-flag maps) (B audit, D drop), `customers/testimonials` discovery category (C).
- Also (D): output file name disagrees in four places, fix in the same leaf; `test-audit-deliverable/libraries/rules/architecture.md` is stale vs tree format, change with it; `targeted/apply-change` loads all seven libraries, load by scope; every IA `SKILL.md` edit in one leaf so the paid `keyword-intent` recording runs once.
- Pitfalls: dead variant conditions after route changes (LESSONS; grep removed names in done-criteria) (A,C,D); a field dropped on grep alone may have a prose reader (B: audit; D: final heading grep per drop); Page Summary drop must ride with the wireframing leaf (C).
