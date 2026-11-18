# Note 1 to business-facts: new proofs (operator asked the door to notify you)

Operator 2026-11-15, verbatim: "double check that in their API, they must be returning secondary categories, as well." / "try it on different random businesses, to make sure that buffalo exterminators isn't an exception" / "ok, find the best combo to extract this info with DataForSEO" / "notify the consultants, and continue working"

The fork's P8 premise ("API returns no secondary categories") is corrected by proofs run by A on 2026-11-15 (raw answers in A's scratchpad, costs inside N2):
- Business Listings search (`business_data/business_listings/search/live`, title "Buffalo Exterminators", 50 km around Buffalo, $0.013): all three offices in one call with place ids; Sanborn has additional_categories ["Service establishment"], Buffalo and Niagara Falls null.
- `my_business_info/live` by place_id on Sanborn ($0.0054): ["Service establishment"]. So the endpoint does return secondaries.
- Google Maps SERP (`serp/google/maps/live/advanced`, depth 20, $0.002 each): 64 of 102 listings across med spa (Summit NJ), plumber (Houston), dentist (Chicago), personal injury lawyer (Phoenix), roofing (Denver), plus 4 of 20 pest listings in Buffalo, carry secondaries (up to 9).
- Existing `bun run integration dataforseo business-info` by place_id on a Chicago dentist and a Denver roofer ($0.0054 each): all 9 secondaries each. One primary differs by endpoint (Maps "Dentist", my_business_info "Dental clinic").
- `services` null on every call.
Reading: secondaries are retrievable; Buffalo Exterminators simply has none meaningful set.

If you have already returned: append an `## Addendum after note 1` to your return file only where these proofs change your position, then send the same done line again. If you are still working: fold them in. Also answer, in your notes or addendum: which DataForSEO combination best gets each location's place id, primary and secondary categories (and anything else IA needs from the listing), fast and with the fewest new parts, given the integration's existing commands (`integrations/dataforseo/README.md`).
