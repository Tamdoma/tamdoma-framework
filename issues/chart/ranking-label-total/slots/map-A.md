# Map A: ranking-label-total

Written before reading map-B.md.

## Mechanism (inspected)

- `assertClaimBindings` (content-weaver-contract.ts) scans every sentence; `assertNumberCoverage` checks each printed figure in `dossierNumberSet` (ratings, review counts, fact digits, every ranking evidence value). Apollo House's ranking evidence value is 15, so 15 is a dossier number on every apollo page.
- Candidates for "15" = bindings whose numbers include 15, which is the client's `ranking_evidence` binding (source_url apollohousenyc.com). `covered` needs `sharedProviders` (a page-level `Source:` line for that provider) or `sentenceCredit` -> `namesHost(sentence, apollohousenyc.com)`.
- So every sentence printing the category total ("checklist of 15", "number of 15 ... categories" in the quoted criterion, "of the 15") fails CLAIM_BINDING_WRONG_PROVIDER once the Apollo `Source:` line goes. The failure exists only because the total (15) equals the client's own value; a total no provider scores would not be a dossier number at all.
- The category total is not structured. `DossierRanking` = criterion, direction, evidence, order, optional label. Real dossier (MDConsultingNY/apollo-house@dcd1aaa, 00-network/providers.json, read 2026-11-06): criterion `service_breadth_count: number of 15 fixed longevity/wellness service categories (...)`, label absent, so `parseRanking` derives the label. The 15 lives only inside criterion text (operator-supplied via build-providers.ts operatorRanking).
- `assertMethodologyNote` requires the label verbatim in non-heading prose, so the label sentence can never be fixed by copy.
- Callers: assemble-page.ts (weave + review re-entry assembly), runReviewPageChecks (refusal path), verify-network.ts (content-verify), record-fixture-weave.ts (fixture recorder).

## Forks

F1 Where the total comes from. a) digits printed in the ranking criterion/label text (operator fixed text; no new field; works on old dossiers). b) new optional `ranking.total` field (needs dossier regeneration or a default; signpost 2 forbids mandatory). c) max evidence value (wrong: the max is a provider claim).
F2 Which occurrences are exempt. a) occurrences inside the verbatim label/criterion span plus "of N" / "of the N" phrasing; b) only the verbatim label span (leaves "checklist of 15" sentences failing, so #554 still blocked); c) every printed N equal to the total (lets "Apollo House offers 15" slip through, breaks signpost 1).
  Pitfall: "a total of 15 services at X" is an "of 15" phrase that is a client claim; option a lets it pass. Removal: narrow the phrase list or accept with writer instructions forbidding it.
F3 Writer/checker rule sharing. Writer instructions in write-satellite-content must state the same rule (signpost 3, standing-design writer/checker line).
F4 Proof. Real apollo page + dossier replay as committed fixture; negatives: client numerator without host fails, wrong total ("of 14") still needs binding if 14 is a dossier number, unrelated equal figure fails. Both content-verify (verify-network.ts) and assemble-page/runReviewPageChecks paths.

## Leaf split

One leaf: checker exemption + writer instruction line + fixture proof, all in write-satellite-content. No dependency, no outside call (gh read of the consumer repo is charting evidence only).

## Pitfalls over time

- A future label with two numbers ("top 10 of 15") makes both exempt under F1a; acceptable since both are operator fixed text, but name it.
- Fixture drift: the recorded page must be copied with its source commit, never hand-edited.
