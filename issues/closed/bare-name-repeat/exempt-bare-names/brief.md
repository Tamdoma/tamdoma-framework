# Brief: exempt-bare-names

## What

The network-text collector exempts any text unit (table cell, sentence or bullet lead-in) whose whole normalized text equals the client name or a recorded provider name from the providers dossier, on every page kind. A sentence that contains the name among other words still counts. `cross-site-copy-rule.md` § Exempt matches gains that one line. The unused `CollectedPage.sentences` field and its `isDossierRow` filter in `verify-network.ts` are deleted, so the network-text collector is the only repeat collector.

## Why

Tamdoma/tamdoma-framework#878: the cross-site repeat floor counted the client's bare business name in a comparison table cell or bullet lead-in as a repeated sentence, because cells are never exempt and #561's exemption covers only ranked rows on top-N pages. A bare business name is not copy.

## Done-criteria

1. Two fixture sites whose pages hold the bare client name, and a bare recorded provider name, in a table cell and in a bullet lead-in produce no cross-site repeat finding from the network-text collector, on a page kind other than `topn_list`. Proof: own test (red before, green after).
2. The same sites with a repeated sentence that contains the client name among other words still produce the repeat finding. Proof: own test.
3. #561's ranked-row behavior on `topn_list` is unchanged, including "<Provider> based in <City>" staying limited to ranked rows. Proof: the existing network-text tests pass.
4. `verify-network.ts` no longer declares or fills `CollectedPage.sentences`, and copy-evidence.json output is unchanged. Proof: the existing verify-network tests pass.
5. `cross-site-copy-rule.md` § Exempt matches names a unit that is only a recorded business name. Proof: the reviewing seat reads the text.
