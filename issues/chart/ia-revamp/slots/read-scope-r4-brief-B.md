# Brief: read-scope round 4 consult, slot B

Read /home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/forks/read-scope.md sections "Consult round 3" and "Operator round 4" (verbatim). Do not reopen taken items. Your round 3 notes are slots/read-scope-r3-B.md.

- R1c Operator idea: when we are not sure which keyword to target, take the first real competitor in the read and use the keyword it mostly targets, from its title tag and maybe H1, as the page keyword. Judge: does it make sense, when exactly "not sure" is (define it with existing data), how it fits existing mechanisms (the read already saves results with host/path; the IA marks real competitors; wireframe-evidence fetches competitor pages through DataForSEO content-parsing; does any step already have the title/H1), cost in Google loads and paid calls, whether the extracted phrase needs a volume check, whether a re-read is needed when the target changes (read and target must be the same term, round 2 consensus), and how it combines with 1h. Pitfalls: brand words, city words, one competitor vs several.
- R6b Operator modification to 6i: no per-site cap on geo-area pages; local facts can be pulled outside data (the existing write-research-voc local-facts pass is outside research), client facts nice to have. Judge: risk of no cap (doorway/near-duplicate pages, the 20+ volume floor as the only gate), whether the existing local-facts pass already meets "pull the data", what minimum outside facts a page needs to be distinct, and what stays as a gate.

Format: per point, pick, cost, rejected options with one reason, evidence with tier and source, pitfalls. Plain short sentences. Disagree freely, including with the operator.

Reading rule: named sections, bounded output, never line ranges; never open any env file other than .env.example. No paid calls, no Google loads.

Report step: write /home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/slots/read-scope-r4-B.md, then run `hc send t1xr "done B: <that path>"`.
