# Locations and landing pages: slot C

## Q1. Landing pages

1. **One GBP profile (single-location PLB, and every SAB): the homepage is the GBP landing page**, targeting the broad business-type head term in the office city (cell "[business type] [city]", per S2 fill). GBP website field points at `/`.
2. **Multi-location PLB:** each office's **location page** is its GBP landing page, same target form for its city. The homepage is the brand page owning only the brand phrase. A locations hub exists for navigation and owns no query (keyword `-`, contracts Keyword Ownership).
3. The decision input is the count of **GBP profiles and their address visibility** in `facts/gbp-profiles.yaml`, never a model-inferred office count.

## Q2. Two offices in one city

4. If a second SEO target is needed at all, it is the **neighborhood** ("[business type] [neighborhood]"), only where volume exists. Street and "near <landmark>" phrases have no demand. Pack visibility does not depend on this: proximity to the point of search is Whitespark's local pack factor 2 (2026 factors), so the nearer office shows by geography.
5. **Challenge to E19 as taken:** the sourced same-city case did the opposite of a second landing page. Sterling Sky's Charlotte case (Hawkins, 2025-03-31, https://www.sterlingsky.ca/expand-in-a-large-city-without-hurting-seo/): "If you create a second Charlotte page, Google likely won't rank it." Both listings linked the **same** city page, neither was flagged, rankings rose. Recommendation: each office keeps its own location page for people, but the second office's GBP website field also points at the shared city landing page, the only owner of "[business type] [city]".

## Q3. Service-area business (hidden address)

6. Google allows a service-area business only **one profile for the whole area it serves**, with up to 20 service areas by city or postal code (Google Business Profile Help, "Manage your service areas", read 2026-11-15, https://support.google.com/business/answer/9157481). So an SAB behaves like point 1: homepage is its GBP landing page, targeting "[business type] [base town]". It publishes no street address (the address is hidden on Google by the business's own choice) and names the towns served.
7. **Replace SAB-6 entirely.** Nobody types "plumber Somerset County (Franklin Township)"; people type their town. New forms match PLB: menu service pages "<head term> <base town>", town pages "[business type] [town]" only where S7 passes, town+service only under S7's second gate.
8. SAB reads use the **base town from the records** for service reads, each candidate town for town reads. The hidden street address is never published or used as an anchor. A hidden-address office inside a PLB company (Sanborn: listing shows no address, P16) is a per-profile property: its landing page follows point 2, suppresses the street address, reads at Sanborn.

## Q4. A town claimed by two offices

9. Order of decision: **(a) the client record wins.** The fixture already partitions towns per office in `locations/<slug>/geo-areas.md` (client sheet source); that is a client fact under S1. **(b)** If both offices claim one town, the counting script assigns it to the nearer office by straight-line distance from the office coordinates in the saved `business-info` answers. **(c)** The operator can override in the services exceptions file. GBP service-area lists decide nothing: they are self-declared, editable, and both profiles can list the same town. The S7 town read then decides only whether a town page exists for the owning office; reads cannot assign ownership, they need the owner first to know which office city to compare against.

## Q5. Changes by step, risks, smallest check

10. `plb-locations.md`: PLB-1 reads profile count, city and address visibility from `gbp-profiles.yaml` and derives landing status per profile; PLB-3's Ask is replaced by the same-city rule (point 5); Keyword Assignment gains the homepage/brand/hub targets from points 1-2.
11. `process-local.md`: SAB-1 takes the base town from records (no parentheses anywhere); SAB-2 lists serviced towns, not parent counties; SAB-4's Ask is replaced by the S7 test; SAB-5 renames SERVICE-AREA to town pages; SAB-6 gets point 7's forms; the SAB validation lines "target PARENT GEO" and "base location in parentheses" are deleted. Detection stops asking PLB vs SAB: address shown or hidden per profile answers it.
12. Risks: the shared-city landing page makes office-level conversion tracking depend on GBP-level data, not the page; neighborhood targeting fails silently in small cities with no neighborhood searches (volume read shows it before IA commits); an SAB later adding a storefront flips profile type and landing ownership in one step.
13. **Smallest free check:** a no-browser dry run over the Buffalo records and saved business-info answers. It must classify Buffalo and Niagara Falls as shown-address, Sanborn as hidden-address, give every emitted keyword exactly one owner, and surface the fixture's own Wheatfield conflict (client sheet vs old site, noted in `sanborn-ny/geo-areas.md`) as an operator question instead of picking silently.
