# Final-shape check, slot C: rerun-state round 1

Evidence tier: better-than-training, inspected this repo at HEAD 654f303d, 2026-10-29. Only [C] corrections checked.

D1. Q2 [C] "unparseable or wrong shape halts" does not define the shape, and the shape every existing surface accepts is tolerant. `run-sites.ts` (--upgrade parse) and `photo-gate.ts` accept any object with `to_version` a string and `site_ids` an array, ignoring extra fields, and the existing design-prep test seeds a hand-written file carrying an extra `note` field as a legitimate input. A strict-shape halt in prep would refuse files both consumers and the test fixture accept, recreating a stuck prep for hand-written intents. The correction needs the shape pinned to the consumer rule (object, `to_version` string, `site_ids` string array, extra fields tolerated) or it contradicts code as written.

D2. Q2 [C] "∩ configured network sites" is ambiguous against the code's own naming, and the wrong reading breaks the paired [C]. In design-prep.ts `loadNetwork`, the in-scope variable `siteIds` is the affected subset (`affectedSites(ledger, config)` on the production path), not the configured list. Intersecting existing members with `siteIds` would silently drop pending members outside this run's affected subset, contradicting "every existing member reconciled, not only the affected subset" in the same correction set. The shape must name the full config site list (`config.sites`) as the intersection set.

No defects found in the Q1 [C] (count from logs with no handoff file) or the Q3 [C] (per-report groups plus two-cycle sequence).
