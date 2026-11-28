# Brief: variety-pair-carry

## What

The network-variety unit carries a pair's verdict across review rounds when both sites' design key is unchanged since the findings that judged it. Design key per package site: `site_package_hash`, sha256 of `04-content/chrome.json`, the build record's renderer version, and the photo placement layout (each `06-images/photos.json` entry's page, placement and target). Sites without a package and `homepage_photos` are always judged. Prep writes `08-review/variety-carry.json` (carried pairs with their verdicts, pairs to judge), the variety unit's `carry_path` names it, the judge writes verdicts only for listed pairs, and `writeVarietyFindings` merges carried verdicts, stamps current capture hashes and stores each site's design key.

Blocked by peer-capture-freshness: this leaf consumes prep outside measurement identity, so its prep edit changes no capture, fingerprint or recording binding.

## Why

Every round re-judges every pair (`carry_path: null`). In #918 a pair judged distinct flipped to `same_design` after photo-only repairs, each flip spends the one design repair a site has, and the network stopped with nothing changed in either design.

## Done-criteria

1. A second rendered-review round after a photo swap that keeps page, placement and target carries every pair whose two sites' design keys are unchanged: the variety carry file lists them as carried with the prior verdicts, the judge is given only the remaining pairs, and verify accepts the merged findings. A judge verdict written for a carried pair is replaced by the carried verdict at merge (C). Proof: run-fixtures.ts, red on today's code (no carry) and green after.
2. A change to either site's site package, chrome.json, renderer version or photo placement layout puts that site's pairs back to judge. Proof: run-fixtures.ts, one case per key part.
3. Pairs with a site without a package, and `homepage_photos`, are always listed to judge. Proof: run-fixtures.ts.
4. The first round after the leaf, with no stored design keys, judges every pair. Proof: run-fixtures.ts.
5. The variety worker instructions state that only listed pairs are judged and carried verdicts are not rewritten; the reviewing seat reads them.
