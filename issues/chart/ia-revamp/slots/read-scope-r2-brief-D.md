# Brief: read-scope round 2 consult, slot D

Goal: advise the operator on four open points before they decide. Your notes feed the door's next operator round.

Read first, by named section: /home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/forks/read-scope.md sections "Operator round 1", "Operator round 2" (verbatim operator words plus the facts the door gathered). Check sources those facts cite when your advice depends on them. Your own earlier notes and rebuttal are in the same slots folder.

Already taken by the operator, do not reopen: 5b no pre-read stop; 7a page 2 on read services and office home reads; no stability proof run, one run; 9a one cap for all routes; 3a unread services keep pages; 3c borrowed bans by template majority; each office's pages are read at that office's own city (leaning one office per sitting); service volume = sum of all grouped terms per office.

Questions:
- R1 Picking the read phrase. Operator: "it still needs to be the one with most search volume that mostly presents commercial intent. That's why I like the idea of service + city, but I wouldn't force it. Come up with a solution." Door's proposal: the group (including "service + city" terms) is tagged by DataForSEO Labs `search_intent/live`, the read phrase is the highest-volume term labelled commercial or transactional, the existing thin-read stop is the backstop; a paid test under $1 on Buffalo's terms first. Judge it: does the label work for this (it has no location field), is there a better way that fits existing framework mechanisms (no new mechanisms), what if no term in a group is commercial, and should the read phrase and the page's target phrase be the same term?
- R2 Grouped volume. Google Ads gives close variants one shared number, so summing double counts. Does that distort the per-office ranking enough to matter, and is there a simple framework-fitting fix?
- R3 Rest between office sittings. Operator asks if 5 minutes is enough. Evidence in the fork facts. Give a pick and what happens when it is wrong.
- R4 Town pages. Old rule E19/S7: research decides whether a town gets a page (town read, page only at 0-1 shared real competitors). Operator now: no town reads; town sections inferred from the parent office; pages must be unique. Options: 6c every listed town gets a page; 6d operator-picked towns only; 6e keyword volume per town decides; or a better one. Note the 9 saved town reads would have built zero pages under the old rule.

Format: for each R, pick, cost, rejected options with one reason each, evidence with tier (operator, practitioner, repo, model-knowledge) and source, pitfalls. Plain short sentences. Disagree with the door freely.

Reading rule: read by named section, bounded output, never line ranges; never open any env file other than .env.example. No paid calls and no Google loads.

Report step: write /home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/slots/read-scope-r2-D.md, then run `hc send t1xr "done D: <that path>"`.
