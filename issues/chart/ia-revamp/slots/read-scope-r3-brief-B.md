# Brief: read-scope round 3 consult, slot B

Goal: two narrow design points for the operator's next answer. Read /home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/forks/read-scope.md sections "Consult round 2" and "Operator round 3" (verbatim operator words, what is taken, what is open). Do not reopen taken items.

- R1b No provider-seeking term in a service group. Operator: "don't skip it, try to find the best most commerical option. For example service + city, or another variation that's the same". Design how the keyword skill finds and checks that variant using existing framework mechanisms only (the grouping model pass, the existing DataForSEO search-volume command, the existing thin-read stop). Say who builds candidate phrases, how volume is checked, what is read when every candidate is null or 10, and whether the read and the page target stay the same term.
- R6 Geo-area pages. Operator: geo areas are already in the shared business folder (geo-areas.md); "we need to do the search volume for them or even do some demographic analysis to do the biggest ones". Location pages and office service pages mention them. Design the ranking: search volume per geo area (which terms, which location codes, what when Ads has no code or reports 10/null), population or other demographics (which source, does any existing framework step already collect it, e.g. write-research-voc local facts), or both. Recommend how many get pages (number or rule), whether town-specific facts stay required (round 2 consensus), and neighbourhoods inside the office city.

Format: per point, pick, cost, rejected options with one reason, evidence with tier and source, pitfalls. Plain short sentences.

Reading rule: named sections, bounded output, never line ranges; never open any env file other than .env.example. No paid calls, no Google loads.

Report step: write /home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/slots/read-scope-r3-B.md, then run `hc send t1xr "done B: <that path>"`.
